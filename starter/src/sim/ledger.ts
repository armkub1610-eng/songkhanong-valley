// รายรับรายจ่ายของฤดูนี้ — ฟังก์ชันล้วน (ขึ้นฤดูใหม่เริ่มนับใหม่)
import { CALENDAR } from '../data/calendar'
import { nat, obj } from './patch'

export interface Ledger {
  /** ลำดับฤดูนับจากวันแรกของเกม */
  season: number
  income: number
  expense: number
}
export const createLedger = (): Ledger => ({ season: 0, income: 0, expense: 0 })
export function readLedger(raw: unknown): Ledger {
  const r = obj(raw)
  const n = (v: unknown) => (nat(v) ? v : 0)
  return { season: n(r.season), income: n(r.income), expense: n(r.expense) }
}
const seasonOf = (dayIndex: number) => Math.floor(dayIndex / CALENDAR.daysPerSeason)
/** ยอดของฤดูที่วันนี้อยู่ (บันทึกของฤดูก่อน = 0) */
export const ledgerOn = (l: Ledger, dayIndex: number): Ledger => (l.season === seasonOf(dayIndex) ? l : { season: seasonOf(dayIndex), income: 0, expense: 0 })
/** เงินเปลี่ยนไปเท่านี้: บวก = รายรับ ลบ = รายจ่าย */
export function record(l: Ledger, dayIndex: number, change: number): Ledger {
  if (!change) return l
  const now = ledgerOn(l, dayIndex)
  return change > 0 ? { ...now, income: now.income + change } : { ...now, expense: now.expense - change }
}
