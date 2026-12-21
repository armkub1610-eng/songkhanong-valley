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
export const ISLAND = { ...box(-40, -13.5, 7, 33.5), radius: 4 }
export const CANAL = 5
/** ทางดินบนฝั่งนอก และแนวป่าถัดออกไป (ระยะจากขอบเกาะ) */
export const OUTER = { path: [CANAL + 0.7, CANAL + 2.1] as const, forest: CANAL + 2.6 }
export const BOUNDS = box(-48, -21.5, 15, 41.5)
export const POND = { x: 3.4, z: 14, rx: 2.4, rz: 1.8 }

const EDGE_W = ISLAND.x0
const EDGE_E = ISLAND.x1
const EDGE_N = ISLAND.z0

export interface Bridge { key: string; to: string; edge: 'west' | 'east' | 'north'; /** พื้นสะพานที่เดินได้ */ deck: Box; line: number; sprite: 'bridge-h' | 'bridge-v'; at: [number, number] }
export const BRIDGES: Bridge[] = [
  { key: 'west', to: 'z05-nipa-forest', edge: 'west', deck: box(EDGE_W - CANAL, 0.2, EDGE_W, 1.7), line: EDGE_W - 3, sprite: 'bridge-h', at: [EDGE_W - CANAL / 2, 2.1] },
  { key: 'east', to: 'z07-ranch', edge: 'east', deck: box(EDGE_E, 4.2, EDGE_E + CANAL, 5.7), line: EDGE_E + 3, sprite: 'bridge-h', at: [EDGE_E + CANAL / 2, 6.1] },
  { key: 'north', to: 'z02-riverside', edge: 'north', deck: box(-9.5, EDGE_N - CANAL, -6.9, EDGE_N), line: EDGE_N - 3, sprite: 'bridge-v', at: [-8.2, -13] },
]

/** ทางดิน: เส้นหักพร้อมครึ่งความกว้าง */
export const PATHS: { half: number; points: [number, number][] }[] = [
  { half: 1, points: [[-1.3, -4.6], [-1.4, -2], [-1.7, 1], [0.6, 3.4], [1.6, 5], [7, 5]] },
  { half: 0.95, points: [[-40, 1], [-34, 1.1], [-24, 0.7], [-16, 1.1], [-8.4, 0.8], [-1.7, 1]] },
  { half: 1, points: [[-8.2, -13.5], [-8.2, -8], [-7.9, -4], [-8.4, 0.8]] },
  { half: 0.7, points: [[-23, -2.6], [-22.6, 0.8]] },
  { half: 0.7, points: [[-31.5, -1.2], [-31.3, 1]] },
  { half: 0.75, points: [[1.6, 5], [1.2, 8], [1.6, 10.8], [3.2, 11.4]] },
  { half: 0.65, points: [[0.6, 11.4], [0.3, 15], [0.8, 19.6], [6.2, 20]] },
  { half: 0.6, points: [[0.6, 3.2], [3.6, 2.2], [6.4, 1.9]] },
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

const HOUSE: [number, number] = [-1, -5.2]
const BARN: [number, number] = [-33, -5.5]
const COOP: [number, number] = [-23, -3.5]
const HUT: [number, number] = [4.2, 0.9]
export const KOON: [number, number] = [-15.5, -5.6]

/** คอกสัตว์ของผู้เล่นหน้าโรงวัว: รั้วไม้ เปิดช่องทางใต้ */
export const PEN_BOX = box(-36.4, -4.9, -27.6, -0.7)
export const PEN_GATE = { x0: -32.6, x1: -30.4 }
export const PEN_SLOTS = { origin: [-35.2, -3.7] as const, gap: [1.95, 1.15] as const }

export const PROPS: Prop[] = [
  // ---- อาคาร ----
  { sprite: 'house', at: HOUSE, solid: box(-5.6, -9.6, 3.5, -5.7), sort: -5.6, fade: true, shadow: 'building' },
  { sprite: 'barn', at: BARN, solid: box(-36.6, -8, -27, -5.6), sort: -8.2, fade: true, shadow: 'building' },
  { sprite: 'barn-fence', at: BARN, sort: -5.5, shadow: 'none' },
  { sprite: 'coop', at: COOP, solid: box(-24.9, -6, -21.5, -3.6), sort: -6.2, fade: true, shadow: 'building' },
  { sprite: 'gatehut', at: HUT, solid: box(1.8, -1.7, 6.5, 0.4), sort: 0.4, fade: true, shadow: 'building' },
  { sprite: 'watergate', at: [9.5, 1.2], sort: 0.6, shadow: 'none' },
  { sprite: 'boat', at: [9, 11.2], bob: 1, shadow: 'none' },
  { sprite: 'umbrella', at: [-11.4, -4], foot: [1.2, 0.8], fade: true, shadow: 'round' },
  // ---- ของใช้ ----
  { sprite: 'shipbox', at: [-3.6, -3.3], foot: [0.6, 0.6], shadow: 'none' },
  { sprite: 'mailbox', at: [1.2, -3.8], foot: [0.2, 0.2], shadow: 'round' },
  { sprite: 'chest', at: [2.7, -4.6], foot: [0.5, 0.4], shadow: 'round' },
  { sprite: 'tap', at: [-5.1, -4.5], foot: [0.3, 0.3], shadow: 'round' },
  { sprite: 'doghouse', at: [3.9, 8.3], foot: [0.95, 0.8], shadow: 'round' },
  { sprite: 'logs', at: [5.4, -5.2], foot: [0.8, 0.6], shadow: 'round' },
  { sprite: 'hay', at: [-25.6, -7.3], foot: [1.1, 0.7], shadow: 'round' },
  { sprite: 'bench', at: [4.9, 24.4], foot: [0.8, 0.4], shadow: 'round' },
  { sprite: 'dock', at: [7.6, 20.7], flat: true, shadow: 'none' },
  // ---- ต้นไม้หลักบนเกาะ ----
  { sprite: 'koon', at: KOON, foot: [1.1, 0.7], fade: true, sway: 1, shadow: 'tree' },
  { sprite: 'palm-a', at: [-38.4, -8.6], foot: [0.35, 0.3], fade: true, sway: 1, shadow: 'tree' },
  { sprite: 'palm-b', at: [-20.2, -9.6], foot: [0.35, 0.3], fade: true, sway: 1, shadow: 'tree' },
  { sprite: 'tree-yellow', at: [-26.2, -10.2], foot: [0.45, 0.35], fade: true, sway: 1, shadow: 'tree' },
  { sprite: 'tree-small', at: [-12.2, -11], foot: [0.4, 0.3], fade: true, sway: 1, shadow: 'tree' },
  { sprite: 'palm-a', at: [5.6, -9.6], foot: [0.35, 0.3], fade: true, sway: 1, shadow: 'tree' },
  { sprite: 'tree-small', at: [-18.8, -1.6], foot: [0.4, 0.3], fade: true, sway: 1, shadow: 'tree' },
  { sprite: 'palm-b', at: [5.7, 17.6], foot: [0.35, 0.3], fade: true, sway: 1, shadow: 'tree' },
  { sprite: 'tree-yellow', at: [2.7, 24.6], foot: [0.45, 0.35], fade: true, sway: 1, shadow: 'tree' },
  { sprite: 'palm-a', at: [5.2, 30.4], foot: [0.35, 0.3], fade: true, sway: 1, shadow: 'tree' },
  { sprite: 'tree-small', at: [1.2, 30.2], foot: [0.4, 0.3], fade: true, sway: 1, shadow: 'tree' },
  { sprite: 'tree-small', at: [-38.6, 6], foot: [0.4, 0.3], fade: true, sway: 1, shadow: 'tree' },
  { sprite: 'palm-b', at: [-38.6, 17.5], foot: [0.35, 0.3], fade: true, sway: 1, shadow: 'tree' },
  { sprite: 'tree-small', at: [-38.5, 27.5], foot: [0.4, 0.3], fade: true, sway: 1, shadow: 'tree' },
  // ---- พุ่มไม้ ดอกไม้ หิน ----
  { sprite: 'bush-pink', at: [-13.4, -4.9], foot: [0.6, 0.3], sway: 0.6, shadow: 'round' },
  { sprite: 'bush-pink2', at: [-17.9, -4.7], foot: [0.6, 0.3], sway: 0.6, shadow: 'round' },
  { sprite: 'bush-yellow', at: [-6.4, -9.8], foot: [0.8, 0.4], sway: 0.6, shadow: 'round' },
  { sprite: 'bush-pink2', at: [-5.9, -2.3], foot: [0.6, 0.3], sway: 0.6, shadow: 'round' },
  { sprite: 'bush-yellow', at: [-20.6, -3.4], foot: [0.8, 0.4], sway: 0.6, shadow: 'round' },
  { sprite: 'bush-pink', at: [-26.2, -2.4], foot: [0.6, 0.3], sway: 0.6, shadow: 'round' },
  { sprite: 'bush-yellow', at: [-37.9, -2.6], foot: [0.6, 0.4], sway: 0.6, shadow: 'round' },
  { sprite: 'rock-a', at: [-29.6, -10.4], foot: [0.7, 0.5], shadow: 'round' },
  { sprite: 'rock-b', at: [5.4, 13.4 + 3.6], foot: [0.8, 0.5], shadow: 'round' },
  { sprite: 'bush-pink', at: [0.4, 13.3], foot: [0.6, 0.3], sway: 0.6, shadow: 'round' },
  { sprite: 'bush-yellow', at: [5.6, 9.9], foot: [0.8, 0.4], sway: 0.6, shadow: 'round' },
  { sprite: 'bush-pink2', at: [2.6, 18], foot: [0.6, 0.3], sway: 0.6, shadow: 'round' },
  { sprite: 'rock-a', at: [4.4, 27.4], foot: [0.7, 0.5], shadow: 'round' },
  { sprite: 'bush-yellow', at: [0.6, 27], foot: [0.8, 0.4], sway: 0.6, shadow: 'round' },
  { sprite: 'bush-pink', at: [-38.4, 11.4], foot: [0.6, 0.3], sway: 0.6, shadow: 'round' },
  { sprite: 'rock-b', at: [-38.4, 22.4], foot: [0.8, 0.5], shadow: 'round' },
  { sprite: 'bush-yellow', at: [-30, 32.4], foot: [0.8, 0.4], sway: 0.6, shadow: 'round' },
  { sprite: 'bush-pink2', at: [-17.5, 32.5], foot: [0.6, 0.3], sway: 0.6, shadow: 'round' },
  { sprite: 'bush-pink', at: [-6, 32.4], foot: [0.6, 0.3], sway: 0.6, shadow: 'round' },
  // ---- บัวในคลองและบ่อ ----
  ...([[-42.6, 9, 'a'], [-42.2, 21, 'c'], [-31, 36.2, 'b'], [-14, 36, 'a'], [-2, 36.4, 'c'], [9.6, 16, 'b'], [9.4, 27, 'a'], [-20, -15.8, 'b'], [-32, -16, 'c'], [2.2, -16, 'a'], [9.8, -9, 'c'], [2.7, 14.6, 'c'], [4.6, 13.7, 'a']] as [number, number, string][]).map(
    ([x, z, k]): Prop => ({ sprite: `lotus-${k}`, at: [x, z], flat: true, bob: 0.6, shadow: 'none' }),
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
export const pondDepth = (x: number, z: number): number => (1 - Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz)) * POND.rz

/** พื้นดินหรือน้ำ: บวก = แผ่นดินลึกเข้าไปกี่เมตร, ลบ = อยู่ในน้ำ */
export function landDepth(x: number, z: number): number {
  const d = islandDistance(x, z)
  return Math.min(Math.max(-d, d - CANAL), -moatDepth(x, z), -pondDepth(x, z))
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

export const footOf = (p: Prop): Box | null => p.solid ?? (p.foot ? box(p.at[0] - p.foot[0], p.at[1] - p.foot[1], p.at[0] + p.foot[0], p.at[1]) : null)

/** ตัวชนทั้งหมดของฟาร์ม: คลอง (เว้นสะพาน) มุมเกาะ บ่อ รั้ว และเท้าของสิ่งของ — คูน้ำกลางไร่มาจาก sim/field.moatRects */
export function farmBlocks(): ZoneRect[] {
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
    ring = cutRects(ring, toRect(d))
  }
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
  const P = POND
  return [
    ...ring,
    ...corners,
    toRect(box(P.x - P.rx * 0.95, P.z - P.rz * 0.5, P.x + P.rx * 0.95, P.z + P.rz * 0.5)),
    toRect(box(P.x - P.rx * 0.65, P.z - P.rz * 0.95, P.x + P.rx * 0.65, P.z + P.rz * 0.95)),
    ...FENCES_H.map(([x0, x1, z]) => toRect(box(x0, z - 0.2, x1, z))),
    ...FENCES_V.map(([z0, z1, x]) => toRect(box(x - 0.12, z0, x + 0.12, z1))),
    ...PROPS.map(footOf).filter((b): b is Box => !!b).map(toRect),
  ]
}
