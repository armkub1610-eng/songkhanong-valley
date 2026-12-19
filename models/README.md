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
marigold | ดาวเรือง | stage = ripe, seedling, young, growing, spent
zinnia | บานชื่น | stage = ripe, seedling, young, growing, spent
sunflower | ทานตะวัน | stage = ripe, seedling, young, growing, spent
butterflypea | อัญชัน | stage = ripe, seedling, young, growing, spent
ixora | เข็มแดง | stage = ripe, seedling, young, growing, spent
radish | หัวไชเท้า | stage = ripe, seedling, young, growing, spent
morningglory | ผักบุ้ง | stage = ripe, seedling, young, growing, regrowth
cucumber | แตงกวา | stage = ripe, seedling, young, growing, regrowth
cabbage | กะหล่ำปลี | stage = ripe, seedling, young, growing, spent
strawberry | สตรอว์เบอร์รี | stage = ripe, seedling, young, growing, regrowth
chili | พริก | stage = ripe, seedling, young, growing, regrowth
tomato | มะเขือเทศ | stage = ripe, seedling, young, growing, regrowth
corn | ข้าวโพด | stage = ripe, seedling, young, growing, regrowth
watermelon | แตงโม | stage = ripe, seedling, young, growing, regrowth
pumpkin | ฟักทอง | stage = ripe, seedling, young, growing, regrowth
eggplant | มะเขือม่วง | stage = ripe, seedling, young, growing, regrowth
lemongrass | ตะไคร้ | stage = ripe, seedling, young, growing, regrowth
carrot | แครอท | stage = ripe, seedling, young, growing, spent
yam | มันเทศ | stage = ripe, seedling, young, growing, regrowth
spinach | ผักโขม | stage = ripe, seedling, young, growing, spent
fodder | หญ้าเลี้ยงสัตว์ | stage = ripe, seedling, young, growing, regrowth
kumquat | ส้มจี๊ด | stage = ripe, seedling, young, growing, regrowth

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

## บัญชีชิ้นงาน

เปิด inventory.html หลัง npm run build เพื่อค้นหา id ชื่อไทยและสถานะจาก [ตารางกลาง](../docs/ASSETS.md) หรือใช้ `import {rows, audit} from "./inventory.mjs"; audit()` ใน Node

![บัญชี](inventory.png)

## harvest
ใช้ `import {harvest} from "../../crops/harvest.mjs"; const item = harvest("apple")` จุดจับ grip ดูรหัสครบใน [ตาราง harvest](../docs/ASSETS.md) หรือเมนูผลผลิตในมือ
![ผลเก็บเกี่ยว](harvest.png)
spent คือซากหลังเก็บพืชครั้งเดียว ส่วน regrowth คือหลังเก็บพืชที่งอกใหม่ได้
id | ชื่อไทย
---|---
 turnip | หัวผักกาด 
 potato | มันฝรั่ง 
 cabbage | กะหล่ำปลี 
 strawberry | สตรอว์เบอร์รี 
 tomato | มะเขือเทศ 
 corn | ข้าวโพด 
 pineapple | สับปะรด 
 pumpkin | ฟักทอง 
 eggplant | มะเขือม่วง 
 yam | มันเทศ 
 grapes | องุ่น 
 apple | แอปเปิล 
 marigold | ดาวเรือง 
 zinnia | บานชื่น 
 sunflower | ทานตะวัน 
 butterflypea | อัญชัน 
 ixora | เข็มแดง 
 radish | หัวไชเท้า 
 morningglory | ผักบุ้ง 
 cucumber | แตงกวา 
 chili | พริก 
 watermelon | แตงโม 
 lemongrass | ตะไคร้ 
 carrot | แครอท 
 spinach | ผักโขม 
 fodder | หญ้าเลี้ยงสัตว์ 
 kumquat | ส้มจี๊ด 

## ปลาเพิ่มเติม
ใช้ `animal("moonfin",{color:0x928aff})` ปลา 6 ตัวท้ายเป็นปลาตำนาน

id | ชื่อ
---|---
 tilapia | ปลานิล 
 carp | ปลาไน 
 catla | ปลากระโห้ 
 climbingperch | ปลาหมอ 
 mullet | ปลากระบอก 
 needlefish | ปลาเข็ม 
 goby | ปลาบู่ 
 eel | ปลาไหล 
 pangasius | ปลาสวาย 
 trevally | ปลากะมง 
 pomfret | ปลาจาระเม็ด 
 snapper | ปลากะพงแดง 
 mackerel | ปลาทู 
 archer | ปลาเสือพ่นน้ำ 
 featherback | ปลากราย 
 loach | ปลาหมู 
 ray | ปลากระเบน 
 betta | ปลากัด 
 moonfin | ครีบจันทร์ 
 sunscale | เกล็ดตะวัน 
 reedking | ราชากอจาก 
 fogcarp | ไนหมอก 
 pearlray | กระเบนมุก 
 thunderbarb | ตะเพียนสายฟ้า 

## ตรวจเงารูปทรง

npm test ฉายสามเหลี่ยมของทุก id ในหมวดลงบนระนาบเดียวกัน กล้อง orthographic ห่าง 8 เมตร เงยจากพื้น 36° หมุน 32° จัดศูนย์กลางตรงกัน คงสเกลจริงเป็นเมตร ไม่ใช้สี ไม่รวมกระจกโปร่งใส ตรวจ IoU ทุกคู่ที่ option เริ่มต้น และเปรียบเทียบพืชภายในแต่ละระยะก่อนเก็บ ขีดจำกัด 0.85 เป็นการตรวจจากมุมเดียว ไม่รับประกันว่าจะแยกรูปออกเมื่อย่อทุกชิ้นให้ขนาดเท่ากัน
