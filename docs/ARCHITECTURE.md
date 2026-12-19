# สถาปัตยกรรม starter/ — ทรงคนอง Valley

อัปเดตล่าสุด: งานภาพ A–C (19 ธ.ค. 2026)

## ภาพรวม

`starter/` คือโปรเจกต์ใหม่ (Vite + TypeScript + three@0.180.0 + @dimforge/rapier3d-compat) ที่ระบบเกมทั้งหมดของ HARVEST_PLAN จะถูกสร้างขึ้น เกมเดิมใน `dist/` และ `readable/` เป็นของอ้างอิงเท่านั้น ห้ามแก้

กฎแบ่งชั้น (ห้ามละเมิด):

| ชั้น | โฟลเดอร์ | กติกา |
|---|---|---|
| data | `src/data/` | ตัวเลขสมดุลและค่าภาพทั้งหมดอยู่ที่นี่ที่เดียว ห้ามฝังตัวเลขในโค้ดระบบ |
| sim | `src/sim/`, `src/world/geometry.ts` | กติกาเกมล้วน ห้าม import three.js / DOM, deterministic, สุ่มผ่าน `sim/rng.ts` เท่านั้น ทดสอบด้วย vitest ได้โดยไม่มีภาพ |
| art | `src/art/` | เทคนิคการวาดที่ย้ายจากเกมต้นฉบับ (kit, grass, leaf, contactShadow, atmosphere, water, produce), ฉากนิ่ง `garden/backdrop.ts` และโมดูลชิ้นงาน `models/*.ts` ต่อหมวด — ดู `docs/ART_STYLE.md` |
| assets | `src/assets/registry.ts` | ทางเดียวที่โค้ดเกมขอชิ้นงานภาพ: หมวด `characters` มาจาก `models/characters.mjs`; หมวดอื่นมาจาก `src/art/models/` เท่านั้น (ของเก่าใน `models/` `crops/` `world/` ห้ามนำเข้า) |
| world | `src/world/` | รูปแบบข้อมูลโซน (`types.ts`), ตัวโหลด (`zones.ts`), โซนทดสอบ (`testZones/`) |
| render | `src/render/`, `src/engine/`, `src/camera/` | แปลงสถานะ sim เป็นภาพ ไม่มีกติกาเกม |
| physics | `src/physics/` | Rapier: ผู้เล่นแบบ kinematic character controller, ray กล้อง |
| input | `src/input/` | แหล่งอินพุต (เฟส 1 จะเป็น action map เดียวสำหรับ touch/คีย์บอร์ด/จอยเกม) |
| ui | `src/ui/` | HUD และป้าย HTML ภาษาไทย สี/ระยะเป็น CSS token |
| ตัวเชื่อม | `src/game.ts`, `src/main.ts`, `src/debug.ts` | ประกอบทุกชั้น, URL ดีบัก, `window.__valley` สำหรับเทสต์ |

## ชั้นกลางชิ้นงาน (`assets/registry.ts`)

```ts
import * as assets from './assets/registry'
const plant = assets.make('flowers', 'chili', { stage: 'ripe', seed: 3 }) // หมวด, id, options
assets.sizeOf(plant)        // { width, depth, height } เมตร
assets.animate(dog, 'walk', t)
assets.dispose(plant)
assets.missingAssets()      // รายการที่ถูกขอแต่ยังไม่มีของจริง
```

- เพิ่มหมวดใหม่: เขียน `src/art/models/<หมวด>.ts` ที่ export `names`, `make(id, options)`, และถ้ามี `animate`, `dispose`, `options` แล้วลงทะเบียนใน `src/art/models/index.ts` ใช้ id เดียวกับ `docs/ASSETS.md`
- ไม่มีโมดูล / ไม่มี id / option ไม่รองรับ (โยน `RangeError`) → คืนกล่องสีชั่วคราวพร้อมป้ายชื่อ และจดลงรายการที่ขาด (`no-module` / `no-id` / `bad-option`)
- สัญญาเดียวกันทุกชิ้น: จุดกำเนิดกลางฐาน หัน +Z, `userData.size`, `userData.anchors`
- โมเดลประกอบด้วย `kit.part()` แล้ว `bake()` เป็น mesh เดียวต่อกลุ่มที่ขยับได้ ชิ้นจำนวนมากใช้ทรงหยาบ (`BALL_LOW`, `BALL_TINY`, `POST_LOW`, `BLADE`)

## รูปแบบข้อมูลโซน (`world/types.ts`)

`ZoneData = { id, name, size, spawn, backdrop?, colliders?, signs?, water, objects, plots, exits }` พิกัดเป็นเมตรบนระนาบ XZ

- โซนเป็นไฟล์ data ใน `src/world/zones/*.ts` (ตอนนี้มี `z01-farm` = โซน A สวนกลาง ตำแหน่งตามเกมต้นฉบับ)
- `backdrop: 'garden'` = ใช้ฉากนิ่งที่วาดไว้ทั้งผืน (`art/garden/backdrop.ts`) และกำหนดพื้นที่เดินด้วย `colliders` (`block` กันผู้เล่น, `solid` กันผู้เล่นและกล้อง)
- `objects` = คนและสัตว์ผ่าน registry, `signs` = ป้ายลอย, ป้ายปรากฏเมื่อผู้เล่นอยู่ใกล้ (คน/จุดสนใจ 3.2 ม. สถานที่ 12 ม.)
- `render/zoneView.ts` สร้างฉาก collider วัตถุ เงาสัมผัส และป้าย จากข้อมูลล้วน ๆ; `render/plotView.ts` วาดแปลงผักและสร้างต้นใหม่เฉพาะเมื่อสถานะเปลี่ยน

## UI

`ui/hud.ts` จัดแบบเกมต้นฉบับ: สถานะซ้ายบน · เมนูขวาบน · เครื่องมือล่างกลาง (1–4) + ปุ่มทำงานตามบริบท (E) · ซูมขวาล่าง; แผงทดสอบ (เวลา ตัวเลขเฟรม) อยู่ในเมนูและแสดงเฉพาะ `?debug=1`; ไอคอน SVG ใน `ui/icons.ts`
## ลูปและฟิสิกส์

- `engine/loop.ts`: fixed timestep 60 Hz (`FIXED_DT`) สำหรับ sim/physics แล้ว interpolate ตำแหน่งตอนวาด
- `physics/physics.ts`: รอ `RAPIER.init()` ก่อนเริ่มลูป, capsule + `KinematicCharacterController` (autostep 0.25 ม., snap-to-ground, slide), กลุ่มชน `SOLID` (บังผู้เล่นและกล้อง) กับ `BLOCK` (กันเดินอย่างเดียว: ผิวน้ำ ขอบโซน)
- `camera/followCamera.ts`: กล้องของเกมต้นฉบับ — ระยะซูม 7.35 (3.4–16), มุมเงย atan(0.315) เพิ่ม 0.041/ม. เมื่อซูมเกิน 8, เป้าสูง 1.06–1.97 ตามซูม, ยิง ray จากเป้าไปหากล้อง ชนแล้วร่นเข้า 0.25

## ค่าภาพอ้างอิง

ค่ากล้องและคุณภาพภาพอยู่ใน `src/data/visual.ts`; ค่าแสง หมอก ท้องฟ้า น้ำ หญ้า อยู่กับโมดูลของตัวเองใน `src/art/` (ตาราง `docs/ART_STYLE.md`) ตาม Handoff.pdf หน้า 2–3 (FOV 48, near 0.08, far 150, แสงอาทิตย์ (−12,14,9) เข้ม 2, hemisphere 1.75, เงา PCF 1024 ขอบ ±17 bias −0.0005, หมอก 14–84, ท้องฟ้าทรงกลมรัศมี 100, หญ้า canvas 512 วงรี 6,400 seed 2805, pixel ratio 0.65/1/1.35)

## การทดสอบ

| ชุด | คำสั่ง (ใน `starter/`) | ครอบคลุม |
|---|---|---|
| typecheck | `npm run typecheck` | ทั้ง src และ tests |
| unit | `npm test` | sim (แสง น้ำขึ้นลง แปลง rng), ผังโซนสวนกลาง, registry, debug params |
| e2e | `npm run e2e` | Playwright ผ่าน Edge ในเครื่อง 3 โปรเจกต์: desktop 1280×720, mobile-landscape 844×390 touch, mobile-portrait 390×844 touch; ภาพลง `docs/shots/phase-N/` |
| build | `npm run build` | tsc + vite build |

URL ดีบัก (เฉพาะ dev หรือ build ที่ตั้ง `VITE_DEBUG=1`): `?time=HH:MM`, `?quality=low|mid|high`, `?zone=<id>`, `?debug=1` — จะเพิ่มตาม HARVEST_PLAN 13.5 ในเฟสถัดไป
