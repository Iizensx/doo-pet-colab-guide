import numpy as np, pandas as pd
# 1) ตรวจตัวแปรและคอลัมน์จากขั้นก่อนหน้า ให้ข้อมูลคู่ pHash พร้อมใช้
miss_vars = [v for v in ['ok', 'P', 'pairs_d', 'md5s', 'savefig', 'PALETTE'] if v not in globals()]
assert not miss_vars, f'ยังไม่ได้รัน/ตัวแปรหาย: {miss_vars} (รัน cell 2.5 และ cell ตั้งค่ากราฟ)'
miss_cols = [c for c in ['md5', 'grp', 'is_dropcls'] if c not in ok.columns]
assert not miss_cols, f'ok ขาดคอลัมน์ {miss_cols} (รัน cell 2.3)'
assert 'dist' in P.columns and len(P) == len(pairs_d) and len(md5s) > 0, \
    'P ไม่ตรงกับ cell 2.5 ล่าสุด รัน cell 2.5 ให้จบก่อน'
THR, THR_SPLIT, MAXC = 4, 6, 10  # เกณฑ์คัดออก / จัดกลุ่ม Split / ขนาดกลุ่มที่ควรตรวจ
assert THR <= THR_SPLIT <= 6, 'P มีคู่ถึงระยะ 6 เท่านั้น (เกณฑ์ค้นหาใน 2.5)'

# 2) รวมคู่ที่ระยะไม่เกินเกณฑ์ด้วย Union-Find: A คล้าย B และ B คล้าย C จะอยู่กลุ่มเดียวกัน
def make_clusters(thr):
    parent = list(range(len(md5s)))
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    for i, j in P.loc[P.dist <= thr, ['i', 'j']].itertuples(index=False):
        ri, rj = find(i), find(j)
        if ri != rj: parent[ri] = rj
    sr = pd.Series([find(i) for i in range(len(md5s))], index=md5s)
    out = ok.md5.map(sr)
    m = out.isna()  # MD5 ที่ไม่มี pHash ใช้รหัสกลุ่มติดลบแยกตาม MD5
    out.loc[m] = -(pd.factorize(ok.loc[m, 'md5'])[0] + 1)
    return out.astype(int)

# 3) สร้างกลุ่มสองเกณฑ์ และทำธงกลุ่มใหญ่โดยนับ MD5 ไม่ซ้ำ
ok['cluster'] = make_clusters(THR)       # ใช้พิจารณาคัดออก
ok['group6'] = make_clusters(THR_SPLIT)  # ใช้แบ่ง Train/Val/Test ให้กลุ่มเดียวกันอยู่ชุดเดียวกัน
size = ok.groupby('cluster').md5.nunique()
ok['big'] = ok.cluster.map(size) > MAXC

# 4) ตรวจกลุ่มข้ามคลาส โดยสองธงแรกพิจารณาเฉพาะคลาสที่เก็บ ส่วนธงสุดท้ายรวมทุกคลาส
keep_cls = ok[~ok.is_dropcls]
ok['cl_cross'] = ok.cluster.map(keep_cls.groupby('cluster').grp.nunique()).fillna(0) > 1
ok['md5_cross_kept'] = ok.md5.map(keep_cls.groupby('md5').grp.nunique()).fillna(0) > 1
ok['is_cross_md5'] = ok.md5.map(ok.groupby('md5').grp.nunique()) > 1
assert int((ok.md5_cross_kept & ~ok.cl_cross).sum()) == 0, 'md5_cross_kept ขัดกับ cl_cross'
x = ok.cl_cross & ~ok.is_dropcls
n_md5 = int((x & ok.md5_cross_kept).sum())
n_ph = int((x & ~ok.md5_cross_kept).sum())  # รวมไฟล์ที่ติดกลุ่มข้ามคลาสผ่านการต่อโซ่ด้วย

# 5) กราฟซ้าย: จำนวนกลุ่มตามขนาด สีแดงคือกลุ่มที่มี MD5 ไม่ซ้ำมากกว่า 10
fig, axes = plt.subplots(1, 2, figsize=(15, 5))
vc = (pd.cut(size, [0, 1, 2, 3, 5, 10, 10**6], labels=['1', '2', '3', '4-5', '6-10', '>10'])
        .value_counts().sort_index())
ax = axes[0]
bars = ax.bar(vc.index.astype(str), vc.values, color=[PALETTE[0]] * 5 + [PALETTE[3]])
ax.bar_label(bars, labels=[f'{v:,}' for v in vc.values], padding=3)
ax.set_title('ขนาดกลุ่ม (จำนวนรูปไม่ซ้ำต่อกลุ่ม)'); ax.set_xlabel('รูปต่อกลุ่ม (แดง = ใหญ่ผิดปกติ ควรตรวจ)')
ax.grid(axis='x', visible=False)

# 6) กราฟขวา: จำนวนไฟล์ที่จะคัดออกเพราะข้ามคลาส แยก MD5 และ pHash
ax = axes[1]
vals = [n_md5, n_ph]
bars = ax.bar(['ข้ามคลาส\n(MD5 เหมือนกัน)', 'ข้ามคลาส\n(pHash คล้าย ที่ MD5 พลาด)'], vals,
              color=[PALETTE[1], PALETTE[3]], width=0.55)
ax.bar_label(bars, labels=[f'{v:,} ไฟล์' for v in vals], padding=3, fontsize=11)
ax.set_title('ไฟล์ที่จะถูกลบเพราะข้ามคลาส (ไม่นับคลาสที่ตัดทิ้ง)')
ax.set_ylim(0, max(max(vals), 1) * 1.2); ax.grid(axis='x', visible=False)
fig.suptitle(f'กลุ่มรูปซ้ำ/คล้าย (เกณฑ์ลบ ระยะ ≤{THR})', fontsize=15, fontweight='bold', y=1.02)
savefig('29_clusters')

# 7) สรุปกลุ่มใหญ่และยอดคัดออกสำหรับขั้น 2.7 (Cell นี้ยังไม่ลบภาพจริง)
print(f'กลุ่มทั้งหมด {len(size):,} | ใหญ่สุด {int(size.max())} รูปไม่ซ้ำ | กลุ่มที่ใหญ่กว่า {MAXC}: {int((size > MAXC).sum()):,} กลุ่ม')
print(f'ไฟล์ในกลุ่มใหญ่: {int(ok.big.sum()):,} | ที่ติดข้ามคลาสในกลุ่มใหญ่: {int((ok.big & ok.cl_cross).sum()):,}')
print(f'2.7 จะลบเพราะข้ามคลาส: MD5 {n_md5:,} + pHash {n_ph:,} = {n_md5 + n_ph:,} ไฟล์')
print('ต่อไป: รัน 2.7')
