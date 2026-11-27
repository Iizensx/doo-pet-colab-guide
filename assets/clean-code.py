"""# ***2D. ลงมือ Clean และตรวจผล***

# ***2.9 ย้ายรูปที่ตัดไป removed/ พร้อม log เหตุผล (ไม่ลบถาวร)***

ขั้น A  กวาดรูปคล้ายกันข้ามคลาส(เทียบทุกคู่) แล้วลบทั้งกลุ่ม
ขั้น B  ตัดสำเนาซ้ำ 100% (MD5) ในคลาสเดียวกัน เก็บ 1 รูปต่อ md5
ขั้น C  ย้ายรูปที่ถูกตัดทั้งหมดไป removed/ + เขียน removal_log.csv
ขั้น D  ตรวจรูปที่เหลือ + บันทึก final_manifest.csv / decision_log.csv
รันซ้ำได้ ไม่ย้อนป้ายเก่า และไม่เอารูปที่ย้ายไปแล้วกลับมาเก็บ
"""
import shutil
import numpy as np, pandas as pd
from pathlib import Path
from tqdm.auto import tqdm
# 1) ตรวจข้อมูลจาก 2.7 และยืนยันว่ารูปที่เก็บไม่มี MD5 เดียวกันข้ามคลาส
assert all(c in ok.columns for c in ['action', 'cl_cross', 'cluster', 'cluster_n', 'group6']), 'รัน 2.7 ก่อน'
assert ok.index.is_unique
SWEEP_PHASH = True  # เปิดตรวจ pHash ข้ามคลาสซ้ำก่อนย้ายไฟล์
k = ok[ok.action == 'keep']
assert (k.groupby('md5').grp.nunique() == 1).all(), 'ยังมี md5 ข้ามคลาสเหลือ รัน 2.6 และ 2.7 ให้จบก่อน'

# 2) ขั้น A: โหลด Hash ของภาพที่ยังเก็บ เลือกตัวแทน MD5 และเตรียมรหัสคลาส
if SWEEP_PHASH:
    ph = pd.read_csv(OUT / 'phash_cache.csv', dtype=str).drop_duplicates('md5').set_index('md5')
    u = k.drop_duplicates('md5')[['md5', 'grp', 'cluster']]
    u = u[u.md5.isin(ph.index)]
    u = u[ph.loc[u.md5, 'h'].notna().values].reset_index(drop=True)
    hs = np.array([int(v, 16) for v in ph.loc[u.md5, 'h']], dtype=np.uint64)
    hfs = np.array([int(v, 16) for v in ph.loc[u.md5, 'hf']], dtype=np.uint64)
    gcode = pd.factorize(u.grp)[0]
    _TBL = np.array([bin(i).count('1') for i in range(256)], dtype=np.uint8)
    def popcnt(x):
        if hasattr(np, 'bitwise_count'): return np.bitwise_count(x)
        return _TBL[x.view(np.uint8).reshape(*x.shape, 8)].sum(-1)

    # เทียบทุกคู่ครั้งละ 400 ภาพ รวมภาพพลิก เก็บเฉพาะคู่ข้ามคลาสที่ระยะ ≤ THR
    pairs, CH = [], 400
    for s in tqdm(range(0, len(u), CH), desc='กวาด pHash'):
        a, af = hs[s:s + CH, None], hfs[s:s + CH, None]
        d = np.minimum(popcnt(a ^ hs[None, :]), popcnt(af ^ hs[None, :]))
        ii, jj = np.nonzero((d <= THR) & (gcode[s:s + CH, None] != gcode[None, :]))
        pairs += [(int(i + s), int(j)) for i, j in zip(ii, jj) if i + s < j]

    # เชื่อมกลุ่มเดิมที่พบคู่ข้ามคลาส แล้วติดป้ายคัดออกทั้งกลุ่มที่เชื่อมกัน
    par = {}
    def find(x):
        par.setdefault(x, x)
        while par[x] != x:
            par[x] = par[par[x]]
            x = par[x]
        return x
    for i, j in pairs:
        a_, b_ = find(u.cluster[i]), find(u.cluster[j])
        if a_ != b_: par[a_] = b_
    comp = k.cluster.map(find)
    ncls = k.assign(comp=comp).groupby('comp').grp.nunique()
    hit = (comp.map(ncls) > 1).values
    ok.loc[k.index[hit], 'action'] = 'remove_cross_phash'
    print(f'ขั้น A: เจอคู่ข้ามคลาสที่ตกหล่น {len(pairs):,} คู่ -> ลบเพิ่ม {int(hit.sum()):,} รูป')
    if hit.any(): display(k[hit].groupby('grp').size().rename('รูปที่ลบเพิ่ม').to_frame())

# 3) ขั้น B: เก็บ 1 ไฟล์ต่อ MD5 โดยเรียงความละเอียดมากก่อน แล้วเรียงพาธเมื่อขนาดเท่ากัน
k = ok[ok.action == 'keep']
order = k.assign(px=k.w * k.h).sort_values(['px', 'path'], ascending=[False, True])
extra_idx = order.index[order.duplicated('md5').values]
ok.loc[extra_idx, 'action'] = 'remove_exact_dup'
ex = ok.loc[extra_idx]
print(f'ขั้น B: ซ้ำ 100% ในคลาสเดียวกัน ลบส่วนเกิน {len(ex):,} รูป จาก {ex.md5.nunique():,} กลุ่ม (เก็บกลุ่มละ 1 รูป)')
if len(ex):
    display(pd.concat([ex.groupby('grp').size().rename('ลบ'),
                       k.groupby('grp').size().rename('ก่อนขั้น B')], axis=1).dropna().astype(int))

# 4) ขั้น C: กำหนดปลายทางและเหตุผลของไฟล์ที่คัดออก โดยไม่ลบถาวร
REMOVED = Path('/content/dog_removed'); REMOVED.mkdir(exist_ok=True)
REASON = {
    'remove_dropclass': 'คลาสที่ตัดทิ้ง (รูปน้อยเกินไปสำหรับแบ่ง train/val/test)',
    'remove_cross_md5': 'ซ้ำ 100% (MD5) ข้ามคลาส ลบทุกสำเนา',
    'remove_cross_phash': f'คล้ายกัน (pHash ไม่เกิน {THR}) ข้ามคลาส ลบทุกสำเนา',
    'remove_exact_dup': 'ซ้ำ 100% (MD5) ในคลาสเดียวกัน เก็บไว้ 1 รูป (ความละเอียดสูงสุด)',
}
rm = ok[ok.action != 'keep'].copy()
assert set(rm.action) <= set(REASON), f'มี action ที่ไม่รู้จัก: {set(rm.action) - set(REASON)}'
rm['reason'] = rm.action.map(REASON)
rm['removed_path'] = [str(REMOVED / a / f'{i:05d}__{d}__{Path(p).name}')
                      for i, a, d, p in zip(rm.index, rm.action, rm.ds, rm.path)]
print('แผนย้าย:', rm.action.value_counts().to_dict(), '| รวม', f'{len(rm):,}', 'รูป')

# ย้ายไฟล์จริง: ข้ามไฟล์ที่ย้ายแล้ว และบันทึกสถานะเมื่อหาไฟล์ต้นทางไม่พบ
status = []
for p, q in tqdm(zip(rm.path, rm.removed_path), total=len(rm), desc='ย้ายรูป'):
    src, dst = Path(p), Path(q)
    if dst.exists() and not src.exists():
        status.append('already_moved'); continue
    if not src.exists():
        status.append('missing'); continue
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.move(str(src), str(dst))
    status.append('moved')
rm['status'] = status
rm[['path', 'removed_path', 'action', 'reason', 'grp', 'ds', 'md5', 'cluster', 'status']] \
    .to_csv(OUT / 'removal_log.csv', index=False, encoding='utf-8-sig')
st = rm.status.value_counts().to_dict()
print('สถานะการย้าย:', st)
assert st.get('missing', 0) == 0, 'มีไฟล์ที่หาไม่เจอ (Colab รีเซ็ต?) แตก zip ใหม่แล้วรันซ้ำ ดู removal_log.csv'
display(pd.crosstab(rm.reason, rm.status, margins=True, margins_name='รวม'))

# 5) ขั้น D: ตรวจไฟล์ที่เหลือ ยอดรวม และยืนยันว่าไม่มี MD5 ซ้ำ
final = ok[ok.action == 'keep'].copy()
bad = [p for p in final.path if not Path(p).exists()]
assert not bad, f'รูปที่เก็บไว้หาย {len(bad)} ไฟล์ เช่น {bad[:3]}'
assert len(final) + len(rm) == len(ok), 'ยอดรวมไม่ตรง'
assert final.md5.is_unique, 'ยังมี md5 ซ้ำเหลือในรูปที่เก็บ'
final[['path', 'md5', 'ds', 'grp', 'w', 'h', 'cluster', 'cluster_n', 'group6']] \
    .to_csv(OUT / 'final_manifest.csv', index=False, encoding='utf-8-sig')
ok[['path', 'md5', 'ds', 'cls', 'cls_norm', 'grp', 'cluster', 'cluster_n', 'group6',
    'md5_cross_kept', 'action']].to_csv(OUT / 'decision_log.csv', index=False, encoding='utf-8-sig')

# 6) แสดงจำนวนและเปอร์เซ็นต์ตามเหตุผล พร้อมยอดภาพที่เหลือแต่ละคลาส
N = len(ok)
sm = ok.action.map({'keep': 'เหลือ', **{a: r.split(' (')[0] for a, r in REASON.items()}}) \
       .value_counts().rename('รูป').to_frame()
sm['%'] = (sm['รูป'] / N * 100).round(1)
display(sm)
cnt = final.groupby('grp').size()
print(f'ย้ายไป {REMOVED} แล้ว {len(rm):,} รูป | เหลือ {len(final):,} รูป จาก {N:,}')
print('เหลือต่อคลาส:', cnt.sort_values(ascending=False).to_dict())
print('บันทึก removal_log.csv, final_manifest.csv, decision_log.csv แล้ว')
