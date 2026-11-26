# นำเว็บขึ้น Repository

สถานะรอบสร้างแรก: โค้ดและ Build พร้อมแล้ว แต่การสร้าง README ผ่าน GitHub ที่เชื่อมอยู่ถูกปฏิเสธด้วย 403 `Resource not accessible by integration` จึงยังไม่มี Commit หรือไฟล์บน Repo จากงานนี้

## ทางเลือก 1 — ให้ผู้ช่วยนำขึ้นต่อ

ตรวจการเชื่อมต่อ GitHub ใน ChatGPT และการติดตั้ง GitHub App ว่าอนุญาตเข้าถึง Iizensx/doo-pet-colab-guide พร้อมสิทธิ์ Contents สำหรับเขียน จากนั้นแจ้งให้ลองนำขึ้นอีกครั้ง ไม่ต้องส่ง Token หรือรหัสผ่านในแชต

## ทางเลือก 2 — นำขึ้นจาก VS Code

แตกแพ็กเกจ เปิดโฟลเดอร์ที่มี package.json ใน VS Code ตรวจว่า Terminal อยู่ในโฟลเดอร์นี้ แล้วใช้คำสั่งต่อไปนี้สำหรับ Repo ที่ยังว่าง:

```sh
git init -b main
git remote add origin https://github.com/Iizensx/doo-pet-colab-guide.git
git add .
git commit -m "Build Doo-Pet Colab guide prototype"
git push -u origin main
```

หากมี Git Repository หรือ origin เดิมอยู่แล้ว ให้ตรวจ `git status` และ `git remote -v` ก่อน ไม่รันเพิ่มซ้ำหรือ Force Push

## เปิด GitHub Pages

เมื่อโค้ดขึ้นแล้ว ไป Settings → Pages → Source: GitHub Actions จากนั้น Actions → Deploy guide → Run workflow หาก Build/Test/Deploy ผ่านจึงถือว่าเว็บออนไลน์ ดู URL ในงาน Deploy ไม่ถือว่า URL ที่คาดไว้เผยแพร่สำเร็จแล้ว

## เปิดดูบนเครื่องก่อน

```sh
npm run build
npm test
npm run dev
```

เปิด http://127.0.0.1:4173 และ http://127.0.0.1:4173/#/step/2.3

## การตรวจในสภาพแวดล้อมที่สร้าง

- Build สำเร็จ 7 หมวด 33 หัวข้อ
- Node tests ผ่าน 4 รายการ: ID/สารบัญ, ยอด Mapping, โค้ดต้นฉบับ 7 ช่วง, PNG ตรงกับ Build
- JavaScript และ Python ตัวอย่างผ่านการตรวจ Syntax
- เปิด Server ได้ แต่การเข้าผ่าน HTTP ภายในถูกปฏิเสธ EACCES และไม่มีเครื่องมือ Browser จึงยังไม่ได้ยืนยัน Visual/Browser QA
- ไม่ได้รัน Notebook/Dataset ใหม่หรือแก้น้ำหนักโมเดล
