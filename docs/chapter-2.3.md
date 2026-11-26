# 2.3 ตัดสินใจรวม/ตัดคลาส

## ทำอะไรและทำไม

กำหนด Label เป้าหมายจากชื่อที่มาจากหลายแหล่ง เป็นขั้นตัดสินใจ Keep/Merge/Drop หลังปรับสะกดและดูภาพตัวอย่างแล้ว ยังไม่ใช่การลบไฟล์จริง

## Input และ Output

รับ ok ที่มี cls_norm, path, md5, w, h, ds, src, cls และ orig_split; ใช้ OUT, PALETTE และ savefig

สร้าง cls_final, map_action, grp, is_dropcls; บันทึก class_mapping.csv, inventory_mapped.csv และกราฟ 24_class_mapping_before_after

## ผลที่บันทึกใน Notebook

12 ชื่อหลังปรับสะกด รวม 16,417 ไฟล์ → 6 คลาสเป้าหมาย รวม 16,182 ไฟล์ โดยกำหนดตัด hotspot 96, flea allergy 76, mange 63 รวม 235 ไฟล์ ตัวเลขนี้ยังนับภาพซ้ำอยู่ ไม่ใช่ยอดสุดท้าย 13,415 หลัง Clean

![กราฟจริงก่อนและหลัง Mapping](../assets/class-mapping.png)

## วิธีอ่านกราฟ

แกนตั้งคือคลาส แกนนอนคือจำนวนไฟล์ สีคือแหล่ง Dataset 1–5 ฝั่งซ้ายชื่อเดิมพร้อมปลายทางของชื่อที่ Merge และทำชื่อ Drop เป็นสีแดง ฝั่งขวาเป็นยอดกลุ่มเป้าหมายที่เก็บ

fungal_infection = 2,968 + 2,362 = 5,330; hypersensitivity = 601 + 1,308 + 89 = 1,998 การ Merge ไม่เพิ่ม/ลดไฟล์ แต่ Drop ทำให้ยอดลดลง

## เหตุผลและข้อจำกัด

CLASS_MAP เก็บ healthy, bacterial_dermatosis, fungal_infection, hypersensitivity, demodicosis และ dermatitis โครงการจัด ringworm เข้า fungal_infection และชื่อ hypersensitivity สองชื่อเข้า hypersensitivity โดยคง dermatitis แยก

การสังเกตภาพไม่ยืนยันโรค และความคล้ายหรือภาพซ้ำข้ามคลาสไม่ได้พิสูจน์ว่าควรรวมคลาส เหตุผลเหล่านี้เป็นการจัดหมวดตามโครงการ ต้องแนบเอกสารนิยามที่ใช้จริงเพิ่มเติมก่อนอ้างว่าได้ตรวจหลักฐานครบแล้ว

การตัดคลาสเล็กเป็นขอบเขตการประเมินที่เลือก ไม่ใช่ข้อจำกัดทางคณิตศาสตร์ว่าแบ่งชุดไม่ได้ Augmentation ไม่ได้เพิ่มเคสอิสระสำหรับประเมิน

## โค้ด

[โค้ด Cell 2.3 ต้นฉบับ](../assets/mapping-code.py) แสดงในเว็บเป็น 7 ช่วงตาม Comment: Mapping, ตาราง, ติดป้าย, เตรียมข้อมูลกราฟ, วาดกราฟ, ป้ายคลาส และบันทึกกราฟ

before/after ใน Cell นี้เป็น Pivot Table ไม่ใช่ before ที่อ่านจาก inventory_mapped.csv ในขั้น 3.1
