// Part 2: หลังทดลองโมเดลแล้ว กลับมาเพิ่ม Dataset และตรวจซ้ำ (Notebook รอบใหม่)
// จับคู่หัวข้อเว็บ → Cell ด้วย metadata.id · ใช้โดย: npm run import -- --part 2 "<พาธ .ipynb>"
// Notebook นี้มี 3 รอบการทำงานต่อกัน (A, B, C) และ Cell ตรวจ ZIP สุดท้าย (D)

export const notebookFile = 'เพิ่มDermatitis_.ipynb';

// ภาพคู่สุนัข (A4, B4, C4): เจ้าของโครงการยืนยันให้เผยแพร่ทั้งหมด (27 พ.ย. 2026) จึงไม่มี withhold
const RIGHTS = 'เจ้าของโครงการยืนยันสิทธิ์เผยแพร่ภาพคู่จากแหล่งใหม่ทั้งหมด (27 พ.ย. 2026)';
const MISSING = 'Cell นี้เรียกใช้ CLASS_ALIASES, IMAGE_EXTENSIONS, normalize_name, Counter, pd, zipfile และ PurePosixPath ซึ่งไม่มี Cell ใดใน Notebook ฉบับนี้กำหนดไว้ — Cell ที่กำหนดค่าเหล่านี้หายไปจากไฟล์ที่บันทึก';

export const topicCells = {
  // ---------- รอบ A: เพิ่ม Dermatitis จาก images.zip ----------
  a1: { heading: 'เพิ่ม Dermatitis เอาData ใหม่กับเก่ามาเช็คว่ามันซ้ำกันไหม (Cell แรก)', cells: ['Wh9BTQmUayJ2'], deps: [] },
  a2: { heading: '(ไม่มีหัวข้อ) นับคลาสชุดเดิมเทียบชุดใหม่', cells: ['FsgqoKYCciPV'], deps: [['a1', 'ใช้ OLD_ZIP / NEW_ZIP']],
    notes: [MISSING, 'ชุดใหม่ (images.zip) มีคลาส Ringworm 1,003 ภาพ ซึ่งชุดเดิมรวมเข้า fungal_infection ไปแล้วใน Part 1 Cell นี้ไม่ได้รวมให้ จึงแสดงแยกเป็นคลาสของตัวเอง'] },
  a3: { heading: 'เซลล์ 2 — ตรวจภาพซ้ำ / เซลล์ 1 — ติดตั้งเครื่องมือ', cells: ['aHNNFNVZcy8_', '5vENB-qGc0DK'], deps: [['a1', 'ใช้ PROJECT_DIR, OLD_ZIP, NEW_ZIP']],
    notes: ['หัวข้อ Markdown สองช่องเรียงสลับกัน (“เซลล์ 2” อยู่ก่อน “เซลล์ 1”) เว็บเรียงตามตำแหน่งจริงใน Notebook'] },
  a4: { heading: 'เซลล์ 3 — แสดงภาพคู่ที่คล้ายกันให้ตรวจ', cells: ['NNP3JAhsdOJR'], deps: [['a3', 'ใช้ comparison_df']],
    notes: [RIGHTS, 'Cell ตั้ง START = 0, SHOW = 10 จึงแสดงเพียง 10 คู่แรกจาก 32 คู่ที่ “ภาพคล้าย ต้องตรวจ” — อีก 22 คู่ไม่มีใน Output'] },
  a5: { heading: '(ไม่มีหัวข้อ) เพิ่ม 155 ภาพเข้า ZIP ใหม่', cells: ['RMpoYbMgeqdX'], deps: [['a3', 'ใช้ comparison_df ที่มี 155 ภาพ “ยังไม่พบภาพซ้ำตามเกณฑ์”'], ['a1', 'ใช้ OLD_ZIP / NEW_ZIP / PROJECT_DIR']],
    notes: ['Output ตั้งชื่อ ZIP ว่า dog_skin_dataset_plus155_20261124_213348_248405.zip แต่รอบ B ใช้ไฟล์ชื่อ dog_skin_dataset_NewAdd.zip ที่มี 13,570 ภาพเท่ากัน Notebook ไม่ได้บันทึกขั้นเปลี่ยนชื่อ จึงยืนยันไม่ได้ว่าเป็นไฟล์เดียวกัน'] },

  // ---------- รอบ B: ภาพจาก COCO + Folder เกณฑ์ pHash ≤ 6 (รอบทดลอง) ----------
  b1: { heading: '(ไม่มีหัวข้อ) ตั้งพาธ ZIP ปัจจุบันและ ZIP ใหม่ 2 ไฟล์', cells: ['sBL17IcVgmlS'], deps: [] },
  b2: { heading: 'เซลล์ 2 — อ่านคลาสและจำนวนภาพจากทั้งสาม ZIP', cells: ['UDAMKgCNhCtG'], deps: [['b1', 'ใช้ BASE_ZIP, NEW_ZIPS']] },
  b3: { heading: 'เซลล์ 3 — ตรวจภาพซ้ำและคล้าย', cells: ['c-kFFM-ehKZV'], deps: [['b2', 'ใช้ base_inventory, new_inventory, needs']],
    notes: ['ผลของรอบนี้ไม่ได้ถูกนำไปรวม ZIP — รอบ C ตรวจใหม่ด้วยเกณฑ์ pHash ≤ 5 และ dHash ≤ 10 และใช้ตัวเลขของรอบ C ในการเพิ่มภาพ'] },
  b4: { heading: 'เซลล์ 4 — เปิดดูคู่ภาพคล้าย', cells: ['2sGbSaAzhZPv'], deps: [['b3', 'ใช้ result_df']],
    notes: [RIGHTS, 'แสดงเพียง 10 คู่แรก (START = 0, SHOW = 10)'] },
  b5: { heading: '(ไม่มีหัวข้อ) สรุปจำนวนภาพที่จะเพิ่มตามรอบ B', cells: ['G5KdRB2-jhy2'], deps: [['b3', 'ใช้ result_df']],
    notes: ['ตัวเลขนี้ (791 / 892 / 239) เป็นของรอบ B ไม่ใช่จำนวนที่เพิ่มจริง จำนวนที่เพิ่มจริงอยู่ที่ C5'] },

  // ---------- รอบ C: pHash ≤ 5 + dHash ≤ 10 และเพิ่มภาพจริง ----------
  c1: { heading: 'เซลล์ 1 — เชื่อม Drive และตั้งพาธ', cells: ['tm6OBVMfkc9J'], deps: [] },
  c2: { heading: 'เซลล์ 2 — อ่านคลาสและเลือกคลาสที่ยังไม่ถึง 2,000', cells: ['16XnF6GykklL'], deps: [['c1', 'ใช้ BASE_ZIP, NEW_ZIPS, TARGET, REPORT_DIR']] },
  c3: { heading: 'เซลล์ 3 — ตรวจซ้ำด้วย pHash และ dHash (+ Cell แสดงผลซ้ำ)', cells: ['6Z3h0aJIkr7I', 'caaSIa0UpiWD'], deps: [['c2', 'ใช้ base_inventory, eligible_inventory, needs, base_counts'], ['c1', 'ใช้ PHASH_THRESHOLD, DHASH_THRESHOLD']],
    notes: ['Cell ที่สองเป็น Cell แสดงผลซ้ำจากตัวแปรเดิม ไม่ได้ตรวจภาพใหม่ ตารางจึงเหมือน Cell แรก'] },
  c4: { heading: 'เซลล์ 4 — ดูคู่ภาพที่ถูกตัดเป็นภาพคล้าย', cells: ['nTZl0Yjwkwo7'], deps: [['c3', 'ใช้ similar_df']],
    notes: [RIGHTS, 'แสดงเพียง 10 คู่แรกจาก 386 คู่ที่ผ่านทั้งสองเกณฑ์ (START = 0, SHOW = 10)'] },
  c5: { heading: '(ไม่มีหัวข้อ) รวม ZIP เพิ่ม 2,017 ภาพ', cells: ['sW0eURACp_04'], deps: [['c3', 'ใช้ result_df'], ['c1', 'ใช้ BASE_ZIP']] },

  // ---------- D: ตรวจ ZIP สุดท้าย ----------
  d1: { heading: '(ไม่มีหัวข้อ) นับจำนวนภาพต่อคลาสใน ZIP สุดท้าย', cells: ['VSgqxxQDqvgy'], deps: [['c5', 'ZIP ที่รวมภาพแล้ว']],
    notes: ['Cell ตรวจไฟล์ชื่อ dog_skin_dataset_NewAdd5:23AM.zip ซึ่งต่างจากชื่อที่ C5 สร้าง (dog_skin_dataset_NewAdd_plus2017_20261124_222323_19101b.zip) จำนวนรายคลาสตรงกับ “รวมถ้าผ่านทั้งหมด” ของ C3 ทุกคลาส แต่ Notebook ไม่ได้บันทึกการเปลี่ยนชื่อไฟล์'] },
};
