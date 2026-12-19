# PROGRESS — ทรงคนอง Valley (feat/harvest-systems)

อัปเดต: 19 ธ.ค. 2026

## เฟสปัจจุบัน

**เฟส 0 เสร็จ** → กำลังทำ **งานด่วน: ภาพ starter/ ให้เท่าต้นฉบับ dist/** (คั่นก่อนเฟส 1) แล้วตามด้วย **งานตรวจคุณภาพชิ้นงาน (docs/ART_REVIEW.md)** จากนั้นจึงเฟส 1

## สิ่งที่เสร็จ

### เฟส 0 — milestone CLAUDE.md / Handoff.pdf หน้า 3
- `starter/` ใหม่: Vite 8 + TypeScript 7 + three 0.180.0 + @dimforge/rapier3d-compat 0.21 (มี lockfile)
- แยกชั้น data / sim / assets / world / render / physics / input / ui (ดู `docs/ARCHITECTURE.md`)
- ชั้นกลางชิ้นงาน `starter/src/assets/registry.ts` + โซนทดสอบ `z01-farm` รูปแบบ `ZoneData`
- ฉากเดินสำรวจได้: ผู้เล่น (Rapier character controller, fixed 60 Hz + interpolate), กล้องตามตัวพร้อมกันทะลุ, คลอง+น้ำ shader, ท้องฟ้า/แสงตามเวลา, แปลงดินแห้ง/พรวน/เปียก, ป้ายไทย, เลือกคุณภาพภาพ
- เกณฑ์ตรวจรับครบ 7 ข้อ: ดูตารางใน `starter/README.md` หลักฐานภาพ `docs/shots/phase-0/` (27 ภาพ × 3 ขนาดจอ)
- เทสต์: unit 16 ผ่าน, e2e 27 ผ่าน (desktop 1280×720, touch 844×390, touch 390×844), typecheck + build ผ่าน

## ตารางความครบของระบบ (HARVEST_PLAN หัวข้อ 2)

ทุกแถว 1–26 ยังไม่เริ่ม (เฟส 0 เป็นฐานภาพ/โครงสร้างเท่านั้น)

## สิ่งที่ค้าง

1. งานด่วน parity ภาพกับ dist/ (รายการข้อต่างจะจดด้านล่างเมื่อถ่ายภาพเทียบแล้ว)
2. งานตรวจคุณภาพชิ้นงาน crops/ models/ → `docs/ART_REVIEW.md`, branch `art/review-<หมวด>`, PR ทีละหมวด
3. เฟส 1 ควบคุมมือถือ + HUD + action map เดียว

## ชิ้นงานที่ยังขาด (registry คืนกล่องชั่วคราว)

| หมวด/id | ใช้ที่ | เหตุผล |
|---|---|---|
| nature/cassia | ต้นคูนใหญ่ โซนสวนกลาง | ยังไม่มี `models/nature.mjs` |
| nature/mango | ต้นมะม่วง โซนสวนกลาง | ยังไม่มี `models/nature.mjs` |
| nature/rock | หิน โซนสวนกลาง | ยังไม่มี `models/nature.mjs` |

โซนที่ยังเป็นโซนทดสอบ: `z01-farm` (ยังไม่มี `world/zones/`)

## การตัดสินใจที่ทำเอง

- **ที่ตั้งโปรเจกต์:** clone repo ไว้ที่ `Documents/songkhanong-valley` เพราะโฟลเดอร์ชั่วคราวของแอปมี path ยาวเกินขีดจำกัด Windows (clone ไม่ผ่าน)
- **Playwright:** ไม่มี Playwright MCP / Chrome DevTools MCP / Context7 ใน session นี้ จึงใช้ `@playwright/test` ขับ Microsoft Edge ที่ติดตั้งในเครื่อง (`channel: 'msedge'`, ไม่ดาวน์โหลดเบราว์เซอร์เพิ่ม) และตรวจ API จากไฟล์ type ใน `node_modules` แทน Context7
- **รูปแบบโซน:** แผนไม่ได้กำหนดโครงข้อมูลของ `world/zones/*.mjs` จึงกำหนด `ZoneData` เอง (ดู ARCHITECTURE) ถ้าของจริงต่างไป ให้เขียนตัวแปลงใน `world/zones.ts`
- **registry โหลดแบบ eager glob:** ไฟล์ชิ้นงานใหม่ถูกใช้เองโดยไม่แก้โค้ดระบบ; แลกกับ bundle ใหญ่ (จะแยกโหลดเฟส 13)
- **collider หมวด nature:** ของจริงชนแค่ลำต้น (≤0.45 ม.) กล่องชั่วคราวชนเต็มกล่อง
- **ป้ายของสิ่งสูง** ลอยไม่เกิน 2.4 ม. เพื่อให้อยู่ในจอที่กล้องมุมเฉียง
- **ป้ายแปลง** แสดงเฉพาะแปลงที่เลือก (กันป้ายซ้อนกัน)
- **พื้นผิวดิน/หญ้า** สร้างด้วย Canvas เอง ยังไม่ใช้ `readable/soil.jpg`

## ข้อขัดแย้งกับ CLAUDE.md / แผน

- CLAUDE.md ให้แยกโมดูล `plant` ที่สร้างต้นไม้/ใบเอง แต่คำสั่งงานห้ามวาดโมเดลเอง → เฟส 0 ใช้ต้นไม้เป็นกล่องชั่วคราวผ่าน registry (งานด่วน parity อนุญาตให้ย้ายตัวสร้างโมเดลของเกมเดิมมาเป็นตัวแทนผ่าน registry)
- คำสั่งแรกห้ามแตะ `crops/` `models/` แต่งานตรวจคุณภาพชิ้นงานสั่งให้แก้ชิ้นที่ไม่ผ่านบน branch `art/review-<หมวด>` → ถือคำสั่งหลังเป็นข้อยกเว้นเฉพาะงานนั้น

## คำสั่งรัน/เทสต์ (ใน `starter/`)

```
npm ci && npm run typecheck && npm test && npm run e2e && npm run build
npm run dev     # http://127.0.0.1:5173/?time=18:30&quality=low
```
เกมเดิม: ที่โฟลเดอร์ราก `python -m http.server 8000 --bind 127.0.0.1` → `/dist/`

## สิ่งที่ต้องถามผู้ใช้

- (ยังไม่มี)
