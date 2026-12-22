// ฉาก 2D หนึ่งโซน = ข้อมูลล้วน: พื้น น้ำ ทาง ป่า และของวาง ใช้ร่วมกันทั้งตัววาด (view/) worker วาดพื้น และตัวชน (ZoneData)
// หน่วยเป็นเมตร (1 ม. = 32 px) · จุดตัดสินชนิดพื้นอยู่กึ่งกลางเมตร รอยต่อภาพกับตัวชนจึงตรงกัน
import type { ZoneMarker, ZoneRect } from '../world/types'
import { box, footOf, toRect, type Box, type Prop } from './layout'

export const enum Land { grass, sand, mud, soil, path, paving, water }

/** รูปบนพื้น: กล่องมุมมน หรือเส้นหักหนา */
export type Area = { box: Box; radius?: number } | { line: [number, number][]; half: number }
/** ระยะมีเครื่องหมายถึงขอบ (ลบ = ข้างใน) */
export function areaDistance(a: Area, x: number, z: number): number {
  if ('box' in a) {
    const b = a.box
    const r = a.radius ?? 0
    const qx = Math.abs(x - (b.x0 + b.x1) / 2) - (b.x1 - b.x0) / 2 + r
    const qz = Math.abs(z - (b.z0 + b.z1) / 2) - (b.z1 - b.z0) / 2 + r
    return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r
  }
  let best = Infinity
  for (let i = 1; i < a.line.length; i++) {
    const [ax, az] = a.line[i - 1]
    const [dx, dz] = [a.line[i][0] - ax, a.line[i][1] - az]
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t))
  }
  return best - a.half
}
const nearest = (list: Area[], x: number, z: number): number => list.reduce((d, a) => Math.min(d, areaDistance(a, x, z)), Infinity)

/** แสงกลางคืน: [x, z, ยกขึ้น px, รัศมี px, สี, ความสว่าง] */
export type Lamp = [x: number, z: number, up: number, r: number, tint: number, base: number]
/** สัตว์ประจำฉากที่เดินเล่นเอง: [แผ่นภาพ, เขต x0 z0 x1 z1, ความเร็ว, ชอบหยุดพัก] */
export type Roamer = [asset: string, area: [number, number, number, number], speed: number, rest: number]
/** ประตูที่เปิดได้: ช่อง [ซ้าย ขวา บน ล่าง] px เทียบจุดยึดของภาพ */
export interface DoorSpot { building: string; at: [number, number]; hole: [number, number, number, number] }

/** หน้าตาของห้องในอาคาร */
export interface RoomLook { wall: 'wood' | 'plaster' | 'mint' | 'blue' | 'pink' | 'stone'; floor: 'wood' | 'tile' | 'stone' }

export interface Scene {
  /** ภายในอาคาร: ฉากหลังวาดจาก view/room.ts ไม่มีพื้นนอกอาคาร */
  room?: RoomLook
  id: string
  /** atlas เฉพาะโซน (assets/atlas-<ชื่อ>.webp) */
  atlas?: string
  bounds: Box
  land(x: number, z: number): Land
  /** บวก = บนบกห่างน้ำกี่เมตร ลบ = ในน้ำ */
  depth(x: number, z: number): number
  /** ระยะถึงทางเดิน/ลาน (ลบ = บนทาง) */
  path(x: number, z: number): number
  /** บวก = อยู่ในแนวป่ารอบโซนกี่เมตร */
  woods(x: number, z: number): number
  /** พันธุ์ไม้ของแนวป่า และความหนาแน่น 0–1 */
  forest: string[]
  props: Prop[]
  /** ภาพสะพาน: ของแบนที่เดินทับได้ */
  bridges: { sprite: string; at: [number, number] }[]
  fencesH: [number, number, number][]
  fencesV: [number, number, number][]
  lamps: Lamp[]
  roamers: Roamer[]
  doors: DoorSpot[]
  /** มีไร่ตาราง */
  field?: Box
  /** ต้นคูนที่กลีบร่วง และปล่องควัน */
  petals?: [number, number]
  smoke?: [number, number][]
  /** บ้านของเป็ดแต่ละตัว: ว่ายวนอยู่ใกล้จุดนี้ */
  ducks?: At[]
  seed: number
}

export interface SceneSpec {
  id: string
  atlas?: string
  bounds: Box
  water: Area[]
  /** พื้นแต่ละชนิด รายการหลังทับรายการก่อน */
  ground: { kind: Land; areas: Area[] }[]
  /** ระยะเข้าไปในป่า ก่อนเว้นช่องให้ทางเดิน */
  woods(x: number, z: number): number
  forest: string[]
  props: Prop[]
  bridges?: Scene['bridges']
  fencesH?: Scene['fencesH']
  fencesV?: Scene['fencesV']
  lamps?: Lamp[]
  roamers?: Roamer[]
  doors?: DoorSpot[]
  petals?: [number, number]
  smoke?: [number, number][]
  ducks?: At[]
  seed?: number
}
const WALKS = [Land.path, Land.paving]
export function makeScene(s: SceneSpec): Scene {
  const walks = s.ground.filter((g) => WALKS.includes(g.kind)).flatMap((g) => g.areas)
  const depth = (x: number, z: number) => nearest(s.water, x, z)
  const path = (x: number, z: number) => nearest(walks, x, z)
  return {
    ...s,
    depth,
    path,
    land(x, z) {
      if (depth(x, z) < 0.01) return Land.water
      let kind: Land = Land.grass
      for (const g of s.ground) if (nearest(g.areas, x, z) < 0.02) kind = g.kind
      return kind
    },
    woods: (x, z) => Math.min(s.woods(x, z), path(x, z) - 0.9, depth(x, z) - 0.3),
    bridges: s.bridges ?? [],
    fencesH: s.fencesH ?? [],
    fencesV: s.fencesV ?? [],
    lamps: s.lamps ?? [],
    roamers: s.roamers ?? [],
    doors: s.doors ?? [],
    seed: s.seed ?? 20261221,
  }
}

/** ช่อง 1 ม. ที่เข้าเงื่อนไข → สี่เหลี่ยมรวมแถว (ตัวชน) */
export function rasterRects(b: Box, test: (x: number, z: number) => boolean): ZoneRect[] {
  const open = new Map<string, Box>()
  const done: Box[] = []
  for (let z = b.z0; z < b.z1; z++) {
    const row = new Set<string>()
    for (let x = b.x0; x < b.x1; x++) {
      if (!test(x + 0.5, z + 0.5)) continue
      const from = x
      while (x + 1 < b.x1 && test(x + 1.5, z + 0.5)) x++
      const key = `${from},${x + 1}`
      row.add(key)
      const up = open.get(key)
      if (up) up.z1 = z + 1
      else open.set(key, box(from, z, x + 1, z + 1))
    }
    for (const [k, r] of open) if (!row.has(k)) { done.push(r); open.delete(k) }
  }
  return [...done, ...open.values()].map(toRect)
}

/** ตัวชนของฉาก: น้ำ (เว้นพื้นไม้/สะพาน decks) ป่าทึบ รั้ว และเท้าของสิ่งของ */
export function sceneColliders(s: Scene, decks: Box[] = []): { water: ZoneRect[]; blocks: ZoneRect[] } {
  const onDeck = (x: number, z: number) => decks.some((d) => x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1)
  return {
    water: rasterRects(s.bounds, (x, z) => s.land(x, z) === Land.water && !onDeck(x, z)),
    blocks: [
      ...rasterRects(s.bounds, (x, z) => s.woods(x, z) > 0.4),
      ...s.fencesH.map(([x0, x1, z]) => toRect(box(x0, z - 0.2, x1, z))),
      ...s.fencesV.map(([z0, z1, x]) => toRect(box(x - 0.12, z0, x + 0.12, z1))),
      ...s.props.map(footOf).filter((b): b is Box => !!b).map(toRect),
    ],
  }
}

/** ขนาดและจุดกึ่งกลางโซนจากขอบเขตฉาก */
export const zoneFrame = (b: Box) => ({ flat: true, center: [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2] as [number, number], size: [b.x1 - b.x0, b.z1 - b.z0] as [number, number], objects: [], plots: [] })
/** แสงหน้าอาคาร: โคมในอาคารและแสงที่ทอดลงพื้น */
export const glow = (x: number, z: number, w: number): Lamp[] => [[x, z, 70, w * 11, 0xffa63d, 0.5], [x, z, -6, w * 8, 0xff9a3a, 0.35]]
export type At = [number, number]

// ---------- ของวางที่ใช้ซ้ำทุกโซน ----------
/** อาคารหันหน้าเข้าจอ: จุดยึดกลางล่าง · w = กว้าง (ม.) · deep = ตัวชนลึกไปด้านหลัง */
export const house = (sprite: string, x: number, z: number, w: number, deep = 5, o: Partial<Prop> = {}): Prop => ({ sprite, at: [x, z], solid: box(x - w / 2 + 0.2, z - deep, x + w / 2 - 0.2, z - 0.25), sort: z - 0.25, fade: true, shadow: 'none', ...o })
export const bush = (sprite: string, x: number, z: number): Prop => ({ sprite, at: [x, z], ...(sprite === 'wild' ? {} : { foot: [0.55, 0.3] }), sway: 0.6, shadow: 'round' })
export const tree = (sprite: string, x: number, z: number): Prop => ({ sprite, at: [x, z], foot: [0.4, 0.3], fade: true, sway: 1, shadow: 'tree' })
export const rock = (sprite: string, x: number, z: number): Prop => ({ sprite, at: [x, z], foot: [0.6, 0.4], shadow: 'round' })
export const thing = (sprite: string, x: number, z: number, w: number, d = 0.4): Prop => ({ sprite, at: [x, z], foot: [w / 2, d], shadow: 'round' })
/** รั้วประดับแนวนอน (ไม่ใช่รั้วคอก จึงไม่มีประตู): ท่อนรั้วจริงต่อกัน กันเดินทะลุทั้งแนว */
export const rail = (x0: number, x1: number, z: number): Prop[] => {
  const n = Math.max(1, Math.round((x1 - x0) / 2.19))
  const w = (x1 - x0) / n
  return Array.from({ length: n }, (_, i) => ({ sprite: `fence@${i % 5 === 1 ? 2 : i % 5 === 3 ? 3 : 0}`, at: [x0 + w * (i + 0.5), z], foot: [w / 2, 0.2], shadow: 'none' }))
}
/** แสงโคมหิน */
export const lanternGlow = (props: Prop[]): Lamp[] => props.filter((p) => p.sprite === 'stone-lantern').map((p): Lamp => [p.at[0], p.at[1], 32, 84, 0xffc46a, 0.85])
/** แนวพุ่มตัดแต่งหรือราวหิน: ท่อนละ 2 ม. ต่อกันพอดีช่วง กันเดินทะลุทั้งแนว */
export const run = (sprite: string, x0: number, x1: number, z: number): Prop[] => {
  const n = Math.max(1, Math.round((x1 - x0) / 2)), w = (x1 - x0) / n
  return Array.from({ length: n }, (_, i): Prop => ({ sprite, at: [x0 + w * (i + 0.5), z], foot: [w / 2, 0.35], shadow: 'none' }))
}
/** ซุ้มไม้เลื้อยคร่อมทาง ช่องลอด 3.6 ม. โคนเสาชนได้ที่ถังดอกไม้สองข้าง */
export const archway = (x: number, z: number): Prop[] => [{ sprite: 'arch', at: [x, z], fade: true, shadow: 'none' }, thing('barrel-flower', x - 2.3, z + 0.1, 1), thing('barrel-flower', x + 2.3, z + 0.1, 1)]
/** หน้าผากันขึ้นลง: หินก่อช่วงละไม่เกิน 4 ม. สูง 2 ม. ฐานอยู่ที่ z */
export const cliff = (x0: number, x1: number, z: number): Prop[] => {
  const n = Math.ceil((x1 - x0) / 4), w = (x1 - x0) / n
  return Array.from({ length: n }, (_, i): Prop => ({ sprite: 'cliff', at: [x0 + w * (i + 0.5), z], solid: box(x0 + w * i, z - 2.1, x0 + w * (i + 1), z), shadow: 'none' }))
}
/** สะพานไม้ขวางลำน้ำ: พื้นเดินกว้าง 2.1 ม. กึ่งกลางอยู่เหนือจุดยึดภาพ below ม. */
export const BRIDGE_DECK = { half: 1.05, below: 2.05 } as const
/** อาคารในเมือง: ภาพ ป้าย จุดยึด กว้าง ลึก · ช่องประตู px [ซ้าย ขวา บน ล่าง] (null = หน้าร้านเปิดโล่ง) · ป้ายประตูเลื่อนจากกลาง (ม.) */
export type Lot = [building: string, sprite: string, label: string, x: number, z: number, w: number, deep: number, hole: [number, number, number, number] | null, dx?: number]
export const lotHouses = (lots: Lot[]): Prop[] => lots.map(([, sprite, , x, z, w, deep]) => house(sprite, x, z, w, deep))
export const lotDoors = (lots: Lot[]): DoorSpot[] => lots.flatMap(([building, , , x, z, , , hole]) => (hole ? [{ building, at: [x, z], hole }] : []))
export const lotMarkers = (lots: Lot[]): ZoneMarker[] => lots.map(([building, , label, x, z, , , , dx = 0]) => ({ key: `door:${building}`, label, at: [x + dx, z + 0.35], action: 'enter', building, range: 4 }))
export const flatOne = (sprite: string, x: number, z: number): Prop => ({ sprite, at: [x, z], flat: true, shadow: 'none' })
export const lily = (x: number, z: number, small = false): Prop => ({ sprite: small ? 'lotus-c' : 'lotus', at: [x, z], flat: true, bob: 0.6, shadow: 'none' })
