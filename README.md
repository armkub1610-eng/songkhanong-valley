# ทรงคนอง Valley • สวนกลาง

เกมทำสวน 3D ภาษาไทยจาก https://songkhanong-valley.mascot3.chatgpt.site/

เปิด Terminal ที่โฟลเดอร์นี้แล้วรัน

    python3 -m http.server 8000 --bind 127.0.0.1

| ที่อยู่ | เนื้อหา |
|---|---|
| http://127.0.0.1:8000/dist/ | เกมฉบับเผยแพร่ที่เก็บจาก Sites พร้อมเครดิตและใบอนุญาต |
| http://127.0.0.1:8000/readable/ | เกมฉบับแยก JavaScript, CSS และภาพพื้นผิวเพื่ออ่านโค้ด |
| http://127.0.0.1:8000/crops/ | แกลเลอรีโมเดล Three.js 12 ชนิด แยกจากตัวเกม |

ใช้เบราว์เซอร์รองรับ WebGL 2 เกมเก็บเซฟใน IndexedDB ของแต่ละเว็บไซต์ เซฟจากเว็บเดิมจะไม่ติดมากับซอร์สโค้ด

## พัฒนาต่อ

- [คู่มือส่งต่องาน](Handoff.pdf) และ [แผนผังโค้ด](CLAUDE.md)
- [การใช้โมเดลผักผลไม้](crops/README.md)
- [เครดิต](dist/CREDITS.md)

ต้นทาง Sites มีไฟล์เกมที่ผ่านการ build แล้ว ไม่มีโปรเจกต์ TypeScript ก่อน build และไม่มี source map ไฟล์ .openai/hosting.json อ้างถึงเว็บไซต์เดิม
