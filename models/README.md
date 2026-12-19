# ทรงคนอง Valley • โมเดล Three.js r180

ใน models/ รัน `npm ci`, `npm test` และ `npm run build` ตามลำดับ เปิด index.html หลัง build หรือใช้ HTTP server ในเครื่อง เลือกหมวด เปลี่ยนตัวเลือกแต่ละใบ ลากหมุนหรือกดลูกศร ใช้ช่อง clip เพื่อเล่นท่า

ใช้ Three.js 0.180.0 ใน starter และให้ bundler resolve three เป็นสำเนาเดียว (Vite ใช้ resolve.dedupe = ['three']) นำเข้าโมดูลจาก models/ ได้โดยตรง ไม่ต้อง import gallery.js เก็บ core.mjs ไว้ข้างโมดูลเสมอ

ทุกโมดูลมี names, list(), options(id), make(id, options), dispose(group) และฟังก์ชันชื่อเฉพาะหมวดซึ่งเหมือน make ตัวเลือกแรกเป็นค่าเริ่มต้น ระยะเป็นเมตร หัน +Z แกน Y ขึ้น จุดกำเนิดกลางฐานในท่าเริ่มต้น userData.size = {width,depth,height} และ userData.anchors เป็นพิกัด [x,y,z] ใน local space ก่อน animate ใช้ group.localToWorld เมื่อต้องการตำแหน่งในฉาก

เรียก dispose กับกลุ่มที่ได้จาก factory เมื่อเลิกใช้ วัสดุอ้างอิงร่วมกันจนผู้ใช้สุดท้ายคืนหน่วยความจำ หลีกเลี่ยง dispose สำเนา clone แยกต่างหาก

## flowers

<!-- flowers -->

---

## animals

<!-- animals -->

---

## buildings

![Preview](./buildings.png)
level เริ่ม 1 บ้านปู่เพิ่มครัวแล้วเพิ่มห้องนอน จุดเข้า door, จุดส่ง slot, จุดขึ้นเรือ board
```js
import { building, dispose } from '../../models/buildings.mjs'
const model = building('grandpa',{level:3})
scene.add(model)
// เมื่อเลิกใช้ เรียก dispose(model)
```

id | ชื่อ | ตัวเลือก
---|---|---
grandpa | บ้านปู่ | level = 1, 2, 3
coop | เล้าไก่ | level = 1, 2
barn | โรงนา | level = 1, 2
stable | คอกม้า | —
kennel | บ้านหมา | —
greenhouse | เรือนกระจก | —
silo | ไซโล | —
shipping | กล่องส่งของ | —
gate | ประตูน้ำ | —
dock | ท่าเรือ | —
lotus | ศาลาบัว | —
radio | หอวิทยุ | —
grocery | ร้านของชำ | —
clinic | คลินิก | —
library | ห้องสมุด | —
smith | อู่ช่างเหล็ก | —
carpenter | บ้านช่างไม้ | —
ranch | ร้านปศุสัตว์ | —
kitchen | ครัวเรือเร่ | —
market | แผงตลาด | —
stage | เวทีลานกิจกรรม | —
house | บ้านชาวบ้าน | level = 1, 2, 3, 4
temple | ศาลาวัด | —
bell | หอระฆัง | —
hall | เทศบาล | —
mine | ปากเหมือง | —
beach | ร้านริมหาด | —
lab | เรือนทดลองดิน | —
pierhouse | เรือนริมท่า | —
chief | บ้านผู้ใหญ่ | —
florist | เรือนดอกไม้ | —
sound | บ้านช่างเสียง | —
bridge | สะพานเต่าเฒ่า | —

---

## props

<!-- props -->

---

## nature

<!-- nature -->

---

## characters

<!-- characters -->

---
