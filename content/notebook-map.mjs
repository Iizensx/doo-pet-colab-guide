// แผนจับคู่หัวข้อเว็บ → Cell ใน Notebook (ใช้โดย scripts/import-notebook.mjs)
// อ้างอิง Cell ด้วย metadata.id ของ Colab ไม่ใช้ชื่อไฟล์กราฟ เพราะเลขกราฟซ้ำ/ไม่ตรงเลขหัวข้อ
// outputs: ไม่ระบุ = ทุก Output ของ Cell นั้น, ระบุเป็น {cellId:[ลำดับ Output]} เมื่อหลายหน้าใช้ Cell เดียวกัน
// withhold: {cellId:{ลำดับ Output: เหตุผล}} ใช้ระงับภาพที่ยังไม่ควรเผยแพร่ (ตอนนี้ไม่มี)

export const notebookFile = 'อันจรืง_อ่านใช้_Dataset_DOG_image_2.ipynb';

// ภาพตัวอย่างสุนัข (1.5, 2.2, 3.4): เจ้าของโครงการยืนยันสิทธิ์เผยแพร่ทุกแหล่งเมื่อ 27 พ.ย. 2026 จึงไม่มีรายการ withhold แล้ว
const RIGHTS = 'เจ้าของโครงการยืนยันสิทธิ์เผยแพร่ภาพจากทุกแหล่ง (27 พ.ย. 2026) ภาพบางช่องมีลายน้ำหรือข้อความของผู้อื่นติดมาจาก Dataset ต้นทาง';

export const topicCells = {
  's0-0': { heading: 'Dataset 1', cells: ['XDe5xXU2ajBt'], deps: [],
    notes: ['Output เป็น Log การแตกไฟล์ยาวมาก (ประมาณ 536,000 ตัวอักษร) จึงไม่แสดงบนเว็บ'] },
  's0-1': { heading: 'เชื่อมไดรฟ', cells: ['circFkFbaw5M'], deps: [] },
  's0-2': { heading: 'DATASET 2-5', cells: ['AT6-Jz5Ja4ET', '50fd86d7'], deps: [['s0-1', 'ต้อง Mount Google Drive ก่อนจึงเห็นไฟล์ ZIP']] },
  's0-3': { heading: 'DATASET 2-5 (สำรอง ZIP + raw_manifest)', cells: ['-1ipK-y1hXOn'], deps: [['s0-0', 'ZIP ของ Kaggle อยู่ที่ /content'], ['s0-1', 'ต้อง Mount Drive']] },
  's0-4': { heading: 'DATASET 2-5 (ตรวจตัวแปร + โหลด inventory.csv)', cells: ['3zuAh8U3h1bv', '-DR5LZEviIhu'], deps: [['s0-1', 'ต้อง Mount Drive']],
    notes: ['Notebook ฉบับนี้ไม่มี Cell ที่สแกนสร้าง inventory.csv ใหม่ โค้ดนี้ค้นหาและโหลดไฟล์ที่มีอยู่แล้วบน Drive'] },
  's0-5': { heading: '0.2 ติดตั้งฟอนต์ภาษาไทยสำหรับวาดกราฟ + SETUP_CODE', cells: ['2f393837', 'OU_dWLMkNfmq'], deps: [['s0-1', 'SETUP_CODE จะ Mount Drive เองถ้ายังไม่ Mount'], ['s0-4', 'ต้องมี inventory.csv บน Drive ก่อนจึงโหลด df/ok ได้']],
    notes: ['Log ติดตั้ง apt ยาวและไม่ช่วยอธิบายผล จึงแสดงเฉพาะภาพทดสอบฟอนต์', 'Cell ใน EDA อ้างถึง “cell 0.5 (ตั้งค่ากราฟ)” แต่ Notebook ไม่มีหัวข้อชื่อ 0.5 เว็บจึงจับคู่กับ Cell SETUP_CODE ที่สร้าง savefig/PALETTE จริง'] },

  '1.1': { heading: '1.1 สร้าง inventory (รอบแรกใช้เวลาหลายนาที รอบต่อไปโหลดจาก Drive)', cells: ['tT5xxeIciU3o'], deps: [['s0-5', 'ต้องมี df, savefig, PALETTE (assert ใน Cell)']],
    notes: ['หัวข้อใน Notebook บอกว่า “สร้าง inventory” แต่โค้ดใน Cell นี้ใช้ df ที่โหลดไว้แล้วมาสรุปและวาดกราฟเท่านั้น ไม่ได้สแกนไฟล์ใหม่'] },
  '1.2': { heading: '1.2 เช็คไฟล์เสีย / เปิดไม่ได้', cells: ['Hd-HPl9BijMi'], deps: [['s0-5', 'ใช้ df, ok, np, plt, savefig']],
    notes: ['ฟอนต์ Garuda ไม่มีอักขระ ✅ ในหัวกราฟ จึงเห็นเป็นกล่องสี่เหลี่ยมในภาพต้นฉบับ (มี UserWarning ใน Output) ไม่กระทบตัวเลข'] },
  '1.3': { heading: '1.3 ขนาดรูป อัตราส่วน โหมดสี', cells: ['LDB5bz1pinMb'], deps: [['1.2', 'ใช้ตัวแปร srcs ที่สร้างใน 1.2'], ['s0-5', 'ต้องมีคอลัมน์ w, h, mode ใน inventory']] },
  '1.4': { heading: '1.4 ★ แต่ละแหล่งมีคลาสอะไรบ้าง กี่รูป (ภาพรวม)', cells: ['EOqr1K79iw_d'], deps: [['s0-5', 'ต้องมี ok, savefig, PALETTE, OUT (assert ใน Cell)']] },
  '1.5': { heading: '1.5 รูปตัวอย่างต่อคลาส (ตรวจ label ผิดด้วยตา)', cells: ['Z5FW-hrqi-HA'], deps: [['1.4', 'ใช้ tbl และ ok.cls_norm'], ['s0-2', 'ไฟล์ภาพต้องยังอยู่ใน /content']],
    notes: [RIGHTS] },
  '1.6': { heading: '1.ุ6 รูปซ้ำเบื้องต้น (MD5) — Cell 1 จาก 3', cells: ['rUTyk5BTjI5Q'], deps: [['1.4', 'ใช้ ok.cls_norm']],
    notes: ['หัวข้อใน Notebook พิมพ์เป็น “1.ุ6” (มีสระอุแทรก) เว็บใช้เลข 1.6'] },
  's1-6': { heading: '1.ุ6 รูปซ้ำเบื้องต้น (MD5) — Cell 2 จาก 3', cells: ['7nFGCS6Hm0nP'], deps: [['1.6', 'ใช้ dup ที่สร้างใน Cell แรกของ 1.6']],
    notes: ['กราฟนี้วาดเฉพาะเมื่อพบ MD5 ที่ข้ามคลาส (if len(pairs)) ถ้าไม่พบจะพิมพ์ข้อความแทน ใน Saved Output พบจึงมีกราฟ'] },
  's1-7': { heading: '1.ุ6 รูปซ้ำเบื้องต้น (MD5) — Cell 3 จาก 3', cells: ['gOCAsZrXnC1p'], deps: [['1.4', 'ใช้ ok.cls_norm']],
    notes: ['แกนนอนเขียนว่า “นับตาม md5” แต่ความยาวแท่งและตัวเลขท้ายแท่ง = คลาสตรงกัน + คลาสขัดกัน ซึ่งนับเป็นคู่ Label เช่น Dataset 1 ↔ 5 แท่งรวม 973 ขณะที่คอลัมน์ “รูปซ้ำ” ในตาราง (MD5 ไม่ซ้ำ) = 939 ให้ใช้ตารางเมื่อพูดถึงจำนวนรูป',
      'กราฟวาดเฉพาะเมื่อพบรูปซ้ำข้ามแหล่ง (summ ไม่ว่าง)'] },

  '2.1': { heading: '2.1 ตรวจ label ผิด/ขาด + ทำชื่อสะกดให้ตรงกัน', cells: ['VmBlpdWpoHyI'], deps: [['s0-5', 'ต้องมี df, savefig, PALETTE, OUT (assert ใน Cell)']],
    notes: ['Cell นี้สร้าง ok ใหม่จาก df จึงล้างคอลัมน์ที่เพิ่มใน 1.3 (aspect/small/odd_aspect)'] },
  '2.2': { heading: '2.2 เทียบคลาสชื่อคล้ายด้วยตา', cells: ['U8NIzOVYowQz'], deps: [['2.1', 'ใช้ ok.cls_norm'], ['s0-2', 'ไฟล์ภาพต้องยังอยู่ใน /content']],
    notes: [RIGHTS] },
  '2.3': { heading: '2.3 ตัดสินใจรวม/ตัดคลาส + ตาราง mapping + กราฟก่อน-หลัง', cells: ['ZAG_hpYEo-am'], deps: [['2.1', 'ใช้ ok.cls_norm และ ok ที่สร้างใหม่']] },
  '2.4': { heading: '2.4 เช็ครูปซ้ำเป๊ะ (MD5) หลังรวมคลาสแล้ว', cells: ['kcwSTpxZg4Jm'], deps: [['2.3', 'ต้องมี ok.grp และ is_dropcls (assert ใน Cell)']],
    notes: ['ใต้ Cell นี้มี Markdown ที่แปะภาพหน้าจอคำอธิบาย “448 = 461 − 13” (ไม่ใช่ Output ของโค้ด) เว็บสรุปเป็นข้อความแทนการนำภาพหน้าจอขึ้น'] },
  '2.5': { heading: '2.5 รูปคล้าย (pHash)', cells: ['Mx0JD1FCkICx'], deps: [['2.3', 'ต้องมี ok.grp, is_dropcls'], ['s0-5', 'ใช้ OUT, PALETTE, savefig'], ['s0-2', 'ไฟล์ภาพต้องยังอยู่ (assert ใน Cell)']],
    notes: ['ส่วนท้าย (ขั้น 11) ถูก Comment ไว้ ไม่ได้รัน จึงไม่มีกราฟ 27/28 ใน Output'] },
  '2.6': { heading: '2.6 สร้างกลุ่ม (group_id)', cells: ['jjWc2Nu0kU60'], deps: [['2.5', 'ต้องมี P, pairs_d, md5s (assert ใน Cell)'], ['2.3', 'ต้องมี ok.grp, is_dropcls']] },
  '2.7': { heading: '2.7 กฎลบ + สรุปผลก่อน-หลัง', cells: ['ouTiVKUplPQX'], deps: [['2.6', 'ต้องมี cluster, cl_cross, md5_cross_kept (assert ใน Cell)']],
    notes: ['ยอดในหัวข้อนี้ (ลบ 1,535 / เหลือ 14,882) เป็นผลก่อนขั้น 2.9 ซึ่งยังตัดสำเนา MD5 ในคลาสเดียวกันอีก 1,467 ไฟล์ จึงไม่ใช่ยอดสุดท้าย 13,415',
      'Markdown ใต้ Cell เขียน “คลาสที่ตัดทิ้ง 175 + 60 = 235” แต่ Output รายคลาสคือ hotspot 96 + flea_allergy 76 + mange 63 = 235 ยอดรวมตรงกัน แต่ไม่พบในโค้ดว่า 175 และ 60 แยกจากอะไร จึงไม่นำการแยกนี้ไปอธิบาย'] },
  '2.9-a': { heading: 'Cell 2.9 ย้ายรูปที่ตัดไป removed/ พร้อม log — ขั้น A', cells: ['NOoAYz0d2yU_'], outputs: { 'NOoAYz0d2yU_': [1] }, deps: [['2.7', 'ต้องมี action, cl_cross, cluster, cluster_n, group6 (assert ใน Cell)'], ['2.5', 'อ่าน phash_cache.csv และใช้ THR']],
    notes: ['ขั้น A–D อยู่ใน Cell เดียวกัน ปุ่มดูโค้ดทั้งหมดจึงแสดงทั้ง Cell', 'บรรทัด Output แรกมีทั้งผลขั้น A และขั้น B เพราะพิมพ์ต่อกันใน stdout เดียว'] },
  '2.9-b': { heading: 'Cell 2.9 — ขั้น B', cells: ['NOoAYz0d2yU_'], outputs: { 'NOoAYz0d2yU_': [1, 2] }, deps: [['2.9-a', 'ขั้น A ต้องรันก่อนใน Cell เดียวกัน']] },
  '2.9-c': { heading: 'Cell 2.9 — ขั้น C', cells: ['NOoAYz0d2yU_'], outputs: { 'NOoAYz0d2yU_': [3, 5, 6] }, deps: [['2.9-b', 'ใช้ action หลังขั้น B']] },
  '2.9-d': { heading: 'Cell 2.9 — ขั้น D', cells: ['NOoAYz0d2yU_'], outputs: { 'NOoAYz0d2yU_': [7, 8] }, deps: [['2.9-c', 'ไฟล์ต้องถูกย้ายแล้วจึงตรวจชุด Keep']] },
  '2.10': { heading: '2.10 ตรวจซ้ำหลัง Clean', cells: ['zrHjzyqW26nu'], deps: [['2.9-d', 'ใช้ ok.action หลังย้ายไฟล์'], ['2.5', 'อ่าน phash_cache.csv และใช้ THR']],
    notes: ['กราฟ 36_remaining_cross_pairs สร้างเฉพาะเมื่อยังพบคู่ข้ามคลาส (if rem) ใน Saved Output พบ 0 คู่ จึงไม่มีกราฟ — ไม่ใช่ Output ขาด',
      'ข้อความใน Cell ยังพูดถึง “bucket >1000 ถูกข้าม” ซึ่งเป็นวิธีรุ่นเก่า ไม่ตรงกับ 2.5 ฉบับปัจจุบันที่เทียบทุกคู่'] },

  '3.1': { heading: '3.1 โหลดชุดที่ Clean แล้ว + ตรวจว่าไฟล์อยู่ครบ', cells: ['qj7S5-JjZoKA'], deps: [['2.9-d', 'ใช้ ok.action หรือ final_manifest.csv'], ['s0-5', 'ถ้าไม่มี savefig จะโหลด setup_colab.py']],
    notes: ['Cell นี้ตั้ง OUT = /content/drive/MyDrive/dog_project ใหม่ ต่างจากพาธ Shortcut ที่โหลด inventory ในส่วนเตรียมข้อมูล', 'before ในขั้นนี้คือ inventory_mapped.csv ทั้งชุด 16,417 แถว ต่างจาก before ที่เป็นตารางกราฟใน 2.3',
      'เลขลำดับการรัน (execution_count) ข้ามจาก 31 ไป 33 แปลว่ามีการรันอีกหนึ่งครั้งที่ไม่ได้อยู่ใน Notebook ที่บันทึก'] },
  '3.2': { heading: '3.2 จำนวนรูปต่อคลาส: ก่อน Clean เทียบหลัง Clean', cells: ['aoRrHGORaL2p'], deps: [['3.1', 'ใช้ final และ before']],
    notes: ['หัวกราฟเขียน “จาก 16,417 รูป” (รวมคลาสที่ตัด) แต่แท่ง “ก่อน Clean” แสดงเฉพาะ 6 คลาสที่เหลือ รวม 16,182',
      'Markdown สองช่องใต้ Cell อธิบายโค้ดป้ายรุ่นก่อน (แสดง % ของชุดอย่างเดียว) แต่โค้ดและภาพที่บันทึกตอนนี้แสดงทั้ง “เหลือ X%” และ “Y% ของชุด” แล้ว',
      '“Y% ของชุด” ในภาพปัดเป็นจำนวนเต็ม รวมกันได้ 101% เพราะการปัดเศษ (ตาราง 3.5 แสดงทศนิยม 1 ตำแหน่งรวม 100%)'] },
  '3.3': { heading: '3.3 ขนาดรูป / โหมดสี หลัง Clean', cells: ['KUAheCalbHlI'], deps: [['3.2', 'ใช้ cls_order'], ['3.1', 'ใช้ final และ before']],
    notes: ['Cell นี้ไม่มีกราฟใน Notebook มีเฉพาะตารางและข้อความ'] },
  '3.4': { heading: '3.4 รูปตัวอย่างต่อคลาสหลัง Clean (ตรวจ label ด้วยตาอีกรอบ)', cells: ['-kphRG8xfkoQ'], deps: [['3.2', 'ใช้ cls_order'], ['3.1', 'ใช้ final และ Image']],
    notes: [RIGHTS] },
  '3.5': { heading: '3.5 สรุปภาพรวมหลัง Clean (บันทึกเป็นตาราง)', cells: ['irGcx0lgf2-I'], deps: [['3.2', 'ใช้ a, b, cls_order']],
    notes: ['ข้อความพิมพ์ว่า “บันทึก … กราฟ 30-33” แต่ในหมวด 3 มีเพียงกราฟ 30_class_before_after และ 33_samples_after_clean ไม่มีกราฟเลข 31/32 ใน Notebook'] },
  '4.1': { heading: '4.1 สร้าง Zip จากรูปที่เหลือ', cells: ['8iCz27jogTUQ'], deps: [['3.1', 'ใช้ final และ Path']],
    notes: ['ใช้ ZIP_STORED เก็บไฟล์ภาพโดยไม่บีบอัดซ้ำ และไม่ Resize ภาพ'] },
  '4.2': { heading: '4.2 ตรวจ Zip ที่สร้าง แล้วค่อยสำรองขึ้น Drive', cells: ['DvCxGlA-gow4'], deps: [['4.1', 'ใช้ ZIP_LOCAL และ safe()'], ['3.1', 'ใช้ final, Image, OUT']],
    notes: ['Cell นี้ไม่มีเลขลำดับการรัน (execution_count ว่าง) แต่มี Output บันทึกอยู่ ไม่สามารถยืนยันได้ว่า Output มาจากโค้ดฉบับปัจจุบัน — แสดงตามที่บันทึกพร้อมหมายเหตุนี้'] },
};
