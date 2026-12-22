// ระบบที่เพิ่มหลังเฟส 8 รวมไว้ช่องเดียวของสถานะเกม (state.life) — เซฟก่อนหน้านี้ไม่มีช่องนี้ ได้ค่าเริ่มต้น
import { ITEMS } from '../data/items'
import { createDaily, readDaily, type Daily } from './daily'
import { createFestivalLog, readFestivalLog, type FestivalLog } from './festival'
import { addToBag, type Inventory, type Stack } from './inventory'
import { createFamily, readFamily, type Family } from './family'
import { createLedger, readLedger, type Ledger } from './ledger'
import { createLotus, readLotus, type Lotus } from './lotus'
import { createOpening, readOpening, type Opening } from './opening'
import { createRomance, readRomance, type Romance } from './romance'
import { createStory, readStory, type Story } from './story'
import { createSpring, readSpring, type Spring } from './spring'

export interface Life {
  romance: Romance
  spring: Spring
  festival: FestivalLog
  /** ของที่วางรอหน้าประตูบ้าน (รางวัล ของฝาก) */
  porch: Stack[]
  /** ศาลาบัว ภูตบัว เมล็ดคูนทอง */
  lotus: Lotus
  /** วิทยุ จดหมาย เหตุการณ์สุ่ม */
  daily: Daily
  story: Story
  family: Family
  /** บทนำ นายก และบทสอน 3 วันแรก */
  opening: Opening
  /** รายรับรายจ่ายของฤดูนี้ */
  ledger: Ledger
}
export const createLife = (): Life => ({ romance: createRomance(), spring: createSpring(), festival: createFestivalLog(), porch: [], lotus: createLotus(), daily: createDaily(), story: createStory(), family: createFamily(), opening: createOpening(), ledger: createLedger() })
export function readLife(raw: unknown): Life {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>
  const porch = (Array.isArray(r.porch) ? r.porch : []).filter((s): s is Stack => !!s && typeof s === 'object' && !!ITEMS[(s as Stack).id] && Number.isInteger((s as Stack).count) && (s as Stack).count > 0)
  return { romance: readRomance(r.romance), spring: readSpring(r.spring), festival: readFestivalLog(r.festival), porch, lotus: readLotus(r.lotus), daily: readDaily(r.daily), story: readStory(r.story), family: readFamily(r.family), opening: readOpening(r.opening), ledger: readLedger(r.ledger) }
}

/** หยิบของหน้าประตูเข้ากระเป๋าเท่าที่ใส่ได้ ที่เหลือยังวางอยู่ */
export function takePorch(porch: Stack[], inv: Inventory): { porch: Stack[]; inv: Inventory; taken: number } {
  let bag = inv
  let taken = 0
  const left: Stack[] = []
  for (const s of porch) {
    const r = addToBag(bag, s.id, s.count)
    bag = r.inv
    taken += s.count - r.left
    if (r.left) left.push({ id: s.id, count: r.left })
  }
  return { porch: left, inv: bag, taken }
}
