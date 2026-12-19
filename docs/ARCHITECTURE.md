# สถาปัตยกรรม starter/ — ทรงคนอง Valley

อัปเดตล่าสุด: เฟส 0 (19 ธ.ค. 2026)

## ภาพรวม

`starter/` คือโปรเจกต์ใหม่ (Vite + TypeScript + three@0.180.0 + @dimforge/rapier3d-compat) ที่ระบบเกมทั้งหมดของ HARVEST_PLAN จะถูกสร้างขึ้น เกมเดิมใน `dist/` และ `readable/` เป็นของอ้างอิงเท่านั้น ห้ามแก้

กฎแบ่งชั้น (ห้ามละเมิด):

| ชั้น | โฟลเดอร์ | กติกา |
|---|---|---|
| data | `src/data/` | ตัวเลขสมดุลและค่าภาพทั้งหมดอยู่ที่นี่ที่เดียว ห้ามฝังตัวเลขในโค้ดระบบ |
| sim | `src/sim/`, `src/world/geometry.ts` | กติกาเกมล้วน ห้าม import three.js / DOM, deterministic, สุ่มผ่าน `sim/rng.ts` เท่านั้น ทดสอบด้วย vitest ได้โดยไม่มีภาพ |
| assets | `src/assets/registry.ts` | ทางเดียวที่โค้ดเกมขอชิ้นงานภาพ ห้าม import `models/` หรือ `crops/` ตรง ๆ |
| world | `src/world/` | รูปแบบข้อมูลโซน (`types.ts`), ตัวโหลด (`zones.ts`), โซนทดสอบ (`testZones/`) |
| render | `src/render/`, `src/engine/`, `src/camera/` | แปลงสถานะ sim เป็นภาพ ไม่มีกติกาเกม |
| physics | `src/physics/` | Rapier: ผู้เล่นแบบ kinematic character controller, ray กล้อง |
| input | `src/input/` | แหล่งอินพุต (เฟส 1 จะเป็น action map เดียวสำหรับ touch/คีย์บอร์ด/จอยเกม) |
| ui | `src/ui/` | HUD และป้าย HTML ภาษาไทย สี/ระยะเป็น CSS token |
| ตัวเชื่อม | `src/game.ts`, `src/main.ts`, `src/debug.ts` | ประกอบทุกชั้น, URL ดีบัก, `window.__valley` สำหรับเทสต์ |

## ชั้นกลางชิ้นงาน (`assets/registry.ts`)

```ts
import * as assets from './assets/registry'
const obj = assets.make('buildings', 'grandpa', { level: 1 }) // หมวด, id, options
assets.sizeOf(obj)        // { width, depth, height } เมตร
assets.animate(obj, 'walk', t)
assets.dispose(obj)
assets.missingAssets()    // รายการที่ถูกขอแต่ยังไม่มีของจริง
```

- แผนที่ "หมวด → ไฟล์" อยู่ใน `src/data/assets.ts` ตรงกับคอลัมน์ไฟล์ใน `docs/ASSETS.md`
- โหลดด้วย `import.meta.glob` แบบ eager จาก `models/{flowers,animals,buildings,characters,props,nature}.mjs` และ `crops/{crops,harvest}.mjs` ไฟล์ที่ยังไม่มีจะถูกข้าม เมื่อทีมภาพ merge ไฟล์เข้ามา build/dev ครั้งถัดไปจะใช้ของจริงเอง **โดยไม่ต้องแก้โค้ดระบบ**
- ไม่มีโมดูล / ไม่มี id / option ที่ของจริงยังไม่รองรับ → คืนกล่องสีชั่วคราว ขนาดจาก `PLACEHOLDER_BY_ID` หรือ `PLACEHOLDER_BY_CATEGORY` พร้อมป้ายชื่อ และจดลงรายการที่ขาด (เหตุผล `no-module` / `no-id` / `bad-option`)
- ทั้งของจริงและกล่องชั่วคราวมีสัญญาเดียวกัน: จุดกำเนิดกลางฐาน หัน +Z, `userData.size`, `userData.anchors`
- Vite ตั้ง `resolve.dedupe = ['three']` และ `server.fs.allow = ['..']` ให้โมดูลนอก `starter/` ใช้ three สำเนาเดียว

## รูปแบบข้อมูลโซน (`world/types.ts`)

`ZoneData = { id, name, size:[w,d], spawn, water: ZoneRect[], objects: ZoneObject[], plots: ZonePlot[], exits: ZoneExit[] }`
พิกัดเป็นเมตรบนระนาบ XZ จุดกำเนิดกลางโซน `ZoneObject = { key, category, id, options?, at:[x,z], rot?, solid?, label? }`

- `world/zones.ts` โหลด `world/zones/*.mjs` (export `default` หรือ `zone`) ถ้ามี id ตรงกันจะทับโซนทดสอบใน `src/world/testZones/` ทันที
- `render/zoneView.ts` สร้างพื้นหญ้า (ตัดร่องน้ำด้วย `groundCells`), collider, วัตถุผ่าน registry, เงาสัมผัส และป้าย จากข้อมูลล้วน ๆ
- **ข้อเสนอถึงทีมแผนที่:** HARVEST_PLAN/ASSETS.md ระบุเพียงชื่อไฟล์ `world/zones/zNN-*.mjs` ไม่ได้กำหนดโครงข้อมูล จึงใช้โครงนี้เป็นสัญญา ถ้าของจริงใช้โครงอื่น ให้เขียนตัวแปลงใน `world/zones.ts` ที่เดียว

## ลูปและฟิสิกส์

- `engine/loop.ts`: fixed timestep 60 Hz (`FIXED_DT`) สำหรับ sim/physics แล้ว interpolate ตำแหน่งตอนวาด
- `physics/physics.ts`: รอ `RAPIER.init()` ก่อนเริ่มลูป, capsule + `KinematicCharacterController` (autostep 0.25 ม., snap-to-ground, slide), กลุ่มชน `SOLID` (บังผู้เล่นและกล้อง) กับ `BLOCK` (กันเดินอย่างเดียว: ผิวน้ำ ขอบโซน)
- `camera/followCamera.ts`: ระยะซูม 7.35 (3.4–16), ยิง ray จากเป้าไปหากล้อง ชนแล้วร่นเข้า 0.25

## ค่าภาพอ้างอิง

ทั้งหมดอยู่ใน `src/data/visual.ts` ตาม Handoff.pdf หน้า 2–3 (FOV 48, near 0.08, far 150, แสงอาทิตย์ (−12,14,9) เข้ม 2, hemisphere 1.75, เงา PCF 1024 ขอบ ±17 bias −0.0005, หมอก 14–84, ท้องฟ้าทรงกลมรัศมี 100, หญ้า canvas 512 วงรี 6,400 seed 2805, pixel ratio 0.65/1/1.35)

## การทดสอบ

| ชุด | คำสั่ง (ใน `starter/`) | ครอบคลุม |
|---|---|---|
| typecheck | `npm run typecheck` | ทั้ง src และ tests |
| unit | `npm test` | sim, geometry โซน, registry (ใช้โมดูลจริงจาก models/ crops/), debug params |
| e2e | `npm run e2e` | Playwright ผ่าน Edge ในเครื่อง 3 โปรเจกต์: desktop 1280×720, mobile-landscape 844×390 touch, mobile-portrait 390×844 touch; ภาพลง `docs/shots/phase-N/` |
| build | `npm run build` | tsc + vite build |

URL ดีบัก (เฉพาะ dev หรือ build ที่ตั้ง `VITE_DEBUG=1`): `?time=HH:MM`, `?quality=low|mid|high`, `?zone=<id>` — จะเพิ่มตาม HARVEST_PLAN 13.5 ในเฟสถัดไป
