# ทรงคนอง Valley — เครดิตและสัญญาอนุญาต

โมเดล ฉาก สัตว์ พืช ลายพื้นหญ้า ไอคอน และ UI ใน `starter/` สร้างจากโค้ดของโปรเจกต์นี้เอง โดยย้ายเทคนิคและตัวเลขมาจากเกมต้นฉบับของโปรเจกต์ (`dist/`, `readable/`) ไม่มีชิ้นงานจากเกมอื่น

## พื้นผิวภาพถ่าย (CC0)

| ไฟล์ใน starter | ชื่อชุด | ผู้สร้าง | ลิงก์ | สัญญาอนุญาต |
|---|---|---|---|---|
| `starter/src/render/legacy/textures/surface.jpg` | Brown Planks 03 (diffuse 1K) | Poly Haven | https://polyhaven.com/a/brown_planks_03 | CC0 1.0 |
| `starter/src/render/legacy/textures/soil.jpg` | Brown Mud 03 (diffuse 1K) | Poly Haven | https://polyhaven.com/a/brown_mud_03 | CC0 1.0 |

สองไฟล์นี้คัดลอกจาก `readable/surface.jpg` และ `readable/soil.jpg` ของเกมต้นฉบับ (ดู `dist/CREDITS.md`) สัญญาอนุญาต: https://polyhaven.com/license · https://creativecommons.org/publicdomain/zero/1.0/

## ตัวละคร

`models/characters.mjs`, `models/appearance.mjs`, `models/core.mjs` — สร้างในโปรเจกต์นี้ (ทีมภาพ)

## ไลบรารี

| ไลบรารี | สัญญาอนุญาต | ลิงก์ |
|---|---|---|
| three.js 0.180.0 | MIT | https://github.com/mrdoob/three.js |
| @dimforge/rapier3d-compat | Apache-2.0 | https://github.com/dimforge/rapier.js |
| Vite, Vitest (เครื่องมือพัฒนา) | MIT | https://vite.dev · https://vitest.dev |
| TypeScript, Playwright (เครื่องมือพัฒนา) | Apache-2.0 | https://www.typescriptlang.org · https://playwright.dev |

## โมเดลภายนอก

ยังไม่มีการใช้โมเดล .glb หรือชุด CC0 ภายนอก (Quaternius, Kenney, KayKit) ถ้าเพิ่มในอนาคตให้จดชื่อชุด ผู้สร้าง ลิงก์ และสัญญาอนุญาตในตารางนี้

## เสียง (starter/src/audio)
เสียงประกอบ 23 เสียงและเพลง 7 เพลงสังเคราะห์สดด้วย Web Audio จากโค้ดใน `starter/src/audio/index.ts` ทำนองแต่งขึ้นใหม่ในโครงการนี้ทั้งหมด ไม่มีไฟล์เสียงหรือตัวอย่างเสียงจากภายนอก
