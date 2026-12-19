// สถานะเกมฝั่งกติกา (serializable ทั้งก้อน = เนื้อของไฟล์เซฟ) — ไม่มี three.js / DOM
import { MONEY } from '../data/energy'
import { SEED_CROPS } from '../data/farm'
import type { ToolId } from '../data/hud'
import { createClock, type Clock } from './clock'
import { createVitals, type Vitals } from './energy'
import type { PlotState } from './plot'

export interface GameState {
  clock: Clock
  /** seed ของอากาศทั้งเกม (อากาศแต่ละวันคำนวณจาก seed + วันที่) */
  weatherSeed: number
  vitals: Vitals
  money: number
  tool: ToolId
  seed: string
  /** ผลผลิตในกระเป๋า (นับจำนวน — ช่องกระเป๋าจริงมาในเฟส 3) */
  bag: Record<string, number>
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
    tool: 'can',
    seed: SEED_CROPS[0],
    bag: {},
    plots: plots.map((p) => ({ ...p })),
    player: { zone, x, z },
    hearts: {},
  }
}
