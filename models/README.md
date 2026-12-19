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

![Preview](./props.png)
เลือก level ของเครื่องมือหรือ grade ของผลผลิตสัตว์ ตำแหน่งจับอยู่ใน userData.anchors.grip สำหรับเครื่องมือหลัก
```js
import { prop, dispose } from '../../models/props.mjs'
const model = prop('hoe',{level:3})
scene.add(model)
// เมื่อเลิกใช้ เรียก dispose(model)
```

id | ชื่อ | ตัวเลือก
---|---|---
hoe | จอบ | level = 1, 2, 3, 4, 5, cursed, 6
can | บัวรดน้ำ | level = 1, 2, 3, 4, 5, cursed, 6
sickle | เคียว | level = 1, 2, 3, 4, 5, cursed, 6
axe | ขวาน | level = 1, 2, 3, 4, 5, cursed, 6
hammer | ค้อน | level = 1, 2, 3, 4, 5, cursed, 6
rod | เบ็ด | level = 1, 2, 3
brush | แปรง | —
pail | ถังรีดนม | —
shears | กรรไกร | —
basket | ตะกร้า | —
bag | กระเป๋า | level = 1, 2, 3
bell | กระดิ่ง | —
medicine | ยาสัตว์ | —
tonic | ยาบำรุงแม่พันธุ์ | —
ball | ลูกบอล | —
flute | ขลุ่ย | —
key | กุญแจคู่ | —
feed | อาหารไก่ | —
hay | หญ้าแห้ง | —
pellets | อาหารปลา | —
disc | จานร่อน | —
saddle | กระเป๋าอาน | —
seedmarigold | ซองดาวเรือง | —
seedzinnia | ซองบานชื่น | —
seedsunflower | ซองทานตะวัน | —
seedbutterflypea | ซองอัญชัน | —
seedixora | ซองเข็มแดง | —
seedradish | ซองหัวไชเท้า | —
seedmorningglory | ซองผักบุ้ง | —
seedcucumber | ซองแตงกวา | —
seedcabbage | ซองกะหล่ำปลี | —
seedstrawberry | ซองสตรอว์เบอร์รี | —
seedchili | ซองพริก | —
seedtomato | ซองมะเขือเทศ | —
seedcorn | ซองข้าวโพด | —
seedwatermelon | ซองแตงโม | —
seedpumpkin | ซองฟักทอง | —
seedeggplant | ซองมะเขือม่วง | —
seedlemongrass | ซองตะไคร้ | —
seedcarrot | ซองแครอท | —
seedyam | ซองมันเทศ | —
seedspinach | ซองผักโขม | —
seedfodder | ซองหญ้าเลี้ยงสัตว์ | —
seedkumquat | ซองส้มจี๊ด | —
egg | ไข่ | grade = normal, good, excellent, gold
milk | นม | grade = normal, good, excellent, gold
wool | ขนแกะ | grade = normal, good, excellent, gold
mayo | มายองเนส | grade = normal, good, excellent, gold
cheese | ชีส | grade = normal, good, excellent, gold
yarn | ไหมพรม | grade = normal, good, excellent, gold
scrap | แร่ขยะ | —
copper | ทองแดง | —
silver | เงิน | —
gold | ทอง | —
canalstar | ดาวคลอง | —
flake | เกล็ดน้ำ | —
shimmer | ประกายคลอง | —
gift | ของขวัญ | —
necklace | สร้อย | —
bracelet | กำไล | —
ring | แหวน | —
earring | ต่างหู | —
goldseed | เมล็ดคูนทอง | —
indigoseed | เมล็ดคราม | —
wrapping | กระดาษห่อ | —
flour | แป้ง | —
oil | น้ำมัน | —
paste | เครื่องแกง | —
wood | ไม้ | —
coin | เหรียญแข่งเรือ | —
boot | รองเท้าเก่า | —
tin | กระป๋อง | —
bottle | ขวดจดหมาย | —
letter | จดหมาย | —
invite | คำเชิญ | —
notice | ใบแจ้งจากร้าน | —
cure | ยาฟื้นพลัง | —
boost | ยาฟื้นพลังพิเศษ | —
relief | ยาลดล้า | —
refresh | ยาลดล้าพิเศษ | —
journal | สมุดแดง | —
photo | รูปถ่าย | —
tape | เทป | —
garland | มาลัย | —
paddle | ไม้พาย | —
gem | อัญมณี | —
burnt | อาหารพัง | —
knife | มีด | —
pan | กระทะ | —
pot | หม้อ | —
oven | เตาอบ | —
blender | เครื่องปั่น | —
roller | ไม้นวด | —
seasoning | เครื่องปรุงรส | —
omelet | ไข่เจียวพริกสวน | —
gratin | มะเขืออบชีส | —
steamed | ปลานึ่งตะไคร้ | —
warmmilk | นมสดอุ่น | —
springegg | ไข่ต้มบ่อน้ำอุ่น | —
soup | แกงจืดหัวไชเท้า | —
curry | แกงฟักทอง | —
salad | สลัดสวน | —
stirfry | ผักบุ้งไฟแดง | —
pickles | แตงกวาดอง | —
toast | ขนมปังชีส | —
cake | เค้กสตรอว์เบอร์รี | —
jam | แยมสตรอว์เบอร์รี | —
juice | น้ำส้มจี๊ด | —
tea | ชาอัญชัน | —
lemonade | น้ำผึ้งมะนาว | —
smoothie | แตงโมปั่น | —
pudding | พุดดิ้งนม | —
tart | ทาร์ตข้าวโพด | —
pie | พายฟักทอง | —
pancake | แพนเค้กน้ำผึ้ง | —
noodles | บะหมี่ผักโขม | —
pasta | พาสต้ามะเขือเทศ | —
roast | มันเผา | —
rice | ข้าวผัดไข่ | —
porridge | ข้าวต้มปลา | —
grill | ปลาย่าง | —
chili | น้ำพริกปลา | —
fritter | ข้าวโพดทอด | —
chips | มันทอด | —
stew | สตูเห็ด | —
skewer | ผักเสียบไม้ | —
dumpling | เกี๊ยวเห็ด | —
hotpot | แกงหม้อรวม | —
wrap | กะหล่ำปลีห่อไข่ | —
muffin | มัฟฟินแครอท | —
biscuit | คุกกี้ดอกไม้ | —
buns | ซาลาเปาเห็ด | —
nipa | ขนมจาก | —
icecream | ไอศกรีมนม | —
fence | รั้ว | —
stump | ตอไม้ | —
branch | กิ่งไม้ | —
stone | หินเล็ก | —
boulder | หินใหญ่ | —
weed | วัชพืช | —
boat | เรือพาย | —
bench | ม้านั่ง | —
lamp | โคมไฟ | —
sign | ป้าย | —
mailbox | ตู้จดหมาย | —
bed | เตียง | —
doublebed | เตียงคู่ | —
fridge | ตู้เย็น | —
stove | เตา | —
radio | วิทยุ | —
chest | หีบ | —
cupboard | ตู้เก็บของ | —
table | โต๊ะ | —
chair | เก้าอี้ | —
bookshelf | ชั้นหนังสือ | —
calendar | ปฏิทิน | —
fireplace | เตาผิง | —
phone | โทรศัพท์ | —
incubator | ตู้ฟัก | —
churn | เครื่องมายองเนส | —
press | เครื่องชีส | —
spinner | เครื่องปั่นไหม | —
counter | เคาน์เตอร์ | —
trough | รางอาหาร | —
ladder | บันได | —
pit | จุดตก | —
flag | ธง | —
lantern | โคมดาว | —
banner | ธงราว | —
drum | กลอง | —
trophy | ถ้วยรางวัล | —
buoy | ทุ่น | —

---

## nature

![Preview](./nature.png)
เลือก level สำหรับคูน stage สำหรับหญ้า และ season สำหรับไม้ตามฤดู
```js
import { nature, dispose } from '../../models/nature.mjs'
const model = nature('cassia',{level:4})
scene.add(model)
// เมื่อเลิกใช้ เรียก dispose(model)
```

id | ชื่อ | ตัวเลือก
---|---|---
cassia | คูน | level = 1, 2, 3, 4, 5
nipa | ต้นจาก | season = spring, summer, autumn, winter
mango | มะม่วง | season = spring, summer, autumn, winter
tamarind | มะขาม | season = spring, summer, autumn, winter
coconut | มะพร้าว | season = spring, summer, autumn, winter
banyan | ไทร | season = spring, summer, autumn, winter
bush | พุ่มไม้ | season = spring, summer, autumn, winter
grass | หญ้าเลี้ยงสัตว์ | stage = 1, 2, 3
lotus | กอบัว | season = spring, summer, autumn, winter
rock | หิน | season = spring, summer, autumn, winter
shoot | หน่อไม้ | —
mushroom | เห็ด | —
berries | ผลไม้ป่า | —
redherb | สมุนไพรแดง | —
blueherb | สมุนไพรฟ้า | —
greenherb | สมุนไพรเขียว | —
honey | น้ำผึ้ง | —
nipafruit | ลูกจาก | —

---

## characters

![Preview](./characters.png)
ข้อมูลร่วม appearance.mjs ปรับสี hair skin color และ style 0–6 รองรับ idle walk run hoe can sickle axe hammer hold sit sleep wave tired fall ใช้ anchors.hand หรือ armR
```js
import { character, dispose, animate } from '../../models/characters.mjs'
const model = character('maprang',{season:'wedding'})
scene.add(model)
// ในลูปแต่ละเฟรม ใช้เวลาเป็นวินาที
animate(model, 'walk', elapsedSeconds)
// เมื่อเลิกใช้ เรียก dispose(model)
```

id | ชื่อ | ตัวเลือก
---|---|---
natee | นที | accessory = cap, none, hat, glasses, flower, headphones, bow, band / style = 0, 1, 2, 3, 4, 5, 6 / season = spring, summer, autumn, winter, wedding
maprang | มะปราง | accessory = none, hat, glasses, flower, cap, headphones, bow, band / style = 1, 0, 2, 3, 4, 5, 6 / season = spring, summer, autumn, winter, wedding
saeng | แสง | accessory = none, hat, glasses, flower, cap, headphones, bow, band / style = 2, 0, 1, 3, 4, 5, 6
or | อ้อ | accessory = none, hat, glasses, flower, cap, headphones, bow, band / style = 3, 0, 1, 2, 4, 5, 6
bua | บัวผัน | accessory = none, hat, glasses, flower, cap, headphones, bow, band / style = 4, 0, 1, 2, 3, 5, 6
phanadet | เดช | accessory = none, hat, glasses, flower, cap, headphones, bow, band / style = 5, 0, 1, 2, 3, 4, 6
pen | เพ็ญ | accessory = none, hat, glasses, flower, cap, headphones, bow, band / style = 6, 0, 1, 2, 3, 4, 5
son | สน | accessory = hat, none, glasses, flower, cap, headphones, bow, band / style = 0, 1, 2, 3, 4, 5, 6
kheng | ลุงเข่ง | accessory = hat, none, glasses, flower, cap, headphones, bow, band / style = 1, 0, 2, 3, 4, 5, 6
waree | วารี | accessory = hat, none, glasses, flower, cap, headphones, bow, band / style = 2, 0, 1, 3, 4, 5, 6
ploy | พลอย | accessory = hat, none, glasses, flower, cap, headphones, bow, band / style = 3, 0, 1, 2, 4, 5, 6 / season = spring, summer, autumn, winter, wedding
phop | ภพ | accessory = hat, none, glasses, flower, cap, headphones, bow, band / style = 4, 0, 1, 2, 3, 5, 6
lamiet | ป้าละเมียด | accessory = hat, none, glasses, flower, cap, headphones, bow, band / style = 5, 0, 1, 2, 3, 4, 6
phrae | แพร | accessory = hat, none, glasses, flower, cap, headphones, bow, band / style = 6, 0, 1, 2, 3, 4, 5
chit | ชิด | accessory = glasses, none, hat, flower, cap, headphones, bow, band / style = 0, 1, 2, 3, 4, 5, 6
chan | พี่จันทร์ | accessory = glasses, none, hat, flower, cap, headphones, bow, band / style = 1, 0, 2, 3, 4, 5, 6
nueng | หนึ่ง | accessory = glasses, none, hat, flower, cap, headphones, bow, band / style = 2, 0, 1, 3, 4, 5, 6
dao | ดาว | accessory = glasses, none, hat, flower, cap, headphones, bow, band / style = 3, 0, 1, 2, 4, 5, 6
niam | ยายเนียม | accessory = glasses, none, hat, flower, cap, headphones, bow, band / style = 4, 0, 1, 2, 3, 5, 6
kuea | เกื้อ | accessory = glasses, none, hat, flower, cap, headphones, bow, band / style = 5, 0, 1, 2, 3, 4, 6
kaem | แก้ม | accessory = glasses, none, hat, flower, cap, headphones, bow, band / style = 6, 0, 1, 2, 3, 4, 5
tong | ช่างโต้ง | accessory = hat, none, glasses, flower, cap, headphones, bow, band / style = 0, 1, 2, 3, 4, 5, 6
som | ส้ม | accessory = flower, none, hat, glasses, cap, headphones, bow, band / style = 1, 0, 2, 3, 4, 5, 6
ladda | ลัดดา | accessory = flower, none, hat, glasses, cap, headphones, bow, band / style = 2, 0, 1, 3, 4, 5, 6
sombat | ผู้ใหญ่สมบัติ | accessory = flower, none, hat, glasses, cap, headphones, bow, band / style = 3, 0, 1, 2, 4, 5, 6
jet | เจตน์ | accessory = flower, none, hat, glasses, cap, headphones, bow, band / style = 4, 0, 1, 2, 3, 5, 6 / season = spring, summer, autumn, winter, wedding
busaba | บุษบา | accessory = flower, none, hat, glasses, cap, headphones, bow, band / style = 5, 0, 1, 2, 3, 4, 6 / season = spring, summer, autumn, winter, wedding
nuan | นวล | accessory = flower, none, hat, glasses, cap, headphones, bow, band / style = 6, 0, 1, 2, 3, 4, 5
waew | ครูแววดาว | accessory = cap, none, hat, glasses, flower, headphones, bow, band / style = 0, 1, 2, 3, 4, 5, 6
piak | เปี๊ยก | accessory = cap, none, hat, glasses, flower, headphones, bow, band / style = 1, 0, 2, 3, 4, 5, 6
mai | ไหม | accessory = cap, none, hat, glasses, flower, headphones, bow, band / style = 2, 0, 1, 3, 4, 5, 6
tham | หมอธาม | accessory = glasses, none, hat, flower, cap, headphones, bow, band / style = 3, 0, 1, 2, 4, 5, 6 / season = spring, summer, autumn, winter, wedding
ing | อิง | accessory = band, none, hat, glasses, flower, cap, headphones, bow / style = 4, 0, 1, 2, 3, 5, 6 / season = spring, summer, autumn, winter, wedding
khun | ขุน | accessory = cap, none, hat, glasses, flower, headphones, bow, band / style = 5, 0, 1, 2, 3, 4, 6
pim | พิม | accessory = cap, none, hat, glasses, flower, headphones, bow, band / style = 6, 0, 1, 2, 3, 4, 5
chai | ชัย | accessory = headphones, none, hat, glasses, flower, cap, bow, band / style = 0, 1, 2, 3, 4, 5, 6
phakin | ภาคิน | accessory = headphones, none, hat, glasses, flower, cap, bow, band / style = 1, 0, 2, 3, 4, 5, 6 / season = spring, summer, autumn, winter, wedding
june | จูน | accessory = headphones, none, hat, glasses, flower, cap, bow, band / style = 2, 0, 1, 3, 4, 5, 6 / season = spring, summer, autumn, winter, wedding
boon | บูรณ์ | accessory = headphones, none, hat, glasses, flower, cap, bow, band / style = 3, 0, 1, 2, 4, 5, 6
it | อิฐ | accessory = headphones, none, hat, glasses, flower, cap, bow, band / style = 4, 0, 1, 2, 3, 5, 6 / season = spring, summer, autumn, winter, wedding
pan | ป่าน | accessory = headphones, none, hat, glasses, flower, cap, bow, band / style = 5, 0, 1, 2, 3, 4, 6
arunee | อรุณี | accessory = headphones, none, hat, glasses, flower, cap, bow, band / style = 6, 0, 1, 2, 3, 4, 5
rung | รุ้ง | accessory = bow, none, hat, glasses, flower, cap, headphones, band / style = 0, 1, 2, 3, 4, 5, 6
hin | หิน | accessory = bow, none, hat, glasses, flower, cap, headphones, band / style = 1, 0, 2, 3, 4, 5, 6
kan | กานต์ | accessory = bow, none, hat, glasses, flower, cap, headphones, band / style = 2, 0, 1, 3, 4, 5, 6
yaibua | ยายบัว | accessory = bow, none, hat, glasses, flower, cap, headphones, band / style = 3, 0, 1, 2, 4, 5, 6
king | กิ่ง | accessory = bow, none, hat, glasses, flower, cap, headphones, band / style = 4, 0, 1, 2, 3, 5, 6
yodfon | หยดฝน | accessory = bow, none, hat, glasses, flower, cap, headphones, band / style = 5, 0, 1, 2, 3, 4, 6
sampao | เฮียสำเภา | accessory = bow, none, hat, glasses, flower, cap, headphones, band / style = 6, 0, 1, 2, 3, 4, 5
khram | คราม | accessory = band, none, hat, glasses, flower, cap, headphones, bow / style = 0, 1, 2, 3, 4, 5, 6
monk | หลวงตา | accessory = none, hat, glasses, flower, cap, headphones, bow, band / style = 1, 0, 2, 3, 4, 5, 6
playera | ผู้เล่นหนึ่ง | accessory = band, none, hat, glasses, flower, cap, headphones, bow / style = 2, 0, 1, 3, 4, 5, 6
playerb | ผู้เล่นสอง | accessory = band, none, hat, glasses, flower, cap, headphones, bow / style = 3, 0, 1, 2, 4, 5, 6
baby | ทารก | accessory = band, none, hat, glasses, flower, cap, headphones, bow / style = 4, 0, 1, 2, 3, 5, 6
crawler | วัยคลาน | accessory = band, none, hat, glasses, flower, cap, headphones, bow / style = 5, 0, 1, 2, 3, 4, 6
toddler | วัยเดิน | accessory = band, none, hat, glasses, flower, cap, headphones, bow / style = 6, 0, 1, 2, 3, 4, 5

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
ทดสอบเงาคนทั้ง 56 id เมื่อใช้ชุดเริ่มต้นที่ระยะ 8 เมตร ข้อมูลรูปร่าง ทรงเสื้อผ้า สัมภาระ และท่ายืนอยู่ใน appearance.mjs

### สิ่งปลูกสร้างเพิ่มเติม

id | ชื่อไทย
---|---
 pond | บ่อปลา 
 lumber | กองไม้ 
 merchant | เรือเร่ 
 arena | ลานประกวด 
 springpool | บ่อน้ำอุ่น 
 rooftop | ดาดฟ้า 
