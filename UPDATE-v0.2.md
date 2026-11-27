# อัปเดตเว็บเป็น 0.2

เพิ่มบทละเอียด 2.5 pHash, 2.6 สร้างกลุ่ม และ 2.9 A–D พร้อมกราฟ/ผลที่บันทึกใน Notebook โค้ดแยกช่วง และคำถามซ้อมตอบ คงหน้า 2.3 เดิม

## นำไปใช้กับ Repository เดิม

1. ดาวน์โหลดและแตก `doo-pet-colab-guide-v0.2.zip`
2. คัดลอกไฟล์และโฟลเดอร์ข้างในไปทับ `C:\โค้ดปี 4\doo-pet-colab-guide` หากคุณแก้โค้ดเองหลังรุ่นแรก ให้เก็บงานหรือเทียบ Diff ก่อนทับ
3. ไม่ต้องลบโฟลเดอร์ `.git` ไม่ต้อง `git init` หรือเพิ่ม Remote ใหม่ แพ็กเกจนี้ไม่มี `.git` และไม่มี Dataset/weights/Secret
4. เปิด Terminal ที่โฟลเดอร์ Repository แล้วรัน:

```powershell
cd "C:\โค้ดปี 4\doo-pet-colab-guide"
npm run build
npm test
git status --short
git add .
git commit -m "Add detailed pHash clustering and cleaning chapters"
git push
```

Push สำเร็จแล้ว Workflow เดิมจะอัปเดต GitHub Pages โดยอัตโนมัติ เมื่อ Deploy เขียวแล้วเปิด:

- https://iizensx.github.io/doo-pet-colab-guide/#/step/2.5
- https://iizensx.github.io/doo-pet-colab-guide/#/step/2.6
- https://iizensx.github.io/doo-pet-colab-guide/#/step/2.9-a

หากยังเห็นรุ่นเก่า ให้ Refresh แบบ Ctrl+F5 หลัง Deploy ผ่านแล้ว

## ผลตรวจแพ็กเกจ

Build ผ่าน 33 หัวข้อ/7 หน้าละเอียด และ Node tests ผ่าน 8 รายการ JavaScript syntax ผ่าน โค้ด Python ต้นฉบับ parse ผ่าน (ไม่นับ !pip ซึ่งเป็นคำสั่งเฉพาะ Colab) ไม่ได้รัน Dataset/ย้ายไฟล์จริง และยังไม่มี Browser QA

นำขึ้นผ่านการเชื่อมต่อ GitHub ในรอบนี้ไม่สำเร็จ: API ปฏิเสธด้วย 403 `Resource not accessible by integration` ดังนั้นแพ็กเกจนี้ยังไม่เปลี่ยนเว็บออนไลน์จนกว่าจะ Push จากเครื่องผู้ใช้สำเร็จ
