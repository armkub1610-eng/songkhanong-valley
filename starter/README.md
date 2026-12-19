# ทรงคนอง Valley — starter

โปรเจกต์ใหม่ของระบบเกมทั้งหมด (Vite + TypeScript + three@0.180.0 + Rapier) เกมเดิมใน `../dist` และ `../readable` เป็นของอ้างอิง ห้ามแก้ ทำงานในเครื่องเท่านั้น ไม่เผยแพร่

## คำสั่ง

```
npm ci            # ติดตั้งตาม lockfile
npm run dev       # http://127.0.0.1:5173
npm run typecheck
npm test          # unit test (vitest)
npm run e2e       # Playwright ผ่าน Microsoft Edge ในเครื่อง: desktop + มือถือ touch 844×390 และ 390×844
npm run build     # tsc + vite build → dist/
```

## การควบคุม (เฟส 0)

เดิน WASD/ลูกศร · วิ่ง Shift · ลากเมาส์หมุนกล้อง · ล้อเมาส์ซูม · R รีเซ็ตกล้อง · E/Space รดน้ำ-ทำให้แห้ง · T พรวนดิน · แตะแปลงเพื่อเลือก
URL ดีบัก (เฉพาะ dev): `?time=18:30` `?quality=low|mid|high` `?zone=z01-farm`

## ผลตรวจรับเฟส 0 (Handoff.pdf หน้า 3) — 19 ธ.ค. 2026

| เกณฑ์ | ผล | หลักฐาน |
|---|---|---|
| `npm run build` ผ่าน | ผ่าน | tsc ไม่มี error, vite build สำเร็จ |
| เดินชนสิ่งกีดขวางได้ | ผ่าน | e2e "เดินได้และชนสิ่งกีดขวาง", "เดินลงคลองและออกนอกโซนไม่ได้" |
| กล้องไม่ทะลุกำแพง ซูมและรีเซ็ตได้ | ผ่าน | e2e + `docs/shots/phase-0/*-02-camera-wall.png` |
| ป้ายไทยตรงตำแหน่งหลัง resize | ผ่าน | e2e + `*-03-labels-after-resize.png` |
| น้ำเคลื่อนไหว แสงเปลี่ยนตามเวลา | ผ่าน | e2e + `*-04-noon.png` `*-05-dusk.png` `*-06-night.png` |
| สลับดินแห้ง/เปียก | ผ่าน | e2e + `*-07-plot-dry.png` `*-08-plot-wet.png` |
| pixel ratio 0.65 / 1 / 1.35 ปิดเงาระดับต่ำ | ผ่าน | e2e + `*-09-quality-*.png` |

unit 16 ข้อผ่าน, e2e 27 ข้อผ่าน (9 ข้อ × 3 ขนาดจอ), ไม่มี console error

## ข้อจำกัดที่ทราบ

- เฟรมเรตที่เห็นในภาพ (33–54 fps) วัดบน SwiftShader (เรนเดอร์ด้วย CPU) ของเครื่องทดสอบ ยังไม่ใช่ตัวเลขมือถือจริง
- bundle หลัก ~4.9 MB (gzip 1.8 MB) เพราะ Rapier แบบ compat ฝัง WASM และโหลดโมดูลชิ้นงานทั้งหมดแบบ eager — จะแยกโหลดตามโซนในเฟส 13
- ต้นไม้/หิน ยังเป็นกล่องชั่วคราว (ทีมภาพยังไม่ส่ง `models/nature.mjs`)
- เฟส 0 ยังไม่มี touch control (เฟส 1)

รายละเอียดโครงสร้าง: `../docs/ARCHITECTURE.md` · ความคืบหน้า: `../docs/PROGRESS.md`
