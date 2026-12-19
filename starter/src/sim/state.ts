// สถานะเกมฝั่งกติกา (serializable ทั้งก้อน = เนื้อของไฟล์เซฟ) — ไม่มี three.js / DOM
import { MONEY } from '../data/energy'
import { createClock, type Clock } from './clock'
import { createVitals, type Vitals } from './energy'
import { createInventory, type Inventory } from './inventory'
import { createShipping, type Shipping } from './shipping'
import type { PlotState } from './plot'

export interface GameState {
  clock: Clock
  /** seed ของอากาศทั้งเกม (อากาศแต่ละวันคำนวณจาก seed + วันที่) */
  weatherSeed: number
  vitals: Vitals
  money: number
  /** กระเป๋า เครื่องมือ ของในมือ ตะกร้า (5.1) */
  inventory: Inventory
  /** กล่องส่งของและสมุดของที่เคยส่ง (5.5) */
  shipping: Shipping
  plots: PlotState[]
  player: { zone: string; x: number; z: number }
  /** หัวใจคู่จีบ 0–700 (ย้ายจากเซฟเดิม ×7 — ระบบจริงมาในเฟส 9) */
  hearts: Record<string, number>
}

export function createNewGame(plots: PlotState[], zone: string, x: number, z: number, weatherSeed: number): GameState {
  return {
    clock: createClock(),
    weatherSeed,
    vitals: createVitals(),
    money: MONEY.start,
    inventory: createInventory(),
    shipping: createShipping(),
    plots: plots.map((p) => ({ ...p })),
    player: { zone, x, z },
    hearts: {},
  }
}
