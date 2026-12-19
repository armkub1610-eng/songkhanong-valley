# ทรงคนอง Valley • โมเดล Three.js r180

ใน models/ รัน `npm ci`, `npm test` และ `npm run build` ตามลำดับ เปิด index.html หลัง build หรือใช้ HTTP server ในเครื่อง เลือกหมวด เปลี่ยนตัวเลือกแต่ละใบ ลากหมุนหรือกดลูกศร ใช้ช่อง clip เพื่อเล่นท่า

ใช้ Three.js 0.180.0 ใน starter และให้ bundler resolve three เป็นสำเนาเดียว (Vite ใช้ resolve.dedupe = ['three']) นำเข้าโมดูลจาก models/ ได้โดยตรง ไม่ต้อง import gallery.js เก็บ core.mjs ไว้ข้างโมดูลเสมอ

ทุกโมดูลมี names, list(), options(id), make(id, options), dispose(group) และฟังก์ชันชื่อเฉพาะหมวดซึ่งเหมือน make ตัวเลือกแรกเป็นค่าเริ่มต้น ระยะเป็นเมตร หัน +Z แกน Y ขึ้น จุดกำเนิดกลางฐานในท่าเริ่มต้น userData.size = {width,depth,height} และ userData.anchors เป็นพิกัด [x,y,z] ใน local space ก่อน animate ใช้ group.localToWorld เมื่อต้องการตำแหน่งในฉาก

เรียก dispose กับกลุ่มที่ได้จาก factory เมื่อเลิกใช้ วัสดุอ้างอิงร่วมกันจนผู้ใช้สุดท้ายคืนหน่วยความจำ หลีกเลี่ยง dispose สำเนา clone แยกต่างหาก

## flowers

![Preview](./flowers.png)
seedling → young → growing → ripe คือ ต้นกล้า โต 1 โต 2 สุก ใช้ regrowth หลังเก็บซ้ำ จุด harvest อยู่ในพิกัดต้น
```js
import { flower, dispose } from '../../models/flowers.mjs'
const model = flower('sunflower', {stage:'ripe'})
scene.add(model)
// เมื่อเลิกใช้ เรียก dispose(model)
```

id | ชื่อ | ตัวเลือก
---|---|---
marigold | ดาวเรือง | stage = ripe, seedling, young, growing
zinnia | บานชื่น | stage = ripe, seedling, young, growing
sunflower | ทานตะวัน | stage = ripe, seedling, young, growing
butterflypea | อัญชัน | stage = ripe, seedling, young, growing
ixora | เข็มแดง | stage = ripe, seedling, young, growing
radish | หัวไชเท้า | stage = ripe, seedling, young, growing
morningglory | ผักบุ้ง | stage = ripe, seedling, young, growing, regrowth
cucumber | แตงกวา | stage = ripe, seedling, young, growing, regrowth
cabbage | กะหล่ำปลี | stage = ripe, seedling, young, growing
strawberry | สตรอว์เบอร์รี | stage = ripe, seedling, young, growing, regrowth
chili | พริก | stage = ripe, seedling, young, growing, regrowth
tomato | มะเขือเทศ | stage = ripe, seedling, young, growing, regrowth
corn | ข้าวโพด | stage = ripe, seedling, young, growing, regrowth
watermelon | แตงโม | stage = ripe, seedling, young, growing, regrowth
pumpkin | ฟักทอง | stage = ripe, seedling, young, growing, regrowth
eggplant | มะเขือม่วง | stage = ripe, seedling, young, growing, regrowth
lemongrass | ตะไคร้ | stage = ripe, seedling, young, growing, regrowth
carrot | แครอท | stage = ripe, seedling, young, growing
yam | มันเทศ | stage = ripe, seedling, young, growing, regrowth
spinach | ผักโขม | stage = ripe, seedling, young, growing
fodder | หญ้าเลี้ยงสัตว์ | stage = ripe, seedling, young, growing, regrowth
kumquat | ส้มจี๊ด | stage = ripe, seedling, young, growing, regrowth

---

## animals

<!-- animals -->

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
