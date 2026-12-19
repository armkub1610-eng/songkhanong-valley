// เครื่องมือหลัก 5 ชิ้น (หมวด tools ของ docs/ASSETS.md): จอบ บัวรดน้ำ เคียว ขวาน ค้อน
// สไตล์เดียวกับบัวรดน้ำของเกมต้นฉบับ (readable/game.mjs 34519–34525): ทรงอ้วนสั้น หัวโตกว่าของจริง ด้ามไม้อุ่น โลหะสีพื้นด้าน
// จุดกำเนิดอยู่ที่ "จุดจับ" ด้ามชี้ขึ้นแกน +Y คมหันไป +Z — เกมแขวนชิ้นไว้ที่มือด้วยตำแหน่งเดียวกับบัวรดน้ำต้นฉบับ
// ระดับเครื่องมือ (HARVEST_PLAN 5.3) เปลี่ยนสีโลหะ: เก่า ทองแดง เงิน ทอง ดาวคลอง + ต้องมนต์ และมงคล (ระดับ 6)
import * as THREE from 'three'
import { BALL_MID, POST, bake, disposeBaked, lambert, partsFor, type PartFn } from '../kit'

const HANDLE = 0x99502d
const HANDLE_DARK = 0x6f3a22
const GRIP_WRAP = 0xe9cf9c

/** สีโลหะต่อระดับ: [สีหลัก, สีคม/ขอบสว่าง] */
const METAL: Record<string, readonly [number, number]> = {
  '1': [0x8d949c, 0xc3cad1], // เก่า (เหล็กหม่น)
  '2': [0xc8763a, 0xf0a868], // ทองแดง
  '3': [0xcfd6dd, 0xffffff], // เงิน
  '4': [0xf2c230, 0xffe58a], // ทอง
  '5': [0x4fd0de, 0xb6f4fa], // ดาวคลอง (แร่ของเกม สีฟ้าน้ำคลอง)
  cursed: [0x6b3fa0, 0xc79bff], // ต้องมนต์
  '6': [0xfff3c4, 0xffffff], // มงคล
}
export const LEVELS = Object.keys(METAL)

/** ด้ามไม้ทรงกระบอกจาก y0 ถึง y1 พร้อมปลอกผ้าพันตรงจุดจับ */
function handle(q: PartFn, y0: number, y1: number, thickness = 0.085) {
  q(HANDLE, 0, (y0 + y1) / 2, 0, thickness * 1.25, y1 - y0, thickness * 1.25, POST).rotation.x = Math.PI // โคนเรียว ปลายบนหนา
  q(HANDLE_DARK, 0, y0, 0, thickness * 1.5, 0.06, thickness * 1.5, BALL_MID)
  q(GRIP_WRAP, 0, 0, 0, thickness * 1.5, 0.16, thickness * 1.5, POST)
}

type Builder = (q: PartFn, root: THREE.Group, metal: readonly [number, number]) => { width: number; height: number; depth: number }

const BUILDERS: Record<string, { name: string; build: Builder }> = {
  hoe: {
    name: 'จอบ',
    build(q, _root, [metal, edge]) {
      handle(q, -0.28, 0.82)
      q(metal, 0, 0.8, 0.02, 0.13, 0.13, 0.16, BALL_MID) // ปลอกหัวจอบ
      q(metal, 0, 0.7, 0.17, 0.34, 0.06, 0.3).rotation.x = 1.05 // ใบจอบเอียงลง
      q(edge, 0, 0.575, 0.245, 0.35, 0.05, 0.06).rotation.x = 1.05 // คมจอบ
      return { width: 0.36, height: 1.1, depth: 0.42 }
    },
  },
  sickle: {
    name: 'เคียว',
    build(q, root, [metal, edge]) {
      handle(q, -0.16, 0.2, 0.09)
      q(metal, 0, 0.21, 0, 0.12, 0.06, 0.12, POST)
      // ใบเคียวโค้ง: ส่วนโค้งของวงแหวนแบน ตั้งในระนาบ YZ
      for (const [color, radius, tube] of [[metal, 0.21, 0.04], [edge, 0.185, 0.018]] as const) {
        const blade = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 5, 12, Math.PI * 1.15), lambert(color))
        blade.position.set(0, 0.24 + 0.21, 0.02)
        blade.rotation.set(0, -Math.PI / 2, -Math.PI / 2 - 0.25)
        blade.scale.set(1, 1, 0.45)
        blade.castShadow = true
        root.add(blade)
      }
      return { width: 0.16, height: 0.86, depth: 0.5 }
    },
  },
  axe: {
    name: 'ขวาน',
    build(q, _root, [metal, edge]) {
      handle(q, -0.26, 0.62, 0.09)
      q(metal, 0, 0.56, 0.04, 0.12, 0.24, 0.2) // โคนหัวขวาน
      q(metal, 0, 0.56, 0.2, 0.1, 0.34, 0.2) // ใบขวานบานออก
      q(edge, 0, 0.56, 0.31, 0.07, 0.38, 0.05) // คมขวาน
      q(HANDLE_DARK, 0, 0.66, 0, 0.13, 0.06, 0.13, BALL_MID)
      return { width: 0.14, height: 0.98, depth: 0.42 }
    },
  },
  hammer: {
    name: 'ค้อน',
    build(q, _root, [metal, edge]) {
      handle(q, -0.24, 0.52, 0.09)
      const head = q(metal, 0, 0.54, 0, 0.3, 0.46, 0.3, POST) // หัวค้อนทรงถังนอน
      head.rotation.x = Math.PI / 2
      for (const side of [-1, 1]) q(edge, 0, 0.54, side * 0.235, 0.27, 0.27, 0.05, BALL_MID) // หน้าค้อนสองด้าน
      return { width: 0.3, height: 0.96, depth: 0.52 }
    },
  },
  rod: {
    name: 'เบ็ดตกปลา',
    build(q, _root, [metal, edge]) {
      // คันไม้ไผ่ยาวเรียว รอกโลหะตามระดับ สายเบ็ดชี้ไปทางคม (+Z) ซึ่งเมื่อถือจะห้อยลงหน้าตัว ปลายสายมีทุ่นแดงขาว
      handle(q, -0.2, 0.22, 0.085)
      q(0xc9a45a, 0, 0.95, 0, 0.06, 1.5, 0.06, POST).rotation.x = Math.PI
      for (const y of [0.55, 0.95, 1.35]) q(0x8a6a34, 0, y, 0, 0.055, 0.03, 0.055, POST) // ข้อไม้ไผ่
      q(metal, 0.07, 0.3, 0, 0.16, 0.16, 0.1, BALL_MID) // รอก
      q(edge, 0.13, 0.3, 0, 0.05, 0.05, 0.12, BALL_MID)
      q(0xf4f4f0, 0, 1.69, 0.36, 0.012, 0.012, 0.72) // สายเบ็ด
      q(0xe5473d, 0, 1.69, 0.74, 0.1, 0.1, 0.12, BALL_MID) // ทุ่น
      q(0xffffff, 0, 1.69, 0.8, 0.08, 0.08, 0.07, BALL_MID)
      return { width: 0.2, height: 1.95, depth: 0.9 }
    },
  },  can: {
    name: 'บัวรดน้ำ',
    build(q, root, [metal, edge]) {
      // ชิ้นและขนาดเดียวกับบัวรดน้ำของต้นฉบับ ระดับ 1 ใช้สีฟ้าเดิม ระดับอื่นย้อมตามโลหะ
      const original = metal === METAL['1'][0]
      q(original ? 0x76c6dc : metal, 0, 0, 0, 0.43, 0.39, 0.43, POST)
      q(original ? 0xa5deed : edge, 0, -0.188, 0, 0.455, 0.053, 0.455, POST)
      q(original ? 0x72bdd0 : metal, -0.29, 0.061, 0, 0.089, 0.5, 0.089, POST).rotation.z = 0.99 // พวย
      q(original ? 0x5895b3 : edge, -0.491, 0.208, 0, 0.18, 0.066, 0.18, POST).rotation.z = 0.99 // ฝักบัว
      const grip = new THREE.Mesh(new THREE.TorusGeometry(0.164, 0.026, 6, 18), lambert(original ? 0x4a9cb2 : edge))
      grip.position.y = 0.193
      grip.castShadow = true
      root.add(grip)
      return { width: 0.9, height: 0.6, depth: 0.46 }
    },
  },
}

/** id ที่อยู่หมวด gear ใน docs/ASSETS.md (สร้างด้วยชุดเดียวกับเครื่องมือ) */
const GEAR_IDS = new Set(['rod'])

export const names: Record<string, string> = Object.fromEntries(
  Object.entries(BUILDERS)
    .filter(([id]) => !GEAR_IDS.has(id))
    .map(([id, b]) => [id, b.name]),
)

export function options(_id: string) {
  return { level: [...LEVELS] }
}

export function make(id: string, options: Record<string, string | number | boolean> = {}): THREE.Group {
  const builder = BUILDERS[id]
  const level = String(options.level ?? 1)
  if (!builder || !METAL[level]) throw new RangeError(`tools/${id} level=${level}`)
  const root = new THREE.Group()
  root.name = `tools/${id}`
  const size = builder.build(partsFor(root), root, METAL[level])
  bake(root)
  root.userData = { id, options: { level }, size, anchors: { grip: [0, 0, 0] } }
  return root
}

export function dispose(root: THREE.Object3D): void {
  disposeBaked(root)
  root.removeFromParent()
}

/** หมวด gear: เบ็ดตกปลา (ระดับ 1–3 ตาม ASSETS.md ใช้สีโลหะชุดเดียวกับเครื่องมือ) */
export const gear = {
  names: Object.fromEntries(Object.entries(BUILDERS).filter(([id]) => GEAR_IDS.has(id)).map(([id, b]) => [id, b.name])) as Record<string, string>,
  options,
  make,
  dispose,
}
