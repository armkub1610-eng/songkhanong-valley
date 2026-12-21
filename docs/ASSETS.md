# บัญชีภาพและเสียง • ทรงคนอง Valley

อิง HARVEST_PLAN สาขา docs/harvest-plan 5343d30 ขอบเขต id ต่อโมดูล ใช้หมวดร่วมกับ id เสมอ รายชื่อปลา อาหาร และสีที่แผนเว้นไว้เป็นข้อเสนอของชุดนี้ ชาวบ้านเดิม 48 รวมร่างคนของหยดฝน แยกภูตออกจากร่างคน และเพิ่มเจ้าของร้านกับหลวงตา รหัสโซนคงตามข้อกำหนดแผนที่

**อัปเดต 19 ธ.ค. 2026:** จำนวนตัวละคร โซน และห้องภายใน ให้ยึด docs/CAST_AND_TOWN.md (35 คน, 5 โซน, อาคาร 22 แห่ง) แถวของชาวบ้านที่ไม่อยู่ในไฟล์นั้นไม่ต้องทำ เพิ่ม: characters rin (หมอริน คู่จีบ), tapan (ตาผัน), ชุดตามอาชีพของคู่จีบ 6 คน คนละ 5 ชุด, rooms: homerin, vet-ranch, poultry, market-stall, gatehut, minegate
ตรวจเงา flowers, animals, characters และ buildings ด้วย IoU จากกล้องเฉียง 8 เมตร เกณฑ์สูงสุด 85% ต่อคู่ ดู models/silhouette.mjs

| หมวด | id | ชื่อไทย | ตัวเลือก | ไฟล์ | สถานะ |
|---|---|---|---|---|---|
| flowers | marigold | ดาวเรือง | stage=ripe/seedling/young/growing/spent | models/flowers.mjs | เสร็จ |
| flowers | zinnia | บานชื่น | stage=ripe/seedling/young/growing/spent | models/flowers.mjs | เสร็จ |
| flowers | sunflower | ทานตะวัน | stage=ripe/seedling/young/growing/spent | models/flowers.mjs | เสร็จ |
| flowers | butterflypea | อัญชัน | stage=ripe/seedling/young/growing/spent | models/flowers.mjs | เสร็จ |
| flowers | ixora | เข็มแดง | stage=ripe/seedling/young/growing/spent | models/flowers.mjs | เสร็จ |
| flowers | radish | หัวไชเท้า | stage=ripe/seedling/young/growing/spent | models/flowers.mjs | เสร็จ |
| flowers | morningglory | ผักบุ้ง | stage=ripe/seedling/young/growing/regrowth | models/flowers.mjs | เสร็จ |
| flowers | cucumber | แตงกวา | stage=ripe/seedling/young/growing/regrowth | models/flowers.mjs | เสร็จ |
| flowers | cabbage | กะหล่ำปลี | stage=ripe/seedling/young/growing/spent | models/flowers.mjs | เสร็จ |
| flowers | strawberry | สตรอว์เบอร์รี | stage=ripe/seedling/young/growing/regrowth | models/flowers.mjs | เสร็จ |
| flowers | chili | พริก | stage=ripe/seedling/young/growing/regrowth | models/flowers.mjs | เสร็จ |
| flowers | tomato | มะเขือเทศ | stage=ripe/seedling/young/growing/regrowth | models/flowers.mjs | เสร็จ |
| flowers | corn | ข้าวโพด | stage=ripe/seedling/young/growing/regrowth | models/flowers.mjs | เสร็จ |
| flowers | watermelon | แตงโม | stage=ripe/seedling/young/growing/regrowth | models/flowers.mjs | เสร็จ |
| flowers | pumpkin | ฟักทอง | stage=ripe/seedling/young/growing/regrowth | models/flowers.mjs | เสร็จ |
| flowers | eggplant | มะเขือม่วง | stage=ripe/seedling/young/growing/regrowth | models/flowers.mjs | เสร็จ |
| flowers | lemongrass | ตะไคร้ | stage=ripe/seedling/young/growing/regrowth | models/flowers.mjs | เสร็จ |
| flowers | carrot | แครอท | stage=ripe/seedling/young/growing/spent | models/flowers.mjs | เสร็จ |
| flowers | yam | มันเทศ | stage=ripe/seedling/young/growing/regrowth | models/flowers.mjs | เสร็จ |
| flowers | spinach | ผักโขม | stage=ripe/seedling/young/growing/spent | models/flowers.mjs | เสร็จ |
| flowers | fodder | หญ้าเลี้ยงสัตว์ | stage=ripe/seedling/young/growing/regrowth | models/flowers.mjs | เสร็จ |
| flowers | kumquat | ส้มจี๊ด | stage=ripe/seedling/young/growing/regrowth | models/flowers.mjs | เสร็จ |
| flowers | jasmine | มะลิ | stage=ripe/seedling/young/growing/regrowth/spent | starter/src/art/models/flowers.ts | เสร็จ |
| flowers | cassiaflower | ดอกคูน | stage=ripe/seedling/young/growing/regrowth/spent | starter/src/art/models/flowers.ts | เสร็จ |
| flowers | bouquet | ช่อดอกไม้ | — | starter/src/art/models/flowers.ts | เสร็จ |
| flowers | jasmine | มะลิ | stage 1–4 · เก็บซ้ำ | starter/src/art/models/flowers.ts | เสร็จ (พอใช้) · starter/src/art/models/trees.ts |
| flowers | cassia-bloom | ดอกคูน (ช่อร่วงใต้ต้นคูนใหญ่) | — | starter/src/art/models/flowers.ts | เสร็จ (พอใช้) · starter/src/art/models/trees.ts |
| flowers | bouquet | ช่อดอกไม้ | ผสม 3 ดอก | starter/src/art/models/flowers.ts | เสร็จ (พอใช้) · starter/src/art/models/trees.ts |
| animals | hen | ไก่ | color | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| animals | chick | ลูกเจี๊ยบ | color | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| animals | cow | วัว | color | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| animals | calf | ลูกวัว | color | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| animals | sheep | แกะ | stage=wool/shorn | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| animals | lamb | ลูกแกะ | color | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| animals | horse | ลมใต้ | color | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| animals | foal | ลูกม้า | color | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| animals | dog | ข้าวตัง | color | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| animals | barb | ปลาตะเพียน | color | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| animals | seabass | ปลากะพง | color | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| animals | snakehead | ปลาช่อน | color | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| animals | koi | ปลาคาร์ป | color | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| animals | catfish | ปลาดุก | color | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| animals | gourami | ปลากระดี่ | color | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| animals | rain | หยดฝน | color | models/animals.mjs | เสร็จ |
| animals | leaf | ใบอ่อน | color | models/animals.mjs | เสร็จ |
| animals | stem | สายบัว | color | models/animals.mjs | เสร็จ |
| animals | pod | ฝักบัว | color | models/animals.mjs | เสร็จ |
| animals | pollen | เกสร | color | models/animals.mjs | เสร็จ |
| animals | mist | หมอกเช้า | color | models/animals.mjs | เสร็จ |
| animals | root | รากแก้ว | color | models/animals.mjs | เสร็จ |
| animals | turtle | เต่าเฒ่า | color | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| buildings | grandpa | บ้านปู่ | level=1/2/3 | models/buildings.mjs | เสร็จ |
| buildings | coop | เล้าไก่ | level=1/2 | models/buildings.mjs | เสร็จ |
| buildings | barn | โรงนา | level=1/2 | models/buildings.mjs | เสร็จ |
| buildings | stable | คอกม้า | — | models/buildings.mjs | เสร็จ |
| buildings | kennel | บ้านหมา | — | models/buildings.mjs | เสร็จ |
| buildings | greenhouse | เรือนกระจก | — | models/buildings.mjs | เสร็จ |
| buildings | silo | ไซโล | — | models/buildings.mjs | เสร็จ |
| buildings | shipping | กล่องส่งของ | — | models/buildings.mjs | เสร็จ |
| buildings | gate | ประตูน้ำ | — | models/buildings.mjs | เสร็จ |
| buildings | dock | ท่าเรือ | — | models/buildings.mjs | เสร็จ |
| buildings | lotus | ศาลาบัว | — | models/buildings.mjs | เสร็จ |
| buildings | radio | หอวิทยุ | — | models/buildings.mjs | เสร็จ |
| buildings | grocery | ร้านของชำ | — | models/buildings.mjs | เสร็จ |
| buildings | clinic | คลินิก | — | models/buildings.mjs | เสร็จ |
| buildings | library | ห้องสมุด | — | models/buildings.mjs | เสร็จ |
| buildings | smith | อู่ช่างเหล็ก | — | models/buildings.mjs | เสร็จ |
| buildings | carpenter | บ้านช่างไม้ | — | models/buildings.mjs | เสร็จ |
| buildings | ranch | ร้านปศุสัตว์ | — | models/buildings.mjs | เสร็จ |
| buildings | kitchen | ครัวเรือเร่ | — | models/buildings.mjs | เสร็จ |
| buildings | market | แผงตลาด | — | models/buildings.mjs | เสร็จ |
| buildings | stage | เวทีลานกิจกรรม | — | models/buildings.mjs | เสร็จ |
| buildings | house | บ้านชาวบ้าน | level=1/2/3/4 | models/buildings.mjs | เสร็จ |
| buildings | temple | ศาลาวัด | — | models/buildings.mjs | เสร็จ |
| buildings | bell | หอระฆัง | — | models/buildings.mjs | เสร็จ |
| buildings | hall | เทศบาล | — | models/buildings.mjs | เสร็จ |
| buildings | mine | ปากเหมือง | — | models/buildings.mjs | เสร็จ |
| buildings | beach | ร้านริมหาด | — | models/buildings.mjs | เสร็จ |
| buildings | lab | เรือนทดลองดิน | — | models/buildings.mjs | เสร็จ |
| buildings | chedi | เจดีย์ทอง (ของตกแต่ง) | — | starter/src/art/models/buildings.ts | เสร็จ |
| buildings | pavilion | ศาลากาแฟริมคลอง (ของตกแต่ง) | — | starter/src/art/models/buildings.ts | เสร็จ |
| buildings | pierhouse | เรือนริมท่า | — | models/buildings.mjs | เสร็จ |
| buildings | chief | บ้านผู้ใหญ่ | — | models/buildings.mjs | เสร็จ |
| buildings | florist | เรือนดอกไม้ | — | models/buildings.mjs | เสร็จ |
| buildings | sound | บ้านช่างเสียง | — | models/buildings.mjs | เสร็จ |
| buildings | bridge | สะพานเต่าเฒ่า | — | models/buildings.mjs | เสร็จ |
| crops | turnip | หัวผักกาด | ต้นฉบับแกลเลอรี | crops/crops.mjs | เสร็จ |
| crops | potato | มันฝรั่ง | ต้นฉบับแกลเลอรี | crops/crops.mjs | เสร็จ |
| crops | cabbage | กะหล่ำปลี | ต้นฉบับแกลเลอรี | crops/crops.mjs | เสร็จ |
| crops | strawberry | สตรอว์เบอร์รี | ต้นฉบับแกลเลอรี | crops/crops.mjs | เสร็จ |
| crops | tomato | มะเขือเทศ | ต้นฉบับแกลเลอรี | crops/crops.mjs | เสร็จ |
| crops | corn | ข้าวโพด | ต้นฉบับแกลเลอรี | crops/crops.mjs | เสร็จ |
| crops | pineapple | สับปะรด | ต้นฉบับแกลเลอรี | crops/crops.mjs | เสร็จ |
| crops | pumpkin | ฟักทอง | ต้นฉบับแกลเลอรี | crops/crops.mjs | เสร็จ |
| crops | eggplant | มะเขือม่วง | ต้นฉบับแกลเลอรี | crops/crops.mjs | เสร็จ |
| crops | yam | มันเทศ | ต้นฉบับแกลเลอรี | crops/crops.mjs | เสร็จ |
| crops | grapes | องุ่น | ต้นฉบับแกลเลอรี | crops/crops.mjs | เสร็จ |
| crops | apple | แอปเปิล | ต้นฉบับแกลเลอรี | crops/crops.mjs | เสร็จ |
| harvest | turnip | หัวผักกาด | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | potato | มันฝรั่ง | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | cabbage | กะหล่ำปลี | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | strawberry | สตรอว์เบอร์รี | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | tomato | มะเขือเทศ | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | corn | ข้าวโพด | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | pineapple | สับปะรด | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | pumpkin | ฟักทอง | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | eggplant | มะเขือม่วง | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | yam | มันเทศ | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | grapes | องุ่น | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | apple | แอปเปิล | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | marigold | ดาวเรือง | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | zinnia | บานชื่น | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | sunflower | ทานตะวัน | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | butterflypea | อัญชัน | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | ixora | เข็มแดง | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | radish | หัวไชเท้า | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | morningglory | ผักบุ้ง | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | cucumber | แตงกวา | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | chili | พริก | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | watermelon | แตงโม | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | lemongrass | ตะไคร้ | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | carrot | แครอท | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | spinach | ผักโขม | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | fodder | หญ้าเลี้ยงสัตว์ | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| harvest | kumquat | ส้มจี๊ด | โมเดลถือในมือ ≤300 | crops/harvest.mjs | เสร็จ |
| fish | tilapia | ปลานิล | color / ทั่วไป | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | carp | ปลาไน | color / ทั่วไป | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | catla | ปลากระโห้ | color / ทั่วไป | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | climbingperch | ปลาหมอ | color / ทั่วไป | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | mullet | ปลากระบอก | color / ทั่วไป | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | needlefish | ปลาเข็ม | color / ทั่วไป | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | goby | ปลาบู่ | color / ทั่วไป | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | eel | ปลาไหล | color / ทั่วไป | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | pangasius | ปลาสวาย | color / ทั่วไป | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | trevally | ปลากะมง | color / ทั่วไป | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | pomfret | ปลาจาระเม็ด | color / ทั่วไป | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | snapper | ปลากะพงแดง | color / ทั่วไป | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | mackerel | ปลาทู | color / ทั่วไป | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | archer | ปลาเสือพ่นน้ำ | color / ทั่วไป | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | featherback | ปลากราย | color / ทั่วไป | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | loach | ปลาหมู | color / ทั่วไป | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | ray | ปลากระเบน | color / ทั่วไป | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | betta | ปลากัด | color / ทั่วไป | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | moonfin | ครีบจันทร์ | color / ตำนาน | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | sunscale | เกล็ดตะวัน | color / ตำนาน | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | reedking | ราชากอจาก | color / ตำนาน | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | fogcarp | ไนหมอก | color / ตำนาน | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | pearlray | กระเบนมุก | color / ตำนาน | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| fish | thunderbarb | ตะเพียนสายฟ้า | color / ตำนาน | models/animals.mjs | เสร็จ (จิบิรุ่นใหม่ 21 ธ.ค.) · starter/src/art/models/creatures.ts |
| characters | natee | นที | spring/summer/autumn/winter/wedding · คู่จีบ | models/characters.mjs | เสร็จ |
| characters | maprang | มะปราง | spring/summer/autumn/winter/wedding · คู่จีบ | models/characters.mjs | เสร็จ |
| characters | saeng | แสง | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | or | อ้อ | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | bua | บัวผัน | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | phanadet | เดช | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | pen | เพ็ญ | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | son | สน | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | kheng | ลุงเข่ง | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | waree | วารี | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | ploy | พลอย | spring/summer/autumn/winter/wedding · คู่จีบ | models/characters.mjs | เสร็จ |
| characters | phop | ภพ | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | lamiet | ป้าละเมียด | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | phrae | แพร | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | chit | ชิด | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | chan | พี่จันทร์ | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | nueng | หนึ่ง | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | dao | ดาว | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | niam | ยายเนียม | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | kuea | เกื้อ | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | kaem | แก้ม | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | tong | ช่างโต้ง | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | som | ส้ม | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | ladda | ลัดดา | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | sombat | ผู้ใหญ่สมบัติ | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | jet | เจตน์ | spring/summer/autumn/winter/wedding · คู่จีบ | models/characters.mjs | เสร็จ |
| characters | busaba | บุษบา | spring/summer/autumn/winter/wedding · คู่จีบ | models/characters.mjs | เสร็จ |
| characters | nuan | นวล | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | waew | ครูแววดาว | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | piak | เปี๊ยก | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | mai | ไหม | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | tham | หมอธาม | spring/summer/autumn/winter/wedding · คู่จีบ | models/characters.mjs | เสร็จ |
| characters | ing | อิง | spring/summer/autumn/winter/wedding · คู่จีบ | models/characters.mjs | เสร็จ |
| characters | rin | หมอริน | outfit=work (ชุดอื่นยังไม่ทำ) | starter/src/art/models/characters.ts | เสร็จ (ชุดทำงาน) |
| characters | taphan | ตาผัน | outfit=work | starter/src/art/models/characters.ts | เสร็จ |
| characters | khun | ขุน | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | pim | พิม | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | chai | ชัย | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | phakin | ภาคิน | spring/summer/autumn/winter/wedding · คู่จีบ | models/characters.mjs | เสร็จ |
| characters | june | จูน | spring/summer/autumn/winter/wedding · คู่จีบ | models/characters.mjs | เสร็จ |
| characters | boon | บูรณ์ | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | it | อิฐ | spring/summer/autumn/winter/wedding · คู่จีบ | models/characters.mjs | เสร็จ |
| characters | pan | ป่าน | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | arunee | อรุณี | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | rung | รุ้ง | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | hin | หิน | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | kan | กานต์ | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | yaibua | ยายบัว | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | king | กิ่ง | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | yodfon | หยดฝน | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | sampao | เฮียสำเภา | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | khram | คราม | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | monk | หลวงตา | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | playera | ผู้เล่นหนึ่ง | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | playerb | ผู้เล่นสอง | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | baby | ทารก | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | crawler | วัยคลาน | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| characters | toddler | วัยเดิน | hair/skin/color/accessory | models/characters.mjs | เสร็จ |
| extensions | pond | บ่อปลา | — | models/buildings.mjs | เสร็จ |
| extensions | lumber | กองไม้ | — | models/buildings.mjs | เสร็จ |
| extensions | merchant | เรือเร่ | — | models/buildings.mjs | เสร็จ |
| extensions | arena | ลานประกวด | — | models/buildings.mjs | เสร็จ |
| extensions | springpool | บ่อน้ำอุ่น | — | models/buildings.mjs | เสร็จ |
| extensions | rooftop | ดาดฟ้า | — | models/buildings.mjs | เสร็จ |
| tools | hoe | จอบ | level 1–5/cursed/6 | starter/src/art/models/tools.ts | เสร็จ |
| tools | can | บัวรดน้ำ | level 1–5/cursed/6 | starter/src/art/models/tools.ts | เสร็จ |
| tools | sickle | เคียว | level 1–5/cursed/6 | starter/src/art/models/tools.ts | เสร็จ |
| tools | axe | ขวาน | level 1–5/cursed/6 | starter/src/art/models/tools.ts | เสร็จ |
| tools | hammer | ค้อน | level 1–5/cursed/6 | starter/src/art/models/tools.ts | เสร็จ |
| gear | rod | เบ็ด | level 1–3 (รองรับ 1–6, cursed) | starter/src/art/models/tools.ts | เสร็จ |
| gear | brush | แปรง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| gear | pail | ถังรีดนม | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| gear | shears | กรรไกร | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| gear | basket | ตะกร้า | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| gear | bag | กระเป๋า | level 1–3 | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| gear | bell | กระดิ่ง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| gear | medicine | ยาสัตว์ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| gear | tonic | ยาบำรุงแม่พันธุ์ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| gear | ball | ลูกบอล | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| gear | flute | ขลุ่ย | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| gear | key | กุญแจคู่ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| gear | feed | อาหารไก่ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| gear | hay | หญ้าแห้ง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| gear | pellets | อาหารปลา | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| gear | disc | จานร่อน | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| gear | saddle | กระเป๋าอาน | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| seeds | seedmarigold | ซองดาวเรือง | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedzinnia | ซองบานชื่น | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedsunflower | ซองทานตะวัน | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedbutterflypea | ซองอัญชัน | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedixora | ซองเข็มแดง | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedradish | ซองหัวไชเท้า | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedmorningglory | ซองผักบุ้ง | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedcucumber | ซองแตงกวา | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedcabbage | ซองกะหล่ำปลี | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedstrawberry | ซองสตรอว์เบอร์รี | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedchili | ซองพริก | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedtomato | ซองมะเขือเทศ | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedcorn | ซองข้าวโพด | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedwatermelon | ซองแตงโม | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedpumpkin | ซองฟักทอง | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedeggplant | ซองมะเขือม่วง | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedlemongrass | ซองตะไคร้ | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedcarrot | ซองแครอท | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedyam | ซองมันเทศ | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedspinach | ซองผักโขม | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedfodder | ซองหญ้าเลี้ยงสัตว์ | — | starter/src/art/models/items.ts | เสร็จ |
| seeds | seedkumquat | ซองส้มจี๊ด | — | starter/src/art/models/items.ts | เสร็จ |
| products | egg | ไข่ | normal/good/excellent/gold | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| products | milk | นม | normal/good/excellent/gold | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| products | wool | ขนแกะ | normal/good/excellent/gold | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| products | mayo | มายองเนส | normal/good/excellent/gold | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| products | cheese | ชีส | normal/good/excellent/gold | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| products | yarn | ไหมพรม | normal/good/excellent/gold | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| ore | scrap | แร่ขยะ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| ore | copper | ทองแดง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| ore | silver | เงิน | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| ore | gold | ทอง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| ore | canalstar | ดาวคลอง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| ore | flake | เกล็ดน้ำ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| ore | shimmer | ประกายคลอง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | gift | ของขวัญ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | necklace | สร้อย | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | bracelet | กำไล | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | ring | แหวน | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | earring | ต่างหู | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | goldseed | เมล็ดคูนทอง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | indigoseed | เมล็ดคราม | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | wrapping | กระดาษห่อ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | flour | แป้ง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | oil | น้ำมัน | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | paste | เครื่องแกง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | wood | ไม้ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | coin | เหรียญแข่งเรือ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | boot | รองเท้าเก่า | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | tin | กระป๋อง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | bottle | ขวดจดหมาย | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | letter | จดหมาย | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | invite | คำเชิญ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | notice | ใบแจ้งจากร้าน | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | cure | ยาฟื้นพลัง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | boost | ยาฟื้นพลังพิเศษ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | relief | ยาลดล้า | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | refresh | ยาลดล้าพิเศษ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | journal | สมุดแดง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | photo | รูปถ่าย | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | tape | เทป | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | garland | มาลัย | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | paddle | ไม้พาย | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | gem | อัญมณี | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| supplies | burnt | อาหารพัง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| cookware | knife | มีด | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| cookware | pan | กระทะ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| cookware | pot | หม้อ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| cookware | oven | เตาอบ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| cookware | blender | เครื่องปั่น | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| cookware | roller | ไม้นวด | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| cookware | seasoning | เครื่องปรุงรส | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | omelet | ไข่เจียวพริกสวน | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | gratin | มะเขืออบชีส | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | steamed | ปลานึ่งตะไคร้ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | warmmilk | นมสดอุ่น | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | springegg | ไข่ต้มบ่อน้ำอุ่น | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | soup | แกงจืดหัวไชเท้า | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | curry | แกงฟักทอง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | salad | สลัดสวน | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | stirfry | ผักบุ้งไฟแดง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | pickles | แตงกวาดอง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | toast | ขนมปังชีส | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | cake | เค้กสตรอว์เบอร์รี | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | jam | แยมสตรอว์เบอร์รี | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | juice | น้ำส้มจี๊ด | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | tea | ชาอัญชัน | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | lemonade | น้ำผึ้งมะนาว | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | smoothie | แตงโมปั่น | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | pudding | พุดดิ้งนม | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | tart | ทาร์ตข้าวโพด | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | pie | พายฟักทอง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | pancake | แพนเค้กน้ำผึ้ง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | noodles | บะหมี่ผักโขม | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | pasta | พาสต้ามะเขือเทศ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | roast | มันเผา | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | rice | ข้าวผัดไข่ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | porridge | ข้าวต้มปลา | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | grill | ปลาย่าง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | chili | น้ำพริกปลา | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | fritter | ข้าวโพดทอด | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | chips | มันทอด | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | stew | สตูเห็ด | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | skewer | ผักเสียบไม้ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | dumpling | เกี๊ยวเห็ด | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | hotpot | แกงหม้อรวม | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | wrap | กะหล่ำปลีห่อไข่ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | muffin | มัฟฟินแครอท | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | biscuit | คุกกี้ดอกไม้ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | buns | ซาลาเปาเห็ด | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | nipa | ขนมจาก | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| food | icecream | ไอศกรีมนม | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | fence | รั้ว | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | stump | ตอไม้ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | branch | กิ่งไม้ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | stone | หินเล็ก | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | boulder | หินใหญ่ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | weed | วัชพืช | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | boat | เรือพาย | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | bench | ม้านั่ง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | lamp | โคมไฟ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | sign | ป้าย | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | mailbox | ตู้จดหมาย | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | bed | เตียง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | doublebed | เตียงคู่ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | fridge | ตู้เย็น | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | stove | เตา | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | radio | วิทยุ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | chest | หีบ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | cupboard | ตู้เก็บของ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | table | โต๊ะ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | chair | เก้าอี้ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | bookshelf | ชั้นหนังสือ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | calendar | ปฏิทิน | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | fireplace | เตาผิง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | phone | โทรศัพท์ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | incubator | ตู้ฟัก | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | churn | เครื่องมายองเนส | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | press | เครื่องชีส | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | spinner | เครื่องปั่นไหม | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | counter | เคาน์เตอร์ | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | trough | รางอาหาร | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | ladder | บันได | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | pit | จุดตก | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | flag | ธง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | lantern | โคมดาว | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | banner | ธงราว | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | drum | กลอง | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | trophy | ถ้วยรางวัล | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| furniture | buoy | ทุ่น | — | models/props.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| nature | cassia | คูน | level 1–5 | models/nature.mjs | เสร็จ (พอใช้) · starter/src/art/models/trees.ts |
| nature | nipa | ต้นจาก | spring/summer/autumn/winter | models/nature.mjs | เสร็จ (พอใช้) · starter/src/art/models/trees.ts |
| nature | mango | มะม่วง | spring/summer/autumn/winter | models/nature.mjs | เสร็จ (พอใช้) · starter/src/art/models/trees.ts |
| nature | tamarind | มะขาม | spring/summer/autumn/winter | models/nature.mjs | เสร็จ (พอใช้) · starter/src/art/models/trees.ts |
| nature | coconut | มะพร้าว | spring/summer/autumn/winter | models/nature.mjs | เสร็จ (พอใช้) · starter/src/art/models/trees.ts |
| nature | banyan | ไทร | spring/summer/autumn/winter | models/nature.mjs | เสร็จ (พอใช้) · starter/src/art/models/trees.ts |
| nature | bush | พุ่มไม้ | spring/summer/autumn/winter | models/nature.mjs | เสร็จ (พอใช้) · starter/src/art/models/trees.ts |
| nature | grass | หญ้าเลี้ยงสัตว์ | stage 1–3 | models/nature.mjs | เสร็จ (พอใช้) · starter/src/art/models/trees.ts |
| nature | lotus | กอบัว | spring/summer/autumn/winter | models/nature.mjs | เสร็จ (พอใช้) · starter/src/art/models/trees.ts |
| nature | rock | หิน | spring/summer/autumn/winter | starter/src/art/models/nature.ts | เสร็จ |
| nature | weed | วัชพืช | variant | starter/src/art/models/nature.ts | เสร็จ |
| nature | twig | กิ่งไม้ | variant | starter/src/art/models/nature.ts | เสร็จ |
| nature | stump | ตอไม้ | variant | starter/src/art/models/nature.ts | เสร็จ |
| nature | boulder | ก้อนหินใหญ่ | variant | starter/src/art/models/nature.ts | เสร็จ |
| forage | shoot | หน่อไม้ | — | models/nature.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| forage | mushroom | เห็ด | — | models/nature.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| forage | berries | ผลไม้ป่า | — | models/nature.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| forage | redherb | สมุนไพรแดง | — | models/nature.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| forage | blueherb | สมุนไพรฟ้า | — | models/nature.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| forage | greenherb | สมุนไพรเขียว | — | models/nature.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| forage | honey | น้ำผึ้ง | — | models/nature.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| forage | nipafruit | ลูกจาก | — | models/nature.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| forage | seashell | เปลือกหอย | — | models/nature.mjs | เสร็จ (พอใช้) · starter/src/art/models/things.ts |
| zones | z01-farm | สวนกลาง | 4 ฤดู | world/zones/z01-farm.mjs | เสร็จ (บล็อกเอาต์) · starter/src/art/farm |
| zones | z02-riverside | ถนนริมน้ำ | 4 ฤดู | world/zones/z02-riverside.mjs | เสร็จ (บล็อกเอาต์) · starter/src/art/town (โซน D) |
| zones | z03-market | ตลาดท่าน้ำ | 4 ฤดู | world/zones/z03-market.mjs | รวมอยู่ในฉากโซน D (บล็อกเอาต์ · ยังไม่แยก 4 ฤดู) · starter/src/art/zones.ts |
| zones | z04-temple | ลานวัด | 4 ฤดู | world/zones/z04-temple.mjs | รวมอยู่ในฉากโซน D (บล็อกเอาต์ · ยังไม่แยก 4 ฤดู) · starter/src/art/zones.ts |
| zones | z05-nipa-forest | ป่าจาก (เชิงเนินไผ่) | 4 ฤดู | world/zones/z05-nipa-forest.mjs | เสร็จ (บล็อกเอาต์) · starter/src/art/wild/hills.ts (โซน B) |
| zones | z06-boatyard | อู่เรือเก่า | 4 ฤดู | world/zones/z06-boatyard.mjs | รวมอยู่ในฉากโซน E (บล็อกเอาต์ · ยังไม่แยก 4 ฤดู) · starter/src/art/zones.ts |
| zones | z07-ranch | ทุ่งลมใต้ | 4 ฤดู | world/zones/z07-ranch.mjs | เสร็จ (บล็อกเอาต์) · starter/src/art/wild/ranch.ts (โซน C) |
| zones | z08-mudflat | หาดเลน | 4 ฤดู | world/zones/z08-mudflat.mjs | เสร็จ (บล็อกเอาต์) · starter/src/art/wild/mudflat.ts (โซน E) |
| zones | z09-radio-roof | บ่อน้ำอุ่นและยอดเนินไผ่ (id เดิม) | 4 ฤดู | world/zones/z09-radio-roof.mjs | รวมอยู่ในฉากโซน B (บล็อกเอาต์ · ยังไม่แยก 4 ฤดู) · starter/src/art/zones.ts |
| zones | z10-low-tide-mine | สระบัวบนเนิน + เหมืองน้ำลดหน้าหนาว (id เดิม) | 4 ฤดู | world/zones/z10-low-tide-mine.mjs | รวมอยู่ในฉากโซน B (บล็อกเอาต์ · ยังไม่แยก 4 ฤดู) · starter/src/art/zones.ts |
| rooms | grandpa | บ้านปู่ | level 1–3 | world/interiors/grandpa.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | coop | เล้าไก่ | level 1–2 | world/interiors/coop.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | barn | โรงนา | level 1–2 | world/interiors/barn.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | stable | คอกม้า | — | world/interiors/stable.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | greenhouse | เรือนกระจก | — | world/interiors/greenhouse.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | grocery | ร้านของชำ | — | world/interiors/grocery.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | clinic | คลินิก | — | world/interiors/clinic.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | library | ห้องสมุด | — | world/interiors/library.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | smith | อู่ช่างเหล็ก | — | world/interiors/smith.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | carpenter | บ้านช่างไม้ | — | world/interiors/carpenter.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | ranch | ร้านปศุสัตว์ | — | world/interiors/ranch.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | kitchen | ครัวเรือเร่ | — | world/interiors/kitchen.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | temple | ศาลาวัด | — | world/interiors/temple.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | hall | เทศบาล | — | world/interiors/hall.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | beach | ร้านริมหาด | — | world/interiors/beach.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | lab | เรือนทดลองดิน | — | world/interiors/lab.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | pierhouse | เรือนริมท่า | — | world/interiors/pierhouse.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | chief | บ้านผู้ใหญ่ | — | world/interiors/chief.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | florist | เรือนดอกไม้ | — | world/interiors/florist.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | sound | บ้านช่างเสียง | — | world/interiors/sound.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | radio | หอวิทยุ | — | world/interiors/radio.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | homemaprang | บ้านมะปราง | — | world/interiors/homemaprang.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | homenatee | บ้านนที | — | world/interiors/homenatee.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | homebusaba | บ้านบุษบา | — | world/interiors/homebusaba.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | homephakin | บ้านภาคิน | — | world/interiors/homephakin.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | homeploy | บ้านพลอย | — | world/interiors/homeploy.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | hometham | บ้านหมอธาม | — | world/interiors/hometham.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | homeing | บ้านอิง | — | world/interiors/homeing.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | homeit | บ้านอิฐ | — | world/interiors/homeit.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | homejune | บ้านจูน | — | world/interiors/homejune.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | homejet | บ้านเจตน์ | — | world/interiors/homejet.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | housea | บ้านแบบa | — | world/interiors/housea.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | houseb | บ้านแบบb | — | world/interiors/houseb.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | housec | บ้านแบบc | — | world/interiors/housec.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | housed | บ้านแบบd | — | world/interiors/housed.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| rooms | merchant | เรือเร่ | — | world/interiors/merchant.mjs | เสร็จ (พอใช้) · starter/src/art/models/rooms.ts |
| mines | yard | เหมืองท้ายอู่ | seed / 1–30 | world/mines.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| mines | tide | เหมืองน้ำลด | seed / 1–30 | world/mines.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | newyear | เช้าปีใหม่ริมคลอง | ผลิ 1 | world/festivals/newyear.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | tea | งานน้ำชาใต้ใบบัว | ผลิ 7 | world/festivals/tea.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | flowers | เทศกาลดอกไม้ (เดิม) | ผลิ 9 | world/festivals/flowers.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | sweets | วันขนมแทนใจ | ผลิ 15 | world/festivals/sweets.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | rowing | แข่งเรือพายชิงธง (รอบต้นปี) | ผลิ 19 | world/festivals/rowing.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | feast | ประชันสำรับ | ผลิ 23 | world/festivals/feast.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | opening | วันเปิดคลอง | ร้อน 1 | world/festivals/opening.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | hen | ประกวดไก่งาม | ร้อน 8 | world/festivals/hen.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | mud | ศึกปาโคลน | ร้อน 13 | world/festivals/mud.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | cow | ประกวดโคนม | ร้อน 20 | world/festivals/cow.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | fireworks | คืนดอกไม้ไฟ (เดิม) | ร้อน 24 | world/festivals/fireworks.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | bells | คืนเสียงระฆัง (เดิม) | ร่วง 4 | world/festivals/bells.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | harvest | งานเก็บเกี่ยว แกงหม้อรวม (เดิม) | ร่วง 10 | world/festivals/harvest.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | moon | คืนชมจันทร์ | ร่วง 13 | world/festivals/moon.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | regatta | แข่งเรือพายชิงธง (รอบปลายปี) | ร่วง 19 | world/festivals/regatta.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | sheep | ประกวดแกะขนฟู | ร่วง 22 | world/festivals/sheep.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | dog | วันหมาสวน | หนาว 10 | world/festivals/dog.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | thanks | วันขอบคุณ (เดิม) | หนาว 14 | world/festivals/thanks.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | stars | คืนโคมดาว | หนาว 24 | world/festivals/stars.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| festivals | farewell | ส่งท้ายปี | หนาว 30 | world/festivals/farewell.mjs | เสร็จ (พอใช้) · starter/src/art/models/venues.ts |
| map | valley | ผังทรงคนอง | map/minimap | world/map.mjs | เสร็จ · starter/src/art/map/valley.webp |
| icons | turnip | หัวผักกาด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | potato | มันฝรั่ง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | cabbage | กะหล่ำปลี | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | strawberry | สตรอว์เบอร์รี | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | tomato | มะเขือเทศ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | corn | ข้าวโพด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | pineapple | สับปะรด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | pumpkin | ฟักทอง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | eggplant | มะเขือม่วง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | yam | มันเทศ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | grapes | องุ่น | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | apple | แอปเปิล | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | marigold | ดาวเรือง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | zinnia | บานชื่น | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | sunflower | ทานตะวัน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | butterflypea | อัญชัน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | ixora | เข็มแดง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | radish | หัวไชเท้า | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | morningglory | ผักบุ้ง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | cucumber | แตงกวา | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | chili | พริก | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | watermelon | แตงโม | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | lemongrass | ตะไคร้ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | carrot | แครอท | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | spinach | ผักโขม | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | fodder | หญ้าเลี้ยงสัตว์ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | kumquat | ส้มจี๊ด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | hoe | จอบ | level | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | can | บัวรดน้ำ | level | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | sickle | เคียว | level | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | axe | ขวาน | level | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | hammer | ค้อน | level | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | rod | เบ็ด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | brush | แปรง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | pail | ถังรีดนม | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | shears | กรรไกร | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | basket | ตะกร้า | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | bag | กระเป๋า | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | bell | กระดิ่ง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | medicine | ยาสัตว์ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | tonic | ยาบำรุงแม่พันธุ์ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | ball | ลูกบอล | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | flute | ขลุ่ย | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | key | กุญแจคู่ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | feed | อาหารไก่ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | hay | หญ้าแห้ง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | pellets | อาหารปลา | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | disc | จานร่อน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | saddle | กระเป๋าอาน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedmarigold | ซองดาวเรือง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedzinnia | ซองบานชื่น | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedsunflower | ซองทานตะวัน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedbutterflypea | ซองอัญชัน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedixora | ซองเข็มแดง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedradish | ซองหัวไชเท้า | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedmorningglory | ซองผักบุ้ง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedcucumber | ซองแตงกวา | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedcabbage | ซองกะหล่ำปลี | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedstrawberry | ซองสตรอว์เบอร์รี | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedchili | ซองพริก | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedtomato | ซองมะเขือเทศ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedcorn | ซองข้าวโพด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedwatermelon | ซองแตงโม | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedpumpkin | ซองฟักทอง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedeggplant | ซองมะเขือม่วง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedlemongrass | ซองตะไคร้ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedcarrot | ซองแครอท | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedyam | ซองมันเทศ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedspinach | ซองผักโขม | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedfodder | ซองหญ้าเลี้ยงสัตว์ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seedkumquat | ซองส้มจี๊ด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | egg | ไข่ | grade | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | milk | นม | grade | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | wool | ขนแกะ | grade | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | mayo | มายองเนส | grade | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | cheese | ชีส | grade | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | yarn | ไหมพรม | grade | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | scrap | แร่ขยะ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | copper | ทองแดง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | silver | เงิน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | gold | ทอง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | canalstar | ดาวคลอง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | flake | เกล็ดน้ำ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | shimmer | ประกายคลอง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | gift | ของขวัญ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | necklace | สร้อย | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | bracelet | กำไล | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | ring | แหวน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | earring | ต่างหู | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | goldseed | เมล็ดคูนทอง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | indigoseed | เมล็ดคราม | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | wrapping | กระดาษห่อ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | flour | แป้ง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | oil | น้ำมัน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | paste | เครื่องแกง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | wood | ไม้ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | coin | เหรียญแข่งเรือ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | boot | รองเท้าเก่า | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | tin | กระป๋อง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | bottle | ขวดจดหมาย | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | letter | จดหมาย | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | invite | คำเชิญ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | notice | ใบแจ้งจากร้าน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | cure | ยาฟื้นพลัง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | boost | ยาฟื้นพลังพิเศษ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | relief | ยาลดล้า | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | refresh | ยาลดล้าพิเศษ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | journal | สมุดแดง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | photo | รูปถ่าย | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | tape | เทป | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | garland | มาลัย | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | paddle | ไม้พาย | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | gem | อัญมณี | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | burnt | อาหารพัง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | knife | มีด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | pan | กระทะ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | pot | หม้อ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | oven | เตาอบ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | blender | เครื่องปั่น | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | roller | ไม้นวด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | seasoning | เครื่องปรุงรส | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | omelet | ไข่เจียวพริกสวน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | gratin | มะเขืออบชีส | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | steamed | ปลานึ่งตะไคร้ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | warmmilk | นมสดอุ่น | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | springegg | ไข่ต้มบ่อน้ำอุ่น | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | soup | แกงจืดหัวไชเท้า | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | curry | แกงฟักทอง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | salad | สลัดสวน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | stirfry | ผักบุ้งไฟแดง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | pickles | แตงกวาดอง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | toast | ขนมปังชีส | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | cake | เค้กสตรอว์เบอร์รี | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | jam | แยมสตรอว์เบอร์รี | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | juice | น้ำส้มจี๊ด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | tea | ชาอัญชัน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | lemonade | น้ำผึ้งมะนาว | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | smoothie | แตงโมปั่น | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | pudding | พุดดิ้งนม | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | tart | ทาร์ตข้าวโพด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | pie | พายฟักทอง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | pancake | แพนเค้กน้ำผึ้ง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | noodles | บะหมี่ผักโขม | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | pasta | พาสต้ามะเขือเทศ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | roast | มันเผา | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | rice | ข้าวผัดไข่ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | porridge | ข้าวต้มปลา | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | grill | ปลาย่าง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | fritter | ข้าวโพดทอด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | chips | มันทอด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | stew | สตูเห็ด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | skewer | ผักเสียบไม้ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | dumpling | เกี๊ยวเห็ด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | hotpot | แกงหม้อรวม | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | wrap | กะหล่ำปลีห่อไข่ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | muffin | มัฟฟินแครอท | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | biscuit | คุกกี้ดอกไม้ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | buns | ซาลาเปาเห็ด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | nipa | ขนมจาก | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | icecream | ไอศกรีมนม | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | fence | รั้ว | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | stump | ตอไม้ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | branch | กิ่งไม้ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | stone | หินเล็ก | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | boulder | หินใหญ่ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | weed | วัชพืช | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | boat | เรือพาย | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | bench | ม้านั่ง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | lamp | โคมไฟ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | sign | ป้าย | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | mailbox | ตู้จดหมาย | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | bed | เตียง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | doublebed | เตียงคู่ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | fridge | ตู้เย็น | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | stove | เตา | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | radio | วิทยุ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | chest | หีบ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | cupboard | ตู้เก็บของ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | table | โต๊ะ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | chair | เก้าอี้ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | bookshelf | ชั้นหนังสือ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | calendar | ปฏิทิน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | fireplace | เตาผิง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | phone | โทรศัพท์ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | incubator | ตู้ฟัก | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | churn | เครื่องมายองเนส | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | press | เครื่องชีส | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | spinner | เครื่องปั่นไหม | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | counter | เคาน์เตอร์ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | trough | รางอาหาร | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | ladder | บันได | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | pit | จุดตก | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | flag | ธง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | lantern | โคมดาว | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | banner | ธงราว | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | drum | กลอง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | trophy | ถ้วยรางวัล | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | buoy | ทุ่น | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | shoot | หน่อไม้ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | mushroom | เห็ด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | berries | ผลไม้ป่า | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | redherb | สมุนไพรแดง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | blueherb | สมุนไพรฟ้า | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | greenherb | สมุนไพรเขียว | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | honey | น้ำผึ้ง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | nipafruit | ลูกจาก | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalhen | ไก่ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalchick | ลูกเจี๊ยบ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalcow | วัว | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalcalf | ลูกวัว | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalsheep | แกะ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animallamb | ลูกแกะ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalhorse | ลมใต้ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalfoal | ลูกม้า | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animaldog | ข้าวตัง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalbarb | ปลาตะเพียน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalseabass | ปลากะพง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalsnakehead | ปลาช่อน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalkoi | ปลาคาร์ป | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalcatfish | ปลาดุก | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalgourami | ปลากระดี่ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalrain | หยดฝน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalleaf | ใบอ่อน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalstem | สายบัว | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalpod | ฝักบัว | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalpollen | เกสร | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalmist | หมอกเช้า | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalroot | รากแก้ว | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalturtle | เต่าเฒ่า | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animaltilapia | ปลานิล | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalcarp | ปลาไน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalcatla | ปลากระโห้ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalclimbingperch | ปลาหมอ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalmullet | ปลากระบอก | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalneedlefish | ปลาเข็ม | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalgoby | ปลาบู่ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animaleel | ปลาไหล | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalpangasius | ปลาสวาย | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animaltrevally | ปลากะมง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalpomfret | ปลาจาระเม็ด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalsnapper | ปลากะพงแดง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalmackerel | ปลาทู | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalarcher | ปลาเสือพ่นน้ำ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalfeatherback | ปลากราย | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalloach | ปลาหมู | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalray | ปลากระเบน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalbetta | ปลากัด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalmoonfin | ครีบจันทร์ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalsunscale | เกล็ดตะวัน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalreedking | ราชากอจาก | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalfogcarp | ไนหมอก | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalpearlray | กระเบนมุก | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | animalthunderbarb | ตะเพียนสายฟ้า | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | a | ทำ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | b | ใช้ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | menu | เมนู | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | sun | แดด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | rain | ฝน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | storm | พายุ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | fog | หมอก | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | blizzard | พายุหนาว | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | spring | ใบไม้ผลิ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | summer | ร้อน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | autumn | ใบไม้ร่วง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | winter | หนาว | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | black | หัวใจดำ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | purple | หัวใจม่วง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | sky | หัวใจฟ้า | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | green | หัวใจเขียว | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | yellow | หัวใจเหลือง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | orange | หัวใจส้ม | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | red | หัวใจแดง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | sick | ป่วย | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | hungry | หิว | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | happy | สุข | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | pregnant | ตั้งท้อง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | pin | หมุด | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | shop | ร้านค้า | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | farm | ไร่ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | dock | ท่าเรือ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | person | คน | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | map | แผนที่ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | settings | ตั้งค่า | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | save | บันทึก | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | back | กลับ | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | energy | พลัง | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| icons | whistle | ผิวปาก | — | ui/icons.mjs | เสร็จ (พอใช้) · starter/src/art/icons.ts |
| portraits | natee | นที | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | maprang | มะปราง | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | saeng | แสง | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | or | อ้อ | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | bua | บัวผัน | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | phanadet | เดช | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | pen | เพ็ญ | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | son | สน | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | kheng | ลุงเข่ง | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | waree | วารี | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | ploy | พลอย | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | phop | ภพ | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | lamiet | ป้าละเมียด | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | phrae | แพร | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | chit | ชิด | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | chan | พี่จันทร์ | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | nueng | หนึ่ง | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | dao | ดาว | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | niam | ยายเนียม | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | kuea | เกื้อ | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | kaem | แก้ม | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | tong | ช่างโต้ง | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | som | ส้ม | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | ladda | ลัดดา | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | sombat | ผู้ใหญ่สมบัติ | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | jet | เจตน์ | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | busaba | บุษบา | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | nuan | นวล | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | waew | ครูแววดาว | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | piak | เปี๊ยก | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | mai | ไหม | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | tham | หมอธาม | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | ing | อิง | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | khun | ขุน | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | pim | พิม | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | chai | ชัย | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | phakin | ภาคิน | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | june | จูน | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | boon | บูรณ์ | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | it | อิฐ | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | pan | ป่าน | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | arunee | อรุณี | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | rung | รุ้ง | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | hin | หิน | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | kan | กานต์ | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | yaibua | ยายบัว | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | king | กิ่ง | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | yodfon | หยดฝน | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | sampao | เฮียสำเภา | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | khram | คราม | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| portraits | monk | หลวงตา | normal/smile/sad/shock | ui/portraits.mjs | เสร็จ (พอใช้ · ภาพจากโมเดล 3D ถ้ายังไม่มีภาพ 2D) · starter/src/art/portraits3d.ts |
| screens | title | เริ่มเกม | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | hud | ควบคุม | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | dialogue | บทสนทนา | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | bag | กระเป๋า | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | wheel | วงล้อเครื่องมือ | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | map | แผนที่ | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | shop | ร้านค้า | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | people | สมุดชาวบ้าน | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | animals | สมุดสัตว์ | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | summary | สรุปฟาร์ม | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | calendar | ปฏิทิน | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | cooking | ทำอาหาร | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | fishing | ตกปลา | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | save | เซฟ | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | settings | ตั้งค่า | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | result | ประเมิน | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | journal | สมุดปู่ | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | radio | วิทยุ | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | letters | จดหมาย | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | menu | เมนู | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | fishbook | สมุดปลา | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| screens | shipping | ของที่ส่ง | 844×390 / 390×844 | ui/screens/index.mjs | ยังไม่ทำ |
| fx | rain | ฝน | — | fx/index.mjs | เสร็จ (พอใช้) · starter/src/art/fx.ts |
| fx | storm | พายุ | — | fx/index.mjs | เสร็จ (พอใช้) · starter/src/art/fx.ts |
| fx | fog | หมอก | — | fx/index.mjs | เสร็จ (พอใช้) · starter/src/art/fx.ts |
| fx | leaves | ใบไม้ร่วง | — | fx/index.mjs | เสร็จ (พอใช้) · starter/src/art/fx.ts |
| fx | fireflies | หิ่งห้อย | — | fx/index.mjs | เสร็จ (พอใช้) · starter/src/art/fx.ts |
| fx | fireworks | ดอกไม้ไฟ | — | fx/index.mjs | เสร็จ (พอใช้) · starter/src/art/fx.ts |
| fx | dust | ฝุ่นดิน | — | fx/index.mjs | เสร็จ (พอใช้) · starter/src/art/fx.ts |
| fx | splash | น้ำกระเซ็น | — | fx/index.mjs | เสร็จ (พอใช้) · starter/src/art/fx.ts |
| fx | sparkle | ประกายเก็บของ | — | fx/index.mjs | เสร็จ (พอใช้) · starter/src/art/fx.ts |
| fx | hearts | หัวใจลอย | — | fx/index.mjs | เสร็จ (พอใช้) · starter/src/art/fx.ts |
| fx | smoke | ควัน | — | fx/index.mjs | เสร็จ (พอใช้) · starter/src/art/fx.ts |
| sky | spring | ใบไม้ผลิ | dawn/noon/dusk/night × sun/rain/storm/fog/blizzard | fx/sky/index.mjs | เสร็จ (พอใช้) · starter/src/art/fx.ts |
| sky | summer | ร้อน | dawn/noon/dusk/night × sun/rain/storm/fog/blizzard | fx/sky/index.mjs | เสร็จ (พอใช้) · starter/src/art/fx.ts |
| sky | autumn | ใบไม้ร่วง | dawn/noon/dusk/night × sun/rain/storm/fog/blizzard | fx/sky/index.mjs | เสร็จ (พอใช้) · starter/src/art/fx.ts |
| sky | winter | หนาว | dawn/noon/dusk/night × sun/rain/storm/fog/blizzard | fx/sky/index.mjs | เสร็จ (พอใช้) · starter/src/art/fx.ts |
| sfx | hoe | จอบ | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | can | บัวรดน้ำ | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | sickle | เคียว | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | axe | ขวาน | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | hammer | ค้อน | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | step | ฝีเท้า | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | hen | ไก่ | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | chick | ลูกเจี๊ยบ | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | cow | วัว | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | sheep | แกะ | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | horse | ม้า | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | dog | สุนัข | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | water | น้ำ | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | rain | ฝน | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | bell | ระฆัง | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | click | กดปุ่ม | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | confirm | ยืนยัน | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | cancel | ย้อนกลับ | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | rod | เบ็ด | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | brush | แปรง | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | pail | รีดนม | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | shears | กรรไกร | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| sfx | whistle | ผิวปาก | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| music | spring | เช้ากล้าอ่อน | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| music | summer | ลมจากท่า | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| music | autumn | รวงส้ม | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| music | winter | ม่านคลอง | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| music | night | เงาจันทร์ | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| music | festival | ลานเรือ | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
| music | shop | ร้านริมทาง | — | audio/index.mjs | เสร็จ (พอใช้ · สังเคราะห์สด ยังไม่ได้ฟังด้วยหู) · starter/src/audio/index.ts |
