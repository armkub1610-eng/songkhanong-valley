# ทรงคนอง • เส้นทางตามลำน้ำ

ติดตั้งด้วย npm ci ทั้งใน models และ world ใน world รัน npm test และ npm run build เปิด index.html ในเบราว์เซอร์ เลือกพื้นที่ ฤดู และชั้นข้อมูล กดลูกศรหรือปัดค้างเพื่อเดิน ปุ่มเดินสำรวจซูมตามจุดสีแดง ดูแผนรวมใน map-preview.html

```js
import {zones, interiors, festivals, valley} from '../world/map.mjs'
import {buildZone, overlay} from '../world/build.mjs'
import {mine} from '../world/mines.mjs'
const data = overlay(zones[2], festivals[0])
const group = buildZone(data, {season:'summer',initial:true})
scene.add(group)
const obstacles = group.colliders
const floor = mine('tide',{floor:25,seed:77})
// เมื่อเปลี่ยนฉาก
group.dispose()
```

ตำแหน่ง [x,0,z] หน่วยเมตร สี่เหลี่ยม [กลาง x,กลาง z,กว้าง,ลึก] หันหน้าตาม +Z ใช้ clear จาก layout.mjs ร่วมกับข้อมูลพื้นที่ ทางออก spawn ในโซนปลายทาง แผนรวม center ใช้พิกัดช่องของแผนผัง ภายในเลือก upgrades[level-2] สำหรับระดับ 2 ขึ้นไป รายการ seasonal, lighting, available, treasure และจุดโต้ตอบส่งให้ระบบเกมควบคุม กล้องตัวอย่างมองตรงจากบน ใช้จุดระบุตำแหน่งเหนือโมเดล ตัวนับ draw calls ประเมินจากจำนวนชุด mesh สำหรับการวาดสีรอบเดียว ไม่มีเงาหรือ postprocessing

![แผนรวม](map.png)
## สวนกลาง

grandpa, coop, barn, stable, kennel, greenhouse, silo, shipping, pond, lumber, gate, dock, sign, mailbox

![สวนกลาง](zone1.png)

## ถนนริมน้ำ

library, grocery, clinic, lab, pierhouse, chief, florist, sound, hall, kitchen, dock, homemaprang, homenatee, homebusaba, homephakin, homeploy, hometham, homeing, homeit, homejune, homejet, housea, houseb, housec, housed, sign, mailbox

![ถนนริมน้ำ](zone2.png)

## ตลาดท่าน้ำ

market, market, stage, market, market, dock, sign, mailbox

![ตลาดท่าน้ำ](zone3.png)

## ลานวัด

temple, bell, sign, mailbox

![ลานวัด](zone4.png)

## ป่าจาก

carpenter, lotus, springpool, bridge, sign, mailbox

![ป่าจาก](zone5.png)

## อู่เรือเก่า

smith, mine, dock, sign, mailbox

![อู่เรือเก่า](zone6.png)

## ทุ่งลมใต้

ranch, arena, sign, mailbox

![ทุ่งลมใต้](zone7.png)

## หาดเลน

beach, merchant, dock, sign, mailbox

![หาดเลน](zone8.png)

## ดาดฟ้าวิทยุ

radio, rooftop, sign, mailbox

![ดาดฟ้าวิทยุ](zone9.png)

## เหมืองน้ำลด

mine, sign, mailbox

![เหมืองน้ำลด](zone10.png)

id | สถานที่ / งาน
---|---
 z01-farm | สวนกลาง 
 z02-riverside | ถนนริมน้ำ 
 z03-market | ตลาดท่าน้ำ 
 z04-temple | ลานวัด 
 z05-nipa-forest | ป่าจาก 
 z06-boatyard | อู่เรือเก่า 
 z07-ranch | ทุ่งลมใต้ 
 z08-mudflat | หาดเลน 
 z09-radio-roof | ดาดฟ้าวิทยุ 
 z10-low-tide-mine | เหมืองน้ำลด 
 grandpa | บ้านปู่ 
 coop | เล้าไก่ 
 barn | โรงนา 
 stable | คอกม้า 
 greenhouse | เรือนกระจก 
 grocery | ร้านของชำ 
 clinic | คลินิก 
 library | ห้องสมุด 
 smith | อู่ช่างเหล็ก 
 carpenter | บ้านช่างไม้ 
 ranch | ร้านปศุสัตว์ 
 kitchen | ครัวเรือเร่ 
 temple | ศาลาวัด 
 hall | เทศบาล 
 beach | ร้านริมหาด 
 lab | เรือนทดลองดิน 
 pierhouse | เรือนริมท่า 
 chief | บ้านผู้ใหญ่ 
 florist | เรือนดอกไม้ 
 sound | บ้านช่างเสียง 
 radio | หอวิทยุ 
 homemaprang | บ้านมะปราง 
 homenatee | บ้านนที 
 homebusaba | บ้านบุษบา 
 homephakin | บ้านภาคิน 
 homeploy | บ้านพลอย 
 hometham | บ้านหมอธาม 
 homeing | บ้านอิง 
 homeit | บ้านอิฐ 
 homejune | บ้านจูน 
 homejet | บ้านเจตน์ 
 housea | บ้านแบบa 
 houseb | บ้านแบบb 
 housec | บ้านแบบc 
 housed | บ้านแบบd 
 merchant | เรือเร่ 
 yard | เหมืองท้ายอู่ 
 tide | เหมืองน้ำลด 
 newyear | เช้าปีใหม่ริมคลอง 
 tea | งานน้ำชาใต้ใบบัว 
 flowers | เทศกาลดอกไม้ (เดิม) 
 sweets | วันขนมแทนใจ 
 rowing | แข่งเรือพายชิงธง (รอบต้นปี) 
 feast | ประชันสำรับ 
 opening | วันเปิดคลอง 
 hen | ประกวดไก่งาม 
 mud | ศึกปาโคลน 
 cow | ประกวดโคนม 
 fireworks | คืนดอกไม้ไฟ (เดิม) 
 bells | คืนเสียงระฆัง (เดิม) 
 harvest | งานเก็บเกี่ยว แกงหม้อรวม (เดิม) 
 moon | คืนชมจันทร์ 
 regatta | แข่งเรือพายชิงธง (รอบปลายปี) 
 sheep | ประกวดแกะขนฟู 
 dog | วันหมาสวน 
 thanks | วันขอบคุณ (เดิม) 
 stars | คืนโคมดาว 
 farewell | ส่งท้ายปี 
 valley | ผังทรงคนอง 
