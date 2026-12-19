// กล่องส่งของ (HARVEST_PLAN 5.5): ใส่ของขายได้ → ชิดมาเก็บ 17:00 จ่ายเงินทันที เว้นวันเทศกาล
import { ITEMS } from '../data/items'
import { SHIPPING } from '../data/shops'
import { isFestival } from './clock'
import type { Stack } from './inventory'

export interface Shipping {
  /** ของที่รอเก็บรอบถัดไป */
  box: Stack[]
  /** สมุด "ของที่เคยส่ง": จำนวนสะสมทุกชนิด */
  shipped: Record<string, number>
  /** วันที่เก็บรอบล่าสุด (dayIndex) — กันเก็บซ้ำในวันเดียว */
  lastPickupDay: number
}

export const createShipping = (): Shipping => ({ box: [], shipped: {}, lastPickupDay: -1 })

export const canShip = (id: string) => ITEMS[id]?.sell !== undefined

export function putInBox(s: Shipping, stacks: Stack[]): Shipping {
  const box = s.box.map((b) => ({ ...b }))
  for (const st of stacks) {
    if (!canShip(st.id) || st.count <= 0) continue
    const have = box.find((b) => b.id === st.id)
    if (have) have.count += st.count
    else box.push({ ...st })
  }
  return { ...s, box }
}

export const boxValue = (s: Shipping): number => s.box.reduce((sum, b) => sum + b.count * (ITEMS[b.id]?.sell ?? 0), 0)

export interface Pickup {
  shipping: Shipping
  /** เงินที่ได้รับ (0 = ไม่มีการเก็บ) */
  paid: number
  items: Stack[]
}

/**
 * เรียกเมื่อเวลาเดิน: ถ้าเวลาข้าม 17:00 ของวันนี้ (และยังไม่เก็บ ไม่ใช่วันเทศกาล) ให้เก็บของและจ่ายเงิน
 * ของที่ใส่หลัง 17:00 จะค้างในกล่องไปถึงรอบวันถัดไป
 */
export function pickupIfDue(s: Shipping, dayIndex: number, minuteBefore: number, minuteAfter: number): Pickup {
  const due =
    minuteBefore < SHIPPING.pickupMinute && minuteAfter >= SHIPPING.pickupMinute && s.lastPickupDay !== dayIndex && !isFestival(dayIndex)
  if (!due) return { shipping: s, paid: 0, items: [] }
  const shipped = { ...s.shipped }
  for (const b of s.box) shipped[b.id] = (shipped[b.id] ?? 0) + b.count
  return { shipping: { box: [], shipped, lastPickupDay: dayIndex }, paid: boxValue(s), items: s.box }
}
