# ทรงคนอง Valley • โมเดล Three.js r180

ใน models/ รัน `npm ci`, `npm test` และ `npm run build` ตามลำดับ เปิด index.html หลัง build หรือใช้ HTTP server ในเครื่อง เลือกหมวด เปลี่ยนตัวเลือกแต่ละใบ ลากหมุนหรือกดลูกศร ใช้ช่อง clip เพื่อเล่นท่า

ใช้ Three.js 0.180.0 ใน starter และให้ bundler resolve three เป็นสำเนาเดียว (Vite ใช้ resolve.dedupe = ['three']) นำเข้าโมดูลจาก models/ ได้โดยตรง ไม่ต้อง import gallery.js เก็บ core.mjs ไว้ข้างโมดูลเสมอ

ทุกโมดูลมี names, list(), options(id), make(id, options), dispose(group) และฟังก์ชันชื่อเฉพาะหมวดซึ่งเหมือน make ตัวเลือกแรกเป็นค่าเริ่มต้น ระยะเป็นเมตร หัน +Z แกน Y ขึ้น จุดกำเนิดกลางฐานในท่าเริ่มต้น userData.size = {width,depth,height} และ userData.anchors เป็นพิกัด [x,y,z] ใน local space ก่อน animate ใช้ group.localToWorld เมื่อต้องการตำแหน่งในฉาก

เรียก dispose กับกลุ่มที่ได้จาก factory เมื่อเลิกใช้ วัสดุอ้างอิงร่วมกันจนผู้ใช้สุดท้ายคืนหน่วยความจำ หลีกเลี่ยง dispose สำเนา clone แยกต่างหาก

## flowers

<!-- flowers -->

---

## animals

![Preview](./animals.png)
ปรับ color ได้ทุกตัว ท่า idle, walk, eat, sleep มีข้อต่อ head และขา หาง ครีบหรือแขนตามชนิด
```js
import { animal, dispose, animate } from '../../models/animals.mjs'
const model = animal('sheep',{stage:'shorn'})
scene.add(model)
// ในลูปแต่ละเฟรม ใช้เวลาเป็นวินาที
animate(model, 'walk', elapsedSeconds)
// เมื่อเลิกใช้ เรียก dispose(model)
```

id | ชื่อ | ตัวเลือก
---|---|---
hen | ไก่ | —
chick | ลูกเจี๊ยบ | —
cow | วัว | —
calf | ลูกวัว | —
sheep | แกะ | stage = wool, shorn
lamb | ลูกแกะ | —
horse | ลมใต้ | —
foal | ลูกม้า | —
dog | ข้าวตัง | —
barb | ปลาตะเพียน | —
seabass | ปลากะพง | —
snakehead | ปลาช่อน | —
koi | ปลาคาร์ป | —
catfish | ปลาดุก | —
gourami | ปลากระดี่ | —
rain | หยดฝน | —
leaf | ใบอ่อน | —
stem | สายบัว | —
pod | ฝักบัว | —
pollen | เกสร | —
mist | หมอกเช้า | —
root | รากแก้ว | —
turtle | เต่าเฒ่า | —

---

## buildings

<!-- buildings -->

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
