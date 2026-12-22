// ระบบเสริม (งาน 22 ธ.ค.): หินรับซื้อแร่ หลอมแร่ขยะ ขี่ม้า เรือนกระจกพังเพราะพายุ ของซ่อนในพื้นเหมือง — ฟังก์ชันล้วน
import { MINE, ORES, type MineId } from '../data/gather'
import { SPECIES } from '../data/animals'
import { GREENHOUSE_STORM, MINE_HIDDEN, ORE_BUYBACK, RIDE, SMELT } from '../data/workshop'
import type { Animal, Ranch } from './animals'
import { growthStage } from './animals'
import { hasGreenhouse, type Home } from './home'
import { addToBag, type Inventory } from './inventory'
import type { MineLayout } from './mine'
import { createRng, hashSeed } from './rng'
import { countItem, takeItem } from './tools'

// ---------- แร่ ----------
const ORE_IDS = new Set<string>(ORES.map((o) => o.id))

/** ราคาที่หินรับซื้อแร่ชิ้นละ */
export const orePrice = (id: string): number => {
  const o = ORES.find((x) => x.id === id)
  return o ? Math.max(ORE_BUYBACK.minPrice, Math.round(o.sell * ORE_BUYBACK.rate)) : 0
}

/** ขายแร่ทั้งหมดในกระเป๋าให้หิน (ของในมือนับด้วย) */
export function sellOres(inv: Inventory): { inv: Inventory; paid: number; sold: number } {
  let next = inv
  let paid = 0
  let sold = 0
  for (const id of ORE_IDS) {
    const n = countItem(next, id)
    if (!n) continue
    next = takeItem(next, id, n)
    paid += n * orePrice(id)
    sold += n
  }
  return { inv: next, paid, sold }
}

export type SmeltError = 'ore' | 'money' | 'bag'
export const SMELT_ERROR_TEXT: Record<SmeltError, string> = { ore: `ต้องมีแร่ขยะ ${SMELT.count} ก้อน`, money: 'เงินไม่พอ', bag: 'กระเป๋าเต็ม' }

/** ช่างบูรณ์หลอมแร่ขยะรวมเป็นแร่ทองแดง 1 ก้อน */
export function smelt(inv: Inventory, money: number): { ok: true; inv: Inventory; money: number } | { ok: false; error: SmeltError } {
  if (countItem(inv, SMELT.from) < SMELT.count) return { ok: false, error: 'ore' }
  if (money < SMELT.fee) return { ok: false, error: 'money' }
  const r = addToBag(takeItem(inv, SMELT.from, SMELT.count), SMELT.to, 1)
  if (r.left) return { ok: false, error: 'bag' }
  return { ok: true, inv: r.inv, money: money - SMELT.fee }
}

// ---------- ขี่ม้า ----------
export type RideError = 'none' | 'young' | 'sick' | 'away' | 'heart'
export const RIDE_ERROR_TEXT: Record<RideError, string> = {
  none: 'ยังไม่มีม้า',
  young: 'วินดี้ยังเด็ก รอให้โตก่อน',
  sick: 'วินดี้ป่วยอยู่',
  away: 'วินดี้อยู่ที่คอกเดซี่',
  heart: 'วินดี้ยังไม่คุ้น ลองลูบและให้อาหารทุกวัน',
}

export const horseOf = (r: Ranch): Animal | undefined => r.animals.find((a) => a.kind === 'horse')

/** ขี่ม้าได้ไหม: โตเต็มวัย แข็งแรง อยู่ที่สวน และหัวใจถึง */
export function canRide(r: Ranch): { ok: true; horse: Animal } | { ok: false; error: RideError } {
  const h = horseOf(r)
  if (!h) return { ok: false, error: 'none' }
  if (h.awayUntil !== null) return { ok: false, error: 'away' }
  if (h.sickDays > 0) return { ok: false, error: 'sick' }
  if (growthStage(h) < SPECIES.horse.growDays.length) return { ok: false, error: 'young' }
  if (h.heart < RIDE.minHeart) return { ok: false, error: 'heart' }
  return { ok: true, horse: h }
}

/** ความเร็วเดินคูณเท่านี้ขณะขี่ */
export const rideSpeed = (riding: boolean): number => (riding ? RIDE.speed : 1)

// ---------- เรือนกระจก ----------
export const greenhouseBroken = (h: Home): boolean => h.greenhouseBroken === true

/** พายุวันนี้: เรือนกระจกมีโอกาสพัง (สุ่มแบบ seed ต่อวัน) */
export function stormGreenhouse(h: Home, weatherSeed: number, today: number): { home: Home; broke: boolean } {
  if (!hasGreenhouse(h) || greenhouseBroken(h)) return { home: h, broke: false }
  const roll = createRng(hashSeed('greenhouse', weatherSeed, today)).next()
  if (roll >= GREENHOUSE_STORM.breakChance) return { home: h, broke: false }
  return { home: { ...h, greenhouseBroken: true }, broke: true }
}

export type RepairError = 'whole' | 'money' | 'wood'
export const REPAIR_ERROR_TEXT: Record<RepairError, string> = { whole: 'เรือนกระจกไม่ได้พัง', money: 'เงินไม่พอ', wood: 'ไม้ไม่พอ' }

/** ซ่อมเรือนกระจกกับช่างโต้ง: จ่ายเงินและไม้ เสร็จทันที (ตั้งเอง) */
export function repairGreenhouse(h: Home, money: number): { ok: true; home: Home; money: number } | { ok: false; error: RepairError } {
  if (!greenhouseBroken(h)) return { ok: false, error: 'whole' }
  if (money < GREENHOUSE_STORM.repairMoney) return { ok: false, error: 'money' }
  if (h.wood < GREENHOUSE_STORM.repairWood) return { ok: false, error: 'wood' }
  return { ok: true, money: money - GREENHOUSE_STORM.repairMoney, home: { ...h, wood: h.wood - GREENHOUSE_STORM.repairWood, greenhouseBroken: false } }
}

// ---------- ของซ่อนในพื้นเหมือง ----------
/** ช่องว่างของชั้น (ไม่มีหิน บันได หลุม) ที่ขุดด้วยจอบได้ — ตำแหน่งตรงกับตารางช่องของ mineLayout */
export function digCells(layout: MineLayout): [number, number][] {
  const { cols, rows } = MINE.cells
  // id หิน = r<ลำดับช่อง> (ลำดับเดียวกับ mineLayout: gx ทีละคอลัมน์ gz ทีละแถว)
  const rocks = new Set(layout.rocks.map((r) => r.id))
  const same = (a: readonly [number, number], b: readonly [number, number]) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6
  const out: [number, number][] = []
  for (let gx = 0; gx < cols; gx++)
    for (let gz = 0; gz < rows; gz++) {
      const c: [number, number] = [-5 + gx * 2, -3.6 + gz * 1.8]
      if (!rocks.has(`r${gx * rows + gz}`) && !same(c, layout.ladder) && !same(c, layout.pit)) out.push(c)
    }
  return out
}

/** ขุดช่องนี้แล้วเจออะไร (null = ไม่มี) — ผลเดิมทุกครั้งสำหรับชั้น/seed/ช่องเดียวกัน */
export function digFloor(mine: MineId, level: number, seed: number, cell: [number, number]): string | null {
  const r = createRng(hashSeed('dig', mine, level, seed, cell[0], cell[1]))
  if (r.next() >= MINE_HIDDEN.chance) return null
  const table = (MINE_HIDDEN[mine] as readonly (readonly [number, string, number])[]).filter(([from]) => level >= from)
  const total = table.reduce((s, [, , w]) => s + w, 0)
  let pick = r.next() * total
  for (const [, id, w] of table) {
    if ((pick -= w) < 0) return id
  }
  return table[table.length - 1]?.[1] ?? null
}
