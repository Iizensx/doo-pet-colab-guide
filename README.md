# Doo-Pet Colab Guide

เว็บคู่มือภาษาไทยสำหรับอธิบายการรวม Dataset, EDA, จัดคลาส และ Clean ข้อมูลภาพผิวหนังสุนัขจาก Notebook ของโครงการ

## สิ่งที่มีในรุ่นแรก

- Timeline และสารบัญทุกขั้นตาม Notebook พร้อมค้นหาและอ่านก่อนหน้า/ถัดไป
- หน้า 2.3 แบบละเอียด: กราฟต้นฉบับ ตาราง Mapping กรองได้ โค้ด 7 ช่วง และคำถามซ้อมตอบ
- หน้าขั้นอื่นเป็นสรุปเครื่องมือ หน้าที่ และผลส่งต่อ ยังไม่ได้แนบกราฟ/โค้ดเต็มทุกหน้า
- รองรับมือถือ การใช้งานคีย์บอร์ด และบันทึกหัวข้ออ่านแล้วใน Browser

## เปิดบนเครื่อง

ต้องมี Node.js 20 ขึ้นไป ไม่มี Dependency ที่ต้องติดตั้ง

```sh
npm run build
npm test
npm run dev
```

เปิด http://127.0.0.1:4173 และหน้า 2.3 ที่ http://127.0.0.1:4173/#/step/2.3

## เผยแพร่บน GitHub Pages

มี Workflow สร้าง ทดสอบ และ Deploy จาก main เมื่อ Repository เปิดใช้ Pages แบบ GitHub Actions แล้ว หากยังไม่เปิด ให้ไป Settings → Pages → Build and deployment → Source: GitHub Actions แล้วรัน Workflow “Deploy guide” อีกครั้ง

URL ที่คาดว่าจะใช้หลัง Deploy สำเร็จ: https://iizensx.github.io/doo-pet-colab-guide/ ไม่ควรถือว่าออนไลน์แล้วจนกว่า Workflow จะผ่าน

## เอกสาร

- [โครงเนื้อหา](docs/content-outline.md)
- [โครงเว็บ](docs/website-spec.md)
- [บทต้นแบบ 2.3](docs/chapter-2.3.md)

## ที่มาและสถานะผล

อ้างอิง `อันจรืง_อ่านใช้_Dataset_DOG_image_2.ipynb` ฉบับที่ตรวจวันที่ 27 พฤศจิกายน 2026 กราฟถอดจาก Output จริง ไม่ได้วาดใหม่ โค้ดอ่านประกอบเท่านั้น ไม่รัน Dataset ผ่านเว็บ

ตัวเลขเป็น Saved Output ไม่ใช่ผลรันใหม่ เหตุผล Mapping เป็นการตัดสินใจของโครงการ ยังต้องเติมแหล่งนิยามที่ใช้จริงก่อนกล่าวว่าตรวจหลักฐานทางการแพทย์ครบ คู่มือนี้ไม่ใช่คำแนะนำวินิจฉัยโรค

Repository นี้ไม่เก็บ Dataset ZIP, Notebook เต็ม, weights หรือ Secret
