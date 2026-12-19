// พืชและดอกไม้ในแปลง (หมวด flowers ของ docs/ASSETS.md, HARVEST_PLAN 6.3) — สร้างด้วยเทคนิคต้นพืชของเกมต้นฉบับ
// (readable/game.mjs 23823–23853, 34480–34515): หนึ่งแปลงมีหนึ่งหรือสองกอ แต่ละกอ = ก้าน + ใบบิดวนใบละ 2.4 เรเดียน
// (ใบจาก leaf.ts) ผลเป็นทรงหมุนเส้นหน้าตัดหรือทรงกลมผิว Phong ใบใหญ่พุ่มแน่น ผลใหญ่เกินจริงให้อ่านออกจากกล้องเกม
// ระยะโตใช้การย่อ/ขยายทั้งกอแบบต้นฉบับ: ต้นกล้า 0.22 → โต 1 0.5 → โต 2 0.76 → สุก 1
// regrowth = หลังเก็บ (ไม่มีผล รอออกใหม่) · spent = ซากหลังเก็บครั้งเดียวหรือนอกฤดู (ใบเหลืองน้ำตาล เตี้ยลง)
//
// พริก มะเขือม่วง ตะไคร้ มีตัวแทนต้นฉบับของเกมอยู่แล้ว (render/legacy/cropPlant.ts) จึงไม่ลงทะเบียนซ้ำที่นี่
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BALL_LOW, BALL_TINY, POST, bake, disposeBaked, partsFor, type PartFn } from '../kit'
import { LEAF_TWIST, leafGeometry, leafMaterial, mergeLeaves } from '../leaf'
import { glossy, latheGeometry, type Profile } from '../produce'

export const STAGES = ['seedling', 'young', 'growing', 'ripe', 'regrowth', 'spent'] as const
export type Stage = (typeof STAGES)[number]
const STAGE_SCALE: Record<Stage, number> = { seedling: 0.22, young: 0.5, growing: 0.76, ripe: 1, regrowth: 1, spent: 0.82 }
const WILTED = 0xa89a52
const STEM = 0x468828
const STAKE = 0x99502d

/** รูปทรงผล: เส้นหน้าตัดสำหรับ LatheGeometry (รัศมี, ความสูง) */
const PROFILES = {
  radish: [[0.001, -0.22], [0.06, -0.12], [0.1, 0.02], [0.09, 0.1], [0.02, 0.14]],
  cucumber: [[0.005, -0.25], [0.05, -0.2], [0.062, 0], [0.056, 0.18], [0.01, 0.24]],
  strawberry: [[0.002, -0.11], [0.05, -0.05], [0.075, 0.04], [0.055, 0.09], [0.01, 0.105]],
  cob: [[0.01, -0.22], [0.07, -0.15], [0.085, 0.04], [0.055, 0.18], [0.01, 0.23]],
  carrot: [[0.005, -0.2], [0.05, -0.08], [0.085, 0.03], [0.07, 0.09], [0.02, 0.11]],
  tuber: [[0.005, -0.2], [0.07, -0.12], [0.1, 0.0], [0.075, 0.13], [0.01, 0.2]],
} as const satisfies Record<string, Profile>
export type FruitKind = keyof typeof PROFILES | 'ball'

const fruitShape = new Map<string, THREE.BufferGeometry>()
/** รูปทรงผลหน่วยเดียว (ใช้ร่วมกับของในมือใน items.ts) */
export function shapeOf(kind: FruitKind): THREE.BufferGeometry {
  let g = fruitShape.get(kind)
  if (!g) {
    g = kind === 'ball' ? new THREE.SphereGeometry(0.5, 10, 7) : latheGeometry(PROFILES[kind], 8)
    fruitShape.set(kind, g)
  }
  return g
}

/** ตัวช่วยวางผล (ผิว Phong รวมเป็น mesh เดียวต่อสี) และชิ้นด้านอื่น ๆ (Lambert ผ่าน kit) */
interface Dress {
  q: PartFn
  fruit(kind: FruitKind, color: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, rotZ?: number, rotX?: number): void
  /** หัวดอก: เกสรกลาง + กลีบวงรอบ หันหน้าไปทาง +Z */
  bloom(x: number, y: number, z: number, radius: number, petal: number, center: number, petals?: number): void
}

interface Spec {
  name: string
  clumps: 1 | 2
  /** ใบ: ครึ่งกว้าง ยาว ยกปลาย ย้อย สี */
  leaf: readonly [number, number, number, number, number]
  leafCount: number
  /** ใบแรกเริ่มที่ความสูงนี้ แล้วไล่ขึ้นใบละ leafStep */
  leafBase: number
  leafStep: number
  /** ก้านกลางกอ: สูง หนา (ไม่ใส่ = ไม่มีก้านให้เห็น) */
  stem?: readonly [height: number, thickness: number]
  /** ไม้ค้ำ/ค้าง สูงเท่านี้ */
  stake?: number
  /** ผล ดอก หัว ที่ปรากฏเมื่อสุก: x = ตำแหน่งกอ, k = เลขประจำแปลง */
  ripe?: (d: Dress, x: number, k: number) => void
  size: readonly [width: number, height: number, depth: number]
}

/** ผลห้อยกอละ 3 ผลแบบพริก/มะเขือของต้นฉบับ */
function hang(d: Dress, x: number, k: number, kind: FruitKind, color: number, s: readonly [number, number, number], calyx = true) {
  for (const i of [-1, 0, 1]) {
    const fx = x + i * 0.21
    const fy = 0.52 + Math.sin(k + i) * 0.11
    const fz = 0.28 - Math.abs(i) * 0.1
    d.fruit(kind, color, fx, fy, fz, s[0], s[1], s[2], i * 0.35 + 0.14)
    if (calyx) d.q(0x3a8423, fx - i * 0.04, fy + s[1] * 0.42, fz, 0.19, 0.116, 0.18, BALL_LOW)
  }
}

const SPECS: Record<string, Spec> = {
  // ---------- ฤดูใบไม้ผลิ ----------
  radish: {
    name: 'หัวไชเท้า', clumps: 2, leaf: [0.1, 0.5, 0.6, 0.38, 0x5fbf3c], leafCount: 9, leafBase: 0.1, leafStep: 0.012, size: [1.2, 0.75, 1],
    ripe: (d, x) => d.fruit('radish', 0xfaf6ea, x, 0.1, 0, 1.5, 1.2, 1.5), // หัวขาวโผล่พ้นดิน
  },
  morningglory: {
    name: 'ผักบุ้ง', clumps: 2, leaf: [0.075, 0.5, 0.78, 0.5, 0x4cae3a], leafCount: 16, leafBase: 0.04, leafStep: 0.03, stem: [0.7, 0.045], size: [1.2, 0.95, 1],
  },
  cucumber: {
    name: 'แตงกวา', clumps: 2, leaf: [0.2, 0.5, 0.4, 0.55, 0x3f9b3c], leafCount: 12, leafBase: 0.25, leafStep: 0.07, stem: [1.05, 0.05], stake: 1.2, size: [1.2, 1.25, 1],
    ripe: (d, x, k) => hang(d, x, k, 'cucumber', 0x4f9e2f, [1.5, 1.35, 1.5], false),
  },
  cabbage: {
    name: 'กะหล่ำปลี', clumps: 1, leaf: [0.32, 0.56, 0.38, 0.5, 0x6fbf5e], leafCount: 11, leafBase: 0.05, leafStep: 0.012, size: [1.1, 0.6, 1.1],
    ripe(d) {
      d.fruit('ball', 0xc2e596, 0, 0.3, 0, 0.72, 0.58, 0.72) // หัวกะหล่ำห่อแน่น
      d.fruit('ball', 0xd6efae, 0, 0.42, 0.06, 0.46, 0.32, 0.46)
    },
  },
  strawberry: {
    name: 'สตรอว์เบอร์รี', clumps: 2, leaf: [0.15, 0.34, 0.3, 0.4, 0x3fa043], leafCount: 11, leafBase: 0.08, leafStep: 0.02, size: [1.2, 0.5, 1],
    ripe(d, x, k) {
      for (const i of [-1, 0, 1]) {
        const fx = x + i * 0.2
        const fz = 0.3 - Math.abs(i) * 0.08
        d.fruit('strawberry', 0xe8263a, fx, 0.14 + 0.03 * Math.sin(k + i), fz, 1.7, 1.7, 1.7, Math.PI + i * 0.3) // ปลายแหลมชี้ลง
        d.q(0x3a8423, fx, 0.31, fz, 0.16, 0.06, 0.16, BALL_LOW)
      }
    },
  },
  // ---------- ฤดูร้อน ----------
  tomato: {
    name: 'มะเขือเทศ', clumps: 2, leaf: [0.13, 0.44, 0.45, 0.55, 0x4aa83a], leafCount: 14, leafBase: 0.23, leafStep: 0.06, stem: [0.85, 0.06], size: [1.2, 1.15, 1],
    ripe: (d, x, k) => hang(d, x, k, 'ball', 0xf03a22, [0.25, 0.22, 0.25]),
  },
  corn: {
    name: 'ข้าวโพด', clumps: 2, leaf: [0.095, 0.95, 0.75, 0.95, 0x6cbf3a], leafCount: 9, leafBase: 0.3, leafStep: 0.15, stem: [1.65, 0.07], size: [1.2, 1.9, 1],
    ripe(d, x, k) {
      for (const [y, side] of [[0.75, 1], [1.05, -1]] as const) {
        d.fruit('cob', 0xf7c93c, x + side * 0.1, y, 0.06, 1.3, 1.3, 1.3, -side * 0.5) // ฝักเหลืองโผล่จากกาบ
        d.fruit('cob', 0x9fd45a, x + side * 0.07, y - 0.09, 0.03, 1.5, 0.9, 1.5, -side * 0.5)
      }
      d.q(0xe8cf7a, x, 1.72 + 0.03 * Math.sin(k), 0, 0.14, 0.26, 0.14, BALL_LOW) // ช่อดอกปลายยอด
    },
  },
  watermelon: {
    name: 'แตงโม', clumps: 1, leaf: [0.17, 0.44, 0.24, 0.5, 0x3d9440], leafCount: 14, leafBase: 0.05, leafStep: 0.01, size: [1.2, 0.6, 1.1],
    ripe(d) {
      d.fruit('ball', 0x2f7d3a, 0.05, 0.27, 0.2, 0.66, 0.54, 0.56)
      for (const a of [-0.7, 0, 0.7]) d.fruit('ball', 0x86cc62, 0.05 + a * 0.2, 0.27, 0.2, 0.1, 0.55, 0.57) // ลายแตงแนวตั้ง
    },
  },
  pumpkin: {
    name: 'ฟักทอง', clumps: 1, leaf: [0.19, 0.46, 0.26, 0.5, 0x3f9a3e], leafCount: 14, leafBase: 0.05, leafStep: 0.01, size: [1.2, 0.6, 1.1],
    ripe(d) {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3
        d.fruit('ball', i % 2 ? 0xf08a1e : 0xf59a2c, 0.05 + Math.cos(a) * 0.13, 0.22, 0.2 + Math.sin(a) * 0.13, 0.36, 0.42, 0.36) // กลีบฟักทอง
      }
      d.q(0x6a8f2e, 0.05, 0.46, 0.2, 0.09, 0.14, 0.09, POST)
    },
  },
  // ---------- ฤดูใบไม้ร่วง ----------
  carrot: {
    name: 'แครอท', clumps: 2, leaf: [0.05, 0.52, 0.74, 0.34, 0x58b83a], leafCount: 13, leafBase: 0.1, leafStep: 0.008, size: [1.2, 0.85, 1],
    ripe: (d, x) => d.fruit('carrot', 0xf47b20, x, 0.07, 0, 1.3, 1.1, 1.3),
  },
  yam: {
    name: 'มันเทศ', clumps: 2, leaf: [0.16, 0.36, 0.24, 0.45, 0x4d9f4a], leafCount: 13, leafBase: 0.06, leafStep: 0.014, size: [1.2, 0.5, 1],
    ripe(d, x, k) {
      d.fruit('tuber', 0xa8506e, x - 0.08, 0.09, 0.26, 1.3, 1.2, 1.3, 1.4 + 0.2 * Math.sin(k)) // หัวมันวางนอนโผล่จากดิน
      d.fruit('tuber', 0xb86078, x + 0.14, 0.08, 0.34, 1.05, 1, 1.05, 1.75)
    },
  },
  spinach: {
    name: 'ผักโขม', clumps: 2, leaf: [0.14, 0.42, 0.6, 0.3, 0x2f8f3c], leafCount: 12, leafBase: 0.04, leafStep: 0.012, size: [1.2, 0.7, 1],
  },
  fodder: {
    name: 'หญ้าเลี้ยงสัตว์', clumps: 2, leaf: [0.05, 0.36, 0.98, 0.5, 0x79c23e], leafCount: 30, leafBase: 0, leafStep: 0, size: [1.2, 0.95, 1],
  },
  // ---------- เรือนกระจก ----------
  kumquat: {
    name: 'ส้มจี๊ด', clumps: 1, leaf: [0.1, 0.3, 0.22, 0.3, 0x2f8a3c], leafCount: 26, leafBase: 0.5, leafStep: 0.028, stem: [1.05, 0.1], size: [1, 1.5, 1],
    ripe(d, _x, k) {
      for (let i = 0; i < 7; i++) {
        const a = i * LEAF_TWIST + k
        d.fruit('ball', 0xf79a1c, Math.sin(a) * 0.3, 0.62 + i * 0.075, Math.cos(a) * 0.3, 0.15, 0.14, 0.15)
      }
    },
  },
  // ---------- ดอกไม้ ----------
  marigold: {
    name: 'ดาวเรือง', clumps: 2, leaf: [0.08, 0.3, 0.34, 0.3, 0x4aa040], leafCount: 12, leafBase: 0.12, leafStep: 0.035, stem: [0.6, 0.045], size: [1.2, 0.85, 1],
    ripe(d, x, k) {
      for (const i of [-1, 0, 1]) {
        const y = 0.62 + 0.06 * Math.sin(k + i * 2)
        d.q(0xf79a1c, x + i * 0.17, y, 0.1 - Math.abs(i) * 0.06, 0.31, 0.22, 0.31, BALL_LOW) // ดอกพุ่มกลม
        d.q(0xffc233, x + i * 0.17, y + 0.08, 0.1 - Math.abs(i) * 0.06, 0.19, 0.14, 0.19, BALL_LOW)
      }
    },
  },
  zinnia: {
    name: 'บานชื่น', clumps: 2, leaf: [0.085, 0.3, 0.36, 0.3, 0x3f9a44], leafCount: 11, leafBase: 0.12, leafStep: 0.04, stem: [0.7, 0.045], size: [1.2, 0.95, 1],
    ripe(d, x, k) {
      for (const i of [-1, 0, 1]) d.bloom(x + i * 0.18, 0.7 + 0.07 * Math.sin(k + i * 2), 0.08, 0.17, [0xf0559a, 0xff8a3c, 0xf23d6b][i + 1], 0xffd23c)
    },
  },
  sunflower: {
    name: 'ทานตะวัน', clumps: 2, leaf: [0.17, 0.46, 0.3, 0.5, 0x4a9f3e], leafCount: 8, leafBase: 0.3, leafStep: 0.14, stem: [1.5, 0.075], size: [1.2, 1.9, 1],
    ripe: (d, x) => d.bloom(x, 1.56, 0.1, 0.3, 0xffc81e, 0x6a3f1c, 12),
  },
  butterflypea: {
    name: 'อัญชัน', clumps: 2, leaf: [0.075, 0.24, 0.2, 0.2, 0x3f9a48], leafCount: 20, leafBase: 0.12, leafStep: 0.05, stem: [1.15, 0.035], stake: 1.3, size: [1.2, 1.35, 1],
    ripe(d, x, k) {
      for (let i = 0; i < 5; i++) {
        const a = i * LEAF_TWIST + k
        const fx = x + Math.sin(a) * 0.17
        const fz = Math.cos(a) * 0.17
        d.q(0x3b48c9, fx, 0.32 + i * 0.19, fz, 0.22, 0.19, 0.12, BALL_LOW) // กลีบน้ำเงิน
        d.q(0xf3f0c8, fx, 0.31 + i * 0.19, fz + 0.03, 0.07, 0.07, 0.06, BALL_TINY)
      }
    },
  },
  ixora: {
    name: 'เข็มแดง', clumps: 2, leaf: [0.1, 0.3, 0.3, 0.3, 0x2f8040], leafCount: 16, leafBase: 0.1, leafStep: 0.035, stem: [0.6, 0.06], size: [1.2, 0.95, 1],
    ripe(d, x, k) {
      for (const i of [-1, 0, 1]) {
        const y = 0.66 + 0.07 * Math.sin(k + i * 2)
        const z = 0.1 - Math.abs(i) * 0.06
        d.q(0xe3262e, x + i * 0.17, y, z, 0.31, 0.19, 0.31, BALL_LOW) // ช่อดอกเข็มเป็นพุ่มแบน
        for (let p = 0; p < 5; p++) d.q(0xff5a4a, x + i * 0.17 + Math.sin(p * 1.257) * 0.08, y + 0.06, z + Math.cos(p * 1.257) * 0.08, 0.07, 0.06, 0.07, BALL_TINY)
      }
    },
  },
  jasmine: {
    name: 'มะลิ', clumps: 2, leaf: [0.09, 0.26, 0.26, 0.26, 0x2a7a3a], leafCount: 18, leafBase: 0.1, leafStep: 0.032, stem: [0.6, 0.055], size: [1.2, 0.9, 1],
    ripe(d, x, k) {
      for (let i = 0; i < 6; i++) {
        const a = i * LEAF_TWIST + k
        d.bloom(x + Math.sin(a) * 0.2, 0.34 + i * 0.075, Math.cos(a) * 0.2 + 0.05, 0.09, 0xffffff, 0xf2e08a, 5)
      }
    },
  },
  cassiaflower: {
    name: 'ดอกคูน', clumps: 1, leaf: [0.09, 0.32, 0.2, 0.42, 0x5fb03a], leafCount: 20, leafBase: 0.7, leafStep: 0.035, stem: [1.35, 0.11], size: [1.1, 1.6, 1.1],
    ripe(d, _x, k) {
      // ช่อดอกเหลืองห้อยระย้าแบบต้นคูนของฉากต้นฉบับ (ดอกย่อยไล่ลงมา 4 ชั้น)
      for (let i = 0; i < 6; i++) {
        const a = i * LEAF_TWIST + k
        const fx = Math.sin(a) * 0.34
        const fz = Math.cos(a) * 0.34
        const top = 1.15 + (i % 3) * 0.12
        for (let s = 0; s < 4; s++) d.q(s % 2 ? 0xffdf56 : 0xffbf14, fx + 0.03 * Math.sin(s), top - s * 0.115, fz, 0.2 - s * 0.027, 0.16, 0.17, BALL_LOW)
      }
    },
  },
}

/** ช่อดอกไม้ (ของขวัญ/สินค้าเรือนดอกไม้): กรวยกระดาษห่อ + ดอกหลายสี — ไม่มีระยะโต */
function bouquet(): THREE.Group {
  const root = new THREE.Group()
  root.name = 'flowers/bouquet'
  const q = partsFor(root)
  q(0xf6ead2, 0, 0.2, 0, 0.36, 0.4, 0.36, POST).rotation.x = Math.PI // กระดาษห่อทรงกรวยปากบาน
  q(0xe5533c, 0, 0.14, 0, 0.2, 0.06, 0.2, POST) // ริบบิ้น
  const colors = [0xf0559a, 0xffc81e, 0xffffff, 0xe3262e, 0x8a6ae0, 0xff8a3c]
  colors.forEach((color, i) => {
    const a = i * LEAF_TWIST
    const r = i === 0 ? 0 : 0.11
    const lift = i === 0 ? 0.05 : 0
    q(color, Math.sin(a) * r, 0.44 + lift, Math.cos(a) * r, 0.16, 0.13, 0.16, BALL_LOW)
    q(0xffe27a, Math.sin(a) * r, 0.49 + lift, Math.cos(a) * r, 0.07, 0.05, 0.07, BALL_TINY)
  })
  for (let i = 0; i < 5; i++) q(0x3f9a44, Math.sin(i * 1.257) * 0.17, 0.38, Math.cos(i * 1.257) * 0.17, 0.12, 0.05, 0.2, BALL_LOW).rotation.y = i * 1.257
  bake(root)
  root.userData = { id: 'bouquet', options: {}, size: { width: 0.4, depth: 0.4, height: 0.56 }, anchors: { grip: [0, 0.1, 0] } }
  return root
}

/** รูปทรงย่อของพืชแต่ละชนิดสำหรับไร่แบบ instancing (art/farm/field.ts): ใบ ความสูง จำนวนกอ */
export function cropShape(id: string): { leaf: Spec['leaf']; leafBase: number; leafStep: number; leafCount: number; stem?: Spec['stem']; height: number } | undefined {
  const s = SPECS[id]
  return s && { leaf: s.leaf, leafBase: s.leafBase, leafStep: s.leafStep, leafCount: s.leafCount, stem: s.stem, height: s.size[1] }
}

export const names: Record<string, string> = {
  ...Object.fromEntries(Object.entries(SPECS).map(([id, s]) => [id, s.name])),
  bouquet: 'ช่อดอกไม้',
}

export function options(id: string): Record<string, unknown[]> {
  return id === 'bouquet' ? {} : { stage: [...STAGES] }
}

const leafCache = new Map<string, THREE.BufferGeometry>()
function leafOf(id: string, spec: Spec, wilted: boolean): THREE.BufferGeometry {
  const key = `${id}/${wilted}`
  let g = leafCache.get(key)
  if (!g) {
    const [halfWidth, length, rise, droop, color] = spec.leaf
    // ใบเหี่ยว: สีเหลืองน้ำตาล ปลายตกมากขึ้น
    g = wilted
      ? leafGeometry(halfWidth * 0.85, length, rise * 0.55, droop * 1.5, new THREE.Color(color).lerp(new THREE.Color(WILTED), 0.75))
      : leafGeometry(halfWidth, length, rise, droop, color)
    leafCache.set(key, g)
  }
  return g
}

const CLUMP_OFFSET = 0.29
/** ขนาดใบตั้งต้น (ต้นฉบับ 0.68 กับใบยาว 0.46–0.53; พืชชุดนี้ใบสั้นกว่าจึงขยายขึ้นให้พุ่มแน่นเท่ากัน) */
const LEAF_SCALE = 0.9
const scratch = new THREE.Object3D()

/** @param options.stage ระยะโต · options.seed หรือ options.variant เลขแปลง (ทำให้แต่ละแปลงบิดใบไม่เหมือนกัน) */
export function make(id: string, options: Record<string, string | number | boolean> = {}): THREE.Group {
  if (id === 'bouquet') return bouquet()
  const spec = SPECS[id]
  const stage = String(options.stage ?? 'ripe') as Stage
  if (!spec || !(stage in STAGE_SCALE)) throw new RangeError(`flowers/${id} stage=${stage}`)
  const seed = Number(options.seed ?? options.variant ?? 0)
  const wilted = stage === 'spent'

  const root = new THREE.Group()
  root.name = `flowers/${id}`
  const q = partsFor(root)
  const leaves: THREE.Mesh[] = []
  const fruitByColor = new Map<number, THREE.BufferGeometry[]>()
  const dress: Dress = {
    q,
    fruit(kind, color, x, y, z, sx, sy, sz, rotZ = 0, rotX = 0) {
      scratch.position.set(x, y, z)
      scratch.rotation.set(rotX, 0, rotZ)
      scratch.scale.set(sx, sy, sz)
      scratch.updateMatrix()
      const list = fruitByColor.get(color) ?? []
      list.push(shapeOf(kind).clone().applyMatrix4(scratch.matrix))
      fruitByColor.set(color, list)
    },
    bloom(x, y, z, radius, petal, center, petals = 8) {
      q(center, x, y, z + radius * 0.12, radius * 0.95, radius * 0.95, radius * 0.5, BALL_LOW)
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2
        q(petal, x + Math.cos(a) * radius * 0.82, y + Math.sin(a) * radius * 0.82, z, radius * 0.85, radius * 0.42, radius * 0.22, BALL_TINY).rotation.z = a
      }
    },
  }

  const leaf = leafOf(id, spec, wilted)
  const clumpXs = spec.clumps === 1 ? [0] : [-CLUMP_OFFSET, CLUMP_OFFSET]
  for (const x of clumpXs) {
    if (spec.stem) q(wilted ? 0x8a8a40 : STEM, x, spec.stem[0] / 2, 0, spec.stem[1], spec.stem[0], spec.stem[1])
    if (spec.stake) q(STAKE, x + 0.05, spec.stake / 2, -0.06, 0.05, spec.stake, 0.05)
    for (let i = 0; i < spec.leafCount; i++) {
      const mesh = new THREE.Mesh(leaf, leafMaterial)
      mesh.rotation.y = i * LEAF_TWIST + seed + (x > 0 ? 1.3 : 0)
      mesh.position.set(x, spec.leafBase + i * spec.leafStep, 0)
      mesh.scale.setScalar(LEAF_SCALE + Math.sin(i * 12 + seed) * 0.18 + i * 0.024 * (14 / spec.leafCount))
      leaves.push(mesh)
    }
    if (stage === 'ripe') spec.ripe?.(dress, x, seed)
  }
  bake(root)

  const foliage = new THREE.Mesh(mergeLeaves(leaves), leafMaterial)
  foliage.castShadow = true
  foliage.userData.baked = true
  root.add(foliage)
  for (const [color, list] of fruitByColor) {
    const merged = mergeGeometries(list)
    list.forEach((g) => g.dispose())
    const mesh = new THREE.Mesh(merged, glossy(color))
    mesh.castShadow = true
    mesh.userData.baked = true
    root.add(mesh)
  }

  const scale = STAGE_SCALE[stage]
  root.scale.setScalar(scale)
  const [w, h, d] = spec.size
  root.userData = { id, options: { stage }, size: { width: w * scale, depth: d * scale, height: h * scale }, anchors: { harvest: [0, 0.52, 0.28] } }
  return root
}

export function dispose(root: THREE.Object3D): void {
  disposeBaked(root)
  root.removeFromParent()
}
