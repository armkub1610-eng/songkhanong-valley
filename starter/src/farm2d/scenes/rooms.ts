// ภายในอาคารแบบ 2D: ห้อง 10×8 ม. ผนังหลังเห็นเต็ม พื้นไม้/กระเบื้อง และเฟอร์นิเจอร์ตามร้าน
// ตำแหน่งประตูออก เคาน์เตอร์ เตียง ครัว และจุดยืนของคนในห้องใช้ค่าเดิมของ world/town.ts ทั้งหมด (แบบจัดวาง 2d-v3/scenes/house-interior.png)
import type { ZoneData } from '../../world/types'
import { box, toRect, type Prop } from '../layout'
import { Land, type Lamp, type RoomLook, type Scene } from '../scene'

/** ความสูงผนังหลัง (ม.) และครึ่งความกว้าง/ลึกของห้อง */
export const WALL = 2.6
const [HW, HD] = [5, 4]
type Item = Prop
/** ของติดผนัง: up = ขอบล่างสูงจากพื้นกี่เมตร */
const hang = (sprite: string, x: number, up = 1): Item => ({ sprite, at: [x, -HD - up], flat: true, shadow: 'none' })
/** ของตั้งพื้น: w × d = ตัวชน (ม.) ยึดกลางล่าง */
const put = (sprite: string, x: number, z: number, w: number, d: number): Item => ({ sprite, at: [x, z], solid: box(x - w / 2, z - d, x + w / 2, z - 0.05), shadow: 'none' })
const lay = (sprite: string, x: number, z: number): Item => ({ sprite, at: [x, z], flat: true, shadow: 'none' })
/** เคาน์เตอร์: ผู้เล่นยืนหน้าเคาน์เตอร์ที่ (0, −1.6) */
const counter = (sprite = 'r-counter'): Item => put(sprite, 0, -2, 3.9, 0.6)
const mat = lay('r-mat', 0, 3.7)
const pots = [put('r-flowerpot', -1.9, 3.8, 0.9, 0.4), put('r-flowerpot', 1.9, 3.8, 0.9, 0.4)]
const wood: RoomLook = { wall: 'wood', floor: 'wood' }
const plaster: RoomLook = { wall: 'plaster', floor: 'tile' }

/** ชั้นวางของสี่เหลี่ยมซ้ายขวา ช่องละชิ้น 2 แถวหันหลังชนกัน (เจ้าของสั่ง 22 ธ.ค. 2026 11:50): x กลางชั้น, z แถวแรก, จำนวนแถว */
interface Shelf { x: number; z: number; rows: number }
export const SHELF = { col: 0.42, row: 0.75, half: 0.86 } as const
const SHELVES: Record<string, Shelf[]> = { grocery: [{ x: -3.2, z: -0.5, rows: 5 }, { x: 3.2, z: -0.5, rows: 5 }], florist: [{ x: -3.2, z: -0.2, rows: 3 }] }
const shelf = ({ x, z, rows }: Shelf): Item => {
  const front = z + (rows - 1) * SHELF.row + 0.36
  return { sprite: `shop-shelf-${rows}`, at: [x, front], solid: box(x - SHELF.half, z - 0.4, x + SHELF.half, front), sort: z - 0.4, shadow: 'none' }
}
/** จุดวางของ เรียงซ้ายไปขวา บนลงล่าง ทีละชั้น */
export const displaySlots = (shop: string): [x: number, z: number][] =>
  (SHELVES[shop] ?? []).flatMap(({ x, z, rows }) => Array.from({ length: rows * 2 }, (_, i): [number, number] => [x + (i % 2 ? SHELF.col : -SHELF.col), z + Math.floor(i / 2) * SHELF.row]))

/** ของไทยที่ยังไม่มีภาพแทนแบบบ้านไร่: ซ่อนไว้จนกว่าจะมีไฟล์ใหม่ (docs/ART_MISSING.md) */
const HIDDEN = new Set(['r-altar', 'r-garlands', 'r-lotus-stand', 'coconut-crate'])

const ROOMS: Record<string, { look: RoomLook; items: Item[]; lamps?: Lamp[] }> = {
  home1: { look: wood, items: [hang('r-window', 0.4, 0.85), hang('r-calendar', -2.2, 1.2), hang('r-lantern', -3.6, 1.2), put('r-bed', -3.8, -1.7, 1.8, 1.7), put('r-nightstand', -2.4, -3.2, 0.7, 0.5), put('r-shelf', 0.6, -3.2, 2.6, 0.5), put('pot-fern', 4.2, -3, 0.8, 0.4), mat, lay('r-slippers', -1.2, 3.6), ...pots] },
  home2: { look: wood, items: [hang('r-window', -0.2, 0.85), hang('r-calendar', -2.4, 1.2), hang('r-lantern', -3.8, 1.2), hang('r-kitchenwall', 3.4, 1.15), put('r-bed', -3.8, -1.7, 1.8, 1.7), put('r-nightstand', -2.4, -3.2, 0.7, 0.5), put('r-shelf', -0.2, -3.2, 2.6, 0.5), put('r-fridge', 1.7, -3.1, 0.9, 0.6), put('r-stovetop', 3.4, -3.1, 2.2, 0.6), put('r-table', -2.4, 1.6, 2.7, 1.2), put('chest', 4.2, 1.3, 0.9, 0.5), mat, lay('r-slippers', -1.2, 3.6), ...pots] },
  home3: { look: wood, items: [hang('r-window', -0.2, 0.85), hang('r-calendar', -2.4, 1.2), hang('r-lantern', -3.8, 1.2), hang('r-kitchenwall', 3.4, 1.15), put('r-bed', -3.8, -1.7, 1.8, 1.7), put('r-nightstand', -2.4, -3.2, 0.7, 0.5), put('r-shelf', -0.2, -3.2, 2.6, 0.5), put('r-fridge', 1.7, -3.1, 0.9, 0.6), put('r-stovetop', 3.4, -3.1, 2.2, 0.6), put('r-tv', -3.7, 2.4, 2.4, 1.2), put('r-table', 1.8, 0.8, 2.7, 1.2), put('chest', 4.2, 1.3, 0.9, 0.5), put('pot-fern', 4.4, 3.4, 0.8, 0.4), mat, lay('r-slippers', -1.2, 3.6), ...pots] },
  radio: { look: { wall: 'blue', floor: 'tile' }, items: [hang('r-studio', 0, 0.8), counter(), put('r-shelf', -3.6, -3.2, 2.6, 0.5), put('r-fridge', 4.4, -3.1, 0.9, 0.6), put('r-cafe', 3.2, 1.8, 2.6, 0.9), put('pot-fern', -4.3, 2, 0.8, 0.4), mat, ...pots] },
  clinic: { look: { wall: 'mint', floor: 'tile' }, items: [hang('r-ward', -3.3, 0.7), hang('r-cross', 0, 1.3), hang('r-medshelf', 3.4, 0.6), counter(), put('bench', -3.8, 1.6, 1.6, 0.4), put('bench', 3.8, 1.6, 1.6, 0.4), put('pot-fern', 4.4, -2.9, 0.8, 0.4), mat, ...pots] },
  hall: { look: plaster, items: [hang('r-window', -2.9, 0.8), hang('r-window', 2.9, 0.8), hang('r-calendar', 0, 1.2), counter(), put('r-shelf', -3.6, -3.2, 2.6, 0.5), put('r-shelf', 3.6, -3.2, 2.6, 0.5), put('bench', -3.8, 1.8, 1.6, 0.4), put('bench', 3.8, 1.8, 1.6, 0.4), mat, ...pots] },
  lab: { look: { wall: 'mint', floor: 'tile' }, items: [hang('r-window', -2.6, 0.85), hang('r-medshelf', 1.2, 0.6), hang('r-jars', 3.5, 0.6), counter(), put('r-workbench', -3, 2, 3, 0.9), put('r-feed', 3.2, 2.2, 3, 0.7), put('pot-fern', -4.4, -2.9, 0.8, 0.4), mat, ...pots] },
  temple: { look: plaster, items: [{ ...put('r-altar', 0, -2.6, 2, 0.9) }, hang('r-window', -3.1, 0.8), hang('r-window', 3.1, 0.8), put('r-lotus-stand', -3.2, -2.9, 2.8, 0.6), put('r-lotus-stand', 3.2, -2.9, 2.8, 0.6), put('pot-pink', -1.4, -2.4, 0.7, 0.3), put('pot-pink', 1.4, -2.4, 0.7, 0.3), lay('r-mat', -1.6, 0.8), lay('r-mat', 1.6, 0.8), lay('r-mat', -1.6, 1.9), lay('r-mat', 1.6, 1.9), ...pots] },
  library: { look: wood, items: [...[-3.6, -1.1, 1.4, 3.9].flatMap((x) => [hang('r-books', x, 1.35), hang('r-books', x, 0.3)]), counter(), put('r-table', -3, 2, 2.7, 1.2), put('r-table', 3, 2, 2.7, 1.2), mat, ...pots] },
  kitchen: { look: wood, items: [hang('r-kitchenwall', -0.4, 1.1), hang('r-window', 3, 0.85), put('r-stove', -3.4, -2.8, 2, 0.8), counter(), put('r-crates-a', 3.4, -2.9, 3, 0.6), put('r-diner', -3.1, 1.2, 2, 0.9), put('r-diner', 3.1, 1.2, 2, 0.9), put('r-diner', -3.4, 3.4, 2, 0.8), put('r-diner', 3.4, 3.4, 2, 0.8), mat] },
  florist: { look: { wall: 'pink', floor: 'tile' }, items: [hang('r-garlands', 0, 0.5), put('r-flowers', -3.3, -2.7, 3, 0.7), put('r-lotus-stand', 3.3, -2.8, 2.9, 0.6), counter(), ...SHELVES.florist.map(shelf), put('r-flowers', 3.2, 2.2, 3, 0.7), mat, ...pots] },
  grocery: { look: wood, items: [hang('r-jars', -3.6, 0.5), hang('r-jars', -1.4, 0.5), hang('r-jars', 0.8, 0.5), hang('r-medshelf', 3.2, 0.5), counter(), ...SHELVES.grocery.map(shelf), put('r-sacks', 3.6, -2.6, 1.8, 0.7), mat] },
  chief: { look: plaster, items: [hang('r-window', 0, 0.85), hang('r-calendar', -2.8, 1.2), hang('r-lantern', 3, 1.2), put('r-shelf', 0, -3.2, 2.6, 0.5), counter('r-table'), put('r-tv', -3.8, 1.8, 2.2, 1), put('r-fridge', 4.3, -3.1, 0.9, 0.6), put('bench', 3.6, 1.8, 1.6, 0.4), mat, lay('r-slippers', -1.2, 3.6), ...pots] },
  smith: { look: { wall: 'wood', floor: 'stone' }, items: [hang('r-toolwall', -0.2, 0.8), put('r-forge', 3.6, -2.9, 2.6, 0.9), counter(), put('r-coal', 1.8, -3, 1.2, 0.5), put('r-anvil', 3, 1.6, 1.4, 0.6), put('r-grind', -3.8, 1.8, 1.5, 0.6), put('r-lumber', -4.2, -2.9, 1.2, 0.6), mat], lamps: [[3.6, -3.4, 30, 90, 0xff7a2a, 0.9]] },
  market: { look: wood, items: [hang('r-garlands', 3.2, 0.5), hang('r-jars', -3.4, 0.5), hang('r-jars', -1, 0.5), counter(), put('r-crates-b', -3, 1.6, 3.5, 0.7), put('r-crates-a', 3.1, 1.6, 3.2, 0.7), put('r-eggs', -4, -2.8, 1.6, 0.6), mat] },
  niam: { look: wood, items: [hang('r-window', 0, 0.85), hang('r-lantern', -3, 1.2), hang('r-calendar', 2.8, 1.2), put('r-bed', -4, -1.8, 1.8, 1.7), put('r-shelf', 1.2, -3.2, 2.6, 0.5), put('r-stove', 3.7, -2.7, 1.9, 0.8), put('r-table', -0.1, -1.9, 2.7, 0.9), put('r-feed', 3.2, 2.2, 3, 0.7), put('r-eggs', -3.6, 2, 1.6, 0.6), mat, lay('r-slippers', -1.2, 3.6), ...pots] },
  pier: { look: { wall: 'wood', floor: 'wood' }, items: [hang('r-window', -2.6, 0.85), hang('r-window', 2.6, 0.85), counter(), put('r-coal', -4.2, -2.9, 1.2, 0.5), put('r-shelf', 3.4, -3.2, 2.6, 0.5), put('bench', -3.6, 1.6, 1.6, 0.4), put('bench', 3.6, 1.6, 1.6, 0.4), mat, ...pots] },
  ranch: { look: { wall: 'wood', floor: 'wood' }, items: [hang('r-medshelf', -1.4, 0.6), hang('r-medshelf', 0.9, 0.6), hang('r-window', 3.2, 0.85), counter(), put('r-sacks', -3.7, -2.7, 2.4, 0.8), put('r-feed', -3.2, 1.8, 3, 0.7), put('r-cans', 3.8, -2.9, 1.6, 0.6), put('hay', 3.4, 1.8, 1.8, 0.6), mat, ...pots] },
  coop: { look: { wall: 'wood', floor: 'wood' }, items: [put('r-nests', -3.3, -2.9, 2.9, 0.6), hang('r-window', 0.4, 0.85), put('r-nests', 3.4, -2.9, 2.9, 0.6), counter(), put('r-eggs', 3.6, 1.8, 1.7, 0.6), put('r-feed', -3.2, 1.8, 3, 0.7), put('hay', 4, 3.6, 1.8, 0.6), mat] },
  carpenter: { look: { wall: 'wood', floor: 'wood' }, items: [hang('r-saws', -1.6, 0.9), hang('r-toolwall', 1.4, 0.9), put('r-planks', -4.3, -2.8, 1.1, 0.6), put('r-lumber', 4.2, -2.8, 1.3, 0.7), put('r-planks', 3.2, -3, 1.1, 0.5), counter(), put('r-workbench', -3, 1.8, 3, 0.9), put('logs', 3.6, 1.8, 1.6, 0.5), mat, ...pots] },
  lotus: { look: { wall: 'plaster', floor: 'wood' }, items: [{ ...put('r-altar', 0, -2.6, 2, 0.9) }, hang('r-window', -3.1, 0.8), hang('r-window', 3.1, 0.8), put('r-lotus-stand', -3.2, 1.6, 2.9, 0.6), put('r-lotus-stand', 3.2, 1.6, 2.9, 0.6), put('pot-pink', -1.4, -2.4, 0.7, 0.3), put('pot-pink', 1.4, -2.4, 0.7, 0.3), mat, ...pots], lamps: [[0, -3, 40, 80, 0xffc04a, 0.8]] },
  mine: { look: { wall: 'stone', floor: 'stone' }, items: [hang('r-toolwall', -2.6, 0.7), hang('r-lantern', 0, 1.2), hang('r-toolwall', 2.6, 0.7), counter(), put('r-coal', -4.2, -2.9, 1.2, 0.5), put('r-coal', 4.2, -2.9, 1.2, 0.5), put('r-lumber', -4, 1.8, 1.3, 0.7), put('r-grind', 3.8, 1.8, 1.5, 0.6), mat], lamps: [[0, -4, 50, 90, 0xffb347, 0.9]] },
  gatehut: { look: wood, items: [hang('r-window', 0.6, 0.85), hang('r-lantern', -2.4, 1.2), put('r-bed', -4, -1.8, 1.8, 1.7), put('r-stove', 4, -2.7, 1.6, 0.8), put('r-table', 0, -1.9, 2.7, 0.9), put('r-shelf', 1.4, -3.3, 2.6, 0.4), put('r-coal', -4, 2.2, 1.2, 0.5), put('bench', 3.6, 1.8, 1.6, 0.4), mat, lay('r-slippers', -1.2, 3.6), ...pots] },
  boat: { look: { wall: 'wood', floor: 'wood' }, items: [hang('r-jars', -3.4, 0.5), hang('r-garlands', 0, 0.5), hang('r-jars', 3.4, 0.5), counter('r-bar'), put('r-crates-b', -3, 1.8, 3.5, 0.7), put('coconut-basket', 3.2, 1.8, 1.2, 0.5), put('r-sacks', 3.6, -2.6, 1.8, 0.7), mat] },
  beach: { look: { wall: 'wood', floor: 'wood' }, items: [hang('r-window', -3.1, 0.85), hang('r-window', 3.1, 0.85), hang('r-lantern', 0, 1.3), counter('r-bar'), put('r-cafe', -3.1, 1.6, 2.8, 0.9), put('r-cafe', 3.1, 1.6, 2.8, 0.9), put('coconut-crate', -4.2, -2.9, 1.1, 0.4), put('coconut-basket', 4.2, -2.8, 1.2, 0.5), mat, ...pots] },
}
const PREFIX = 'in:'
const made = new Map<string, Scene>()
/** ฉากของห้อง (รหัสโซน "in:<อาคาร>") — ไม่มี = ห้องนั้นยังไม่มีแบบ 2D */
export function roomScene(id: string): Scene | undefined {
  const key = id.startsWith(PREFIX) ? id.slice(PREFIX.length) : ''
  if (!Object.hasOwn(ROOMS, key)) return undefined
  let s = made.get(id)
  if (!s) {
    const r = ROOMS[key]
    s = {
      id, atlas: 'room', room: r.look,
      bounds: box(-HW - 0.6, -HD - WALL - 1.5, HW + 0.6, HD + 0.8),
      land: () => Land.path, depth: () => 9, path: () => -1, woods: () => -9,
      forest: [], props: r.items.filter((p) => !HIDDEN.has(p.sprite)), bridges: [], fencesH: [], fencesV: [], roamers: [], doors: [], seed: 1,
      lamps: r.lamps ?? [[-3, -3.4, 60, 90, 0xffc27a, 0.5], [3, -3.4, 60, 90, 0xffc27a, 0.5], [0, 1, 0, 130, 0xffb060, 0.35]],
    }
    made.set(id, s)
  }
  return s
}
export const roomScenes = (): Scene[] => Object.keys(ROOMS).map((k) => roomScene(PREFIX + k)!)
/** โซนภายในอาคารเดิม + ตัวชนของเฟอร์นิเจอร์ 2D */
export function flatRoom(zone: ZoneData): ZoneData {
  const s = roomScene(zone.id)
  if (!s) return zone
  return { ...zone, flat: true, room: undefined, look: undefined, blocks: s.props.flatMap((p) => (p.solid ? [toRect(p.solid)] : [])) }
}
