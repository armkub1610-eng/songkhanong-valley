# สถาปัตยกรรม starter/ — ทรงคนอง Valley

อัปเดตล่าสุด: เฟส 0 + งาน parity ภาพกับต้นฉบับ (19 ธ.ค. 2026)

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

### ตัวแทนสไตล์เกมต้นฉบับ (`assets/legacy.ts` + `render/legacy/`)

ระหว่างที่ชิ้นงานใน `models/` ยังไม่เข้าสไตล์ต้นฉบับ registry จะใช้ "ตัวแทน" ที่ย้ายมาจากเกมเดิมสำหรับชิ้นที่ระบุใน `LEGACY_STANDIN` (`src/data/assets.ts`, รูปแบบ `หมวด/id` หรือ `หมวด/*`) — ลบบรรทัดเมื่อของจริงพร้อม ไม่ต้องแก้โค้ดระบบ

| ไฟล์ใน `src/render/legacy/` | ที่มา (บรรทัดใน readable/game.mjs) | เนื้อหา |
|---|---|---|
| `kit.ts` (เขียนมือ) | 23758–23868, 24097–24112, 24771 | พื้นหญ้า canvas, ใบไม้ BufferGeometry, ผล LatheGeometry, เงาสัมผัส, โรงงาน mesh `part()`, รวม mesh |
| `gardenScene.generated.ts` | 24108–24553, 25717–25745 | สวนกลาง: พื้น คลอง+shader น้ำ บ้านปู่ ต้นไม้ ดอกไม้ รั้ว ท่าน้ำ กอบัว เป็ด, คอกริมสวน |
| `village.generated.ts` | 24700–24713, 24795–25039 | หมู่บ้านริมทาง (ใช้เป็นฉากหลัง) |
| `backdrop.generated.ts` | 26095–26244, 25411–25463 | ฝั่งคลองตรงข้าม, มุมห้องสมุด |
| `characters.generated.ts` | 24554–24667, 25040–25063 | ร่างฐาน 5 แบบ + ชาวบ้าน 48 แบบ |
| `animals.generated.ts` | 25582–25625, 25646–25715 | หมา (ข้อต่อขา), ม้า ไก่ วัว แกะ ปลา |
| `cropPlant.ts` (เขียนมือ) | 34447–34522 | ต้นพริก/มะเขือ/ตะไคร้ 4 ระยะ, บัวรดน้ำ |
| `rigs.ts` (เขียนมือ) | — | ห่อร่างตัวละคร/สัตว์ + รวม mesh ต่อข้อต่อ |

ไฟล์ `*.generated.ts` สร้างด้วย `scripts/port-legacy.mjs` (ตัดช่วงบรรทัด → เปลี่ยนชื่อย่อ → ห่อฟังก์ชัน) มี `// @ts-nocheck` และ commit ไว้ใน repo ท่าทางของร่างแบบต้นฉบับ (เดิน วิ่ง ยืน หางหมา) อยู่ใน `assets/legacy.ts` ตามสูตร frame loop เดิม

ฉากประกอบสำเร็จรูป: `render/scenery.ts` ลงทะเบียนตัวสร้างตาม id (`ZoneData.scenery`) — `legacy-garden` ประกอบสวนกลาง + ฉากหลัง แล้วรวม mesh/ปิดเงาฉากไกล/ใช้รูปทรงสามเหลี่ยมน้อยกับชิ้นจิ๋ว

## รูปแบบข้อมูลโซน (`world/types.ts`)

`ZoneData = { id, name, size:[w,d], center?, spawn, scenery?, water: ZoneRect[], blocks?: ZoneRect[], solids?: ZoneBox[], objects: ZoneObject[], markers?: ZoneMarker[], plots: ZonePlot[], exits: ZoneExit[] }`
พิกัดเป็นเมตรบนระนาบ XZ จุดกำเนิดกลางโซน `ZoneObject = { key, category, id, options?, at:[x,z], rot?, solid?, label? }`

- `world/zones.ts` โหลด `world/zones/*.mjs` (export `default` หรือ `zone`) ถ้ามี id ตรงกันจะทับโซนทดสอบใน `src/world/testZones/` ทันที
- `render/zoneView.ts` สร้างพื้นหญ้า (ตัดร่องน้ำด้วย `groundCells`), collider, วัตถุผ่าน registry, เงาสัมผัส และป้าย จากข้อมูลล้วน ๆ
- **ข้อเสนอถึงทีมแผนที่:** HARVEST_PLAN/ASSETS.md ระบุเพียงชื่อไฟล์ `world/zones/zNN-*.mjs` ไม่ได้กำหนดโครงข้อมูล จึงใช้โครงนี้เป็นสัญญา ถ้าของจริงใช้โครงอื่น ให้เขียนตัวแปลงใน `world/zones.ts` ที่เดียว

## ลูปและฟิสิกส์

- `engine/loop.ts`: fixed timestep 60 Hz (`FIXED_DT`) สำหรับ sim/physics แล้ว interpolate ตำแหน่งตอนวาด
- `physics/physics.ts`: รอ `RAPIER.init()` ก่อนเริ่มลูป, capsule + `KinematicCharacterController` (autostep 0.25 ม., snap-to-ground, slide), กลุ่มชน `SOLID` (บังผู้เล่นและกล้อง) กับ `BLOCK` (กันเดินอย่างเดียว: ผิวน้ำ ขอบโซน)
- `camera/followCamera.ts`: สูตรกล้องต้นฉบับ — ระยะซูม 7.35 (3.4–16), มุมก้มฐาน atan(0.315) ปรับได้ −0.19..+0.91, จุดมองสูง 1.06–1.97, ยิง ray จากจุดมองไปหากล้อง ชนแล้วร่นเข้า 0.25 (ไม่ต่ำกว่า 1)

## อินพุตและ HUD (เฟส 1)

- `input/actions.ts` = action map เดียว: ทุกอุปกรณ์ (touch บนฉาก, ปุ่ม HUD, คีย์บอร์ด, เมาส์, จอยเกม) แปลงเป็น handlers ชุดเดียว (`use`, `tapScene`, `stow`, `run`, `toolNext`, `itemNext`, `openBag/Map/Menu`, `orbit`, `zoom`, `cameraBehind` …) และสถานะ `moveX/moveY` (ขนาดเวกเตอร์ = แรงโยก) — ระบบเกมห้ามฟัง event ของอุปกรณ์เอง
- `input/gestures.ts` = ตัวรู้จำท่าทาง touch (ไม่แตะ DOM): ฝั่งจอย 45% ของจอ = จอยลอย, อีกฝั่ง = หมุนกล้อง/ซูม/แตะสองครั้ง/แตะของในฉาก
- `ui/hud.ts` = ปุ่ม 7 ปุ่ม + แถบสถานะ (HARVEST_PLAN 3.0) · `ui/overlays.ts` = กล่องบทพูด แผ่นเมนู/กระเป๋า วงแหวนจอย · `ui/settings.ts` = ค่าตั้งผู้เล่นใน localStorage · `ui/icons.ts` = ไอคอน SVG ชั่วคราว
- ตัวเลขทั้งหมดของการบังคับอยู่ใน `data/controls.ts`; กติกาแปลงอยู่ใน `sim/farm.ts`; ความเร็วตามแรงโยกใน `sim/movement.ts`
- ข้อมูลที่ย้ายจากเกมต้นฉบับ: `data/generated/places.json` (สร้างด้วย `scripts/extract-data.mjs`) อ่านผ่าน `data/villagers.ts`

## ระบบเกมฝั่งกติกา (เฟส 2–3)

ทั้งหมดเป็นฟังก์ชันล้วนใน `sim/` (คืนค่าใหม่ ไม่แก้ของเดิม) ตัวเลขอยู่ใน `data/`; `game.ts` เป็นผู้ถือสถานะและเรียกใช้

| โมดูล | หน้าที่ | ข้อมูล |
|---|---|---|
| `sim/clock.ts` | นาฬิกา ปฏิทิน วันในสัปดาห์ เทศกาล เวลาหลังเที่ยงคืน/ล้มหลับ | `data/calendar.ts` |
| `sim/weather.ts` | อากาศแบบ seed ต่อวัน ผลของฝน/พายุ | `data/weather.ts` |
| `sim/energy.ts` | พลัง ความล้า ค่าใช้ต่อเครื่องมือ นอน/หมดสติ | `data/energy.ts` |
| `sim/overnight.ts` | ข้ามคืน: พืชโต ดินแห้ง พายุ ค่ารักษา รอบเก็บกล่องส่งของ | — |
| `sim/farm.ts`, `sim/plot.ts` | กติกาช่องดิน: เก็บเศษซาก ไถ หว่าน รด เก็บ ตัดต้นเหี่ยว | `data/farm.ts` |
| `sim/crops.ts` | การโตตามวัน เก็บซ้ำ เหี่ยวตามฤดู ปลดล็อกเมล็ด | `data/crops.ts` |
| `sim/inventory.ts` | กระเป๋า ของในมือ ตะกร้า | `data/items.ts` |
| `sim/shipping.ts` | กล่องส่งของ รอบเก็บ 17:00 สมุดของที่เคยส่ง | `data/shops.ts` |
| `sim/shop.ts` | เวลาเปิดร้าน สต็อกตามฤดู การซื้อ | `data/shops.ts`, `data/items.ts` |
| `sim/life.ts` | ถังเดียวของระบบเฟส 9–12 (`state.life`) และตัวอ่านเซฟ | — |
| `sim/social.ts`, `sim/festival.ts`, `sim/lotus.ts`, `sim/daily.ts`, `sim/story.ts`, `sim/family.ts` | ความรัก เทศกาล ภูตบัว วิทยุ/จดหมาย เนื้อเรื่อง ครอบครัว | `data/romance.ts` `festivalRules.ts` `lotus.ts` `daily.ts` `story.ts` |
| `sim/state.ts`, `sim/save.ts` | `GameState` (เนื้อของเซฟ), เซฟรุ่น 3, ตรวจโครง, ย้ายเซฟรุ่น 1–2 | — |
| `storage/saveStore.ts` | IndexedDB (`songkhanong`/`slots` ฐานเดียวกับเกมต้นฉบับ): ช่อง 1–3 + อัตโนมัติ, สำรองเซฟเดิม | — |

จุดที่กดใช้ได้ในโซนมาจาก `ZoneMarker.action` (`sleep` ที่นอน, `ship` กล่องส่งของ, `shop` ร้าน, `gate` ประตูน้ำ, `chest` หีบเครื่องมือ) — `game.ts` เปิดหน้าที่ตรงกัน

## ค่าภาพอ้างอิง

ค่าภาพอยู่ใน `src/data/visual.ts` และค่าแสง/น้ำขึ้นลงตามเวลาอยู่ใน `src/data/light.ts` (สูตรใน `sim/daylight.ts`) ตาม Handoff.pdf หน้า 2–3 และ frame loop ของต้นฉบับ (FOV 48, near 0.08, far 150, แสงอาทิตย์ (−12,14,9) เข้ม 2, hemisphere 1.75, เงา PCF 1024 ขอบ ±17 bias −0.0005, หมอก 14–84, ท้องฟ้าทรงกลมรัศมี 100, หญ้า canvas 512 วงรี 6,400 seed 2805, pixel ratio 0.65/1/1.35)

## การทดสอบ

| ชุด | คำสั่ง (ใน `starter/`) | ครอบคลุม |
|---|---|---|
| typecheck | `npm run typecheck` | ทั้ง src และ tests |
| unit | `npm test` | sim, geometry โซน, registry (ใช้โมดูลจริงจาก models/ crops/), debug params |
| e2e | `npm run e2e` | Playwright ผ่าน Edge ในเครื่อง 3 โปรเจกต์: desktop 1280×720, mobile-landscape 844×390 touch, mobile-portrait 390×844 touch; ภาพลง `docs/shots/phase-N/` |
| build | `npm run build` | tsc + vite build |

URL ดีบัก (เฉพาะ dev หรือ build ที่ตั้ง `VITE_DEBUG=1`): `?debug=1` (แผงเวลา/คุณภาพ/fps), `?time=HH:MM`, `?quality=low|mid|high`, `?zone=<id>` — จะเพิ่มตาม HARVEST_PLAN 13.5 ในเฟสถัดไป
