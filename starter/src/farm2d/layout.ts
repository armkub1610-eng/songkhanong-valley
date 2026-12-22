// ผังฟาร์ม 2D ของโซน A (remodel-2d-farm เฟส 4–5) ตาม 2d/maps/E-zone-A.png — ข้อมูลล้วน ไม่แตะ renderer
// หน่วยเป็นเมตร (1 ม. = 1 ช่อง = 32 px) · x ไปขวา z ลงล่างของจอ · ใช้ทั้งตัววาด (view/) และตัวชน (world/farm2dZone.ts)
import { FIELD } from '../data/farm'
import { cutRects } from '../world/geometry'
import type { ZoneRect } from '../world/types'

export interface Box { x0: number; z0: number; x1: number; z1: number }
export const box = (x0: number, z0: number, x1: number, z1: number): Box => ({ x0, z0, x1, z1 })
export const toRect = (b: Box): ZoneRect => ({ at: [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2], size: [b.x1 - b.x0, b.z1 - b.z0] })

export const FIELD_BOX = box(FIELD.origin.x, FIELD.origin.z, FIELD.origin.x + FIELD.cols, FIELD.origin.z + FIELD.rows)
/** เกาะฟาร์มมุมมน ล้อมด้วยคลองวงแหวน */
export const ISLAND = { ...box(-40, -10, 7, 33.5), radius: 4 }
export const CANAL = 5
/** ทางดินบนฝั่งนอก และแนวป่าถัดออกไป (ระยะจากขอบเกาะ) */
export const OUTER = { path: [CANAL + 0.7, CANAL + 2.1] as const, forest: CANAL + 2.6 }
export const BOUNDS = box(-48, -18, 15, 41.5)

const EDGE_W = ISLAND.x0
const EDGE_E = ISLAND.x1
const EDGE_S = ISLAND.z1

export interface Bridge { key: string; to: string; edge: 'west' | 'east' | 'north' | 'south'; /** พื้นสะพานที่เดินได้ */ deck: Box; line: number; sprite: 'bridge' | 'bridge-v'; at: [number, number] }
export const BRIDGES: Bridge[] = [
  { key: 'west', to: 'z02-riverside', edge: 'west', deck: box(EDGE_W - CANAL, -0.45, EDGE_W, 1.65), line: EDGE_W - 3, sprite: 'bridge', at: [EDGE_W - CANAL / 2, 2.65] },
  { key: 'east', to: 'z05-nipa-forest', edge: 'east', deck: box(EDGE_E, 3.55, EDGE_E + CANAL, 5.65), line: EDGE_E + 3, sprite: 'bridge', at: [EDGE_E + CANAL / 2, 6.65] },
  // แผนที่ v5 (docs/GAME_V5.md): ตะวันตก = เมือง ตะวันออก = ธารน้ำพุร้อน ใต้ = ทุ่งโคลเวอร์ ไม่มีทางเหนือ
  { key: 'south', to: 'z07-ranch', edge: 'south', deck: box(-0.3, EDGE_S, 2.3, EDGE_S + CANAL), line: EDGE_S + 3, sprite: 'bridge-v', at: [1, EDGE_S + CANAL + 0.5] },
]

/** ทางดิน: เส้นหักพร้อมครึ่งความกว้าง */
export const PATHS: { half: number; points: [number, number][] }[] = [
  // ลานทรายเดียวเชื่อมบ้าน ใต้ต้นคูน และเล้าไก่ (ภาพมาตรฐาน v3: ลานอยู่ระหว่างบ้านกับแปลงผัก)
  { half: 1.25, points: [[-19.4, 0.6], [-13, 0.6], [-6, 0.7], [1.6, 0.6]] },
  { half: 0.9, points: [[-14.6, -0.7], [-10.4, -0.9], [-7.4, -0.4]] },
  { half: 1, points: [[-40, 0.7], [-34, 0.9], [-26, 0.8], [-19, 0.8]] },
  { half: 1, points: [[1.2, 0.8], [0.6, 3], [1.6, 4.7], [7, 4.6]] },
  { half: 0.75, points: [[1.2, 5], [0.7, 8], [1.2, 11.4], [3.6, 11.6]] },
  { half: 0.65, points: [[0.4, 11.4], [0, 15], [0.5, 20], [6.6, 20.4]] },
  { half: 0.7, points: [[-31.4, -0.6], [-31.2, 1]] },
  { half: 1, points: [[0.5, 20], [1, 26], [1, 34]] },
]

export interface Prop {
  sprite: string
  at: [number, number]
  /** พื้นที่ชนรอบเท้า: [ครึ่งกว้าง, ความลึกไปด้านหลัง] หรือ box เต็ม */
  foot?: [number, number]
  solid?: Box
  /** เส้นเรียงลึก (ค่าตั้งต้น = at.z) */
  sort?: number
  /** ของแบนบนพื้น/ผิวน้ำ: วาดใต้ตัวละครเสมอ */
  flat?: boolean
  /** ของสูงที่จางลงเมื่อผู้เล่นเดินไปหลัง */
  fade?: boolean
  sway?: number
  bob?: number
  shadow?: 'tree' | 'round' | 'building' | 'none'
}

const HOUSE: [number, number] = [-1, -0.7]
const BARN: [number, number] = [-25.4, -0.9]
const COOP: [number, number] = [-15.4, -1]
const HUT: [number, number] = [5.4, 11]
export const KOON: [number, number] = [-8.9, -2.3]

/** คอกสัตว์ของผู้เล่นข้างโรงวัว: รั้วไม้ เปิดช่องทางใต้ */
export const PEN_BOX = box(-38.8, -4.6, -30.6, -0.4)
export const PEN_GATE = { x0: -32.2, x1: -30.6 }
export const PEN_SLOTS = { origin: [-37.6, -3.5] as const, gap: [1.9, 1.1] as const }

const bush = (sprite: string, x: number, z: number): Prop => ({ sprite, at: [x, z], foot: [0.4, 0.22], sway: 0.6, shadow: 'round' })
const tree = (sprite: string, x: number, z: number): Prop => ({ sprite, at: [x, z], foot: [0.26, 0.24], fade: true, sway: 1, shadow: 'tree' })
const rock = (sprite: string, x: number, z: number): Prop => ({ sprite, at: [x, z], foot: [0.5, 0.32], shadow: 'round' })
const thing = (sprite: string, x: number, z: number, w: number): Prop => ({ sprite, at: [x, z], foot: [w / 2, 0.4], shadow: 'round' })
/** กอดอกไม้/กก: เดินผ่านได้ โยกตามลม */
export const flower = (sprite: string, x: number, z: number): Prop => ({ sprite, at: [x, z], sway: 0.7, shadow: 'none' })

export const PROPS: Prop[] = [
  // ---- อาคาร ----
  { sprite: 'house', at: HOUSE, solid: box(-6.1, -4.6, 4.1, -1.1), sort: -1, fade: true, shadow: 'building' },
  { sprite: 'barn', at: BARN, solid: box(-30.4, -4, -20.4, -1.1), sort: -1.1, fade: true, shadow: 'building' },
  { sprite: 'coop', at: COOP, solid: box(-17.2, -2.6, -13.6, -1.3), sort: -1.2, fade: true, shadow: 'none' },
  { sprite: 'gatehut', at: HUT, solid: box(1.8, 9.4, 9.1, 10.8), sort: 10.8, fade: true, shadow: 'none' },
  { sprite: 'fishpond', at: [3.4, 18.9], solid: box(1.5, 15.2, 5.6, 18.7), sort: 18.6, shadow: 'none' },
  { sprite: 'boat', at: [9.7, 14.2], bob: 1, shadow: 'none' },
  { sprite: 'umbrella', at: [-8.8, -1], foot: [0.6, 0.45], fade: true, shadow: 'round' },
  { sprite: 'dock', at: [8.7, 21.9], flat: true, shadow: 'none' },
  // ---- ของใช้ ----
  { sprite: 'shipbox', at: [-5.1, 0.5], foot: [0.6, 0.6], shadow: 'none' },
  { sprite: 'mailbox', at: [3.3, 0.5], foot: [0.2, 0.2], shadow: 'round' },
  { sprite: 'chest', at: [6.3, -0.4], foot: [0.5, 0.4], shadow: 'round' },
  { sprite: 'tap', at: [4.9, 0.4], foot: [0.3, 0.3], shadow: 'round' },
  { sprite: 'doghouse', at: [5.2, 3.1], foot: [1.5, 0.8], shadow: 'round' },
  { sprite: 'logs', at: [6, -2.4], foot: [0.8, 0.6], shadow: 'round' },
  { sprite: 'hay', at: [-20, -2.2], foot: [0.9, 0.6], shadow: 'round' },
  { sprite: 'bench', at: [4.9, 25.4], foot: [0.8, 0.4], shadow: 'round' },
  // แผ่นหินเป็นกลุ่ม: บันไดบ้าน เล้าไก่ ทางลงคลอง
  ...([['d', 0.6, 0.3], ['e', 1.7, 0.7], ['f', 0.5, 1], ['c', 1.4, 1.4], ['a', -13.3, 0.6], ['b', -14.1, 1.1], ['c', -14.9, 1.5], ['e', 1, 4.6], ['f', 2.4, 5.2], ['d', 4.2, 4.9]] as [string, number, number][]).map(([k, x, z]): Prop => ({ sprite: `step-${k}`, at: [x, z], flat: true, shadow: 'none' })),
  ...([['a', -12.6, 0], ['b', -11.4, 0.5], ['a', -10.2, 0], ['b', -9.4, 0.7], ['a', -11.9, 1.1], ['b', -13, 0.8], ['a', -10.7, 0.9], ['b', -12.2, 0.5]] as [string, number, number][]).map(([k, x, z]): Prop => ({ sprite: k === 'a' ? 'small@0' : 'small@1', at: [x, z], flat: true, shadow: 'none' })),
  // ลานไก่: เมล็ด รอยเท้าไก่ ฟาง · หน้าโรงวัว: ฟาง กองฟาง · หน้าบ้านหมา: รอยเท้าหมา · ใต้คูน: ใบร่วง
  ...([[9, -15.6, 0.7], [9, -14, 0.2], [7, -16.6, 0.4], [7, -13.2, 1.5], [11, -17, -0.4], [11, -23.4, 0.2], [12, -28.4, 0.2], [11, -26.6, 0.6], [8, 4.6, 4.2], [8, 3.4, 4.8], [4, -9.6, 0.2], [4, -12.4, 1.2], [13, -30, -1.6]] as [number, number, number][]).map(([k, x, z]): Prop => ({ sprite: k >= 4 && k <= 8 ? `small@${k - 4}` : `decor@${k}`, at: [x, z], flat: true, shadow: 'none' })),
  // ---- ต้นไม้หลักบนเกาะ ----
  { sprite: 'koon', at: KOON, foot: [1.05, 0.6], fade: true, sway: 1, shadow: 'tree' },
  tree('birch', -38.4, -5.6), tree('birch', -20.6, -6.4), tree('apple', -31.6, -7.2), tree('apple', -15.6, -6.4),
  tree('blossom', -18.7, -6.8), tree('apple', -16.4, -8.4), tree('birch', -21, -8.6), bush('bush-green', -18.6, -9), tree('birch', 5.8, -5), tree('birch', -7.6, -6), tree('apple', -23.6, -7.4), tree('apple', -34.8, -7.6),
  tree('birch', 6.1, 24.2), tree('birch', 5.2, 30.4),
  tree('apple', -38.6, 6), tree('birch', -38.6, 17.5), tree('apple', -38.5, 27.5),
  // ---- พุ่มไม้ ดอกไม้ หิน: ล้อมโคนอาคารและริมแปลง ----
  bush('bush-flower', -9.2, -2), bush('bush-yellow', -13, -2.3), bush('bush-gold', -6.5, -1.6), rock('rock-a', -12.8, -1.2),
  bush('bush-flower', 6.4, 1.7), bush('bush-yellow', 5.9, -1.5), bush('bush-flower', 3.2, 2.3), bush('bush-gold', -17.5, -0.9),
  bush('bush-flower', -18, 1.9), rock('rock-b', -16.7, 2.2), bush('bush-flower', -20.6, -0.9), bush('bush-yellow', -30, -0.6),
  bush('bush-flower', -23, 2.2), bush('bush-gold', -27.4, 2.2), bush('bush-flower', -33.6, 2.3), rock('rock-a', -36.4, 2.3),
  bush('bush-yellow', -39.2, -1), bush('bush-gold', 6.2, 7), bush('bush-flower', 3, 7), rock('rock-b', 6, 12.4),
  bush('bush-yellow', -0.5, 9.6), bush('bush-flower', 6.2, 14.4), bush('bush-gold', -0.9, 17.4), bush('bush-flower', 2.8, 22.4),
  rock('rock-a', 4.4, 28), bush('bush-yellow', 3.1, 27.4), bush('bush-flower', -38.4, 11.4), rock('rock-b', -38.4, 22.4),
  bush('bush-yellow', -30, 32.4), bush('bush-flower', -17.5, 32.5), bush('bush-flower', -6, 32.4), bush('bush-gold', -23.4, 32.6),
  // ---- ของแต่งสวน v4: รังผึ้ง ถัง ดอกไม้ (ริมทาง ไม่ขวางทางเดิน ประตู หรือแปลง) ----
  thing('hive-box', -12.6, -3.4, 1.2), thing('hive-box', -11.2, -4, 1.2), thing('hive-straw', -13.4, -4.6, 1.2),
  thing('barrel', -20.6, -2.9, 0.8), thing('barrel', -30.9, -5.4, 0.8), thing('barrel-flower', -16.9, 2.6, 0.9), thing('barrel-flower', -34.6, 0, 0.9), thing('barrel', 2, 12.9, 0.8), thing('barrel-flower', 5.9, 9.3, 0.9),
  thing('hydrangea', -12.4, 2.7, 1.2), thing('hydrangea', -25, 2.8, 1.2), thing('hydrangea', 6, -2.9, 1.2), thing('hydrangea', -21.8, -7, 1.2), thing('hydrangea', 5.6, 23.2, 1.2),
  ...([['lupine', -8.4, 2.8], ['daisy', -9.7, 2.7], ['snapdragon', -14.6, 2.7], ['daisy', -19.6, 2.8], ['lupine', -22.2, 2.8], ['snapdragon', -28.6, 2.8], ['daisy', -31.4, 2.8], ['lupine', -34.8, 2.8], ['lupine', 3.7, 2.2], ['daisy', 4.6, 6.2], ['snapdragon', 5.9, 6.4],
    ['daisy', -14.4, -3.4], ['lupine', -10.1, -4.6], ['snapdragon', -11.8, -5.3], ['daisy', -17.6, -4], ['lupine', -21.6, -3.4], ['daisy', -29.6, -6.4], ['lupine', 6.3, 17.2], ['daisy', 0.2, 23.4], ['snapdragon', 1.2, 24.4], ['lupine', 4, 26.6], ['daisy', 5.9, 26.4], ['snapdragon', 3, 31.4],
    ['daisy', -36, 32.2], ['lupine', -33, 32.4], ['snapdragon', -26.6, 32.4], ['daisy', -20.4, 32.3], ['lupine', -12, 32.4], ['daisy', -8.8, 32.2], ['snapdragon', -2.4, 32.4], ['daisy', -38.8, 13], ['lupine', -38.9, 24]] as [string, number, number][]).map(([s, x, z]) => flower(s, x, z)),
  ...([[-39.4, 4.2], [-39.5, 15.4], [-39.4, 30], [6.6, 16.2], [6.6, 27.4], [-28.4, 33], [-9.8, 33], [6.5, -3.6], [-24.6, -9.3], [-5.4, -9.4]] as [number, number][]).map(([x, z]) => flower('cattail', x, z)),
  // ---- ดอกไม้ป่าเป็นกอ: หน้าบ้าน ริมทาง ริมแปลง ----
  ...([[-4.4, 2.35], [-11.6, 2.4], [-20.6, 2.4], [-30.4, 2.4], [4.4, -3.4], [-0.9, 7.4], [6, 8.8], [-0.8, 13.4], [6.2, 21.8], [3.4, 29], [-38.6, 14.4], [-38.4, 25], [-13.4, -3.6], [-7.4, -3.4], [-21.4, -5], [-29.8, -5.4]] as [number, number][]).map(([x, z]): Prop => ({ sprite: 'wild', at: [x, z], sway: 0.5, shadow: 'none' })),
  bush('bush-green', -9.6, -3.4), bush('bush-green', 4.9, -7), bush('bush-green', -26.6, -7.6), bush('bush-green', -16.8, -5), bush('bush-green', 4.6, 23.6), bush('bush-green', -38.7, 9),
  // ---- หัวสะพานสามทาง: โคมหินคู่และป้ายชี้ทาง ----
  ...([[-39.3, 2.5], [-45.5, -0.9], [-45.5, 2.6], [12.4, 3], [12.4, 6.6], [-1, 33], [3, 33], [-1.2, 39.2], [3.2, 39.2]] as [number, number][]).map(([x, z]) => thing('stone-lantern', x, z, 0.8)),
  thing('signpost', -37.6, 2.8, 0.6), thing('signpost', 4.2, 32.6, 0.6),
  // ---- ริมคลอง: จากและไผ่ ----
  tree('willow', -39, 20), tree('willow', 6.1, 28.6), tree('willow', -10.4, -9),
  tree('pine', -28.2, -7.4), tree('pine', -12.8, -7.2), tree('pine', 2.2, -7.6),
  // ---- บัวในคลองและบ่อ ----
  ...([[-42.6, 9, 'a'], [-42.2, 21, 'c'], [-31, 36.2, 'b'], [-14, 36, 'a'], [-2, 36.4, 'c'], [9.6, 16, 'b'], [9.4, 27, 'a'], [-13, -12.4, 'b'], [-32, -12.6, 'c'], [2.2, -12.6, 'a'], [9.8, -6, 'c'], [8.6, 1.4, 'a'], [9.8, 2.6, 'c'], [8.5, 3.2, 'b'], [10.2, 0.4, 'b']] as [number, number, string][]).map(
    ([x, z, k]): Prop => ({ sprite: k === 'c' ? 'lotus-c' : 'lotus', at: [x, z], flat: true, bob: 0.6, shadow: 'none' }),
  ),
]

/** รั้วไม้: แนวนอน [x0, x1, z] และแนวตั้ง [z0, z1, x] */
export const FENCES_H: [number, number, number][] = [
  [PEN_BOX.x0, PEN_GATE.x0, PEN_BOX.z1],
  [PEN_GATE.x1, PEN_BOX.x1, PEN_BOX.z1],
]
export const FENCES_V: [number, number, number][] = [
  [PEN_BOX.z0, PEN_BOX.z1, PEN_BOX.x0],
  [PEN_BOX.z0, PEN_BOX.z1, PEN_BOX.x1],
]

// ---------- เรขาคณิต (ใช้ร่วมกันระหว่างภาพกับตัวชน) ----------
/** ระยะมีเครื่องหมายถึงขอบเกาะ (ลบ = บนเกาะ) */
export function islandDistance(x: number, z: number): number {
  const cx = (ISLAND.x0 + ISLAND.x1) / 2
  const cz = (ISLAND.z0 + ISLAND.z1) / 2
  const qx = Math.abs(x - cx) - (ISLAND.x1 - ISLAND.x0) / 2 + ISLAND.radius
  const qz = Math.abs(z - cz) - (ISLAND.z1 - ISLAND.z0) / 2 + ISLAND.radius
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - ISLAND.radius
}

const MX0 = FIELD.origin.x + FIELD.moatCols[0]
const MX1 = FIELD.origin.x + FIELD.moatCols[1] + 1
const MZ0 = FIELD.origin.z + FIELD.moatRows[0]
const MZ1 = FIELD.origin.z + FIELD.moatRows[1] + 1
export const MOAT = { x0: MX0, x1: MX1, z0: MZ0, z1: MZ1 }
/** ระยะเข้าไปในคูน้ำกลางไร่ (บวก = อยู่ในน้ำ) */
export function moatDepth(x: number, z: number): number {
  const F = FIELD_BOX
  const inField = Math.min(x - F.x0, F.x1 - x, z - F.z0, F.z1 - z) - 0.4
  const v = Math.min(x - MX0, MX1 - x) - 0.35
  const h = Math.min(z - MZ0, MZ1 - z) - 0.35
  return Math.min(inField, Math.max(v, h))
}
/** ตลิ่งยื่นฝั่งตะวันออก: ที่ตั้งห้องบ่มไวน์ (มุมมน) */
export const BANK = box(4, 24.6, 9.1, 29.4)
function bankDepth(x: number, z: number): number {
  const r = 1.2
  const qx = Math.abs(x - (BANK.x0 + BANK.x1) / 2) - (BANK.x1 - BANK.x0) / 2 + r
  const qz = Math.abs(z - (BANK.z0 + BANK.z1) / 2) - (BANK.z1 - BANK.z0) / 2 + r
  return -(Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r)
}
/** พื้นดินหรือน้ำ: บวก = แผ่นดินลึกเข้าไปกี่เมตร, ลบ = อยู่ในน้ำ */
export function landDepth(x: number, z: number): number {
  const d = islandDistance(x, z)
  return Math.min(Math.max(-d, d - CANAL, bankDepth(x, z)), -moatDepth(x, z))
}

export function pathDistance(x: number, z: number): number {
  let best = Infinity
  for (const p of PATHS)
    for (let i = 1; i < p.points.length; i++) {
      const [ax, az] = p.points[i - 1]
      const [bx, bz] = p.points[i]
      const dx = bx - ax
      const dz = bz - az
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
      best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t) - p.half)
    }
  return best
}

/** ฐานของภาพที่ชนได้ [ซ้าย, ขวา, ลึก] (ม. จากจุดยึด) วัดจากภาพจริงด้วย tools/audit.mjs — ใช้แทน foot ของทุกโซน */
export const FOOT: Record<string, [number, number, number]> = {
  koon: [-1.3, 1.3, 0.6], gold: [-1.3, 1.3, 0.6], maple: [-0.4, 0.4, 0.3], palm: [-0.3, 0.3, 0.28], blossom: [-0.8, 0.8, 0.35], willow: [-0.4, 0.4, 0.3], apple: [-0.4, 0.4, 0.3], pine: [-0.36, 0.36, 0.28], birch: [-0.3, 0.3, 0.26],
  'rock-a': [-0.36, 0.36, 0.3], 'rock-b': [-0.45, 0.45, 0.4],
  'bush-flower': [-0.75, 0.75, 0.3], 'bush-green': [-0.75, 0.75, 0.3], 'bush-yellow': [-0.45, 0.45, 0.28], 'bush-gold': [-0.36, 0.36, 0.24],
  'lamp-wood': [-0.6, -0.14, 0.3], umbrella: [-1.05, 1.05, 0.45], scarecrow: [-0.22, 0.22, 0.25], mailbox: [-0.34, 0.34, 0.25], 'log-pile': [-0.62, 0.82, 0.4], 'hive-box': [-0.55, 0.36, 0.4], 'coconut-basket': [-0.42, 0.42, 0.35],
}
export const footOf = (p: Prop): Box | null => {
  if (p.solid || !p.foot) return p.solid ?? null
  const [x0, x1, deep] = FOOT[p.sprite] ?? [-p.foot[0], p.foot[0], p.foot[1]]
  return box(p.at[0] + x0, p.at[1] - deep, p.at[0] + x1, p.at[1])
}

// ---------- ห้องบ่มไวน์ (ช่างกัสสร้าง) ----------
/** ลานหญ้าทิศตะวันออกเฉียงใต้ ข้างทางลงหาด: ของแต่งในกรอบนี้ถูกย้ายออกเมื่อสร้าง */
export const CELLAR_AREA = box(2, 22, 7.6, 32)
export const CELLAR_DOOR: [number, number] = [5.2, 28.9]
export const BARREL_AT: [number, number][] = [[2.9, 30.8], [4.4, 30.8], [5.9, 30.8]]
/** ของในฟาร์มเมื่อมีห้องบ่ม (barrels = สถานะถังแต่ละใบ) */
export const cellarProps = (barrels: string[]): Prop[] => [
  ...PROPS.filter((p) => p.at[0] < CELLAR_AREA.x0 || p.at[1] < CELLAR_AREA.z0 || p.at[1] > CELLAR_AREA.z1),
  { sprite: 'wine-cellar', at: [5.4, 28.4], solid: box(2.6, 26.4, 8.3, 28.1), sort: 28.1, fade: true, shadow: 'none' },
  ...barrels.map((s, i): Prop => ({ sprite: `wine-barrel-${s}`, at: BARREL_AT[i], foot: [0.5, 0.4], shadow: 'round' })),
]

/** ผืนน้ำ: คลองวงแหวน (เว้นสะพาน; บ่อปลาเป็นชิ้นงานใน PROPS) — คูน้ำกลางไร่มาจาก sim/field.moatRects */
export function farmWater(): ZoneRect[] {
  const I = ISLAND
  const C = CANAL
  let ring = [
    box(I.x0 - C, I.z0 - C, I.x1 + C, I.z0),
    box(I.x0 - C, I.z1, I.x1 + C, I.z1 + C),
    box(I.x0 - C, I.z0, I.x0, I.z1),
    box(I.x1, I.z0, I.x1 + C, I.z1),
  ].map(toRect)
  // สะพานเดินได้ถึงเลยแนวเปลี่ยนโซนเล็กน้อย
  for (const b of BRIDGES) {
    const d = { ...b.deck }
    if (b.edge === 'west') d.x0 = b.line - 0.8
    if (b.edge === 'east') d.x1 = b.line + 0.8
    if (b.edge === 'north') d.z0 = b.line - 0.8
    if (b.edge === 'south') d.z1 = b.line + 0.8
    ring = cutRects(ring, toRect(d))
  }
  return cutRects(ring, toRect(box(BANK.x0, BANK.z0 + 0.5, BANK.x1 - 0.5, BANK.z1 - 0.5)))
}

/** ตัวชนบนบก: มุมเกาะมน รั้ว และเท้าของสิ่งของ (collision footprint) */
export function farmBlocks(props: Prop[] = PROPS): ZoneRect[] {
  const I = ISLAND
  const corners: ZoneRect[] = []
  const R = I.radius
  for (let i = 0; i < R * 2; i++) {
    const inset = R - Math.sqrt(Math.max(0, R * R - (R - (i + 0.5) / 2) ** 2))
    if (inset < 0.1) continue
    for (const [left, top] of [[true, true], [true, false], [false, true], [false, false]]) {
      const x0 = left ? I.x0 : I.x1 - inset
      const z0 = top ? I.z0 + i / 2 : I.z1 - i / 2 - 0.5
      corners.push(toRect(box(x0, z0, x0 + inset, z0 + 0.5)))
    }
  }
  return [
    ...corners,
    ...FENCES_H.map(([x0, x1, z]) => toRect(box(x0, z - 0.2, x1, z))),
    ...FENCES_V.map(([z0, z1, x]) => toRect(box(x - 0.12, z0, x + 0.12, z1))),
    ...props.map(footOf).filter((b): b is Box => !!b).map(toRect),
  ]
}
