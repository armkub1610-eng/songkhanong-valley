// สัตว์ทั้งหมดแบบจิบิ (หัวกลมโต ตัวมน ไม่มีทรงกล่อง) สไตล์เดียวกับผู้เล่นและชาวบ้าน — แทนตัวแทนต้นฉบับ/ models/animals.mjs โดยใช้ id เดิม
//  - หมวด animals: hen chick cow calf sheep lamb horse foal dog + ปลาในบ่อ 6 ชนิด + เต่าเฒ่า (ภูตสวนอยู่ใน animals.ts)
//  - หมวด fish: ปลา 24 ชนิด (รูปทรงร่วม 5 แบบ: มาตรฐาน ยาว แบนสูง กระเบน พู่ครีบ)
// ทุกตัวทำจากทรงกลม (BALL 192 / BALL_MID 64 / BALL_LOW 36 สามเหลี่ยม) และทรงกระบอกกลมสำหรับขานก — ต่ำกว่า 1,500 สามเหลี่ยมต่อตัว
// จุดกำเนิดกลางฐาน หัน +Z · ท่า: idle walk run eat sleep (ปลาใช้ swim ทุกท่า) · option color = สีตัว (เลขสี) · sheep มี stage=wool/shorn
import * as THREE from 'three'
import { BALL, BALL_LOW, BALL_MID, BALL_TINY, POST, bakeDeep, disposeBaked, part } from '../kit'

const EYE = 0x41232b
const CHEEK = 0xf79ab0
const WHITE = 0xffffff
const PINK = 0xf5a9a0
const HOOF = 0x5a4334
const BEAK = 0xf59a23

type Opt = Record<string, string | number | boolean>
interface Rig {
  kind: 'quad' | 'bird' | 'fish' | 'turtle'
  body: THREE.Group
  head: THREE.Group
  legs: THREE.Group[]
  tail?: THREE.Group
  wings: THREE.Group[]
  /** ความสูงพักของ body และระยะที่หัวก้มถึงพื้น */
  rest: number
  graze: number
}

const group = (parent: THREE.Object3D, x: number, y: number, z: number): THREE.Group => {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

/** หน้า: ตาดำกลมโต + ประกายตา + แก้มชมพู บนหัวรัศมี r ที่จุด (0,0,0) ของกลุ่มหัว */
function face(head: THREE.Object3D, r: number, spread = 0.42, y = 0.02, cheeks = true): void {
  for (const s of [-1, 1]) {
    part(head, EYE, s * r * spread, y * r + r * 0.05, r * 0.86, r * 0.26, r * 0.34, r * 0.14, BALL_LOW)
    part(head, WHITE, s * r * spread + r * 0.04, y * r + r * 0.15, r * 0.95, r * 0.09, r * 0.1, r * 0.05, BALL_TINY)
    if (cheeks) part(head, CHEEK, s * r * (spread + 0.3), y * r - r * 0.2, r * 0.74, r * 0.24, r * 0.14, r * 0.1, BALL_LOW)
  }
}

// ---------- สัตว์สี่ขา ----------
interface Quad {
  name: string
  /** ขนาดเทียบตัวโตเต็มวัยของชนิดนั้น */
  scale: number
  coat: number
  /** สีขา/หน้า (ไม่ใส่ = สีตัว) */
  limb?: number
  muzzle: number
  /** [กว้าง, สูง, ยาว] ของลำตัว, ความสูงขา, รัศมีหัว */
  body: [number, number, number]
  leg: number
  head: number
  extra?: (p: { head: THREE.Group; body: THREE.Group; r: number; coat: number; o: Opt }) => void
  tail: (tail: THREE.Group, coat: number) => void
}

const spots = (body: THREE.Group, color: number, b: [number, number, number], y: number) => {
  part(body, color, b[0] * 0.3, y + b[1] * 0.2, b[2] * 0.12, b[0] * 0.5, b[1] * 0.5, b[2] * 0.42, BALL_LOW)
  part(body, color, -b[0] * 0.32, y + b[1] * 0.12, -b[2] * 0.2, b[0] * 0.44, b[1] * 0.5, b[2] * 0.36, BALL_LOW)
}
const cowExtra = (horns: boolean): Quad['extra'] => ({ head, body, r }) => {
  for (const s of [-1, 1]) {
    part(head, 0x3a2f2c, s * r * 0.95, r * 0.25, 0, r * 0.5, r * 0.3, r * 0.2, BALL_LOW).rotation.z = -s * 0.3 // หู
    if (horns) part(head, 0xf3e6c8, s * r * 0.5, r * 0.92, 0, r * 0.2, r * 0.42, r * 0.2, BALL_LOW).rotation.z = -s * 0.5
  }
  part(head, 0x3a2f2c, r * 0.42, r * 0.36, r * 0.5, r * 0.7, r * 0.7, r * 0.6, BALL_LOW) // ปื้นดำข้างตา
  for (const s of [-1, 1]) part(head, 0xd98a8a, s * r * 0.14, -r * 0.32, r * 1.0, r * 0.1, r * 0.08, r * 0.06, BALL_LOW) // รูจมูก
  spots(body, 0x3a2f2c, [r * 1.5, r * 1.4, r * 2.0], 0)
  part(body, PINK, 0, -r * 0.62, -r * 0.3, r * 0.5, r * 0.36, r * 0.5, BALL_LOW) // เต้านม
}
const woolExtra = (lamb: boolean): Quad['extra'] => ({ head, body, r, coat, o }) => {
  for (const s of [-1, 1]) part(head, 0xc9a07a, s * r * 0.98, r * 0.02, 0, r * 0.46, r * 0.26, r * 0.22, BALL_LOW).rotation.z = s * 0.5
  if (o.stage === 'shorn') return
  // ปุยขนรอบตัวและบนหัว
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + (lamb ? 0.3 : 0)
    part(body, coat, Math.cos(a) * r * 0.62, r * 0.18 + Math.sin(i * 2.3) * r * 0.12, Math.sin(a) * r * 0.78, r * 1.0, r * 0.9, r * 1.0, BALL_MID)
  }
  part(body, coat, 0, r * 0.62, 0, r * 1.1, r * 0.7, r * 1.3, BALL_MID)
  for (const [x, z] of [[0, 0.1], [-0.42, -0.1], [0.42, -0.1]]) part(head, coat, x * r, r * 0.86, z * r, r * 0.66, r * 0.5, r * 0.62, BALL_LOW)
}
const horseExtra: Quad['extra'] = ({ head, body, r }) => {
  for (const s of [-1, 1]) part(head, 0xb5743c, s * r * 0.5, r * 1.0, -r * 0.1, r * 0.3, r * 0.5, r * 0.22, BALL_LOW).rotation.z = -s * 0.2
  for (let i = 0; i < 4; i++) part(head, 0x5a3320, 0, r * (0.95 - i * 0.34), -r * (0.5 + i * 0.16), r * 0.5, r * 0.56, r * 0.5, BALL_LOW) // แผงคอ
  part(head, 0x5a3320, 0, r * 0.98, r * 0.34, r * 0.5, r * 0.36, r * 0.44, BALL_LOW) // ปอยหน้าผาก
  part(head, 0xfff3dc, 0, r * 0.3, r * 0.93, r * 0.24, r * 0.6, r * 0.14, BALL_LOW) // แถบขาวกลางหน้า
  part(body, 0x5a3320, 0, r * 0.75, r * 0.5, r * 0.4, r * 0.4, r * 0.7, BALL_LOW)
}
const dogExtra: Quad['extra'] = ({ head, body, r }) => {
  for (const s of [-1, 1]) part(head, 0xb5743c, s * r * 0.86, r * 0.3, -r * 0.05, r * 0.44, r * 0.8, r * 0.4, BALL_MID).rotation.z = s * 0.35 // หูตก
  part(head, 0x3a2a26, 0, -r * 0.1, r * 1.22, r * 0.2, r * 0.15, r * 0.14, BALL_LOW) // จมูก
  part(head, 0xf0625f, 0, -r * 0.46, r * 0.98, r * 0.18, r * 0.2, r * 0.1, BALL_LOW) // ลิ้น
  part(body, 0xe5483b, 0, r * 0.4, r * 0.62, r * 1.0, r * 0.26, r * 0.8, BALL_MID) // ปลอกคอ
  part(body, 0xffd43b, 0, r * 0.22, r * 1.0, r * 0.2, r * 0.2, r * 0.14, BALL_LOW)
}
const tuft = (color: number, len: number) => (tail: THREE.Group, coat: number) => {
  part(tail, coat, 0, -len * 0.4, -0.02, 0.07, len, 0.07, BALL_LOW)
  part(tail, color, 0, -len * 0.9, -0.03, 0.14, 0.2, 0.14, BALL_LOW)
}

const QUADS: Record<string, Quad> = {
  cow: { name: 'วัว', scale: 1, coat: 0xfff8ee, muzzle: PINK, body: [0.86, 0.8, 1.2], leg: 0.38, head: 0.42, extra: cowExtra(true), tail: tuft(0x3a2f2c, 0.5) },
  calf: { name: 'ลูกวัว', scale: 0.62, coat: 0xfff8ee, muzzle: PINK, body: [0.8, 0.74, 1.0], leg: 0.36, head: 0.46, extra: cowExtra(false), tail: tuft(0x3a2f2c, 0.4) },
  sheep: { name: 'แกะ', scale: 0.8, coat: 0xfffaf0, limb: 0xe6c4a0, muzzle: 0xfff0e0, body: [0.8, 0.76, 1.05], leg: 0.32, head: 0.4, extra: woolExtra(false), tail: (t, c) => part(t, c, 0, 0, -0.05, 0.26, 0.24, 0.24, BALL_LOW) },
  lamb: { name: 'ลูกแกะ', scale: 0.52, coat: 0xfffaf0, limb: 0xe6c4a0, muzzle: 0xfff0e0, body: [0.76, 0.72, 0.92], leg: 0.32, head: 0.44, extra: woolExtra(true), tail: (t, c) => part(t, c, 0, 0, -0.05, 0.24, 0.22, 0.22, BALL_LOW) },
  horse: { name: 'ลมใต้', scale: 1.12, coat: 0xc98a4c, muzzle: 0xf2d8b8, body: [0.74, 0.78, 1.25], leg: 0.56, head: 0.4, extra: horseExtra, tail: (t) => { for (let i = 0; i < 3; i++) part(t, 0x5a3320, 0, -0.14 - i * 0.2, -0.06 - i * 0.03, 0.22 - i * 0.03, 0.34, 0.22 - i * 0.03, BALL_LOW) } },
  foal: { name: 'ลูกม้า', scale: 0.7, coat: 0xd9a05c, muzzle: 0xf2d8b8, body: [0.68, 0.7, 1.0], leg: 0.56, head: 0.44, extra: horseExtra, tail: (t) => { for (let i = 0; i < 2; i++) part(t, 0x5a3320, 0, -0.12 - i * 0.18, -0.05, 0.2, 0.3, 0.2, BALL_LOW) } },
  dog: { name: 'ข้าวตัง', scale: 0.5, coat: 0xf2c078, muzzle: 0xfff3dc, body: [0.72, 0.7, 1.0], leg: 0.3, head: 0.48, extra: dogExtra, tail: (t, c) => { part(t, c, 0, 0.16, -0.08, 0.16, 0.44, 0.16, BALL_LOW).rotation.x = -0.5; part(t, 0xfff3dc, 0, 0.36, -0.2, 0.14, 0.18, 0.14, BALL_LOW) } },
}

function buildQuad(spec: Quad, o: Opt): { root: THREE.Group; rig: Rig; size: [number, number, number] } {
  const coat = typeof o.color === 'number' ? o.color : spec.coat
  const limb = spec.limb ?? coat
  const [bw, bh, bl] = spec.body
  const r = spec.head
  const root = new THREE.Group()
  const rest = spec.leg + bh * 0.42
  const body = group(root, 0, rest, 0)
  part(body, coat, 0, 0, 0, bw, bh, bl, BALL)
  // หัวโต: จุดหมุนที่คอ หน้าบนของลำตัว
  const head = group(body, 0, bh * 0.3, bl * 0.4)
  const skull = group(head, 0, r * 0.55, r * 0.5)
  part(skull, limb, 0, 0, 0, r * 2, r * 1.84, r * 1.9, BALL)
  part(skull, spec.muzzle, 0, -r * 0.3, r * 0.72, r * 1.16, r * 0.84, r * 0.86, BALL_MID)
  face(skull, r, 0.5, 0.12)
  spec.extra?.({ head: skull, body, r, coat, o })
  const legs: THREE.Group[] = []
  for (const sz of [1, -1])
    for (const sx of [-1, 1]) {
      const leg = group(root, sx * bw * 0.27, spec.leg + 0.04, sz * bl * 0.27)
      part(leg, limb, 0, -spec.leg * 0.48, 0, bw * 0.3, spec.leg * 1.1, bw * 0.3, BALL_MID)
      if (spec.limb === undefined) part(leg, HOOF, 0, -spec.leg - 0.0, 0.01, bw * 0.3, 0.12, bw * 0.32, BALL_LOW)
      legs.push(leg)
    }
  const tail = group(body, 0, bh * 0.2, -bl * 0.5)
  spec.tail(tail, coat)
  root.scale.setScalar(spec.scale)
  const height = (rest + bh * 0.3 + r * 0.55 + r * 1.2) * spec.scale
  return { root, rig: { kind: 'quad', body, head, legs, tail, wings: [], rest, graze: 1.0 }, size: [bw * spec.scale * 1.1, height, (bl + r * 1.4) * spec.scale] }
}

// ---------- ไก่ ----------
function buildBird(chick: boolean, o: Opt): { root: THREE.Group; rig: Rig; size: [number, number, number] } {
  const coat = typeof o.color === 'number' ? o.color : chick ? 0xffdf5a : 0xfffaf0
  const root = new THREE.Group()
  const legH = chick ? 0.1 : 0.16
  const rest = legH + 0.2
  const body = group(root, 0, rest, 0)
  part(body, coat, 0, 0, -0.02, 0.44, 0.42, 0.5, BALL)
  const head = group(body, 0, 0.12, 0.12)
  const skull = group(head, 0, 0.2, 0.06)
  const r = chick ? 0.21 : 0.19
  part(skull, coat, 0, 0, 0, r * 2, r * 1.9, r * 1.9, BALL)
  face(skull, r, 0.5, 0.05)
  part(skull, BEAK, 0, -r * 0.18, r * 1.0, r * 0.44, r * 0.34, r * 0.5, BALL_LOW)
  if (!chick) {
    for (let i = 0; i < 3; i++) part(skull, 0xe5483b, 0, r * (0.98 - i * 0.1), r * (0.3 - i * 0.34), r * 0.34, r * 0.44, r * 0.4, BALL_LOW) // หงอน
    part(skull, 0xe5483b, 0, -r * 0.6, r * 0.86, r * 0.26, r * 0.4, r * 0.2, BALL_LOW) // เหนียง
  } else part(skull, coat, 0, r * 0.98, 0, r * 0.3, r * 0.36, r * 0.3, BALL_LOW) // ปอยขนบนหัว
  const wings: THREE.Group[] = []
  for (const s of [-1, 1]) {
    const wing = group(body, s * 0.2, 0.06, -0.02)
    part(wing, chick ? 0xf5c63c : 0xf1e4cf, s * 0.04, -0.06, -0.02, 0.14, 0.26, 0.34, BALL_MID)
    wings.push(wing)
  }
  const tail = group(body, 0, 0.08, -0.24)
  if (!chick) for (const a of [-0.4, 0, 0.4]) part(tail, 0xf1e4cf, a * 0.14, 0.1, -0.04, 0.12, 0.3, 0.16, BALL_LOW).rotation.set(-0.5, 0, -a)
  else part(tail, coat, 0, 0.02, -0.02, 0.14, 0.14, 0.14, BALL_LOW)
  const legs: THREE.Group[] = []
  for (const s of [-1, 1]) {
    const leg = group(root, s * 0.09, legH + 0.02, 0)
    part(leg, BEAK, 0, -legH / 2, 0, 0.05, legH, 0.05, POST)
    part(leg, BEAK, 0, -legH, 0.04, 0.12, 0.05, 0.16, BALL_LOW)
    legs.push(leg)
  }
  const scale = chick ? 0.7 : 1.15
  root.scale.setScalar(scale)
  return { root, rig: { kind: 'bird', body, head, legs, tail, wings, rest, graze: 0.9 }, size: [0.5 * scale, (rest + 0.52) * scale, 0.6 * scale] }
}

// ---------- เต่า ----------
function buildTurtle(o: Opt): { root: THREE.Group; rig: Rig; size: [number, number, number] } {
  const skin = typeof o.color === 'number' ? o.color : 0x8fbf5a
  const root = new THREE.Group()
  const rest = 0.24
  const body = group(root, 0, rest, 0)
  part(body, 0x78542c, 0, 0.06, 0, 0.72, 0.5, 0.8, BALL) // กระดอง
  part(body, 0x9a7340, 0, 0.2, 0, 0.44, 0.3, 0.5, BALL_MID)
  for (let i = 0; i < 6; i++) part(body, 0x9a7340, Math.cos(i * 1.047) * 0.24, 0.12, Math.sin(i * 1.047) * 0.27, 0.22, 0.2, 0.24, BALL_LOW)
  part(body, 0xe9d8a0, 0, -0.08, 0, 0.66, 0.2, 0.74, BALL_MID) // ท้อง
  const head = group(body, 0, 0, 0.36)
  const skull = group(head, 0, 0.1, 0.14)
  part(skull, skin, 0, 0, 0, 0.4, 0.38, 0.38, BALL)
  face(skull, 0.2, 0.5, 0.05)
  for (const s of [-1, 1]) part(skull, WHITE, s * 0.1, 0.2, 0.12, 0.14, 0.05, 0.06, BALL_LOW).rotation.z = s * 0.3 // คิ้วขาวของเต่าเฒ่า
  const legs: THREE.Group[] = []
  for (const sz of [1, -1])
    for (const sx of [-1, 1]) {
      const leg = group(root, sx * 0.3, 0.14, sz * 0.26)
      part(leg, skin, sx * 0.04, -0.06, 0, 0.2, 0.2, 0.24, BALL_MID)
      legs.push(leg)
    }
  const tail = group(body, 0, -0.04, -0.4)
  part(tail, skin, 0, 0, -0.04, 0.1, 0.1, 0.18, BALL_LOW)
  return { root, rig: { kind: 'turtle', body, head, legs, tail, wings: [], rest, graze: 0.5 }, size: [0.8, 0.62, 1.0] }
}

// ---------- ปลา ----------
type FishShape = 'std' | 'long' | 'tall' | 'ray' | 'fancy'
interface FishSpec { name: string; color: number; belly: number; fin: number; shape: FishShape; len: number; glow?: boolean; whisker?: boolean; stripe?: number }
const f = (name: string, color: number, fin: number, shape: FishShape = 'std', len = 0.5, more: Partial<FishSpec> = {}): FishSpec => ({ name, color, belly: 0xfff3dc, fin, shape, len, ...more })

/** ปลาในบ่อ (หมวด animals) */
const POND: Record<string, FishSpec> = {
  barb: f('ปลาตะเพียน', 0xc8d4dc, 0xf06a4a, 'tall', 0.42),
  seabass: f('ปลากะพง', 0xa8b8c0, 0x6a7a86, 'std', 0.6),
  snakehead: f('ปลาช่อน', 0x5a6a4a, 0x3a4a34, 'long', 0.62, { stripe: 0x3a4a34 }),
  koi: f('ปลาคาร์ป', 0xfff3e6, 0xf2622e, 'std', 0.55, { stripe: 0xf2622e }),
  catfish: f('ปลาดุก', 0x5a5248, 0x3a342e, 'long', 0.55, { whisker: true }),
  gourami: f('ปลากระดี่', 0x9ad0c8, 0xf2a84a, 'tall', 0.36, { stripe: 0x5aa8a0 }),
}
const FISH: Record<string, FishSpec> = {
  tilapia: f('ปลานิล', 0x8a96a0, 0x5a6670, 'tall', 0.46, { stripe: 0x5a6670 }),
  carp: f('ปลาไน', 0xc8a25a, 0x9a7a3a, 'std', 0.58),
  catla: f('ปลากระโห้', 0x9aa8b4, 0x6a7884, 'std', 0.74),
  climbingperch: f('ปลาหมอ', 0x7a8a5a, 0x5a6a3a, 'tall', 0.34),
  mullet: f('ปลากระบอก', 0xb8c8d4, 0x7a8a98, 'std', 0.48),
  needlefish: f('ปลาเข็ม', 0xa8d8d0, 0x6ab0a8, 'long', 0.5),
  goby: f('ปลาบู่', 0xb09a70, 0x7a6a48, 'std', 0.36, { stripe: 0x7a6a48 }),
  eel: f('ปลาไหล', 0x8a7a4a, 0x6a5a34, 'long', 0.72),
  pangasius: f('ปลาสวาย', 0x9ab0c4, 0x6a8098, 'std', 0.7, { whisker: true }),
  trevally: f('ปลากะมง', 0xc8d8e0, 0xf2c83c, 'tall', 0.56),
  pomfret: f('ปลาจาระเม็ด', 0xe0e6ea, 0x9aa8b4, 'tall', 0.44),
  snapper: f('ปลากะพงแดง', 0xf0625a, 0xc23a3a, 'std', 0.58),
  mackerel: f('ปลาทู', 0x5a9ab8, 0x3a6a8a, 'std', 0.4, { stripe: 0x2a4a6a }),
  archer: f('ปลาเสือพ่นน้ำ', 0xf2e6b0, 0x3a342e, 'tall', 0.38, { stripe: 0x3a342e }),
  featherback: f('ปลากราย', 0xb8c0c4, 0x5a6268, 'tall', 0.62, { stripe: 0x3a4248 }),
  loach: f('ปลาหมู', 0xf2c05a, 0xe5483b, 'std', 0.32, { stripe: 0x3a342e }),
  ray: f('ปลากระเบน', 0x9a8a6a, 0x7a6a4a, 'ray', 0.6),
  betta: f('ปลากัด', 0x5a4fd8, 0xe5483b, 'fancy', 0.32),
  moonfin: f('ครีบจันทร์', 0xdfe8ff, 0xfff3a8, 'fancy', 0.62, { glow: true }),
  sunscale: f('เกล็ดตะวัน', 0xffc93c, 0xff8a3c, 'std', 0.66, { glow: true }),
  reedking: f('ราชากอจาก', 0x4f8a3a, 0xf6c431, 'long', 0.8, { glow: true }),
  fogcarp: f('ไนหมอก', 0xe6ecf0, 0xb8c8d8, 'std', 0.7, { glow: true }),
  pearlray: f('กระเบนมุก', 0xf7ecf4, 0xf5a9c8, 'ray', 0.7, { glow: true }),
  thunderbarb: f('ตะเพียนสายฟ้า', 0x4a5ad8, 0xffe14d, 'tall', 0.58, { glow: true, stripe: 0xffe14d }),
}

function buildFish(spec: FishSpec, o: Opt): { root: THREE.Group; rig: Rig; size: [number, number, number] } {
  const color = typeof o.color === 'number' ? o.color : spec.color
  const L = spec.len
  const shape = spec.shape
  // สัดส่วนจิบิ: หัวเป็นครึ่งหน้าของตัว ตาโต
  const [w, h, l] = shape === 'long' ? [0.3, 0.3, 1.25] : shape === 'tall' ? [0.3, 0.72, 0.9] : shape === 'ray' ? [1.0, 0.24, 0.9] : [0.38, 0.52, 1]
  const root = new THREE.Group()
  const rest = (h * L) / 2 + 0.02
  const body = group(root, 0, rest, 0)
  const u = L
  part(body, color, 0, 0, 0, w * u, h * u, l * u, BALL)
  part(body, spec.belly, 0, -h * u * 0.16, l * u * 0.04, w * u * 0.86, h * u * 0.7, l * u * 0.8, BALL_MID)
  if (spec.stripe !== undefined) for (const z of [-0.14, 0.1]) part(body, spec.stripe, 0, h * u * 0.1, z * l * u, w * u * 1.03, h * u * 0.84, l * u * 0.12, BALL_MID)
  if (spec.glow) part(body, WHITE, 0, h * u * 0.36, l * u * 0.1, w * u * 0.3, h * u * 0.14, l * u * 0.3, BALL_LOW)
  const head = group(body, 0, 0, l * u * 0.3)
  const r = Math.min(h, shape === 'ray' ? 0.3 : 0.5) * u * 0.42
  // ตาอยู่สองข้างแก้ม (มองเห็นจากด้านข้างและด้านหน้า)
  for (const s of [-1, 1]) {
    part(head, WHITE, s * w * u * (shape === 'ray' ? 0.2 : 0.4), shape === 'ray' ? h * u * 0.4 : r * 0.3, r * 0.4, r * 0.7, r * 0.7, r * 0.6, BALL_LOW)
    part(head, EYE, s * w * u * (shape === 'ray' ? 0.21 : 0.46), shape === 'ray' ? h * u * 0.46 : r * 0.32, r * 0.5, r * 0.44, r * 0.46, r * 0.44, BALL_LOW)
    part(head, CHEEK, s * w * u * 0.43, -r * 0.4, r * 0.2, r * 0.3, r * 0.3, r * 0.4, BALL_LOW)
    if (spec.whisker) part(head, spec.fin, s * w * u * 0.5, -r * 0.5, l * u * 0.2, r * 0.14, r * 0.14, r * 1.3, BALL_LOW).rotation.y = s * 0.7
  }
  part(head, 0xf28a8a, 0, -r * 0.4, l * u * 0.2, r * 0.5, r * 0.3, r * 0.3, BALL_LOW) // ปาก
  const fancy = shape === 'fancy' ? 1.9 : 1
  const wings: THREE.Group[] = []
  for (const s of [-1, 1]) {
    const fin = group(body, s * w * u * (shape === 'ray' ? 0.3 : 0.46), shape === 'ray' ? 0 : -h * u * 0.14, l * u * 0.06)
    if (shape === 'ray') part(fin, color, s * w * u * 0.3, 0, 0, w * u * 0.7, h * u * 0.5, l * u * 0.8, BALL_MID)
    else part(fin, spec.fin, s * u * 0.06 * fancy, -u * 0.03, -u * 0.05, u * 0.05, u * 0.18 * fancy, u * 0.24 * fancy, BALL_LOW).rotation.z = s * 0.7
    wings.push(fin)
  }
  if (shape !== 'ray') part(body, spec.fin, 0, h * u * 0.5, -l * u * 0.06, u * 0.05, u * 0.2 * fancy, l * u * 0.5, BALL_MID) // ครีบหลัง
  const tail = group(body, 0, 0, -l * u * 0.46)
  if (shape === 'ray') part(tail, spec.fin, 0, 0, -u * 0.36, u * 0.06, u * 0.06, u * 0.8, BALL_LOW)
  else for (const s of [-1, 1]) part(tail, spec.fin, 0, s * u * 0.12 * fancy, -u * 0.14 * fancy, u * 0.06, u * 0.3 * fancy, u * 0.34 * fancy, BALL_MID).rotation.x = s * 0.6
  return { root, rig: { kind: 'fish', body, head, legs: [], tail, wings, rest, graze: 0 }, size: [w * u, h * u + 0.04, l * u * 1.3] }
}

// ---------- โมดูล ----------
const BIRDS: Record<string, string> = { hen: 'ไก่', chick: 'ลูกเจี๊ยบ' }

function build(id: string, o: Opt, fishOnly: boolean) {
  if (fishOnly) return FISH[id] ? buildFish(FISH[id], o) : undefined
  if (QUADS[id]) return buildQuad(QUADS[id], o)
  if (BIRDS[id]) return buildBird(id === 'chick', o)
  if (id === 'turtle') return buildTurtle(o)
  if (POND[id]) return buildFish(POND[id], o)
  return undefined
}

function moduleOf(category: 'animals' | 'fish', names: Record<string, string>) {
  return {
    names,
    options: (id: string): Record<string, unknown[]> => (id === 'sheep' ? { stage: ['wool', 'shorn'] } : {}),
    make(id: string, options: Opt = {}): THREE.Group {
      const made = build(id, options, category === 'fish')
      if (!made) throw new RangeError(`${category}/${id}`)
      const { root, rig, size } = made
      bakeDeep(root)
      root.name = `${category}/${id}`
      root.userData = { id, options, rig, creature: true, size: { width: size[0], height: size[1], depth: size[2] }, anchors: { head: [0, size[1], size[2] * 0.3] } }
      return root
    },
    animate,
    dispose(root: THREE.Object3D): void {
      disposeBaked(root)
      root.removeFromParent()
    },
  }
}

/** ท่า: idle (หายใจ ส่ายหาง) · walk/run (ขาสลับ ตัวโยก) · eat (ก้มหัวเล็ม/จิก) · sleep (หมอบ หัวตก) · ปลาว่ายส่ายหางทุกท่า */
export function animate(root: THREE.Object3D, clip: string, t: number): void {
  const rig = root.userData.rig as Rig | undefined
  if (!rig) return
  const { body, head, legs, tail, wings } = rig
  if (rig.kind === 'fish') {
    const fast = clip === 'walk' || clip === 'run' || clip === 'swim' ? 1 : 0.45
    body.rotation.y = Math.sin(t * 6 * fast) * 0.14
    body.position.y = rig.rest + Math.sin(t * 2) * 0.015
    if (tail) tail.rotation.y = Math.sin(t * 6 * fast - 1) * 0.6
    wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * (0.2 + Math.sin(t * 5 + i) * 0.25)))
    return
  }
  const moving = clip === 'walk' ? 1 : clip === 'run' ? 1.6 : 0
  const eat = clip === 'eat' ? 1 : 0
  const sleep = clip === 'sleep' ? 1 : 0
  const step = t * (rig.kind === 'turtle' ? 4 : rig.kind === 'bird' ? 12 : 9) * (clip === 'run' ? 1.4 : 1)
  const swing = (rig.kind === 'turtle' ? 0.35 : 0.6) * Math.min(1, moving)
  legs.forEach((leg, i) => {
    // สี่ขา: คู่ทแยงเดินพร้อมกัน · สองขา: สลับซ้ายขวา
    const phase = legs.length === 4 ? (i === 0 || i === 3 ? 0 : Math.PI) : i * Math.PI
    leg.rotation.x = Math.sin(step + phase) * swing
    leg.scale.y = 1 - sleep * 0.45
  })
  const breathe = Math.sin(t * 2.2) * 0.012
  body.position.y = rig.rest * (1 - sleep * 0.3) + breathe + Math.abs(Math.sin(step)) * 0.03 * moving
  body.rotation.z = Math.sin(step) * 0.04 * moving
  body.rotation.x = eat * 0.12
  const peck = rig.kind === 'bird' ? Math.max(0, Math.sin(t * 7)) : 0.5 + 0.5 * Math.sin(t * 5)
  head.rotation.x = eat * (rig.graze * (rig.kind === 'bird' ? 0.5 + 0.5 * peck : 0.85 + 0.15 * peck)) + sleep * 0.5 + (1 - eat) * Math.sin(t * 1.3) * 0.05
  head.rotation.z = (1 - eat - sleep) * Math.sin(t * 0.9) * 0.08
  head.rotation.y = eat * Math.sin(t * 5) * 0.08
  if (tail) tail.rotation.z = Math.sin(t * (moving ? 9 : 4)) * (sleep ? 0.03 : 0.35)
  wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (moving * 0.3 * Math.abs(Math.sin(step)) + (clip === 'run' ? 0.6 : 0))))
}

export const farm = moduleOf('animals', {
  ...BIRDS,
  ...Object.fromEntries(Object.entries(QUADS).map(([id, q]) => [id, q.name])),
  ...Object.fromEntries(Object.entries(POND).map(([id, s]) => [id, s.name])),
  turtle: 'เต่าเฒ่า',
})
export const fish = moduleOf('fish', Object.fromEntries(Object.entries(FISH).map(([id, s]) => [id, s.name])))
