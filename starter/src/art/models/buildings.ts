// อาคารของเมืองทรงคนอง (หมวด buildings ของ docs/ASSETS.md) ปั้นตามภาพแบบ art2d/inbox/E-building-*-front.png
// เก่าผสมใหม่แบบเมืองไทย: กล่องขาวร่วมสมัย ตึกแถวเก่า เรือนไม้ยกพื้น หลังคาไทย — ทรงมน สีเรียบ ไม่มีตัวหนังสือ ป้ายเป็นสัญลักษณ์
// จุดกำเนิดอยู่กลางฐาน หน้าบ้านหัน +Z ตัวอาคารลึกไม่เกิน 5.6 ม. (ประตูของเกมอยู่ห่างจากกลาง 3.4 ม.) รวมเป็น mesh เดียวต่อหลัง
import * as THREE from 'three'
import { Builder } from '../build'
import { BALL_LOW, BALL_MID, BALL_TINY, BLADE, POST, bake, disposeBaked } from '../kit'

export const C = {
  white: 0xf5f2ec,
  cream: 0xf7e9c9,
  stone: 0xdcd2c4,
  glass: 0x76cfd8,
  warm: 0xffd684,
  dark: 0x47525c,
  roofGray: 0x9ea3ab,
  wood: 0xa8703d,
  woodDark: 0x74492a,
  woodLight: 0xd7a468,
  tile: 0xf07b2c,
  tileDark: 0xd9601f,
  red: 0xe5483b,
  redTile: 0xc5473a,
  gold: 0xf6c431,
  teal: 0x2bb5b8,
  leaf: 0x5cb536,
  leafDark: 0x3f9a2e,
  pink: 0xf58ab8,
  yellow: 0xffd43b,
  soil: 0x7a5236,
  solar: 0x2f55c7,
  brick: 0xc8623e,
  iron: 0x565b63,
  steel: 0xb9c0c7,
} as const

// ---------- ของตกแต่งที่ใช้ซ้ำ ----------

export function bush(b: Builder, x: number, y0: number, z: number, s = 0.6, flower?: number): void {
  b.box(C.leaf, x, y0, z, s, s * 0.75, s, BALL_LOW)
  b.box(C.leafDark, x + s * 0.28, y0, z - s * 0.12, s * 0.7, s * 0.6, s * 0.7, BALL_LOW)
  if (flower !== undefined)
    for (let i = 0; i < 4; i++) b.box(flower, x + Math.sin(i * 1.7 + x) * s * 0.3, y0 + s * (0.5 + (i % 2) * 0.12), z + Math.cos(i * 1.7 + x) * s * 0.3, 0.15, 0.15, 0.15, BALL_TINY)
}

export function planter(b: Builder, x: number, z: number, w: number, d: number, flower?: number, stone: number = C.stone): void {
  b.rb(stone, x, 0, z, w, 0.34, d, 0.1)
  const n = Math.max(1, Math.round(w / 0.7))
  for (let i = 0; i < n; i++) bush(b, x - w / 2 + ((i + 0.5) * w) / n, 0.26, z, Math.min(0.72, d * 1.05), i % 2 ? flower : (flower ?? C.yellow))
}

export function pot(b: Builder, x: number, z: number, color: number = C.white, y0 = 0): void {
  b.box(color, x, y0, z, 0.44, 0.42, 0.44, POST).rotation.x = Math.PI
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257
    const leaf = b.q(i % 2 ? C.leaf : C.leafDark, x + Math.sin(a) * 0.13, y0 + 0.72, z + Math.cos(a) * 0.13, 0.2, 0.72, 0.2, BLADE)
    leaf.rotation.set(Math.cos(a) * 0.42, 0, -Math.sin(a) * 0.42)
  }
}

function solar(b: Builder, x: number, y0: number, z: number, w = 2.2, d = 1.3): void {
  b.box(C.white, x, y0 + 0.2, z, w + 0.14, 0.06, d + 0.14).rotation.x = 0.3
  b.box(C.solar, x, y0 + 0.22, z, w, 0.07, d).rotation.x = 0.3
  for (const s of [-1, 1]) b.box(C.dark, x + (s * w) / 3, y0, z - d * 0.38, 0.06, 0.42, 0.06)
}

/** ขอบจั่วทอง + ช่อฟ้า บนหน้าจั่วที่หันหน้าบ้าน (ระนาบ z) */
function gableTrim(b: Builder, x: number, y0: number, z: number, span: number, h: number, color: number = C.gold, finial = true): void {
  const len = Math.hypot(span / 2, h)
  const a = Math.atan2(h, span / 2)
  for (const s of [-1, 1]) {
    b.q(color, x + (s * span) / 4, y0 + h / 2, z, len + 0.1, 0.16, 0.14).rotation.z = -s * a
    if (finial) b.q(C.gold, x + s * (span / 2 + 0.08), y0 + 0.2, z, 0.16, 0.55, 0.16, BLADE).rotation.z = -s * 0.7
  }
  if (finial) b.q(C.gold, x, y0 + h + 0.32, z, 0.18, 0.75, 0.18, BLADE)
}

/** ขอบจั่วด้านข้าง (ระนาบ x) ของหลังคาที่สันวางตามแกน x + ช่อฟ้าปลายสัน */
function sideGableTrim(b: Builder, x: number, y0: number, z: number, span: number, h: number, color: number, chofa = true, cx = 0): void {
  for (const s of [-1, 1]) {
    b.beam(color, cx + s * x, y0, z + span / 2, cx + s * x, y0 + h, z, 0.14)
    b.beam(color, cx + s * x, y0, z - span / 2, cx + s * x, y0 + h, z, 0.14)
    if (chofa) b.q(C.gold, cx + s * (x + 0.12), y0 + h + 0.3, z, 0.17, 0.8, 0.17, BLADE).rotation.z = -s * 0.4
  }
}

/** แถวของวางขายสีสด (ผลไม้ ผัก ดอกไม้) */
function goods(b: Builder, x: number, y0: number, z: number, w: number, colors: number[], s = 0.2): void {
  const n = Math.max(1, Math.floor(w / (s * 0.95)))
  for (let i = 0; i < n; i++) b.box(colors[i % colors.length], x - w / 2 + ((i + 0.5) * w) / n, y0, z, s, s, s, BALL_TINY)
}

// ---------- ชิ้นส่วนร่วมของอาคารรอบ blockout ----------

/** ป้ายสัญลักษณ์: แผ่นไม้ + รูปทรงสีเดียว (ไม่มีตัวอักษร) */
function signIcon(b: Builder, x: number, y0: number, z: number, color: number, shape: import('../kit').Shape = BALL_LOW): void {
  b.box(C.woodLight, x, y0, z, 1.0, 1.0, 0.12)
  b.q(color, x, y0 + 0.5, z + 0.1, 0.6, 0.6, 0.16, shape)
}

/** โรงเรือนเปิดโล่ง: เสา 4–6 ต้น หลังคาจั่วสังกะสี (พื้นถ้าระบุสี) */
function shed(b: Builder, x: number, z: number, w: number, d: number, h: number, roof: number, post: number, floor?: number): void {
  if (floor !== undefined) b.box(floor, x, 0, z, w, 0.1, d)
  const xs = w > 7 ? [-1, 0, 1] : [-1, 1]
  for (const sx of xs) for (const sz of [-1, 1]) b.box(post, x + sx * (w / 2 - 0.2), 0, z + sz * (d / 2 - 0.2), 0.22, h, 0.22)
  b.roof(roof, x, h, z, w + 0.9, Math.min(1.5, d * 0.22), d + 0.9, w + 0.9)
}

/** กระท่อมไม้ทรงมน: ผนัง ประตู หน้าต่างอุ่น 2 บาน หลังคาจั่ว (lift = ยกพื้นบนเสา) */
function cabin(b: Builder, x: number, w: number, d: number, h: number, wall: number, roof: number, lift = 0): void {
  const fz = d / 2 - 0.1
  if (lift) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(C.woodDark, x + sx * (w / 2 - 0.3), 0, sz * (d / 2 - 0.4) - 0.1, 0.26, lift, 0.26)
    b.box(C.wood, x, lift - 0.14, 0.3, w + 0.4, 0.16, d + 0.9)
    b.steps(C.wood, x, d / 2 + 0.4, 1.3, Math.round(lift / 0.2), 0.2, 0.2)
  }
  b.rb(wall, x, lift, -0.1, w, h, d, 0.25)
  b.box(0x7a4a28, x, lift, fz, 1.0, 1.7, 0.1)
  for (const s of [-1, 1]) b.box(C.warm, x + s * (w / 2 - 1.0), lift + 0.8, fz, 0.9, 0.8, 0.08)
  b.roof(roof, x, lift + h, -0.1, w + 0.9, 1.3, d + 0.9, w + 0.9)
}

/** ศาลาไม้หลังคาทรงปิรามิดสองชั้น ยอดทอง (onWater = ยืนบนเสาในน้ำ) */
function gazeboParts(b: Builder, w: number, roof: number, onWater: boolean): void {
  if (onWater) for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(C.woodDark, sx * (w / 2 - 0.3), -1.4, sz * (w / 2 - 0.3), 0.26, 1.5, 0.26)
  b.rb(C.wood, 0, 0, 0, w, 0.2, w, 0.3)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(C.woodDark, sx * (w / 2 - 0.3), 0.2, sz * (w / 2 - 0.3), 0.22, 2.2, 0.22)
  for (const s of [-1, 1]) b.box(C.woodLight, s * (w / 2 - 0.3), 0.8, 0, 0.1, 0.1, w - 0.6)
  b.box(C.woodLight, 0, 0.8, -(w / 2 - 0.3), w - 0.6, 0.1, 0.1)
  b.roof(roof, 0, 2.4, 0, w + 1.0, 0.8, w + 1.0, 0)
  b.roof(roof, 0, 3.0, 0, w * 0.6, 0.9, w * 0.6, 0)
  b.q(C.gold, 0, 4.2, 0, 0.2, 0.7, 0.2, BLADE)
}

// ---------- อาคาร ----------

interface Spec {
  name: string
  size: readonly [width: number, height: number, depth: number]
  build: (b: Builder) => void
}

function shophouse(b: Builder, wall: number, trim: number, shutter: number, flower: number): void {
  const fz = 2.4
  b.rb(wall, 0, 0, -0.1, 5.8, 5.6, 5.0, 0.2)
  b.rb(trim, 0, 5.6, -0.1, 6.1, 0.3, 5.3, 0.2)
  for (const s of [-1, 1]) b.panel(trim, 'f', fz, s * 2.65, 0, 0.5, 5.6, 0.14)
  b.panel(trim, 'f', fz, 0, 2.95, 5.8, 0.3, 0.16)
  for (const u of [-1.7, 0, 1.7]) {
    b.q(trim, u, 4.95, fz + 0.03, 1.36, 1.0, 0.16, BALL_LOW) // ซุ้มโค้งเหนือหน้าต่าง
    b.q(0x7a5230, u, 4.92, fz + 0.07, 0.84, 0.56, 0.14, BALL_LOW)
    b.panel(0x7a5230, 'f', fz, u, 3.7, 0.8, 1.25, 0.07)
    b.panel(C.warm, 'f', fz, u, 4.25, 0.3, 0.3, 0.09)
    for (const s of [-1, 1]) b.panel(shutter, 'f', fz, u + s * 0.6, 3.7, 0.38, 1.25, 0.1)
    b.panel(trim, 'f', fz, u, 3.55, 1.7, 0.14, 0.2)
    b.box(C.wood, u, 3.69, fz + 0.2, 0.8, 0.16, 0.2)
    goods(b, u, 3.83, fz + 0.2, 0.8, [flower, C.leaf, C.white, flower], 0.2)
  }
}

const SPECS: Record<string, Spec> = {
  grocery: {
    name: 'ร้านของชำ',
    size: [7.2, 3.9, 5.2],
    build(b) {
      const W = 7.2
      const H = 3.3
      const fz = 2.4
      b.rb(C.white, 0, 0, -0.1, W, H, 5.0, 0.3)
      b.rb(C.white, 0, H, -0.1, W + 0.3, 0.28, 5.3, 0.3)
      b.box(C.roofGray, 0, H + 0.28, -0.1, W - 0.5, 0.04, 4.5)
      // หน้าร้านกระจกเห็นของข้างใน
      b.panel(C.dark, 'f', fz, 0, 0.22, W - 0.9, 1.75, 0.05)
      b.panel(C.warm, 'f', fz, 0, 0.27, W - 1.0, 1.65, 0.08)
      b.panel(C.woodLight, 'f', fz, 0, 0.27, W - 1.0, 0.5, 0.09)
      goods(b, 0, 0.77, fz + 0.06, W - 1.2, [C.red, C.leaf, C.yellow, 0xf59a3c, C.leafDark, C.white, 0x8a5cd6], 0.26)
      goods(b, 0, 1.0, fz + 0.04, W - 1.6, [C.yellow, C.red, C.leaf, 0xf59a3c], 0.22)
      for (let i = -3; i <= 3; i++) b.panel(C.dark, 'f', fz, i * 0.9, 0.27, 0.06, 1.65, 0.11)
      // แถบฟ้าน้ำทะเลคาดครีม + ป้ายตะกร้าผัก
      b.panel(C.teal, 'f', fz, 0, 2.02, W - 0.5, 1.14, 0.1)
      b.panel(C.cream, 'f', fz, 0, 2.44, W - 0.5, 0.3, 0.12)
      b.rb(C.cream, 0, 1.95, fz + 0.16, 1.3, 1.3, 0.2, 0.09).rotation.set(0, 0, 0)
      b.q(0xc98a3c, 0, 2.38, fz + 0.3, 0.8, 0.5, 0.14, BALL_LOW)
      b.q(C.leaf, -0.15, 2.72, fz + 0.3, 0.36, 0.34, 0.12, BALL_LOW)
      b.q(C.leafDark, 0.05, 2.76, fz + 0.31, 0.3, 0.3, 0.12, BALL_LOW)
      b.q(0xf5822c, 0.28, 2.7, fz + 0.31, 0.14, 0.4, 0.12, BLADE).rotation.z = Math.PI - 0.5
      b.q(0xc98a3c, 0, 2.86, fz + 0.3, 0.07, 0.07, 0.07, BALL_TINY)
      solar(b, 1.2, H + 0.32, -0.5)
      for (const s of [-1, 1] as const) b.window(s < 0 ? 'l' : 'r', W / 2, -0.3, 1.1, 2.2, 1.1, { cols: 3 })
      planter(b, -3.0, 2.85, 0.9, 0.5, C.pink)
      planter(b, 3.0, 2.85, 0.9, 0.5, C.yellow)
    },
  },
  clinic: {
    name: 'คลินิก',
    size: [8, 5.9, 5.4],
    build(b) {
      const fz = 2.2
      b.rb(C.white, 0, 0, -0.15, 8, 4.4, 4.7, 0.3)
      b.rb(C.white, 0, 4.4, -0.15, 8.25, 0.25, 4.95, 0.3)
      b.box(C.roofGray, 0, 4.65, -0.15, 7.5, 0.04, 4.2)
      b.rb(C.white, 0, 0, 0.05, 2.9, 5.6, 4.7, 0.2) // หอกลาง
      b.rb(C.white, 0, 5.6, 0.05, 3.1, 0.22, 4.9, 0.2)
      b.box(C.roofGray, 0, 5.82, 0.05, 2.5, 0.04, 4.2)
      b.panel(C.red, 'f', 2.4, 0, 4.42, 0.34, 1.0, 0.12) // กากบาทแดง
      b.panel(C.red, 'f', 2.4, 0, 4.75, 1.0, 0.34, 0.12)
      for (const s of [-1, 1]) {
        b.window('f', fz, s * 2.75, 2.75, 1.7, 0.9, { cols: 3 })
        b.window('f', fz, s * 2.75, 0.75, 1.7, 1.25, { cols: 3, glass: 0xc9ecd2 })
        b.panel(C.warm, 'f', fz, s * 2.75, 0.75, 1.7, 0.5, 0.085)
        b.window(s < 0 ? 'l' : 'r', 4, -0.2, 2.75, 1.8, 0.9, { cols: 3 })
        b.window(s < 0 ? 'l' : 'r', 4, -0.2, 0.75, 1.8, 1.25, { cols: 3 })
        planter(b, s * 2.9, 2.75, 1.7, 0.6, C.pink)
      }
      b.window('f', 2.4, 0, 2.8, 2.1, 0.9, { cols: 4 })
      b.rb(C.white, 0, 2.3, 2.75, 3.3, 0.22, 0.9, 0.1) // กันสาดทางเข้า
      b.panel(0xc98a3c, 'f', 2.4, 0, 0.26, 2.3, 1.95, 0.05)
      b.panel(C.warm, 'f', 2.4, 0, 0.26, 2.1, 1.85, 0.08)
      for (const u of [-0.52, 0, 0.52]) b.panel(0xc98a3c, 'f', 2.4, u, 0.26, 0.05, 1.85, 0.11)
      b.box(C.stone, 0, 0, 2.6, 2.6, 0.26, 0.5)
      b.steps(C.stone, 0, 2.85, 2.6, 2, 0.13, 0.2)
    },
  },
  library: {
    name: 'ห้องสมุดใต้ต้นคูน',
    size: [7.6, 3.9, 5.2],
    build(b) {
      const fz = 2.3
      b.rb(C.white, 0, 0, -0.1, 7.6, 3.0, 4.8, 0.3)
      b.rb(0xe9e6e0, 0, 3.0, -0.1, 7.9, 0.3, 5.1, 0.35)
      b.rb(C.roofGray, 0, 3.3, -0.3, 6.6, 0.3, 4.2, 0.3)
      b.panel(C.dark, 'f', fz, 0, 0.2, 6.4, 2.3, 0.05)
      b.panel(C.warm, 'f', fz, 0, 0.25, 6.3, 2.2, 0.08)
      // ชั้นหนังสือสองข้างประตู
      const books = [0xe5574b, 0x4fa3e0, 0x6cc04a, 0xf2b63c, 0x9b6bd6]
      for (const s of [-1, 1]) {
        b.panel(C.woodLight, 'f', fz, s * 2.15, 0.3, 1.7, 2.0, 0.09)
        for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) b.panel(books[(r + k) % 5], 'f', fz, s * 2.15 - 0.64 + k * 0.32, 0.42 + r * 0.48, 0.26, 0.32, 0.105)
      }
      b.panel(C.woodLight, 'f', fz, 0, 0.75, 1.1, 0.08, 0.1) // โต๊ะอ่านหนังสือที่เห็นผ่านประตู
      for (const u of [-3.15, -1.2, 0, 1.2, 3.15]) b.panel(C.dark, 'f', fz, u, 0.25, 0.07, 2.2, 0.12)
      // ป้ายหนังสือเปิด
      b.rb(0xe9a03a, 0, 2.55, fz + 0.12, 1.9, 1.15, 0.18, 0.08)
      for (const s of [-1, 1]) b.q(C.cream, s * 0.4, 3.13, fz + 0.24, 0.74, 0.8, 0.08).rotation.y = -s * 0.28
      pot(b, -2.4, 2.75)
      pot(b, 2.4, 2.75)
      b.box(0xe0963c, -3.2, 0, 2.7, 0.9, 0.45, 0.5)
      bush(b, -3.2, 0.4, 2.7, 0.6, C.yellow)
      for (const s of [-1, 1] as const) b.window(s < 0 ? 'l' : 'r', 3.8, -0.2, 0.9, 2.4, 1.4, { cols: 3, frame: C.dark, glass: C.warm })
    },
  },
  radio: {
    name: 'สถานีวิทยุและห้องเสียง',
    size: [7.4, 7.6, 5.2],
    build(b) {
      const fz = 2.3
      b.rb(C.white, 0, 0, -0.1, 7.4, 2.5, 4.8, 0.3)
      b.rb(C.white, 0, 2.5, -0.1, 7.7, 0.25, 5.1, 0.3)
      b.rb(C.white, 0, 2.75, -0.3, 3.6, 1.9, 3.4, 0.2)
      b.rb(C.white, 0, 4.65, -0.3, 3.9, 0.22, 3.7, 0.2)
      b.box(C.roofGray, 0, 4.87, -0.3, 3.3, 0.04, 3.1)
      // ป้ายไมโครโฟนกับคลื่นเสียง
      b.q(0x2f8fd8, 0, 3.4, 1.46, 1.0, 0.14, 1.0, POST).rotation.x = Math.PI / 2
      b.q(C.white, 0, 3.5, 1.56, 0.26, 0.42, 0.12, BALL_LOW)
      b.box(C.white, 0, 3.1, 1.56, 0.07, 0.22, 0.06)
      b.box(C.white, 0, 3.07, 1.56, 0.3, 0.06, 0.06)
      for (const s of [-1, 1]) {
        b.q(C.yellow, s * 0.72, 3.4, 1.46, 0.11, 0.56, 0.1).rotation.z = s * 0.22
        b.q(C.yellow, s * 0.98, 3.4, 1.46, 0.11, 0.84, 0.1).rotation.z = s * 0.22
      }
      b.window('f', 1.4, 0, 4.0, 2.9, 0.5, { cols: 5 })
      for (const s of [-1, 1]) {
        b.window('f', fz, s * 2.55, 0.8, 1.6, 1.1, { cols: 3, rows: 2 })
        b.rb(C.white, s * 2.6, 2.75, 1.55, 1.9, 0.3, 0.65, 0.1) // กระบะดอกไม้บนดาดฟ้า
        bush(b, s * 2.2, 2.98, 1.55, 0.6, C.pink)
        bush(b, s * 3.0, 2.98, 1.55, 0.6, C.yellow)
        b.window(s < 0 ? 'l' : 'r', 3.7, -0.2, 0.8, 2.0, 1.1, { cols: 3 })
        pot(b, s * 1.55, 2.8, C.cream)
      }
      b.panel(C.dark, 'f', fz, 0, 0.25, 2.4, 1.95, 0.05)
      b.panel(0x9fe0e6, 'f', fz, 0, 0.25, 2.3, 1.9, 0.08)
      b.panel(C.warm, 'f', fz, 0, 0.25, 1.2, 1.5, 0.1)
      b.panel(C.dark, 'f', fz, 0, 0.25, 0.05, 1.5, 0.12)
      b.box(C.stone, 0, 0, 2.55, 2.8, 0.25, 0.5)
      b.steps(C.stone, 0, 2.8, 2.8, 2, 0.125, 0.2)
      // เสาอากาศแดงขาวบนดาดฟ้าซ้าย
      const tx = -2.6
      const tz = -1.0
      const ty = 2.75
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.beam(C.red, tx + sx * 0.5, ty, tz + sz * 0.5, tx + sx * 0.08, ty + 4.2, tz + sz * 0.08, 0.1)
      for (let i = 1; i <= 4; i++) {
        const w = 1.1 - i * 0.2
        b.box(i % 2 ? C.white : C.red, tx, ty + i * 0.9, tz, w, 0.1, w)
      }
      b.box(C.red, tx, ty + 4.2, tz, 0.07, 0.5, 0.07)
      b.box(C.white, tx, ty + 4.7, tz, 0.06, 0.35, 0.06)
      b.q(C.white, tx + 0.35, ty + 3.6, tz + 0.2, 0.7, 0.2, 0.7, BALL_LOW).rotation.set(1.2, 0, -0.5)
      // จานดาวเทียมบนหลังคากลาง
      b.box(C.dark, 0.6, 4.87, -0.4, 0.12, 0.5, 0.12)
      b.q(C.white, 0.6, 5.55, -0.4, 1.5, 0.36, 1.5, BALL_LOW).rotation.set(0.9, 0, -0.3)
      b.beam(C.steel, 0.6, 5.55, -0.4, 0.85, 5.95, 0.05, 0.05)
    },
  },
  kitchen: {
    name: 'เรือนครัวเพ็ญ',
    size: [5.8, 6.1, 5.2],
    build(b) {
      const fz = 2.4
      shophouse(b, 0xf7c948, C.cream, 0x3f8f52, C.pink)
      b.rb(C.stone, 0, 5.9, -0.1, 5.6, 0.16, 4.9, 0.2)
      b.awning(0, 2.95, fz + 0.1, 5.9, 1.2, 0.5, C.red, C.cream, 10)
      b.panel(0x8a5a36, 'f', fz, 0, 0.08, 4.7, 2.3, 0.04)
      b.panel(0xf2b25a, 'f', fz, 0, 0.08, 4.5, 2.2, 0.06)
      for (const s of [-1, 1]) b.panel(0x3f8f52, 'f', fz, s * 2.12, 0.08, 0.36, 2.2, 0.1) // บานเฟี้ยมเขียว
      // เคาน์เตอร์ครัวกับหม้อ
      b.box(C.cream, -1.35, 0.08, fz + 0.3, 1.4, 0.82, 0.5)
      b.box(C.steel, -1.6, 0.9, fz + 0.3, 0.42, 0.3, 0.42, POST)
      b.box(C.steel, -1.05, 0.9, fz + 0.3, 0.3, 0.2, 0.3, POST)
      b.box(C.white, -1.6, 1.2, fz + 0.3, 0.3, 0.16, 0.3, BALL_TINY) // ไอน้ำ
      // โต๊ะกับม้านั่ง
      b.box(C.woodLight, 1.0, 0.62, fz + 0.4, 1.1, 0.08, 0.6)
      for (const s of [-1, 1]) b.box(C.wood, 1.0 + s * 0.45, 0.08, fz + 0.4, 0.08, 0.56, 0.5)
      for (const s of [-1, 1]) b.box(C.woodLight, 1.0 + s * 0.3, 0.08, fz + 0.85, 0.3, 0.38, 0.3, POST)
      pot(b, 1.0, fz + 0.4, C.white, 0.7)
      // ป้ายชามควันกรุ่น
      b.rb(C.wood, 0.1, 1.42, fz + 0.1, 1.1, 0.86, 0.14, 0.12)
      b.q(C.white, 0.1, 1.74, fz + 0.2, 0.62, 0.36, 0.1, BALL_LOW)
      b.box(C.wood, 0.1, 1.74, fz + 0.19, 0.7, 0.24, 0.1)
      for (const s of [-1, 0, 1]) b.q(C.white, 0.1 + s * 0.15, 2.08, fz + 0.2, 0.05, 0.2, 0.05).rotation.z = s * 0.3 + 0.15
      pot(b, -2.65, 2.85)
      pot(b, 2.65, 2.85)
    },
  },
  florist: {
    name: 'เรือนดอกไม้',
    size: [5.8, 6.8, 5.2],
    build(b) {
      const fz = 2.4
      shophouse(b, 0xa9dcf2, C.white, 0x2e9aa6, 0xff9fc6)
      b.roof(0x8d939c, 0, 5.9, -0.1, 6.0, 0.9, 5.2, 3.0)
      for (const s of [-1, 1]) b.box(C.white, s * 2.85, 5.9, 2.3, 0.3, 0.3, 0.3, BALL_LOW)
      b.awning(0, 2.9, fz + 0.1, 5.9, 1.1, 0.45, 0x7fd9b4, 0xdcf7ea, 10)
      b.panel(0x2e9aa6, 'f', fz, 0, 0.08, 4.8, 2.3, 0.04)
      for (const s of [-1, 1]) {
        b.panel(C.warm, 'f', fz, s * 1.55, 0.3, 1.5, 1.9, 0.07)
        goods(b, s * 1.55, 1.0, fz + 0.08, 1.3, [C.pink, C.white, 0xff7d7d, C.yellow], 0.24)
        goods(b, s * 1.55, 1.55, fz + 0.08, 1.3, [C.white, C.pink, C.leaf], 0.2)
      }
      b.panel(0x2e9aa6, 'f', fz, 0, 0.08, 1.3, 2.25, 0.08) // ประตูเขียวน้ำทะเล
      for (const s of [-1, 1]) b.panel(C.warm, 'f', fz, s * 0.32, 0.9, 0.42, 1.2, 0.1)
      // ป้ายช่อดอกไม้
      b.q(C.wood, 0, 3.25, fz + 0.14, 1.76, 1.06, 0.16, BALL_MID)
      b.q(C.cream, 0, 3.25, fz + 0.19, 1.5, 0.84, 0.16, BALL_MID)
      for (const [dx, dy] of [[-0.2, 0.12], [0, 0.2], [0.2, 0.12]]) b.box(0xff6fa0, dx, 3.25 + dy, fz + 0.27, 0.2, 0.24, 0.1, BALL_LOW)
      b.q(C.leaf, 0, 3.1, fz + 0.27, 0.28, 0.4, 0.08, BLADE).rotation.z = Math.PI
      // ชั้นวางกระถางซ้าย ถังช่อดอกไม้ขวา
      for (let r = 0; r < 2; r++) {
        b.box(C.woodLight, -1.55, 0.3 + r * 0.55, fz + 0.45 - r * 0.15, 1.5, 0.07, 0.4)
        ;[0x8fc8ff, C.pink, C.white].forEach((c, i) => {
          b.box(0xc98a3c, -2.05 + i * 0.5, 0.37 + r * 0.55, fz + 0.45 - r * 0.15, 0.3, 0.2, 0.3, POST)
          b.box(r ? c : [C.pink, C.yellow, C.white][i], -2.05 + i * 0.5, 0.52 + r * 0.55, fz + 0.45 - r * 0.15, 0.4, 0.32, 0.4, BALL_LOW)
        })
      }
      for (const s of [-1, 1]) b.box(C.woodLight, -1.55 + s * 0.7, 0, fz + 0.4, 0.07, 0.9, 0.4)
      ;[C.red, 0xff9a3c, C.white, 0x9b7be0].forEach((c, i) => {
        const x = 1.0 + (i % 2) * 0.62 + (i > 1 ? 0.2 : 0)
        const z = fz + 0.35 + (i > 1 ? 0.42 : 0)
        b.box(C.steel, x, 0, z, 0.36, 0.5, 0.36, POST).rotation.x = Math.PI
        b.box(c, x, 0.5, z, 0.5, 0.42, 0.5, BALL_LOW)
        b.box(0xe9cfa0, x, 0.42, z, 0.44, 0.2, 0.44, POST).rotation.x = Math.PI
      })
      pot(b, -2.7, 2.9)
      pot(b, 2.7, 2.9)
    },
  },
  smith: {
    name: 'อู่ช่างบูรณ์',
    size: [7, 4.9, 5.2],
    build(b) {
      const rust = 0xb5503a
      b.rb(C.stone, 0, 0, 0, 7, 0.12, 5.0, 0.15)
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        b.box(C.stone, sx * 3.15, 0.12, sz * 2.15, 0.5, 0.3, 0.5)
        b.box(sz > 0 ? C.iron : C.woodDark, sx * 3.15, 0.42, sz * 2.15, 0.26, 2.3, 0.26)
      }
      b.box(C.wood, 0, 0.12, -2.3, 6.5, 2.55, 0.2) // ผนังไม้ด้านหลัง
      for (const s of [-1, 1]) b.box(C.wood, s * 3.2, 0.12, -1.2, 0.18, 2.55, 2.2)
      b.box(C.woodDark, 0, 2.6, 2.15, 6.8, 0.2, 0.2)
      // หลังคาสังกะสีสนิม + มุขจั่วหน้า ขอบทอง
      b.roof(rust, 0, 2.72, 0, 7.8, 1.5, 6.0, 7.8)
      b.box(0x9a8f88, 0, 3.2, 1.55, 7.6, 0.03, 0.5).rotation.x = 0.46
      b.roof(rust, 0, 2.9, 1.0, 3.8, 1.6, 3.6, 3.8, Math.PI / 2)
      gableTrim(b, 0, 2.9, 2.94, 3.6, 1.6)
      sideGableTrim(b, 3.9, 2.72, 0, 6.0, 1.5, C.gold)
      b.rb(C.woodLight, 0, 3.15, 2.96, 1.5, 0.95, 0.12, 0.1) // ป้ายค้อน
      b.q(C.steel, 0.05, 3.72, 3.06, 0.6, 0.26, 0.1).rotation.z = -0.6
      b.q(C.steel, -0.1, 3.5, 3.06, 0.12, 0.6, 0.08).rotation.z = -0.6
      // เตาอิฐกับไฟ
      b.box(C.brick, 0, 0.12, -1.55, 2.3, 1.5, 1.2)
      b.panel(0x5a2e1e, 'f', -0.95, 0, 0.5, 1.2, 0.8, 0.04)
      b.q(0xff8a2a, 0, 0.8, -0.9, 0.9, 0.6, 0.12, BALL_LOW)
      b.q(C.yellow, 0, 0.72, -0.86, 0.5, 0.36, 0.1, BALL_LOW)
      b.roof(C.iron, 0, 1.62, -1.5, 2.5, 0.75, 1.4, 0.6)
      b.box(C.iron, 0, 2.3, -1.5, 0.6, 1.9, 0.6)
      // ทั่งบนตอไม้
      b.box(C.wood, 0.3, 0.12, 1.2, 0.9, 0.5, 0.9, POST)
      b.box(C.iron, 0.3, 0.62, 1.2, 0.5, 0.2, 0.34)
      b.box(C.iron, 0.3, 0.82, 1.2, 0.9, 0.2, 0.36)
      b.q(C.iron, 0.86, 0.92, 1.2, 0.2, 0.36, 0.2, BLADE).rotation.z = -Math.PI / 2
      b.beam(C.woodLight, 1.0, 0.12, 1.65, 1.25, 0.95, 1.4, 0.08)
      b.box(C.iron, 1.25, 0.9, 1.4, 0.34, 0.2, 0.2)
      // ถังน้ำ ลังถ่าน ถังไม้ ล้อเกวียน
      b.box(C.wood, -2.2, 0.12, 1.1, 0.9, 0.5, 0.9, POST).rotation.x = Math.PI
      b.box(0x6fc4e0, -2.2, 0.6, 1.1, 0.74, 0.04, 0.74, POST)
      b.box(C.woodDark, -2.3, 0.12, 2.0, 0.9, 0.36, 0.5)
      goods(b, -2.3, 0.44, 2.0, 0.8, [0x3a3d42, 0x4a4e55], 0.22)
      b.box(C.wood, 2.2, 0.12, 0.3, 0.7, 0.8, 0.7, POST).rotation.x = Math.PI
      b.box(C.iron, 2.2, 0.5, 0.3, 0.76, 0.07, 0.76, POST)
      b.q(C.woodLight, 2.3, 1.05, -2.05, 1.6, 0.12, 1.6, POST).rotation.x = Math.PI / 2
      b.q(C.wood, 2.3, 1.05, -2.0, 0.4, 0.16, 0.4, POST).rotation.x = Math.PI / 2
      for (let i = 0; i < 3; i++) {
        b.box(C.woodLight, -2.3 + i * 0.5, 1.2, -2.15, 0.08, 0.7, 0.08)
        b.box(C.iron, -2.3 + i * 0.5, 1.8, -2.15, 0.34, 0.2, 0.14)
      }
      for (const s of [-1, 1]) b.q(C.warm, s * 1.9, 2.4, 2.0, 0.3, 0.2, 0.3, BALL_LOW)
    },
  },
  lab: {
    name: 'เรือนทดลองดิน',
    size: [8.4, 5.2, 5.2],
    build(b) {
      const hx = -1.5
      const fz = 2.2
      b.rb(0xf3ead8, hx, 0, -0.1, 5.2, 2.6, 4.6, 0.2)
      b.roof(C.tile, hx, 2.6, -0.1, 6.0, 1.5, 5.4, 6.0)
      b.box(C.white, hx, 2.55, -0.1, 6.1, 0.08, 5.5)
      b.roof(C.tile, hx, 2.6, 1.0, 3.6, 1.9, 3.8, 3.6, Math.PI / 2)
      b.panel(C.wood, 'f', 2.79, hx, 2.75, 2.4, 0.9, 0.03)
      gableTrim(b, hx, 2.6, 2.86, 3.8, 1.9)
      sideGableTrim(b, 3.0, 2.6, -0.1, 5.4, 1.5, C.white, false, hx)
      b.q(0xf6ead2, hx, 3.3, 2.88, 1.2, 0.12, 1.2, POST).rotation.x = Math.PI / 2 // ป้ายต้นอ่อน
      b.q(C.soil, hx, 3.08, 2.96, 0.5, 0.2, 0.08, BALL_LOW)
      for (const s of [-1, 1]) b.q(C.leaf, hx + s * 0.17, 3.42, 2.96, 0.36, 0.2, 0.08, BALL_LOW).rotation.z = s * 0.5
      b.box(C.leaf, hx, 3.14, 2.96, 0.06, 0.26, 0.06)
      b.box(C.wood, hx, 2.42, 2.55, 3.9, 0.18, 0.5)
      for (const s of [-1, 1]) b.box(C.woodDark, hx + s * 1.75, 0, 2.6, 0.2, 2.45, 0.2)
      b.panel(C.dark, 'f', fz, hx, 0.26, 2.0, 1.95, 0.05)
      b.panel(C.warm, 'f', fz, hx, 0.26, 1.9, 1.9, 0.08)
      b.panel(C.dark, 'f', fz, hx, 0.26, 0.06, 1.9, 0.11)
      goods(b, hx, 0.75, fz + 0.1, 1.5, [0x8a5a36, 0xc9a26b, 0x5a4636, 0xe0c890], 0.26)
      b.window('f', fz, hx - 1.85, 0.9, 1.1, 1.2, { glass: C.warm, frame: C.dark, cols: 1 })
      goods(b, hx - 1.85, 1.5, fz + 0.1, 0.9, [0x8a5a36, 0xc9a26b, 0x5a4636], 0.24)
      b.window('l', 4.1, -0.2, 0.9, 2.0, 1.2, { frame: C.dark, cols: 3 })
      b.box(C.stone, hx, 0, 2.45, 2.4, 0.26, 0.5)
      b.steps(C.stone, hx, 2.7, 2.4, 2, 0.13, 0.2)
      pot(b, hx - 1.25, 2.85)
      pot(b, hx + 1.25, 2.85)
      b.box(C.wood, hx - 2.0, 0, 2.65, 1.5, 0.36, 0.5)
      bush(b, hx - 2.3, 0.3, 2.65, 0.6, C.yellow)
      bush(b, hx - 1.7, 0.3, 2.65, 0.6, C.pink)
      // เรือนกระจกเพาะกล้า
      const gx = 2.7
      b.rb(C.stone, gx, 0, 0, 3.1, 0.3, 4.4, 0.1)
      b.box(0xc4f0ea, gx, 0.3, 0, 2.9, 2.0, 4.2)
      b.roof(0xa8e6e0, gx, 2.3, 0, 4.3, 0.8, 3.0, 4.3, Math.PI / 2)
      for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) b.box(C.dark, gx + sx * 1.45, 0.3, sz * 2.1, 0.08, 2.0, 0.08)
      for (const sz of [-1, 1]) b.box(C.dark, gx, 2.26, sz * 2.1, 3.0, 0.08, 0.08)
      for (const sx of [-1, 1]) b.box(C.dark, gx + sx * 1.45, 2.26, 0, 0.08, 0.08, 4.2)
      b.beam(C.dark, gx, 3.1, -2.1, gx, 3.1, 2.1, 0.07)
      for (const y of [0.8, 1.4]) {
        b.box(C.woodLight, gx, y, 2.13, 2.6, 0.07, 0.1)
        goods(b, gx, y + 0.07, 2.15, 2.4, [C.leaf, C.leafDark, 0x8fd04a], 0.2)
      }
      goods(b, gx, 0.36, 2.15, 2.4, [0x8a5a36, 0xe0c890, 0x5a4636, 0xc9a26b], 0.28)
    },
  },
  chief: {
    name: 'บ้านผู้ใหญ่สมบัติ',
    size: [8, 6.9, 5.4],
    build(b) {
      const peach = 0xf8d3ae
      const louvre = 0x9a5a36
      const fz = 2.1
      b.rb(peach, 0, 0, -0.2, 8, 5.2, 4.6, 0.2)
      b.rb(C.cream, 0, 5.05, -0.2, 8.6, 0.18, 5.4, 0.2)
      b.roof(C.redTile, 0, 5.2, -0.1, 9.2, 1.6, 6.0, 3.4)
      b.box(C.redTile, 0, 6.78, -0.1, 0.3, 0.14, 0.3, BALL_LOW)
      b.panel(C.cream, 'f', fz, 0, 2.5, 8, 0.25, 0.1)
      for (const s of [-1, 1]) {
        b.rb(C.cream, s * 1.65, 0, 2.75, 0.4, 5.05, 0.4, 0.1) // เสามุข
        for (const y of [0.9, 3.15]) {
          b.window('f', fz, s * 2.85, y, 1.9, 1.2, { glass: louvre, frame: C.cream, bar: 0x6e3f24, cols: 3, rows: 3 })
          b.panel(0x8fd0d8, 'f', fz, s * 2.85, y + 0.92, 1.9, 0.28, 0.1)
        }
        b.window(s < 0 ? 'l' : 'r', 4, -0.2, 3.15, 2.0, 1.2, { glass: louvre, frame: C.cream, bar: 0x6e3f24, cols: 3, rows: 3 })
        b.window(s < 0 ? 'l' : 'r', 4, -0.2, 0.9, 2.0, 1.2, { glass: louvre, frame: C.cream, bar: 0x6e3f24, cols: 3, rows: 3 })
        bush(b, s * 2.4, 0, 2.6, 0.8)
        bush(b, s * 3.3, 0, 2.55, 0.6, C.red)
        pot(b, s * 1.05, 2.5)
      }
      b.rb(C.cream, 0, 2.5, 2.5, 3.9, 0.22, 1.0, 0.1) // ระเบียงชั้นบน
      b.box(C.white, 0, 2.72, 2.92, 3.0, 0.62, 0.1)
      for (let i = 0; i < 7; i++) b.box(peach, -1.2 + i * 0.4, 2.86, 2.94, 0.2, 0.34, 0.1, BALL_TINY)
      b.window('f', fz, 0, 3.0, 2.3, 1.35, { glass: louvre, frame: 0x6e3f24, bar: 0x6e3f24, cols: 4 })
      b.panel(0x6e3f24, 'f', fz, 0, 0.28, 2.4, 2.05, 0.05)
      b.panel(0x8a4b2a, 'f', fz, 0, 0.28, 1.5, 1.95, 0.09)
      b.panel(0x6e3f24, 'f', fz, 0, 0.28, 0.05, 1.95, 0.12)
      for (const s of [-1, 1]) b.panel(0x8fd0d8, 'f', fz, s * 0.98, 0.28, 0.38, 1.95, 0.08)
      b.box(0xd9825a, 0, 0, 2.5, 2.9, 0.28, 0.8)
      b.steps(C.stone, 0, 2.9, 2.6, 2, 0.14, 0.18)
    },
  },
  hall: {
    name: 'เทศบาล',
    size: [9, 6.2, 5.4],
    build(b) {
      const wall = 0xf3ecdf
      const slate = 0x7f8aa8
      const slat = 0xd9963f
      const fz = 1.8
      b.rb(wall, 0, 0, -0.4, 9, 4.2, 4.4, 0.2)
      b.rb(C.white, 0, 4.2, -0.4, 9.4, 0.14, 4.8, 0.2)
      b.roof(slate, 0, 4.34, -0.4, 9.6, 1.0, 5.0, 6.2)
      b.rb(wall, 0, 0, -0.1, 3.6, 4.9, 4.6, 0.15) // มุขกลาง
      b.rb(C.white, 0, 4.9, 0, 4.1, 0.2, 5.0, 0.15)
      b.roof(slate, 0, 5.1, 0, 5.0, 1.0, 4.1, 5.0, Math.PI / 2)
      gableTrim(b, 0, 5.1, 2.5, 4.1, 1.0, C.white, false)
      const cz = 2.2
      b.window('f', cz, 0, 2.85, 1.3, 1.3, { frame: C.dark, bar: C.dark, cols: 2, rows: 2 })
      for (const s of [-1, 1]) {
        b.panel(slat, 'f', cz, s * 1.2, 2.75, 0.6, 1.5, 0.07)
        b.panel(slat, 'f', cz, s * 1.42, 0.4, 0.3, 1.8, 0.07)
        b.rb(wall, s * 1.75, 0, 2.5, 0.36, 4.9, 0.36, 0.1)
        b.window('f', fz, s * 3.25, 2.7, 1.2, 1.25, { frame: C.dark, bar: C.dark, cols: 2, rows: 2 })
        b.panel(slat, 'f', fz, s * 2.3, 2.6, 0.55, 1.45, 0.07)
        b.window('f', fz, s * 3.1, 0.8, 2.2, 1.3, { glass: 0xa8e3d4, frame: C.dark, bar: C.dark, cols: 3 })
        b.panel(C.warm, 'f', fz, s * 3.1, 0.8, 2.2, 0.55, 0.085)
        b.window(s < 0 ? 'l' : 'r', 4.5, -0.4, 2.7, 2.2, 1.25, { frame: C.dark, bar: C.dark, cols: 3 })
        b.window(s < 0 ? 'l' : 'r', 4.5, -0.4, 0.8, 2.2, 1.3, { frame: C.dark, bar: C.dark, cols: 3 })
        planter(b, s * 3.15, 2.35, 2.3, 0.6, s < 0 ? C.pink : C.yellow)
      }
      b.rb(C.white, 0, 2.3, 2.45, 4.0, 0.22, 0.7, 0.1)
      b.panel(C.dark, 'f', cz, 0, 0.4, 2.3, 1.85, 0.05)
      b.panel(C.warm, 'f', cz, 0, 0.4, 2.2, 1.8, 0.08)
      for (const u of [-0.55, 0, 0.55]) b.panel(C.dark, 'f', cz, u, 0.4, 0.05, 1.8, 0.11)
      b.box(C.stone, 0, 0, 2.45, 3.3, 0.4, 0.5)
      b.steps(C.stone, 0, 2.7, 3.3, 3, 0.13, 0.17)
    },
  },
  temple: {
    name: 'ศาลาวัด',
    size: [9, 7.2, 5.6],
    build(b) {
      const cz = -0.4
      b.rb(C.white, 0, 0, -0.2, 9, 0.6, 5.0, 0.15)
      b.steps(C.white, 0, 2.3, 2.4, 4, 0.15, 0.2)
      for (const s of [-1, 1]) for (const z of [2.45, 3.0]) {
        b.box(C.white, s * 1.42, 0, z, 0.3, 0.7 - (z - 2.45) * 0.5, 0.3)
        b.q(C.white, s * 1.42, 0.95 - (z - 2.45) * 0.5, z, 0.3, 0.4, 0.3, BLADE)
      }
      b.rb(C.white, 0, 0.6, cz, 6.6, 2.6, 3.6, 0.15)
      const fz = cz + 1.8
      for (const u of [-2.95, -1.15, 1.15, 2.95]) {
        b.rb(C.white, u, 0.6, fz + 0.35, 0.34, 2.6, 0.34, 0.12)
        b.box(C.gold, u, 3.0, fz + 0.35, 0.44, 0.2, 0.44)
      }
      b.panel(C.gold, 'f', fz, 0, 0.6, 1.36, 2.0, 0.06)
      b.panel(C.wood, 'f', fz, 0, 0.6, 1.0, 1.78, 0.1)
      b.panel(C.gold, 'f', fz, 0, 0.6, 0.05, 1.78, 0.13)
      b.q(C.gold, 0, 2.95, fz + 0.08, 1.5, 0.8, 0.12, BLADE)
      for (const u of [-2.05, 2.05]) {
        b.panel(C.gold, 'f', fz, u, 1.1, 0.72, 1.2, 0.06)
        b.panel(0x8a5a36, 'f', fz, u, 1.2, 0.5, 1.0, 0.09)
        b.panel(C.warm, 'f', fz, u, 1.45, 0.3, 0.5, 0.11)
        b.q(C.gold, u, 2.55, fz + 0.08, 0.8, 0.5, 0.1, BLADE)
      }
      for (const s of [-1, 1] as const) for (const u of [-0.9, 0.9]) {
        b.panel(C.gold, s < 0 ? 'l' : 'r', 3.3, cz + u, 1.1, 0.72, 1.2, 0.06)
        b.panel(0x8a5a36, s < 0 ? 'l' : 'r', 3.3, cz + u, 1.2, 0.5, 1.0, 0.09)
      }
      // หลังคาซ้อนสามชั้น กระเบื้องส้ม ขอบขาว ช่อฟ้าทอง
      const tiers: [y: number, len: number, h: number, span: number][] = [
        [3.2, 8.4, 1.0, 5.2],
        [3.8, 6.6, 1.3, 4.2],
        [4.6, 4.8, 1.6, 3.4],
      ]
      b.box(C.red, 0, 3.1, cz, 8.2, 0.1, 5.0)
      for (const [y, len, h, span] of tiers) {
        b.roof(C.tile, 0, y, cz, len, h, span, len)
        b.box(C.white, 0, y + h - 0.05, cz, len + 0.15, 0.12, 0.16)
        sideGableTrim(b, len / 2 + 0.02, y, cz, span, h, C.white)
        for (const s of [-1, 1]) for (const sz of [-1, 1]) b.q(C.gold, s * (len / 2 + 0.05), y + 0.2, cz + (sz * span) / 2, 0.15, 0.5, 0.15, BLADE).rotation.set(sz * 0.5, 0, -s * 0.5)
      }
      for (const s of [-1, 1]) {
        bush(b, s * 3.6, 0.6, 1.9, 0.7, C.yellow)
        planter(b, s * 2.9, 2.7, 1.7, 0.6, C.pink, C.white)
      }
    },
  },
  market: {
    name: 'แผงตลาดลานกลาง',
    size: [4.4, 3.5, 3.2],
    build(b) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(C.wood, sx * 2.0, 0, sz * 1.35, 0.14, 2.3, 0.14)
      b.roof(0xf46aa8, 0, 2.3, 0, 4.8, 1.0, 3.6, 0.6)
      b.box(C.yellow, 0, 3.26, 0, 0.26, 0.26, 0.26, BALL_LOW)
      for (let i = 0; i < 8; i++) {
        b.box(i % 2 ? 0xffb3d2 : 0xf46aa8, -2.1 + i * 0.6, 2.08, 1.8, 0.6, 0.24, 0.05)
        b.box(i % 2 ? 0xffb3d2 : 0xf46aa8, -2.1 + i * 0.6, 2.08, -1.8, 0.6, 0.24, 0.05)
      }
      b.box(C.woodLight, 0, 0, 1.0, 3.6, 0.7, 0.8)
      b.box(C.wood, 0, 0.7, 1.0, 3.7, 0.06, 0.9)
      goods(b, -1.1, 0.76, 1.15, 1.3, [C.red, 0xf2622e, C.red], 0.3)
      goods(b, 0.2, 0.76, 1.15, 1.2, [C.yellow, 0xffa73c], 0.3)
      goods(b, 1.3, 0.76, 1.15, 0.9, [C.leaf, C.leafDark], 0.3)
      goods(b, 0, 0.76, 0.82, 3.2, [0xe9cfa0, 0xc98a3c, 0xf5e3b8], 0.26) // ขนมจาก
      b.box(C.woodLight, 0, 0, -0.9, 3.0, 0.85, 0.6)
      for (const s of [-1, 1]) {
        b.box(0xc98a3c, s * 1.9, 0, 1.75, 0.34, 0.3, 0.34, POST)
        b.box(s < 0 ? C.white : C.pink, s * 1.9, 0.26, 1.75, 0.46, 0.36, 0.46, BALL_LOW)
      }
    },
  },
  house: {
    name: 'เรือนไม้ยกพื้น',
    size: [7, 5.4, 5.4],
    build(b) {
      const wall = 0xb07a45
      const terr = 0xd2603a
      for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) b.box(C.woodDark, sx * 3.1, 0, sz * 2.0 - 0.1, 0.26, 1.0, 0.26)
      b.box(C.wood, 0, 1.0, -0.1, 7, 0.18, 5.0)
      b.box(wall, 0, 1.18, -0.7, 6.4, 2.0, 3.6)
      const fz = 1.1
      b.panel(0x5a3a22, 'f', fz, 0, 1.18, 1.4, 1.8, 0.04)
      b.panel(0xf0b860, 'f', fz, 0, 1.18, 1.2, 1.7, 0.06)
      for (let r = 0; r < 3; r++) goods(b, 0, 1.5 + r * 0.42, fz + 0.06, 1.0, [0xe9cfa0, 0x8a5a36, 0xc9a26b, 0xd9825a], 0.22)
      for (const s of [-1, 1]) {
        b.window('f', fz, s * 2.2, 1.85, 0.9, 0.95, { glass: 0xfff1d0, frame: C.woodDark, bar: C.woodDark, cols: 2 })
        for (const k of [-1, 1]) b.panel(C.woodLight, 'f', fz, s * 2.2 + k * 0.68, 1.85, 0.4, 0.95, 0.09)
        b.box(C.woodDark, s * 0.85, 1.18, 2.3, 0.14, 2.0, 0.14) // เสาระเบียง
        b.box(C.woodDark, s * 3.3, 1.18, 2.3, 0.14, 2.0, 0.14)
        b.box(C.woodLight, s * 2.08, 1.75, 2.3, 2.4, 0.09, 0.09) // ราวระเบียง
        for (let i = 0; i < 6; i++) b.box(C.woodLight, s * (1.1 + i * 0.4), 1.18, 2.3, 0.07, 0.57, 0.07)
        goods(b, s * 0.55, 2.55, 2.25, 0.2, [C.yellow], 0.16)
        b.box(C.yellow, s * 0.55, 2.2, 2.25, 0.12, 0.4, 0.12, BALL_TINY) // ข้าวโพดแขวน
        pot(b, s * 1.2, 2.75, 0xc9793f)
        b.window(s < 0 ? 'l' : 'r', 3.2, -0.7, 1.85, 1.4, 0.95, { glass: 0xfff1d0, frame: C.woodDark, bar: C.woodDark, cols: 2 })
      }
      b.steps(C.wood, 0, 2.4, 1.3, 5, 0.2, 0.15)
      b.box(C.woodDark, 0, 3.0, 2.3, 6.8, 0.18, 0.16)
      b.roof(terr, 0, 3.15, -0.1, 8.0, 0.7, 6.2, 5.8)
      b.roof(0xc8552f, 0, 3.6, -0.1, 6.4, 1.5, 3.8, 6.4)
      sideGableTrim(b, 3.22, 3.6, -0.1, 3.8, 1.5, 0xf2e6d2, false)
      for (const s of [-1, 1]) b.q(0xf2e6d2, s * 3.25, 5.25, -0.1, 0.14, 0.5, 0.14, BLADE).rotation.z = -s * 0.5
    },
  },
  pierhouse: {
    name: 'เรือนริมท่า',
    size: [6.4, 4.9, 5.2],
    build(b) {
      const wall = 0xc48a52
      const roof = 0x9a5b3c
      for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) b.box(C.woodDark, sx * 2.9, 0, sz * 2.2, 0.24, 0.8, 0.24, POST)
      b.box(C.wood, 0, 0.8, 0, 6.4, 0.16, 5.0)
      b.box(wall, 0, 0.96, -0.5, 5.4, 2.0, 3.4)
      const fz = 1.2
      b.panel(0x5a3a22, 'f', fz, -0.9, 0.96, 1.0, 1.75, 0.05)
      b.panel(0x8a5a36, 'f', fz, -0.9, 0.96, 0.84, 1.66, 0.08)
      b.window('f', fz, 1.1, 1.6, 1.6, 1.0, { glass: C.warm, frame: C.woodDark, bar: C.woodDark, cols: 2, rows: 2 })
      for (const s of [-1, 1] as const) b.window(s < 0 ? 'l' : 'r', 2.7, -0.5, 1.6, 1.6, 1.0, { glass: C.warm, frame: C.woodDark, bar: C.woodDark, cols: 2, rows: 2 })
      b.window('b', 2.2, 0, 1.6, 2.2, 1.0, { glass: C.warm, frame: C.woodDark, bar: C.woodDark, cols: 3, rows: 2 })
      // ราวระเบียงหน้า ห่วงชูชีพ ถังไม้
      for (const s of [-1, 1]) {
        b.box(C.woodLight, s * 2.0, 1.5, 2.4, 2.2, 0.08, 0.08)
        for (let i = 0; i < 5; i++) b.box(C.woodLight, s * (1.1 + i * 0.45), 0.96, 2.4, 0.08, 0.6, 0.08)
        b.box(C.woodDark, s * 3.05, 0.96, 2.4, 0.14, 2.0, 0.14)
      }
      b.steps(C.wood, 0, 2.5, 1.3, 4, 0.2, 0.14)
      b.q(C.white, 2.45, 2.0, fz + 0.08, 0.6, 0.12, 0.6, POST).rotation.x = Math.PI / 2
      b.q(C.red, 2.45, 2.0, fz + 0.1, 0.3, 0.12, 0.3, POST).rotation.x = Math.PI / 2
      b.box(C.wood, 2.5, 0.96, 1.9, 0.6, 0.7, 0.6, POST).rotation.x = Math.PI
      b.beam(C.woodLight, -2.6, 0.96, 1.5, -2.9, 3.4, 2.3, 0.05) // คันเบ็ดพิงผนัง
      b.box(C.woodDark, 0, 2.8, 2.4, 6.2, 0.16, 0.14)
      b.roof(roof, 0, 2.96, 0, 7.2, 1.7, 6.0, 7.2)
      b.box(0x7c452c, 0, 4.6, 0, 7.3, 0.12, 0.2)
      sideGableTrim(b, 3.62, 2.96, 0, 6.0, 1.7, 0xf2e6d2, false)
      b.q(C.warm, -0.9, 2.75, 1.5, 0.26, 0.3, 0.26, BALL_LOW)
    },
  },
  // ---------- รอบ blockout ของโซน B, C, E: ทรงมนง่าย ๆ สีและหลังคาถูก มีประตูและป้ายสัญลักษณ์ 1 ป้าย ----------
  carpenter: {
    name: 'บ้านช่างไม้',
    size: [10.4, 4.4, 5.2],
    build(b) {
      cabin(b, -2.4, 5.4, 4.0, 2.3, 0xd9953f, 0xc9ced6, 0.8)
      shed(b, 2.9, 0, 5.0, 4.6, 2.6, 0xc9ced6, C.wood, 0xd8d2c8)
      b.box(C.woodLight, 2.2, 0, 0.6, 2.2, 0.9, 0.9) // โต๊ะงาน
      for (let i = 0; i < 3; i++) b.q(0xe0b070, 4.3, 0.3 + i * 0.5, 0.2, 0.5, 2.2, 0.5, POST).rotation.x = Math.PI / 2
      signIcon(b, -2.4, 3.0, 1.75, 0xe0b070, POST)
    },
  },
  mine: {
    name: 'ปากเหมือง',
    size: [7, 4.4, 5],
    build(b) {
      b.q(0x8f9499, 0, 1.3, -0.6, 7.2, 5.2, 5.2, BALL_MID)
      b.q(0x7d8388, -2.6, 0.6, 0.6, 2.6, 2.6, 2.4, BALL_LOW)
      b.q(0xa4a9ad, 2.7, 0.5, 0.5, 2.4, 2.2, 2.2, BALL_LOW)
      b.box(0x2e2a2a, 0, 0, 1.55, 2.4, 2.5, 0.5)
      for (const s of [-1, 1]) {
        b.box(C.wood, s * 1.35, 0, 1.9, 0.36, 2.8, 0.36)
        b.q(C.warm, s * 1.75, 2.0, 2.05, 0.3, 0.4, 0.3, BALL_LOW)
      }
      b.box(C.wood, 0, 2.7, 1.9, 3.4, 0.4, 0.4)
      b.box(0x6b5a4a, 0, 0, 3.0, 1.4, 0.06, 2.2) // ราง
      b.box(C.wood, 1.2, 0.15, 3.2, 1.0, 0.6, 0.8) // รถแร่
      b.q(0x6f757b, 1.2, 0.95, 3.2, 0.8, 0.5, 0.6, BALL_LOW)
      signIcon(b, 0, 3.15, 2.0, 0x7d8388)
    },
  },
  icecave: {
    name: 'ถ้ำน้ำแข็ง',
    size: [4.4, 3, 3.2],
    build(b) {
      b.q(0x9aa0a8, 0, 0.9, -0.3, 4.6, 3.6, 3.4, BALL_MID)
      b.q(0x6b4a2c, 0, 0.95, 1.2, 2.0, 2.3, 0.4, BALL_LOW)
      b.box(0x5a3a22, 0, 0, 1.3, 0.08, 1.9, 0.14)
      for (const x of [-0.6, 0, 0.7]) b.q(0xdff4ff, x, 2.0, 1.4, 0.2, 0.6, 0.2, BLADE).rotation.x = Math.PI
    },
  },
  lotus: {
    name: 'ศาลาบัว',
    size: [4, 4.8, 4],
    build(b) {
      gazeboParts(b, 3.6, 0xe8742c, true)
      signIcon(b, 0, 2.2, 1.7, C.pink)
    },
  },
  gazebo: {
    name: 'ศาลายอดเนิน',
    size: [3.4, 4.2, 3.4],
    build(b) {
      gazeboParts(b, 3.0, 0xe8742c, false)
    },
  },
  beach: {
    name: 'ร้านริมหาด',
    size: [8.4, 3.6, 5.2],
    build(b) {
      b.rb(0xd9cdbd, 0, 0, 0, 8.4, 0.2, 5.2, 0.3)
      b.box(0xc48a52, 0, 0.2, -2.2, 7.6, 2.7, 0.4)
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(C.wood, sx * 3.7, 0.2, sz * 2.2, 0.24, 2.7, 0.24)
      b.rb(C.white, 0, 2.9, 0, 8.6, 0.3, 5.4, 0.3)
      b.box(0xd9953f, 0.8, 0.2, -1.2, 4.6, 1.0, 0.7) // เคาน์เตอร์
      for (let i = 0; i < 4; i++) b.q(0x8fd04a, -0.7 + i * 1.0, 1.4, -1.2, 0.36, 0.36, 0.36, BALL_LOW)
      for (const x of [-2.6, -1.2]) {
        b.box(C.woodLight, x, 0.2, 1.1, 0.9, 0.7, 0.9, POST)
        b.q(0xf7ecd0, x, 2.3, 1.1, 1.8, 0.4, 1.8, BLADE)
        b.box(C.dark, x, 0.2, 1.1, 0.06, 2.2, 0.06)
      }
      signIcon(b, 0, 3.2, 2.6, 0x8fd04a)
    },
  },
  dock: {
    name: 'ศาลาท่าเรือ',
    size: [3.4, 3.8, 3.4],
    build(b) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(C.wood, sx * 1.3, 0, sz * 1.3, 0.24, 2.4, 0.24)
      b.roof(C.tile, 0, 2.4, 0, 3.8, 1.3, 3.8, 0)
      for (const s of [-1, 1]) b.box(C.woodLight, s * 1.2, 0.4, 0, 0.5, 0.1, 2.2)
      signIcon(b, 0, 2.5, 1.9, 0x3fa9e0)
    },
  },
  ranch: {
    name: 'ร้านปศุสัตว์',
    size: [7, 4.6, 5.2],
    build(b) {
      cabin(b, 0, 6.4, 4.2, 2.6, 0xc98a4c, 0xc9ced6, 0.2)
      b.roof(0xb9c0c7, 1.2, 2.5, 2.4, 3.6, 0.5, 1.6, 3.6) // กันสาดหน้าร้าน
      for (const s of [-1, 1]) b.box(C.wood, 1.2 + s * 1.6, 0, 3.0, 0.2, 2.5, 0.2)
      for (let i = 0; i < 3; i++) b.rb(0xe9dcc0, 1.0 + (i % 2) * 0.5, 0.2 + i * 0.3, 2.6, 0.9, 0.3, 0.6, 0.12) // กระสอบ
      signIcon(b, 0, 3.2, 2.05, C.gold, BLADE)
    },
  },
  barn: {
    name: 'โรงวัว',
    size: [12, 5, 6.6],
    build(b) {
      b.box(0xd8d2c8, 0, 0, 0, 12, 0.1, 6.6)
      b.box(C.white, 0, 0.1, -3.0, 11.6, 3.2, 0.3)
      shed(b, 0, 0, 12, 6.6, 3.3, 0xb9c0c7, C.iron)
      for (const x of [-4, 0, 4]) b.box(C.wood, x, 0.1, -0.6, 0.14, 1.1, 4.4)
      for (let i = 0; i < 3; i++) b.rb(0xf2c84b, 4.4 + (i % 2) * 0.3, 0.1 + Math.floor(i / 2) * 0.7, 2.2 - (i % 2) * 1.1, 1.2, 0.7, 0.9, 0.1)
      signIcon(b, 0, 3.5, 3.4, 0x3a3d42)
    },
  },
  silo: {
    name: 'ไซโล',
    size: [3, 6.4, 3],
    build(b) {
      b.rb(0xb9c0c7, 0, 0, 0, 2.8, 5, 2.8, 1.39)
      for (const y of [1.2, 2.5, 3.8]) b.rb(0x9ea3ab, 0, y, 0, 2.9, 0.1, 2.9, 1.44)
      b.roof(0xc9ced6, 0, 5, 0, 3.1, 1.3, 3.1, 0)
    },
  },
  stable: {
    name: 'คอกม้า',
    size: [6.4, 3.4, 4.2],
    build(b) {
      shed(b, 0, 0, 6.4, 4.2, 2.6, 0xb9c0c7, C.iron, 0xcdb89a)
      b.box(0xb5743c, 0, 0.1, -1.9, 6.0, 1.3, 0.16)
      b.rb(0xf2c84b, 2.0, 0.1, 0.4, 1.3, 0.8, 1.0, 0.1)
      signIcon(b, 0, 2.8, 2.2, 0xb5743c)
    },
  },
  coop: {
    name: 'เล้าไก่',
    size: [5.4, 3.4, 4.2],
    build(b) {
      shed(b, 0, 0, 5.4, 4.2, 2.5, 0xb9c0c7, C.iron, 0xd9b98a)
      b.box(0xb5743c, 0, 0.1, -1.9, 5.0, 1.6, 0.16)
      b.rb(0xf2c84b, -1.4, 0.1, 0.2, 1.3, 0.8, 1.0, 0.1)
      signIcon(b, 0, 2.7, 2.2, C.white)
    },
  },
  stand: {
    name: 'อัฒจันทร์ลานประกวด',
    size: [6.4, 3.2, 2.8],
    build(b) {
      shed(b, 0, 0, 6.4, 2.8, 2.4, 0xb9c0c7, C.wood)
      for (let i = 0; i < 3; i++) b.box(C.woodLight, 0, i * 0.35, 0.8 - i * 0.7, 5.6, 0.35, 0.7)
    },
  },
  chedi: {
    name: 'เจดีย์ทอง',
    size: [3, 6.2, 3],
    build(b) {
      b.rb(C.white, 0, 0, 0, 3, 0.5, 3, 0.2)
      b.rb(C.gold, 0, 0.5, 0, 2.5, 0.4, 2.5, 0.15)
      b.rb(C.gold, 0, 0.9, 0, 2.1, 0.35, 2.1, 0.15)
      b.rb(0xf2b824, 0, 1.25, 0, 1.75, 0.35, 1.75, 0.15)
      b.box(C.gold, 0, 1.5, 0, 1.9, 1.9, 1.9, BALL_MID)
      b.box(0xf2b824, 0, 2.9, 0, 0.9, 0.5, 0.9, POST)
      for (let i = 0; i < 4; i++) b.box(i % 2 ? 0xf2b824 : C.gold, 0, 3.4 + i * 0.3, 0, 0.7 - i * 0.13, 0.3, 0.7 - i * 0.13, POST)
      b.q(C.gold, 0, 5.3, 0, 0.3, 1.5, 0.3, BLADE)
    },
  },
  pavilion: {
    name: 'ศาลาคาเฟ่ริมคลอง',
    size: [6, 3.2, 3.6],
    build(b) {
      b.rb(0xd9a25a, 0, 0, 0.3, 6.6, 0.16, 4.2, 1.2) // ลานไม้
      b.rb(0xbfeee6, 0, 0.16, -0.4, 5.2, 2.2, 2.4, 0.5)
      for (let i = -3; i <= 3; i++) b.panel(C.dark, 'f', 0.8, i * 0.78, 0.16, 0.06, 2.2, 0.05)
      b.panel(C.warm, 'f', 0.8, 0, 0.3, 4.4, 1.2, 0.03)
      b.rb(C.wood, 0, 2.36, -0.4, 5.8, 0.26, 3.0, 0.6)
      b.rb(C.white, 0, 2.62, -0.4, 5.2, 0.1, 2.4, 0.5)
      for (const s of [-1, 1]) {
        const x = s * 1.6
        b.box(C.woodLight, x, 0.16, 1.7, 0.7, 0.06, 0.7, POST).position.y = 0.86
        b.box(C.wood, x, 0.16, 1.7, 0.1, 0.7, 0.1)
        for (const k of [-1, 1]) b.box(C.woodLight, x + k * 0.55, 0.16, 1.7, 0.3, 0.42, 0.3)
        b.box(C.dark, x, 0.16, 1.7, 0.05, 2.1, 0.05)
        b.q(0xf7ecd0, x, 2.25, 1.7, 1.7, 0.36, 1.7, BLADE) // ร่มผ้าใบ
      }
      pot(b, -3.0, 1.0)
      pot(b, 3.0, 1.0)
    },
  },
}

export const names: Record<string, string> = Object.fromEntries(Object.entries(SPECS).map(([id, s]) => [id, s.name]))

export function make(id: string, _options: Record<string, string | number | boolean> = {}): THREE.Group {
  const spec = SPECS[id]
  if (!spec) throw new RangeError(`buildings/${id}`)
  const root = new THREE.Group()
  root.name = `buildings/${id}`
  spec.build(new Builder(root))
  bake(root)
  const [w, h, d] = spec.size
  root.userData = { id, options: {}, size: { width: w, depth: d, height: h }, anchors: { door: [0, 0, d / 2 + 0.6] }, kind: 'building' }
  return root
}

export function dispose(root: THREE.Object3D): void {
  disposeBaked(root)
  root.removeFromParent()
}

