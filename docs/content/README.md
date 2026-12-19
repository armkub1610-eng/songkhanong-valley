# docs/content — บทของทรงคนอง Valley (เขียนโดย GPT)

อ่านก่อนเขียน: docs/CAST_AND_TOWN.md ทั้งไฟล์ (ตัวละคร น้ำเสียง ฉากหัวใจ เนื้อเรื่อง), docs/HARVEST_PLAN.md หัวข้อ 10–12 (มิตรภาพ เทศกาล ระบบเสริม), starter/src/data/dialogue/lines.ts (บทที่มีแล้ว ห้ามซ้ำ ใช้ id ตัวละครชุดเดียวกัน), starter/src/data/villagers.ts (id ทั้ง 35 คน)

กติกา: ภาษาไทยธรรมชาติ ประโยคสั้น อ่านบนมือถือได้ (ไม่เกิน 60 ตัวอักษรต่อบรรทัด), เป็นของทรงคนองเองทั้งหมด ห้ามใช้ชื่อ บท หรือเหตุการณ์จากเกมอื่น, ตัวละครทุกคนเป็นผู้ใหญ่ เนื้อหาเหมาะทุกวัย ไม่มีเนื้อหาทางเพศ, ใช้ `{player}` แทนชื่อผู้เล่น, ไฟล์เป็น JSON UTF-8 ที่ parse ได้

| ไฟล์ | เนื้อหา | รูปแบบ |
|---|---|---|
| `romance/<id>.json` (ploy, ing, rin, june, bua, maprang) | บทคู่จีบ 64 บรรทัด | `{"id","lines":[{"season":"spring|summer|autumn|winter","heart":"black|purple|blue|green|yellow|orange|red","text"}],"gift":{"loved","liked","neutral","disliked","hated"},"birthday":"","married":[""]}` (heart แบ่ง 4 ช่วง: black-purple, blue-green, yellow-orange, red ช่วงละ 4 ฤดู × 3 บรรทัด = 48 + gift 5 + birthday 1 + หลังแต่งงาน 10) |
| `hearts/<id>.json` | ฉากหัวใจ 4 ฉากตามตารางใน CAST_AND_TOWN หัวข้อ 4 | `{"id","events":[{"level":"purple|blue|yellow|orange","place","time","script":[{"speaker":"<id>|player|narration","text","face":"normal|smile|shy|sad"}],"choices":[{"text","delta":30,"reply":[...]},{"text","delta":-10,"reply":[...]}]}]}` ฉากละ 12–25 บรรทัด |
| `rivals/<pair>.json` | ฉากคู่แข่ง 4 ฉากต่อคู่ (6 คู่ใน CAST_AND_TOWN) | เหมือน hearts ไม่มี choices |
| `festivals.json` | 20 เทศกาล (HARVEST_PLAN 11) | `{"<festivalId>":{"announce":"","villagers":{"<id>":"บทของคนนั้นในงาน"}}}` ครบ 35 คน |
| `letters.json` | จดหมาย 40 ฉบับ (ใบแจ้งร้าน คำเชิญ จากชาวบ้าน) | `[{"id","from","trigger","text"}]` |
| `radio.json` | วิทยุ 4 ช่อง: พยากรณ์ 6 แบบอากาศ × 4 ฤดู, ข่าวชุมชน 30, สอนทำสวน/สูตรอาหาร 28, ละครวิทยุ 12 ตอน | `{"forecast":{},"news":[],"tips":[],"drama":[]}` |
| `events.json` | เหตุการณ์สุ่ม 30 เรื่อง (HARVEST_PLAN 12.4) | `[{"id","condition","script":[...],"reward"}]` |
| `items.json` | คำอธิบายสั้นของพืช ผลผลิต ปลา แร่ อาหาร เครื่องมือ (ไม่เกิน 40 ตัวอักษร) | `{"<itemId>":"คำอธิบาย"}` ใช้ id จาก starter/src/data/items.ts และ crops.ts |
| `endings.json` | บทส่งท้าย "บ้านของเรา" ของคู่สมรส 6 คน + ฉากประเมิน 3 ปี (ชาวบ้านแต่ละคนพูดถึงผู้เล่น 2 แบบ: ผ่าน/ไม่ผ่าน) | `{"spouse":{"<id>":""},"evaluation":{"<id>":{"pass","fail"}}}` |


## ช่อง face
ใช้ได้ 6 ค่า: `normal` `smile` `shy` `sad` `angry` `surprised` (ดู CAST_AND_TOWN 5.1) บทตอบรับของขวัญต้องใช้สีหน้าตามตารางระดับความชอบ
