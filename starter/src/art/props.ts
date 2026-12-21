// ของประกอบฉากที่ใช้ซ้ำข้ามโซน ดูทรงจาก art2d/inbox/E-props-street.png
// ทุกตัวปั้นในพิกัดของ Builder ที่รับมา: จุดกำเนิดกลางฐาน หน้าหัน +Z
import type { Builder } from './build'
import { BALL_LOW, BALL_MID, BALL_TINY, BLADE, POST } from './kit'
import { C, bush } from './models/buildings'

const GREENS = [0x5cb536, 0x6fc23e, 0x3f9a2e, 0x7fcf45]
const TRUNK = 0x8a5a34

/** ต้นไม้พุ่มกลมริมทางในกระบะหิน (ราว 420 สามเหลี่ยม) — planter=false ใช้เป็นต้นไม้ป่าฉากหลัง */
export function streetTree(b: Builder, planter = true, flower: number | null = 0xffd43b): void {
  if (planter) {
    b.rb(C.stone, 0, 0, 0, 1.25, 0.22, 1.25, 0.15)
    b.box(0x7fbf3f, 0, 0.2, 0, 1.0, 0.05, 1.0)
  }
  b.box(TRUNK, 0, 0.1, 0, 0.34, 1.9, 0.34, POST)
  b.q(GREENS[0], 0, 2.75, 0, 2.1, 1.75, 2.1, BALL_MID)
  b.q(GREENS[1], -0.62, 2.4, 0.32, 1.35, 1.1, 1.35, BALL_MID)
  b.q(GREENS[2], 0.62, 2.45, -0.22, 1.35, 1.1, 1.35, BALL_MID)
  b.q(GREENS[3], 0.1, 3.3, 0.2, 1.25, 0.9, 1.25, BALL_MID)
  if (flower !== null) for (let i = 0; i < 6; i++) b.q(flower, Math.sin(i * 2.3) * 0.85, 2.6 + (i % 3) * 0.35, Math.cos(i * 2.3) * 0.85 + 0.15, 0.2, 0.2, 0.2, BALL_TINY)
}

/** ต้นมะพร้าว/ปาล์ม (ฉากหลังและริมหาด) */
export function palm(b: Builder): void {
  b.beam(0xa9865a, 0, 0, 0, 0.5, 4.6, 0.1, 0.36, POST)
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2
    b.beam(i % 2 ? GREENS[0] : GREENS[2], 0.5, 4.6, 0.1, 0.5 + Math.cos(a) * 2.0, 4.1 + (i % 2) * 0.3, 0.1 + Math.sin(a) * 2.0, 0.5, BLADE).scale.z = 0.12
  }
  b.q(0x8a6a3a, 0.5, 4.5, 0.1, 0.4, 0.4, 0.4, BALL_LOW)
}

/** เสาไฟถนนโค้ง หัวไฟยื่นไปทาง +Z (ส่วนเรืองแสงของหัวไฟวางแยกในชั้น glow) */
export function lampPost(b: Builder): void {
  b.box(0x5b6470, 0, 0, 0, 0.34, 0.5, 0.34, POST)
  b.box(0x8b95a0, 0, 0.5, 0, 0.12, 3.0, 0.12)
  b.beam(0x8b95a0, 0, 3.45, 0, 0, 3.86, 0.55, 0.12)
  b.box(0x8b95a0, 0, 3.8, 0.85, 0.46, 0.1, 0.7)
}
export const LAMP_HEAD = { y: 3.76, out: 0.85 }

/** ม้านั่งไม้ขาเหล็ก */
export function bench(b: Builder): void {
  b.box(0xe59a3c, 0, 0.42, 0.02, 1.5, 0.07, 0.5)
  b.box(0xe59a3c, 0, 0.62, -0.24, 1.5, 0.34, 0.07).rotation.x = -0.15
  for (const s of [-1, 1]) {
    b.box(0x4a4f57, s * 0.7, 0, 0, 0.08, 0.46, 0.5)
    b.box(0x4a4f57, s * 0.7, 0.4, -0.25, 0.08, 0.6, 0.08)
  }
}

/** กระบะดอกไม้ยาว 2.4 ม. */
export function longPlanter(b: Builder): void {
  b.rb(C.stone, 0, 0, 0, 2.4, 0.36, 0.7, 0.12)
  const flowers = [0xf58ab8, 0xffd43b, 0xff8a5c, 0xf58ab8]
  for (let i = 0; i < 4; i++) bush(b, -0.9 + i * 0.6, 0.28, 0, 0.66, flowers[i])
}

/** ก้อนหินริมตลิ่ง */
export function bankRock(b: Builder): void {
  b.q(0x9ba3a8, 0, 0.2, 0, 1.0, 0.7, 0.8, BALL_LOW)
  b.q(0x8a9399, 0.45, 0.1, 0.2, 0.6, 0.45, 0.5, BALL_LOW)
  b.q(0xc3cacf, -0.1, 0.42, 0.05, 0.4, 0.16, 0.3, BALL_TINY)
}

/** พุ่มดอกไม้เตี้ย */
export function flowerBush(b: Builder): void {
  b.q(GREENS[0], 0, 0.3, 0, 0.9, 0.7, 0.9, BALL_LOW)
  b.q(GREENS[2], 0.36, 0.22, -0.1, 0.6, 0.5, 0.6, BALL_LOW)
  for (let i = 0; i < 5; i++) b.q(0xffffff, Math.sin(i * 1.9) * 0.3, 0.55 + (i % 2) * 0.1, Math.cos(i * 1.9) * 0.3, 0.17, 0.17, 0.17, BALL_TINY)
}

/** เต็นท์ตลาดนัด: ผ้าใบสีตาม color แผงลังผลไม้/ดอกไม้ */
export function marketTent(b: Builder, color: number, goodsColors: number[]): void {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(C.wood, sx * 1.35, 0, sz * 0.95, 0.1, 2.1, 0.1)
  b.roof(color, 0, 2.1, 0, 3.3, 0.95, 2.5, 0.3)
  b.q(0xffd43b, 0, 3.08, 0, 0.2, 0.2, 0.2, BALL_TINY)
  for (const sz of [-1, 1]) b.box(color, 0, 1.9, sz * 1.25, 3.3, 0.22, 0.04)
  for (const sx of [-1, 1]) b.box(color, sx * 1.65, 1.9, 0, 0.04, 0.22, 2.5)
  b.box(C.woodLight, 0, 0, 0.45, 2.5, 0.6, 0.75)
  b.box(C.wood, 0, 0.3, 0.84, 2.5, 0.05, 0.03)
  for (let i = 0; i < 8; i++) b.q(goodsColors[i % goodsColors.length], -1.05 + i * 0.3, 0.72, 0.35 + (i % 2) * 0.25, 0.3, 0.3, 0.3, BALL_TINY)
  b.box(C.woodLight, -0.5, 0, -0.5, 1.2, 0.8, 0.6)
  for (const s of [-1, 1]) {
    b.box(0xc98a3c, s * 1.55, 0, 1.15, 0.3, 0.28, 0.3, POST)
    b.q(s < 0 ? 0xffffff : 0xf58ab8, s * 1.55, 0.42, 1.15, 0.42, 0.34, 0.42, BALL_LOW)
  }
}

/** ป้ายรถเมล์หลังคาโค้งกระจกฟ้า มีม้านั่ง + เสาป้ายสัญลักษณ์รถ */
export function busStop(b: Builder): void {
  for (const sx of [-1, 1]) for (const sz of [-0.5, 0.4]) b.box(0x7d8894, sx * 1.4, 0, sz, 0.09, 2.2, 0.09)
  b.box(0xa8e6ea, 0, 0.3, -0.52, 2.8, 1.75, 0.05)
  b.rb(0x4fc3cf, 0, 2.2, -0.05, 3.3, 0.14, 1.35, 0.55)
  b.rb(0x8fe0e8, 0, 2.34, -0.05, 2.6, 0.08, 0.9, 0.4)
  b.box(0xe59a3c, 0, 0.45, -0.25, 2.3, 0.08, 0.42)
  for (const s of [-1, 1]) b.box(0x4a4f57, s * 0.95, 0, -0.25, 0.08, 0.45, 0.4)
  b.box(0x8b95a0, 2.0, 0, 0.3, 0.08, 2.3, 0.08)
  b.box(0x5b6470, 2.0, 0, 0.3, 0.3, 0.14, 0.3, POST)
  b.rb(0x2f6fe0, 2.0, 2.08, 0.3, 0.74, 0.08, 0.74, 0.14).rotation.x = Math.PI / 2
  b.box(0xffffff, 2.0, 1.95, 0.36, 0.42, 0.32, 0.04)
  b.box(0x2f6fe0, 2.0, 2.08, 0.38, 0.3, 0.1, 0.04)
}

/** จักรยาน: ล้อสองวง โครงสี */
export function bike(b: Builder, color: number): void {
  for (const sz of [-0.5, 0.5]) b.q(0x3a3d42, 0, 0.36, sz, 0.72, 0.05, 0.72, POST).rotation.z = Math.PI / 2
  b.beam(color, 0, 0.36, -0.5, 0, 0.75, -0.15, 0.06)
  b.beam(color, 0, 0.75, -0.15, 0, 0.7, 0.35, 0.06)
  b.beam(color, 0, 0.36, 0.5, 0, 0.95, 0.35, 0.06)
  b.beam(color, 0, 0.36, -0.5, 0, 0.42, 0.05, 0.06)
  b.beam(color, 0, 0.42, 0.05, 0, 0.7, 0.35, 0.06)
  b.box(0x3a3d42, 0, 0.78, -0.2, 0.14, 0.06, 0.28)
  b.box(0x3a3d42, 0, 0.95, 0.35, 0.5, 0.05, 0.05)
}

/** สกูตเตอร์ทรงมน */
export function scooter(b: Builder, color: number): void {
  for (const sz of [-0.5, 0.5]) b.q(0x3a3d42, 0, 0.2, sz, 0.4, 0.14, 0.4, POST).rotation.z = Math.PI / 2
  b.q(color, 0, 0.42, -0.2, 0.42, 0.5, 0.95, BALL_LOW)
  b.box(color, 0, 0.2, 0.08, 0.36, 0.1, 0.5)
  b.q(color, 0, 0.6, 0.48, 0.4, 0.8, 0.2, BALL_LOW)
  b.box(0x4a4f57, 0, 0.66, -0.25, 0.32, 0.1, 0.6)
  b.box(0x3a3d42, 0, 1.0, 0.45, 0.6, 0.05, 0.05)
  b.q(0xfff3c4, 0, 0.85, 0.58, 0.16, 0.16, 0.08, BALL_TINY)
}

/** โต๊ะไม้เตี้ยวางกระด้งตากเมล็ดพันธุ์ */
export function seedTable(b: Builder, seeds: number[]): void {
  b.box(C.woodLight, 0, 0.42, 0, 1.8, 0.08, 1.0)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(C.wood, sx * 0.8, 0, sz * 0.4, 0.1, 0.42, 0.1)
  seeds.forEach((c, i) => {
    const x = -0.45 + i * 0.9
    b.box(0xd9a25a, x, 0.5, 0, 0.84, 0.1, 0.84, POST).rotation.x = Math.PI
    b.box(c, x, 0.58, 0, 0.7, 0.04, 0.7, POST)
  })
}

/** ต้นไม้ใหญ่กลางลานในกระบะวงกลม */
export function bigTree(b: Builder, radius: number): void {
  const d = radius * 2
  b.rb(C.stone, 0, 0, 0, d, 0.5, d, radius - 0.01)
  b.rb(0x7fbf3f, 0, 0.5, 0, d - 0.5, 0.06, d - 0.5, radius - 0.26)
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2
    bush(b, Math.cos(a) * (radius - 0.62), 0.5, Math.sin(a) * (radius - 0.62), 0.62, [0xf58ab8, 0xffd43b, 0xffffff][i % 3])
  }
  b.box(TRUNK, 0, 0.5, 0, 1.5, 3.4, 1.5, POST)
  for (let i = 0; i < 5; i++) b.q(0x7a4e2c, Math.cos(i * 1.26) * 0.7, 0.7, Math.sin(i * 1.26) * 0.7, 0.8, 0.5, 0.6, BALL_LOW).rotation.y = -i * 1.26
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + 0.5
    b.beam(TRUNK, 0, 3.2, 0, Math.cos(a) * 2.2, 4.8, Math.sin(a) * 2.2, 0.42, POST)
  }
  b.q(GREENS[0], 0, 5.9, 0, 5.4, 3.4, 5.4, BALL_MID)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3
    b.q(GREENS[(i % 3) + 1], Math.cos(a) * 2.5, 4.9 + (i % 2) * 0.4, Math.sin(a) * 2.5, 3.1, 2.3, 3.1, BALL_MID)
  }
  b.q(GREENS[3], 0.6, 7.3, -0.3, 3.0, 1.6, 3.0, BALL_MID)
  b.q(GREENS[1], -1.2, 6.9, 0.8, 2.4, 1.5, 2.4, BALL_MID)
}
export const BIG_TREE_TOP = 5.0

/** ต้นคูนดอกเหลืองห้อยเป็นพวง */
export function cassiaTree(b: Builder): void {
  b.box(TRUNK, 0, 0, 0, 0.9, 2.8, 0.9, POST)
  for (let i = 0; i < 4; i++) b.q(0x7a4e2c, Math.cos(i * 1.6) * 0.45, 0.2, Math.sin(i * 1.6) * 0.45, 0.6, 0.4, 0.45, BALL_LOW)
  for (let i = 0; i < 3; i++) b.beam(TRUNK, 0, 2.6, 0, Math.cos(i * 2.1) * 1.6, 3.9, Math.sin(i * 2.1) * 1.6, 0.3, POST)
  b.q(0xffd43b, 0, 4.7, 0, 4.2, 2.6, 4.2, BALL_MID)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    b.q(i % 2 ? 0xffc928 : GREENS[1], Math.cos(a) * 1.9, 4.1 + (i % 2) * 0.3, Math.sin(a) * 1.9, 2.4, 1.8, 2.4, BALL_MID)
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.2
    const r = 1.5 + (i % 3) * 0.6
    b.q(i % 2 ? 0xffe14d : 0xffc928, Math.cos(a) * r, 3.0 + (i % 2) * 0.25, Math.sin(a) * r, 0.42, 1.1, 0.42, BALL_LOW)
  }
}

/** เรือหางยาวหลังคาผ้าใบ ผูกริบบิ้นหัวเรือ */
export function longtailBoat(b: Builder, canopy = 0xf46aa8): void {
  b.q(0xb5743c, 0, 0.02, 0, 1.4, 0.8, 4.6, BALL_MID)
  b.box(0xd9a25a, 0, 0.26, 0, 1.0, 0.06, 3.2)
  b.beam(0xb5743c, 0, 0.2, 2.0, 0, 1.0, 2.9, 0.22)
  for (const [c, dy] of [[0xe5483b, 0], [0xffd43b, 0.12], [0x2f8fd8, 0.24]] as const) b.box(c, 0, 0.6 + dy, 2.62 + dy * 0.9, 0.3, 0.1, 0.12)
  for (const sx of [-1, 1]) for (const sz of [-0.9, 0.7]) b.box(C.woodLight, sx * 0.42, 0.3, sz, 0.06, 1.0, 0.06)
  b.rb(canopy, 0, 1.3, -0.1, 1.2, 0.1, 2.1, 0.3)
  b.box(0xffb3d2, 0, 1.2, -0.1, 1.26, 0.12, 2.16)
  for (const sz of [-0.5, 0.3]) b.box(0xe59a3c, 0, 0.32, sz, 0.9, 0.12, 0.3)
}

/** ใบบัวและดอกบัวลอยน้ำ */
export function lotusPads(b: Builder): void {
  for (const [x, z, s] of [[0, 0, 1], [0.9, 0.5, 0.75], [-0.7, 0.7, 0.85], [0.3, -0.8, 0.65]] as const) b.box(0x4fae4a, x, 0, z, s, 0.04, s, POST).rotation.x = Math.PI
  for (const [x, z] of [[0.1, 0.1], [0.85, 0.5]] as const) {
    for (let i = 0; i < 5; i++) b.q(0xf79ac0, x + Math.cos(i * 1.26) * 0.1, 0.16, z + Math.sin(i * 1.26) * 0.1, 0.16, 0.3, 0.16, BLADE).rotation.set(Math.sin(i * 1.26) * 0.5, 0, -Math.cos(i * 1.26) * 0.5)
    b.q(0xffe14d, x, 0.12, z, 0.1, 0.1, 0.1, BALL_TINY)
  }
}

// ---------- ของประกอบโซนธรรมชาติ (รอบ blockout) ----------

/** ชั้นน้ำตก 3 ชั้น [ความสูงฐาน, z, กว้าง] — ใช้ร่วมกับสายน้ำไหลจริงใน art/water.ts (createFalls) */
export const WATERFALL_TIERS = [[4.6, -0.6, 2.6], [2.5, 0.5, 3.4], [0.2, 1.6, 4.4]] as const

/** ผาหินของน้ำตกสามชั้น หน้าหัน +Z (กว้างราว 12 ม. สูง 7 ม.) — ตัวสายน้ำ ละออง และวงกระเพื่อมเป็นชิ้นเคลื่อนไหวแยก */
export function waterfall(b: Builder): void {
  b.q(0x8f9499, 0, 2.6, -2.5, 13, 9, 7, BALL_MID)
  b.q(0x7d8388, -5.4, 1.2, 0.2, 4.4, 4.6, 4, BALL_LOW)
  b.q(0xa4a9ad, 5.6, 1.0, 0.4, 4.2, 4.2, 3.8, BALL_LOW)
  b.q(0x5cb536, -3.6, 6.4, -2.6, 4.6, 2.2, 4, BALL_LOW)
  b.q(0x3f9a2e, 4.0, 6.2, -2.8, 4.4, 2.2, 4, BALL_LOW)
  for (const [y, z, w] of WATERFALL_TIERS) {
    b.q(0x6f767c, 0, y + 1.1, z - 0.5, w + 0.8, 2.8, 1.4, BALL_LOW) // ผนังหินเปียกหลังสายน้ำ
    b.q(0x9aa0a5, 0, y + 2.3, z - 0.1, w + 0.6, 0.5, 1.3, BALL_LOW) // ชะง่อนหินที่น้ำล้น
    b.q(0x8f9499, -w / 2 - 0.5, y + 0.4, z + 0.3, 1.4, 1.4, 1.4, BALL_LOW)
    b.q(0x8f9499, w / 2 + 0.5, y + 0.4, z + 0.3, 1.4, 1.4, 1.4, BALL_LOW)
  }
  for (const [x, z, s] of [[-3.2, 2.4, 1.1], [3.3, 2.5, 1.0], [-1.6, 3.0, 0.6]] as const) b.q(0x8f9499, x, -0.1, z, s, s * 0.7, s, BALL_LOW)
}

/** รัศมีผิวน้ำของบ่อน้ำอุ่น (ม.) */
export const HOTSPRING_RADIUS = 2.25

/** บ่อน้ำอุ่นวงหิน + รางไม้ไผ่ + ถังไม้ (ผิวน้ำและไอน้ำเป็นชิ้นเคลื่อนไหวแยก: art/water.ts) */
export function hotSpring(b: Builder): void {
  b.box(0x6fa9a6, 0, -0.5, 0, HOTSPRING_RADIUS * 2, 0.55, HOTSPRING_RADIUS * 2, POST) // ก้นบ่อ (กันมองทะลุเมื่อมองเฉียง)
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2
    const s = 1 + ((i * 7) % 5) * 0.07
    b.q([0x8f9499, 0xa4a9ad, 0x9a9f9a][i % 3], Math.cos(a) * 2.55, 0.18, Math.sin(a) * 2.55, 1.25 * s, 0.75 * s, 0.95, BALL_LOW).rotation.y = -a
  }
  for (const [x, z, s] of [[-1.5, 1.1, 0.7], [1.6, -1.0, 0.6]] as const) b.q(0x9a9f9a, x, 0.0, z, s, s * 0.6, s, BALL_LOW) // หินนั่งพิงในบ่อ
  b.box(0xb5743c, -1.9, 0, -2.5, 0.2, 1.5, 0.2)
  b.beam(0xa9c44a, -2.0, 1.45, -2.6, -1.0, 0.9, -1.6, 0.26) // รางไม้ไผ่ปล่อยน้ำ
  b.box(0xb5743c, 2.9, 0, 1.6, 0.5, 0.42, 0.5, POST) // ถังไม้
  b.box(0x8a5a34, 2.9, 0.36, 1.6, 0.54, 0.06, 0.54, POST)
  b.box(0xd9a25a, 3.2, 0.42, 1.6, 0.5, 0.06, 0.08).rotation.z = 0.5 // กระบวย
}

/** แผงรั้วไม้ไผ่ทึบ ยาว 2 ม. สูง 1.6 ม. (ล้อมบ่อน้ำอุ่น) */
export function bambooFence(b: Builder): void {
  b.box(0x8aa03a, -1, 0, 0, 0.22, 1.75, 0.22, POST)
  for (let i = 0; i < 8; i++) b.box(i % 2 ? 0xc9d46a : 0xb7c653, -0.86 + i * 0.25, 0.08, 0, 0.23, 1.5 + (i % 3) * 0.05, 0.1)
  for (const y of [0.4, 1.25]) b.box(0x7a5a2c, 0, y, 0.06, 2, 0.1, 0.07)
}

/** บานประตูไม้ไผ่ กว้าง width ม. — จุดหมุน (บานพับ) อยู่ที่ x = 0 บานยื่นไปทาง +X */
export function bambooGate(b: Builder, width = 1.6): void {
  const n = Math.round(width / 0.25)
  for (let i = 0; i < n; i++) b.box(i % 2 ? 0xd6dd7c : 0xc2cf5c, 0.1 + (i + 0.5) * ((width - 0.14) / n), 0.14, 0, 0.21, 1.3, 0.09)
  for (const y of [0.42, 1.2]) b.box(0x7a5a2c, width / 2, y, 0.05, width - 0.06, 0.1, 0.07)
  b.beam(0x7a5a2c, 0.12, 0.46, 0.06, width - 0.1, 1.2, 0.06, 0.08) // ไม้ค้ำทแยง
  b.q(0x4a4f57, width - 0.18, 0.86, 0.1, 0.12, 0.12, 0.08, BALL_LOW) // ห่วงจับ
}

/** เสาประตูรั้วบ่อ 2 ต้น + คานบน (ช่องกว้าง width ม. เริ่มที่ x = 0) */
export function bambooGatePosts(b: Builder, width = 1.6): void {
  for (const x of [-0.08, width + 0.08]) b.box(0x8aa03a, x, 0, 0, 0.26, 2.3, 0.26, POST)
  b.box(0x7a5a2c, width / 2, 2.1, 0, width + 0.9, 0.16, 0.2)
  b.box(0x3fb7c9, width / 2, 1.72, 0.02, 0.9, 0.36, 0.05) // ผ้าม่านสั้นสีฟ้า (สัญลักษณ์บ่อน้ำอุ่น ไม่มีตัวอักษร)
  for (const s of [-1, 0, 1]) b.q(0xffffff, width / 2 + s * 0.2, 1.76 + Math.abs(s) * 0.03, 0.06, 0.07, 0.2, 0.03, BALL_LOW).rotation.z = s * 0.25 // ลายไอน้ำสามเส้น
}

/** ราวแขวนผ้าไม้ไผ่ + ผ้าขนหนู 3 ผืน */
export function towelRack(b: Builder): void {
  for (const s of [-1, 1]) b.box(0x8aa03a, s * 0.8, 0, 0, 0.12, 1.5, 0.12, POST)
  b.box(0xb7c653, 0, 1.4, 0, 1.8, 0.09, 0.09)
  for (const [x, c, h] of [[-0.5, 0xffffff, 0.7], [0, 0x8fd8e8, 0.55], [0.5, 0xffd1dc, 0.65]] as const) b.box(c, x, 1.45 - h, 0, 0.38, h, 0.14)
}
/** ศาลพระภูมิสีแดงทองบนแท่นหิน */
export function shrine(b: Builder): void {
  b.rb(0xb9b2a6, 0, 0, 0, 1.4, 0.4, 1.4, 0.2)
  b.box(0xb9b2a6, 0, 0.4, 0, 0.3, 0.7, 0.3)
  b.box(0xd9342b, 0, 1.1, 0, 0.9, 0.7, 0.8)
  b.roof(0xf6c431, 0, 1.8, 0, 1.3, 0.6, 1.2, 0)
  b.q(0xf6c431, 0, 2.6, 0, 0.12, 0.5, 0.12, BLADE)
}

/** กอไผ่ (ลำสูง 5 ต้น + พุ่มใบ) */
export function bamboo(b: Builder): void {
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3
    const x = Math.cos(a) * 0.5
    const z = Math.sin(a) * 0.5
    b.beam(0x9ccc3c, x, 0, z, x * 2.2, 6 + (i % 2), z * 2.2, 0.22)
    b.q(i % 2 ? 0x6fc23e : 0x8fd84a, x * 2.4, 5.6 + (i % 2), z * 2.4, 2.0, 1.6, 2.0, BALL_LOW)
  }
}

/** ต้นโกงกาง รากค้ำ */
export function mangrove(b: Builder): void {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    b.beam(0x8a5a34, Math.cos(a) * 1.3, -0.3, Math.sin(a) * 1.3, 0, 1.5, 0, 0.16)
  }
  b.box(0x8a5a34, 0, 1.3, 0, 0.4, 1.4, 0.4, POST)
  b.q(0x4fae3a, 0, 3.4, 0, 3.2, 2.2, 3.2, BALL_MID)
  b.q(0x6fc23e, 0.9, 3.0, 0.5, 2.0, 1.5, 2.0, BALL_MID)
  b.q(0x3f9a2e, -0.9, 3.1, -0.4, 2.0, 1.5, 2.0, BALL_MID)
}

/** ก้อนหินใหญ่ */
export function boulder(b: Builder): void {
  b.q(0x8f9499, 0, 0.6, 0, 2.2, 1.7, 1.9, BALL_LOW)
  b.q(0xa4a9ad, 0.9, 0.3, 0.5, 1.2, 0.9, 1.0, BALL_LOW)
}

/** แผงรั้วไม้ยาว 2 ม. ตามแกน x (เสา 1 ต้น + ราว 2 เส้น) */
export function fencePanel(b: Builder, color = 0xb5743c): void {
  b.box(color, -1, 0, 0, 0.2, 1.15, 0.2)
  b.box(color, 0, 0.45, 0, 2, 0.12, 0.08)
  b.box(color, 0, 0.85, 0, 2, 0.12, 0.08)
}

/** เสาธงสามสี */
export function flagPole(b: Builder): void {
  b.box(0xf5f2ec, 0, 0, 0, 0.12, 3.6, 0.12)
  ;[0xe5483b, 0xffd43b, 0x2f8fd8].forEach((c, i) => b.box(c, 0.3 + i * 0.5, 2.4, 0, 0.45, 1.1, 0.05))
  b.q(0xf6c431, 0, 3.7, 0, 0.24, 0.24, 0.24, BALL_TINY)
}

/** เรือเร็วสีขาวคาดแดง */
export function speedboat(b: Builder): void {
  b.q(0xf5f2ec, 0, 0.1, 0, 2.0, 1.0, 5.2, BALL_MID)
  b.box(0xd9342b, 0, 0.2, 0, 2.06, 0.14, 4.4)
  b.q(0x76cfd8, 0, 0.75, 0.3, 1.4, 0.7, 1.6, BALL_LOW)
}

/** แพตกปลาลอยน้ำ */
export function raft(b: Builder): void {
  b.box(0xc98a4c, 0, 0.1, 0, 3, 0.2, 2.4)
  for (const s of [-1, 1]) b.q(0x2f6fe0, s * 1.0, -0.05, 0, 0.6, 2.2, 0.6, POST).rotation.x = Math.PI / 2
  b.box(0xb5743c, 0.6, 0.3, 0.3, 0.4, 0.4, 0.4, POST)
  b.beam(0xd9a25a, -0.6, 0.3, 0, -1.6, 2.0, 0.6, 0.05)
}

/** ท่าเรือไม้ยาวตามแกน z (จุดกำเนิดที่ปลายฝั่ง ยื่นไป +Z ยาว len) */
export function pier(b: Builder, len: number, w = 2.4): void {
  b.box(0xc98a4c, 0, -0.3, len / 2, w, 0.315, len)
  for (let z = 0.4; z < len; z += 2.4) for (const s of [-1, 1]) {
    b.box(0x8a5a34, (s * w) / 2, -1.2, z, 0.28, 1.9, 0.28, POST)
    b.box(0xf5f2ec, (s * w) / 2, 0.68, z, 0.3, 0.14, 0.3, POST)
  }
}
