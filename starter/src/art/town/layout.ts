// ผังเมืองทรงคนอง (โซน D) ตามภาพแบบ art2d/inbox/E-zone-D.png — ข้อมูลล้วน ไม่แตะ three.js
// ฝั่งระบบเกมอ่านผ่าน assets.town.layout แล้วนำไปประกอบ ZoneData (รูปแบบฟิลด์ตรงกับ world/types.ts)
//
// แกน: −Z = เหนือ (ไกลจากกล้องตั้งต้น) ขอบเขตเดินได้ 68×46 ม. รอบจุด (0,0)
//
//   z=−23 ┌──────────────────────────────────────────────────────────────┐
//         │ วิทยุ  คลินิก   เทศบาล   เรือนทดลองดิน  บ้านผู้ใหญ่   ศาลาวัด เจดีย์ │
//         │ ครัวเพ็ญ      ╭──── ถนนวงแหวน ────╮             → ไปหาดเลน (E)   │
//         │ ดอกไม้       │  ลานกลาง ต้นไม้ใหญ่  │             ร้านของชำ       │
//         │ อู่ช่างบูรณ์    ╰──────────────────╯             ห้องสมุด ต้นคูน    │
//         │   ศาลาคาเฟ่   ทางเดินริมคลอง  ป้ายรถเมล์              ═ สะพานไม้ → C │
//   z=16  │ ~~[ยายเนียม]~~~~~~~ ║สะพาน║ ~~~~~~[เรือนริมท่า]─ท่าเรือ ~~~~~~~~~~~~│
//   z=23  └────────────────────── ไปสวนกลาง (A) ──────────────────────────┘

export interface Rect {
  at: [x: number, z: number]
  size: [w: number, d: number]
}
export interface Box {
  at: [x: number, y: number, z: number]
  half: [x: number, y: number, z: number]
  rot?: number
}
export interface Lot {
  /** id อาคารใน data/town.ts */
  id: string
  /** id ชิ้นงานหมวด buildings */
  asset: string
  at: [x: number, z: number]
  /** องศา: 0 = หน้าบ้านหัน +Z (ใต้), 180 = หันเหนือ, 90 = หัน +X, −90 = หัน −X */
  rot: number
}

export const TOWN = {
  id: 'z02-riverside',
  size: [68, 46] as [number, number],
  center: [0, 0] as [number, number],
  spawn: { at: [0, 20] as [number, number], facing: 180 },
  /** จุดกลางลานและรัศมีวงรี (แกน x, แกน z) ของลานอิฐ ขอบนอกถนน และขอบนอกทางเท้า */
  plaza: { x: 0, z: -2.5, a: 14, b: 7.5 },
  roadWidth: 3.2,
  sidewalkWidth: 2,
  /** ระดับตลิ่งคลองด้านใต้ (z มากกว่านี้เป็นน้ำ) และคลองด้านตะวันออก (x มากกว่านี้ เมื่อ z > eastFrom) */
  canal: { southZ: 16, eastX: 30.6, eastFromZ: 8, farSouthZ: 23.4, farEastX: 34.4 },
  /** พื้นปูทางเท้าของเมือง (นอกนี้เป็นหญ้า) */
  paved: { x0: -27, x1: 27, z0: -16.4, z1: 16 },
} as const

export const DOOR_OUT = 3.4

export const LOTS: Lot[] = [
  { id: 'radio', asset: 'radio', at: [-28.5, -19], rot: 0 },
  { id: 'clinic', asset: 'clinic', at: [-19.5, -19], rot: 0 },
  { id: 'hall', asset: 'hall', at: [-9, -19], rot: 0 },
  { id: 'lab', asset: 'lab', at: [1.5, -19], rot: 0 },
  { id: 'chief', asset: 'chief', at: [11.5, -19], rot: 0 },
  { id: 'temple', asset: 'temple', at: [23, -19], rot: 0 },
  { id: 'kitchen', asset: 'kitchen', at: [-29.5, -9.5], rot: 90 },
  { id: 'florist', asset: 'florist', at: [-29.5, -3.5], rot: 90 },
  { id: 'smith', asset: 'smith', at: [-29.5, 4.5], rot: 90 },
  { id: 'grocery', asset: 'grocery', at: [29.5, -6.5], rot: -90 },
  { id: 'library', asset: 'library', at: [29.5, 2.5], rot: -90 },
  { id: 'niam', asset: 'house', at: [-20, 15.5], rot: 180 },
  { id: 'pier', asset: 'pierhouse', at: [19, 15.5], rot: 180 },
  { id: 'market', asset: 'market', at: [-6.5, -5], rot: 0 },
]

/** จุดหน้าประตูของแต่ละอาคาร (จุดกดเข้าอาคาร) */
export function doorOf(lot: Lot): [number, number] {
  const r = (lot.rot * Math.PI) / 180
  return [lot.at[0] + Math.sin(r) * DOOR_OUT, lot.at[1] + Math.cos(r) * DOOR_OUT]
}

/** ของตกแต่งขนาดอาคารที่เดินเข้าไม่ได้ (ชิ้นงานหมวด buildings) */
export const DECOR: { asset: string; at: [number, number]; rot: number; half: [number, number] }[] = [
  { asset: 'chedi', at: [30.6, -18.6], rot: 0, half: [1.5, 1.5] },
  { asset: 'pavilion', at: [-8.5, 13], rot: 0, half: [2.9, 1.6] },
]

const P = TOWN.plaza
/** จุดบนวงรีรอบลาน: grow = ระยะขยายจากขอบลานอิฐ (ม.), deg = มุม (0 = ตะวันออก, 90 = ใต้) */
export function ringPoint(grow: number, deg: number): [number, number] {
  const t = (deg * Math.PI) / 180
  return [P.x + (P.a + grow) * Math.cos(t), P.z + (P.b + grow) * Math.sin(t)]
}

/** ต้นไม้ใหญ่กลางลาน + กระบะวงกลม */
export const BIG_TREE = { at: [0, -2.5] as [number, number], planterRadius: 2.3 }
/** ต้นคูนหน้าห้องสมุด */
export const CASSIA = { at: [24.6, 8.2] as [number, number] }

/** เต็นท์ตลาดนัด (ของตกแต่ง): ตำแหน่ง หมุน (องศา) สีผ้าใบ */
export const TENTS: { at: [number, number]; rot: number; color: number }[] = [
  { at: [6.8, -5.6], rot: 0, color: 0xffc93c },
  { at: [-9.2, 0.6], rot: 20, color: 0xff8a3c },
  { at: [9.4, 0.2], rot: -20, color: 0xf46aa8 },
  { at: [-4.2, 2.6], rot: 0, color: 0xffd84a },
]

export const BENCHES: { at: [number, number]; rot: number }[] = [
  { at: [-1.9, 3.6], rot: 180 },
  { at: [1.9, 3.6], rot: 180 },
  { at: [-15.5, 13.6], rot: 0 },
  { at: [13.5, 14.6], rot: 0 },
  { at: [-23.2, -12.6], rot: 90 },
  { at: [23.2, -9.8], rot: -90 },
]

/** เสาไฟถนน: บนทางเท้ารอบวงแหวน หัวไฟหันเข้าถนน */
export const LAMPS: { at: [number, number]; rot: number }[] = [22, 68, 112, 158, 202, 248, 292, 338].map((deg) => {
  const at = ringPoint(TOWN.roadWidth + 0.9, deg)
  return { at, rot: (Math.atan2(P.x - at[0], P.z - at[1]) * 180) / Math.PI }
})

/** เสาไฟสายรอบลาน (ไฟประดับโยงถึงกันและโยงเข้าต้นไม้ใหญ่) */
export const STRING_POLES: [number, number][] = [25, 90, 155, 205, 270, 335].map((deg) => ringPoint(-1.6, deg))

/** ต้นไม้ริมทางในกระบะ: [x, z, ขนาด] */
export const STREET_TREES: [number, number, number][] = [
  [-24.1, -15.5, 1], [-14.4, -15.6, 1.1], [-3.6, -15.6, 1], [6.7, -15.6, 1.05], [17, -15.5, 1.15], [28.3, -15.3, 1],
  [-23.4, -6.5, 1.1], [-23.4, -0.4, 1], [-23.4, 8.8, 1.1],
  [23.4, -1.6, 1.05], [22.4, 12.6, 1],
  [-13.6, 11.6, 1.1], [-4.7, 14.4, 1], [4.7, 14.4, 1], [12.4, 11.4, 1.1],
  [-26, 13.2, 1.05],
]

/** กระบะดอกไม้ยาว: [x, z, กว้าง, หมุนองศา] */
export const PLANTERS: [number, number, number, number][] = [
  [-19.5, 6.4, 2.4, 55], [19.5, 6.4, 2.4, -55], [-19.5, -11.4, 2.4, -55], [19.6, -11.6, 2.4, 55],
  [-7, 10.6, 2.6, 0], [7, 10.6, 2.6, 0], [-25.2, 2.2, 2.2, 90], [25.2, -1.4, 2.2, 90],
]

/** ป้ายรถเมล์ จักรยาน สกูตเตอร์ โต๊ะตากเมล็ดของยายเนียม */
export const BUS_STOP = { at: [7.2, 13.7] as [number, number], rot: 180 }
export const BIKES = { at: [11.2, 14.9] as [number, number] }
export const SCOOTERS = { at: [-24.6, -5.2] as [number, number] }
export const SEED_TABLES: [number, number][] = [[-23.1, 11.4], [-16.9, 11.4]]

/** สะพาน: ช่วงที่เดินข้ามน้ำได้ */
export const BRIDGES = {
  /** สะพานหินไปสวนกลาง (ทิศใต้) */
  farm: { x0: -3, x1: 3, z0: 15.6, z1: 23.6 },
  /** สะพานไม้ไปทุ่งลมใต้ (ทิศตะวันออก) */
  ranch: { x0: 30.2, x1: 34.6, z0: 9.5, z1: 12.5 },
  /** ท่าเรือไม้ข้างเรือนริมท่า */
  jetty: { x0: 23.2, x1: 25.4, z0: 15.6, z1: 21.2 },
} as const

const rectOf = (x0: number, z0: number, x1: number, z1: number): Rect => ({ at: [(x0 + x1) / 2, (z0 + z1) / 2], size: [x1 - x0, z1 - z0] })

/** พื้นที่น้ำ (เดินลงไม่ได้) — เว้นช่องสะพานและท่าเรือ */
export const WATER: Rect[] = (() => {
  const c = TOWN.canal
  const s = c.southZ + 0.25
  const b = BRIDGES
  return [
    rectOf(-34, s, b.farm.x0 - 0.3, 23),
    rectOf(b.farm.x1 + 0.3, s, b.jetty.x0 - 0.2, 23),
    rectOf(b.jetty.x0 - 0.2, b.jetty.z1 + 0.2, b.jetty.x1 + 0.2, 23),
    rectOf(b.jetty.x1 + 0.2, s, 34, 23),
    rectOf(c.eastX + 0.25, c.eastFromZ + 0.25, 34, b.ranch.z0 - 0.2),
    rectOf(c.eastX + 0.25, b.ranch.z1 + 0.2, 34, s),
  ]
})()

/** ทางออกของโซน (รูปแบบเดียวกับ ZoneExit) */
export const EXITS = [
  { to: 'z01-farm', edge: 'south' as const, span: [-3, 3] as [number, number] },
  { to: 'z08-mudflat', edge: 'east' as const, span: [-14.5, -11.5] as [number, number] },
  { to: 'z07-ranch', edge: 'east' as const, span: [9.5, 12.5] as [number, number] },
]

export const MARKERS = [
  { key: 'plaza', label: 'ลานกลางเมือง', at: [0, 2] as [number, number], range: 6 },
  { key: 'to-farm', label: 'ไปสวนกลาง', at: [0, 21.5] as [number, number], range: 5 },
  { key: 'to-beach', label: 'ไปหาดเลน', at: [32.5, -13] as [number, number], range: 5 },
  { key: 'to-ranch', label: 'ไปทุ่งลมใต้', at: [32.5, 11] as [number, number], range: 5 },
  { key: 'bus', label: 'ป้ายรถเมล์', at: [7.2, 12.6] as [number, number], range: 4 },
  { key: 'jetty', label: 'ท่าเรือเมือง', at: [24.3, 19] as [number, number], range: 4 },
]

/** จุดยืนประจำของชาวบ้านกลางแจ้ง (ม้านั่ง ท่าเรือ ใต้ต้นคูน แผงตลาด) */
export const HANGOUTS: Record<string, [number, number]> = {
  ploy: [23.4, 9.2],
  saeng: [24.3, 20],
  chit: [22.4, 14.4],
  lamiet: [-6.5, -6.2],
  niam: [-20, 11.2],
  pen: [-25.4, -9.5],
  busaba: [-25.4, -3.5],
  boon: [-25.6, 4.5],
  sombat: [-2.2, 4.6],
  nueng: [3.4, 0.4],
}

/** collider ทรงกล่องของของประกอบฉาก (ไม่รวมตัวอาคารใน LOTS ซึ่งเกมใส่ให้จากขนาดชิ้นงาน) */
export const COLLIDERS: Box[] = (() => {
  const out: Box[] = []
  const post = (x: number, z: number, r: number, h = 1.5, rot = 0) => out.push({ at: [x, h, z], half: [r, h, r], rot })
  post(BIG_TREE.at[0], BIG_TREE.at[1], BIG_TREE.planterRadius * 0.92, 2)
  post(BIG_TREE.at[0], BIG_TREE.at[1], BIG_TREE.planterRadius * 0.92, 2, 45)
  post(CASSIA.at[0], CASSIA.at[1], 0.9, 2)
  for (const d of DECOR) out.push({ at: [d.at[0], 1.5, d.at[1]], half: [d.half[0], 1.5, d.half[1]], rot: d.rot })
  for (const t of TENTS) out.push({ at: [t.at[0], 1.2, t.at[1]], half: [1.5, 1.2, 1.1], rot: t.rot })
  for (const b of BENCHES) out.push({ at: [b.at[0], 0.4, b.at[1]], half: [0.8, 0.4, 0.3], rot: b.rot })
  for (const l of LAMPS) post(l.at[0], l.at[1], 0.2)
  for (const [x, z] of STRING_POLES) post(x, z, 0.18)
  for (const [x, z, s] of STREET_TREES) post(x, z, 0.6 * s)
  for (const [x, z, w, rot] of PLANTERS) out.push({ at: [x, 0.3, z], half: [w / 2, 0.3, 0.35], rot })
  out.push({ at: [BUS_STOP.at[0], 1.2, BUS_STOP.at[1] + 0.5], half: [1.5, 1.2, 0.35], rot: 0 })
  out.push({ at: [BIKES.at[0], 0.5, BIKES.at[1]], half: [1.1, 0.5, 0.4], rot: 0 })
  out.push({ at: [SCOOTERS.at[0], 0.5, SCOOTERS.at[1]], half: [0.5, 0.5, 1.2], rot: 0 })
  for (const [x, z] of SEED_TABLES) out.push({ at: [x, 0.3, z], half: [0.9, 0.3, 0.55], rot: 0 })
  // ราวสะพาน
  const f = BRIDGES.farm
  for (const x of [f.x0 - 0.15, f.x1 + 0.15]) out.push({ at: [x, 0.5, (f.z0 + f.z1) / 2], half: [0.15, 0.5, (f.z1 - f.z0) / 2], rot: 0 })
  const r = BRIDGES.ranch
  for (const z of [r.z0 - 0.1, r.z1 + 0.1]) out.push({ at: [(r.x0 + r.x1) / 2, 0.5, z], half: [(r.x1 - r.x0) / 2, 0.5, 0.1], rot: 0 })
  return out
})()

/** พื้นแข็งให้ผู้เล่นยืน (ทั้งโซนรวมสะพาน) */
export const GROUND: Box = { at: [0, -0.5, 0], half: [36, 0.5, 25] }
