// สถานะเกมฝั่งกติกา (serializable ทั้งก้อน = เนื้อของไฟล์เซฟ) — ไม่มี three.js / DOM
import type { GiftLevel } from '../data/gifts'
import { MONEY } from '../data/energy'
import { createRanch, type Ranch } from './animals'
import { createClock, type Clock } from './clock'
import { START_KIT } from '../data/items'
import { createVitals, type Vitals } from './energy'
import { createHome, type Home } from './home'
import { createLife, type Life } from './life'
import { createInventory, type Inventory } from './inventory'
import { createShipping, type Shipping } from './shipping'
import type { PlotState } from './plot'
import type { Profile } from './profile'
import { createGather, type Gather } from './tools'

export interface WaterGate {
  repaired: number
}
export const GATES = 5
export const createGate = (repaired = 0): WaterGate => ({ repaired: Math.min(GATES, Math.max(0, Math.floor(repaired) || 0)) })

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
  /** ประตูน้ำ 5 บานในเนื้อเรื่อง: จำนวนที่ซ่อมแล้ว (ไม่มีผลกับการปลูก) */
  gate: WaterGate
  /** หีบเครื่องมือที่บ้าน (5.2) */
  chest: string[]
  /** ไซโล: จำนวนหญ้าแห้ง */
  hay: number
  /** สัตว์เลี้ยง ตู้ข้างคอก บ่อปลา ข้าวตัง (HARVEST_PLAN 7) */
  ranch: Ranch
  /** บ้าน กองไม้ ครัว ตู้เก็บของ สูตรอาหาร (HARVEST_PLAN 9) */
  home: Home
  /** ระดับเครื่องมือ เหมือง สมุดปลา ของป่า (HARVEST_PLAN 5.3, 9.3–9.5) */
  gather: Gather
  /** ความรัก เทศกาล ภูตบัว จดหมาย เนื้อเรื่อง ครอบครัว (HARVEST_PLAN 10–12) */
  life: Life
  plots: PlotState[]
  player: { zone: string; x: number; z: number }
  /** ของที่ผู้เล่นวางไว้บนพื้นของแต่ละโซน (เซฟเก่าไม่มี) */
  ground?: GroundItem[]
  /** หัวใจคู่จีบ 0–700 (ย้ายจากเซฟเดิม ×7 — ระบบจริงมาในเฟส 9) */
  hearts: Record<string, number>
  /** บทที่แต่ละคนพูดล่าสุด (วัน + บรรทัด) — ใช้กันพูดซ้ำสองวันติดกัน และรู้ว่าเคยคุยแล้ว */
  talk?: Record<string, { day: number; line: string }>
  /** ชื่อผู้เล่น วันเกิด ชื่อสวน ชื่อหมา (เซฟเก่าไม่มี → ถามครั้งเดียวตอนเล่นต่อ) */
  profile?: Profile
  /** วันล่าสุดที่ให้ของขวัญแต่ละคน */
  gifted?: Record<string, number>
  /** ของที่เคยให้แต่ละคน → ระดับความชอบ (สมุดชาวบ้านจดให้) */
  giftLog?: Record<string, Record<string, GiftLevel>>
}

export interface GroundItem {
  zone: string
  id: string
  count: number
  x: number
  z: number
}

export function createNewGame(plots: PlotState[], zone: string, x: number, z: number, weatherSeed: number): GameState {
  return {
    clock: createClock(),
    weatherSeed,
    vitals: createVitals(),
    money: MONEY.start,
    inventory: createInventory(),
    shipping: createShipping(),
    gate: createGate(),
    chest: [...START_KIT.chest],
    hay: 0,
    ranch: createRanch(),
    home: createHome(),
    gather: createGather(),
    life: createLife(),
    plots: plots.map((p) => ({ ...p })),
    player: { zone, x, z },
    hearts: {},
  }
}
