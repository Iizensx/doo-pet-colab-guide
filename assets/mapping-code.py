# 1) กำหนดชื่อคลาสปลายทาง การกระทำ และเหตุผล: keep=คงไว้ merge=รวม drop=ตัด
CLASS_MAP = {
    'healthy': ('healthy', 'keep', 'คลาสปกติ ชื่อต่างกันแค่การสะกด'),
    'bacterial dermatosis': ('bacterial_dermatosis', 'keep', 'ชื่อต่างกันแค่การสะกด'),
    'fungal infection': ('fungal_infection', 'keep', 'ชื่อต่างกันแค่การสะกด'),
    'ringworm': ('fungal_infection', 'merge', 'ringworm เป็นโรคเชื้อราที่ผิวหนังชนิดหนึ่ง จึงเป็นกลุ่มย่อยของ fungal infection'),
    'hypersensitivity': ('hypersensitivity', 'keep', 'กลุ่มโรคแพ้'),
    'hypersensitivity dermatitis': ('hypersensitivity', 'merge', 'ชื่อต่างกัน เป็นกลุ่มโรคแพ้เหมือนกัน'),
    'hypersensitivity allergic dermatosis': ('hypersensitivity', 'merge', 'ชื่อต่างกัน เป็นกลุ่มโรคแพ้เหมือนกัน'),
    'demodicosis': ('demodicosis', 'keep', 'คลาสเฉพาะ ไม่ซ้ำกับคลาสอื่น'),
    'dermatitis': ('dermatitis', 'keep', 'คำกว้าง ไม่รวมกับคลาสอื่น เก็บเป็นคลาสแยก รูปที่ซ้ำกับคลาสอื่นลบทุกสำเนา (ขั้น 2B)'),
    'hotspot': (None, 'drop', ''),
    'flea allergy': (None, 'drop', ''),
    'mange': (None, 'drop', ''),
}
unmapped = sorted(set(ok.cls_norm) - set(CLASS_MAP))
assert not unmapped, f'ยังไม่ได้ map: {unmapped}'

# 2) สร้างตาราง Mapping พร้อมจำนวนภาพ แหล่ง และเหตุผล แล้วบันทึก CSV
cnt = ok.groupby('cls_norm').size()
srcs_by = ok.groupby('cls_norm').ds.agg(lambda s: ', '.join(sorted(set(s))))
rows = []
for k, (final, act, why) in CLASS_MAP.items():
    if k not in cnt.index: continue
    if act == 'drop':
        why = f'น้อยเกินไป ({cnt[k]:,} รูป) แบ่ง train/val/test ไม่ได้ (แหล่ง: {srcs_by[k]})'
    rows.append(dict(cls_norm=k, cls_final=final, action=act, n_images=int(cnt[k]), sources=srcs_by[k], reason=why))
cmap = pd.DataFrame(rows)
display(cmap)
cmap.to_csv(OUT / 'class_mapping.csv', index=False, encoding='utf-8-sig')

# 3) ติดป้ายคลาสใหม่และธงตัดคลาสไว้ใช้ขั้นถัดไป (ยังไม่ย้ายหรือลบภาพจริง)
ok['cls_final'] = ok.cls_norm.map(lambda k: CLASS_MAP[k][0])
ok['map_action'] = ok.cls_norm.map(lambda k: CLASS_MAP[k][1])
ok['grp'] = ok.cls_final.fillna(ok.cls_norm.str.replace(' ', '_'))
ok['is_dropcls'] = ok.map_action.eq('drop')
ok[['path', 'md5', 'w', 'h', 'ds', 'src', 'cls', 'cls_norm', 'cls_final', 'grp', 'map_action', 'orig_split']] \
    .to_csv(OUT / 'inventory_mapped.csv', index=False, encoding='utf-8-sig')

# 4) เตรียมจำนวนภาพก่อน/หลังจัดคลาส แยกแหล่งและเรียงยอดน้อยไปมาก
ds_order = sorted(ok.ds.unique()); SC = dict(zip(ds_order, PALETTE))
def pivot(col, d):
    p = (d.pivot_table(index=col, columns='ds', values='path', aggfunc='count', fill_value=0)
          .reindex(columns=ds_order, fill_value=0))
    return p.loc[p.sum(axis=1).sort_values().index]
kept = ok[~ok.is_dropcls]
before, after = pivot('cls_norm', ok), pivot('cls_final', kept)

# 5) วาดกราฟแท่งซ้อน 2 ฝั่ง พร้อมจำนวนรวมท้ายแท่ง โดยยังนับภาพซ้ำอยู่
fig, axes = plt.subplots(1, 2, figsize=(17, max(5.5, 0.5 * len(before))))
for ax, t in zip(axes, (before, after)):
    t.plot(kind='barh', stacked=True, ax=ax, color=[SC[c] for c in t.columns], width=0.75, legend=False)
    totals = t.sum(axis=1)
    for i, v in enumerate(totals):
        ax.text(v + totals.max() * 0.01, i, f'{int(v):,}', va='center', fontsize=10)
    ax.set_ylabel(''); ax.set_xlabel('จำนวนรูป'); ax.grid(axis='y', visible=False)

# 6) ป้ายฝั่งซ้ายระบุคลาสที่รวม/ตัด และทำสีแดงให้คลาสที่ตัด
labs = []
for k in before.index:
    f, a, _ = CLASS_MAP[k]
    labs.append(f'{k} (ตัด)' if a == 'drop' else f'{k} -> {f}' if a == 'merge' else k)
axes[0].set_yticks(range(len(labs))); axes[0].set_yticklabels(labs)
for tl in axes[0].get_yticklabels():
    if '(ตัด)' in tl.get_text(): tl.set_color('#E45756')
axes[0].set_title(f'ก่อนรวม: {len(before)} ชื่อ ({len(ok):,} รูป)')
axes[1].set_title(f'หลังรวม: {len(after)} คลาส ({len(kept):,} รูป, ตัด {len(ok) - len(kept):,})')

# 7) แสดงสีประจำแหล่งข้อมูล ตั้งชื่อรวม และบันทึกกราฟ
from matplotlib.patches import Patch
fig.legend(handles=[Patch(color=SC[d], label=d) for d in ds_order], loc='lower center',
           ncol=len(ds_order), frameon=False, bbox_to_anchor=(0.5, -0.03))
fig.suptitle('รวม/ตัดคลาส (ยังไม่ลบรูปซ้ำ)', fontsize=17, fontweight='bold', y=1.0)
savefig('24_class_mapping_before_after')
