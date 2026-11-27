# 1) ติดตั้งเครื่องมือและตั้งเกณฑ์: ค้นคู่ ≤6, ใช้คัดออก ≤4, จัดกลุ่ม Split ≤6
!pip -q install imagehash
import imagehash
from pathlib import Path
from PIL import Image, ImageOps
from tqdm.auto import tqdm
K_X, K_S, K_O = 'ซ้ำข้ามคลาส', 'คลาสเดียวกัน\nข้ามแหล่ง', 'คลาสเดียวกัน\nแหล่งเดียวกัน'
T, THR, THR_SPLIT, MAXC = 6, 4, 6, 10

# 2) เลือกตัวแทน 1 ไฟล์ต่อ MD5 แล้วคำนวณ pHash ภาพเดิมและภาพพลิกซ้าย–ขวา
reps = (ok.assign(px=ok.w * ok.h).sort_values('px', ascending=False)
          .drop_duplicates('md5')[['md5', 'path']].reset_index(drop=True))
assert Path(reps.path.iloc[0]).exists(), 'ไฟล์รูปหาย (Colab รีเซ็ต?) รัน cell แตก ZIP ใหม่ก่อน'
def get_hashes(path):
    try:
        with Image.open(path) as im:
            im = ImageOps.exif_transpose(im).convert('RGB')
            return str(imagehash.phash(im)), str(imagehash.phash(ImageOps.mirror(im)))
    except Exception:
        return None, None

# 3) ใช้แคชเดิม และคำนวณเฉพาะ MD5 ที่ยังไม่มี เพื่อประหยัดเวลารันซ้ำ
cache = OUT / 'phash_cache.csv'
have = pd.read_csv(cache, dtype=str) if cache.exists() else pd.DataFrame(columns=['md5', 'h', 'hf'])
todo = reps[~reps.md5.isin(have.md5)]
if len(todo):
    hh = [get_hashes(p) for p in tqdm(todo.path, desc='pHash')]
    have = pd.concat([have, pd.DataFrame({'md5': todo.md5.values, 'h': [x[0] for x in hh], 'hf': [x[1] for x in hh]})])
    have.to_csv(cache, index=False)
reps = reps.merge(have.drop_duplicates('md5'), on='md5', how='left')
print('อ่านไม่ได้ (md5):', int(reps.h.isna().sum()))
reps = reps[reps.h.notna()].reset_index(drop=True)
hs, hfs = [int(x, 16) for x in reps.h], [int(x, 16) for x in reps.hf]
md5s = reps.md5.tolist()

# 4) นับบิตที่ต่างกันของ Hash: ใช้ฟังก์ชัน NumPy ถ้ามี ไม่เช่นนั้นใช้ตารางนับบิต
H, HF = np.array(hs, dtype=np.uint64), np.array(hfs, dtype=np.uint64)
_TBL = np.array([bin(i).count('1') for i in range(256)], dtype=np.uint8)
def popcnt(x):
    if hasattr(np, 'bitwise_count'): return np.bitwise_count(x)
    return _TBL[x.view(np.uint8).reshape(*x.shape, 8)].sum(-1)

# 5) เทียบทุกคู่ครั้งละ 400 ภาพ รวมการพลิกภาพ เก็บระยะต่ำสุดต่อคู่และไม่นับคู่ตัวเอง
pairs_d, skipped = {}, 0
for s in tqdm(range(0, len(H), 400), desc='เทียบ pHash ทุกคู่'):
    a, af = H[s:s + 400, None], HF[s:s + 400, None]
    d = np.minimum(popcnt(a ^ H[None, :]), popcnt(af ^ H[None, :]))
    ii, jj = np.nonzero(d <= T)
    for i, j in zip(ii + s, jj):
        if i != j:
            key = (int(min(i, j)), int(max(i, j)))
            pairs_d[key] = min(pairs_d.get(key, 99), int(d[i - s, j]))
print(f'พบคู่คล้ายกัน {len(pairs_d):,} คู่ (เทียบครบทุกคู่)')

# 6) สร้างตารางคู่คล้าย พร้อมชุดคลาส/แหล่ง และแบ่งประเภทคู่เหมือนขั้น MD5
lab = ok.groupby('md5').grp.agg(frozenset)
dsx = ok.groupby('md5').ds.agg(frozenset)
P = pd.DataFrame([(i, j, d) for (i, j), d in pairs_d.items()], columns=['i', 'j', 'dist'])
P['lab_i'], P['lab_j'] = [lab[md5s[i]] for i in P.i], [lab[md5s[j]] for j in P.j]
P['ds_i'], P['ds_j'] = [dsx[md5s[i]] for i in P.i], [dsx[md5s[j]] for j in P.j]
P['kind'] = [K_X if len(a | b) > 1 else (K_S if len(c | d) > 1 else K_O)
             for a, b, c, d in zip(P.lab_i, P.lab_j, P.ds_i, P.ds_j)]
assert len(P) == len(pairs_d), 'P กับ pairs_d ไม่ตรงกัน'
assert len(P) == 0 or P[['i', 'j']].max().max() < len(md5s), 'index ใน P เกินจำนวน md5s'

# 7) นับไฟล์ที่ติดข้ามคลาสแบบสะสมตามเกณฑ์ โดยไม่นับคลาสที่กำหนดให้ตัดทิ้ง
DROPS = set(ok.loc[ok.is_dropcls, 'grp'])
P['kept_cross'] = [len((a | b) - DROPS) > 1 for a, b in zip(P.lab_i, P.lab_j)]
fx = P[P.kept_cross]
ngk = ok[~ok.is_dropcls].groupby('md5').grp.nunique()
md5_x = set(ngk[ngk > 1].index)
ths, imgs_by_t = list(range(T + 1)), []
for t_ in ths:
    sub = fx[fx.dist <= t_]
    ms = md5_x | {md5s[i] for i in sub.i} | {md5s[j] for j in sub.j}
    imgs_by_t.append(int((ok.md5.isin(ms) & ~ok.is_dropcls).sum()))

# 8) กราฟซ้าย: จำนวนคู่ที่แต่ละระยะ แยกประเภท พร้อมตัวเลขกลางแท่ง
fig, axes = plt.subplots(1, 2, figsize=(18, 5.5))
ax = axes[0]
ct = (pd.crosstab(P.dist, P.kind).reindex(columns=[K_O, K_S, K_X], fill_value=0)
        .reindex(ths, fill_value=0))
ct.plot(kind='bar', stacked=True, ax=ax, width=0.75, color=[PALETTE[0], PALETTE[1], PALETTE[3]])
ax.set_xticklabels([f'{d}\n({100 - d / 64 * 100:.0f}% คล้าย)' for d in ct.index], rotation=0)
for c in ax.containers:
    ax.bar_label(c, labels=[f'{int(v):,}' if v > 0 else '' for v in c.datavalues],
                 label_type='center', color='white', fontsize=9)
ax.set_xlabel('ระยะ pHash (ยิ่งน้อยยิ่งเหมือน)'); ax.set_ylabel('จำนวนคู่รูป')
ax.set_title('จำนวนคู่รูปคล้ายกัน (นับเป็นคู่ ไม่ใช่จำนวนรูป)'); ax.legend(frameon=False, title='ประเภทคู่')
ax.grid(axis='x', visible=False)

# 9) กราฟขวา: จำนวนไฟล์ข้ามคลาสสะสมจาก MD5+pHash สีแดงเน้นเกณฑ์คัดออก
ax = axes[1]
bars = ax.bar([f'ไม่เกิน {t_}' for t_ in ths], imgs_by_t,
              color=[PALETTE[3] if t_ == THR else PALETTE[0] for t_ in ths], width=0.65)
ax.bar_label(bars, labels=[f'{v:,}' for v in imgs_by_t], padding=3)
ax.set_ylim(0, max(imgs_by_t + [1]) * 1.15)
ax.set_xlabel('เกณฑ์ระยะ pHash'); ax.set_ylabel('จำนวนรูป')
ax.set_title(f'รูปที่ติดข้ามคลาส (MD5 + pHash สะสม, สีแดง = เกณฑ์ลบ ไม่เกิน {THR})'); ax.grid(axis='x', visible=False)
fig.suptitle('รูปคล้ายกัน (pHash)', fontsize=16, fontweight='bold', y=1.02)
savefig('26_phash_distance')

# 10) สรุปเฉพาะภาพที่ติดคู่ข้ามคลาสโดยตรง ยอดจากการเชื่อมกลุ่มต่อโซ่ดูขั้นถัดไป
print(f'เจอรูปที่ติดข้ามคลาส (คลาสที่เก็บ) ที่เกณฑ์ไม่เกิน {THR}: {imgs_by_t[THR]:,} รูป '
      f'(MD5 อย่างเดียว {int((ok.md5.isin(md5_x) & ~ok.is_dropcls).sum()):,} รูป)')
print('หมายเหตุ: ตัวเลขนี้ยังไม่รวมรูปที่ถูกดึงเข้ากลุ่มจากการต่อโซ่ ยอดลบจริงดูที่ 2.6 และ 2.7')

# 11) ส่วนเสริมเดิม: เอา # ออกเมื่ออยากดูตัวอย่างคู่ข้ามคลาส (ปัจจุบันไม่รัน)
# newc = P[(P.kind == K_X) & ((P.lab_i.map(len) == 1) | (P.lab_j.map(len) == 1))]
# print(f'คู่ข้ามคลาสที่ MD5 พลาด: {len(newc):,} คู่ (ระยะไม่เกิน 4: {(newc.dist <= 4).sum():,}, ระยะ 5-6: {(newc.dist >= 5).sum():,})')
# def show_pairs(sub, n=5, seed=0):
#     if sub.empty:
#         print('ไม่มีคู่ในช่วงนี้'); return
#     sub = sub.sample(min(n, len(sub)), random_state=seed)
#     fig, axes = plt.subplots(len(sub), 2, figsize=(5.6, 2.8 * len(sub)))
#     axes = np.atleast_2d(axes)
#     for ax_row, r in zip(axes, sub.itertuples()):
#         for ax, k, l, d_ in zip(ax_row, (r.i, r.j), (r.lab_i, r.lab_j), (r.ds_i, r.ds_j)):
#             im = Image.open(reps.path[k]).convert('RGB'); im.thumbnail((256, 256))
#             ax.imshow(im); ax.axis('off')
#             ax.set_title(f'{" | ".join(sorted(l))}\n{" | ".join(sorted(d_))}  (ระยะ {r.dist})', fontsize=8)
# show_pairs(newc[newc.dist <= 4]); savefig('27_samples_dist_le4')
# show_pairs(newc[newc.dist >= 5]); savefig('28_samples_dist_5_6')
