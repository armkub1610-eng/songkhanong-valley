// ไฟล์เซฟรุ่น 3 + ย้ายเซฟรุ่น 1–2 ของเกมต้นฉบับ (HARVEST_PLAN 13.4) — ฟังก์ชันล้วน ทดสอบได้
import { MONEY } from '../data/energy'
import { SEED_CROPS } from '../data/farm'
import { TOOLS, type ToolId } from '../data/hud'
import { createVitals } from './energy'
import type { PlotState } from './plot'
import { hashSeed } from './rng'
import type { GameState } from './state'

export const SAVE_VERSION = 3

export interface SaveV3 {
  version: 3
  savedAt: string
  state: GameState
  /** ข้อมูลของเซฟเดิมที่ระบบรุ่นใหม่ยังไม่ได้ใช้ (เนื้อเรื่อง ชาวบ้าน สัตว์ เหมือง ฯลฯ) เก็บไว้ครบเพื่อย้ายในเฟสถัดไป */
  v2?: Record<string, unknown>
}

export class SaveError extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const num = (v: unknown, name: string): number => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new SaveError(`เซฟเสียหาย: ${name} ไม่ใช่ตัวเลข`)
  return v
}

export function toSave(state: GameState, v2?: Record<string, unknown>, savedAt = new Date().toISOString()): SaveV3 {
  return { version: 3, savedAt, state: structuredClone(state), ...(v2 ? { v2 } : {}) }
}

/** ตรวจโครงของเซฟรุ่น 3 ตอนโหลด — ผิดโครงให้โยน SaveError (ห้ามปล่อยให้เกมพังกลางทาง) */
export function validateSave(raw: unknown): SaveV3 {
  if (!isObj(raw) || raw.version !== 3) throw new SaveError('ไม่ใช่เซฟรุ่น 3')
  const s = raw.state
  if (!isObj(s)) throw new SaveError('เซฟเสียหาย: ไม่มีสถานะเกม')
  if (!isObj(s.clock)) throw new SaveError('เซฟเสียหาย: ไม่มีนาฬิกา')
  if (num(s.clock.dayIndex, 'วันที่') < 0 || !Number.isInteger(s.clock.dayIndex)) throw new SaveError('เซฟเสียหาย: วันที่ผิด')
  num(s.clock.minute, 'เวลา')
  num(s.weatherSeed, 'seed อากาศ')
  if (num(s.money, 'เงิน') < 0) throw new SaveError('เซฟเสียหาย: เงินติดลบ')
  if (!isObj(s.vitals)) throw new SaveError('เซฟเสียหาย: ไม่มีพลัง')
  for (const k of ['energy', 'energyMax', 'fatigue']) num(s.vitals[k], k)
  if (!TOOLS.some((t) => t.id === s.tool)) throw new SaveError('เซฟเสียหาย: เครื่องมือไม่รู้จัก')
  if (typeof s.seed !== 'string') throw new SaveError('เซฟเสียหาย: เมล็ด')
  if (!isObj(s.bag) || !isObj(s.hearts)) throw new SaveError('เซฟเสียหาย: กระเป๋า')
  for (const [k, v] of Object.entries(s.bag)) if (num(v, `กระเป๋า ${k}`) < 0) throw new SaveError('เซฟเสียหาย: จำนวนของติดลบ')
  if (!Array.isArray(s.plots)) throw new SaveError('เซฟเสียหาย: ไม่มีแปลง')
  for (const p of s.plots) {
    if (!isObj(p) || typeof p.id !== 'string' || typeof p.tilled !== 'boolean' || typeof p.wet !== 'boolean')
      throw new SaveError('เซฟเสียหาย: แปลงผิดโครง')
    if (p.crop !== null && typeof p.crop !== 'string') throw new SaveError('เซฟเสียหาย: พืชในแปลง')
    num(p.stage, 'ระยะโต')
  }
  if (!isObj(s.player) || typeof s.player.zone !== 'string') throw new SaveError('เซฟเสียหาย: ตำแหน่งผู้เล่น')
  num(s.player.x, 'x')
  num(s.player.z, 'z')
  if (typeof raw.savedAt !== 'string') throw new SaveError('เซฟเสียหาย: เวลาบันทึก')
  return raw as unknown as SaveV3
}

// ---------- ย้ายเซฟรุ่น 1–2 ของเกมต้นฉบับ ----------
/** ระยะโตเต็มของพืชเดิม (นาทีในเกม) — ต้นฉบับ: พริก 60, มะเขือ 90, ตะไคร้ 40 */
const V2_CROP_DURATION = [60, 90, 40]
/** ลำดับคู่จีบในเซฟเดิม (love[0..4]) */
const V2_LOVE = ['maprang', 'natee', 'busaba', 'phakin', 'ploy']
/** ฟิลด์ของเซฟเดิมที่ระบบรุ่น 3 รับไปแล้ว (ที่เหลือเก็บไว้ใน v2) */
const V2_CONSUMED = new Set(['version', 'x', 'z', 'day', 'time', 'energy', 'cash', 'bag', 'plots', 'love'])

export function migrateV2(raw: unknown, savedAt = new Date().toISOString()): SaveV3 {
  if (!isObj(raw) || (raw.version !== 1 && raw.version !== 2)) throw new SaveError('ไม่ใช่เซฟรุ่น 1–2')
  if (!Array.isArray(raw.plots) || raw.plots.length !== 12) throw new SaveError('เซฟเดิมเสียหาย: ต้องมีแปลง 12 ช่อง')
  const old = structuredClone(raw)
  // รุ่น 1 → 2 (ตามเกมต้นฉบับ): ตำแหน่งในโซนอื่นเลื่อนพิกัด
  if (old.version === 1 && old.area) {
    old.x = num(old.x, 'x') - 13
    old.z = num(old.z, 'z') - (6 + 16 * num(old.area, 'area'))
  }
  const day = Math.max(1, Math.floor(num(old.day ?? 1, 'day')))
  const time = num(old.time ?? 420, 'time')
  const energy = Math.min(100, Math.max(0, num(old.energy ?? 100, 'energy')))
  const bagOld = Array.isArray(old.bag) ? old.bag : []
  const bag: Record<string, number> = {}
  SEED_CROPS.forEach((crop, i) => {
    const n = Math.max(0, Math.floor(Number(bagOld[i]) || 0))
    if (n > 0) bag[crop] = n
  })
  // แปลง 12 ช่องเดิม → ช่องตำแหน่งเดียวกัน (p1..p12)
  const plots = (old.plots as unknown[]).map((p, i): PlotState => {
    const o = isObj(p) ? p : {}
    const cropIndex = typeof o.crop === 'number' ? o.crop : -1
    const crop = cropIndex >= 0 && cropIndex < SEED_CROPS.length ? SEED_CROPS[cropIndex] : null
    const growth = Number(o.growth) || 0
    const stage = crop ? Math.min(3, Math.floor((growth * 3) / V2_CROP_DURATION[cropIndex])) : 0
    return { id: `p${i + 1}`, tilled: !!o.tilled || !!crop, wet: !!o.wet, crop, stage }
  })
  const love = Array.isArray(old.love) ? old.love : []
  const hearts: Record<string, number> = {}
  V2_LOVE.forEach((id, i) => {
    const v = Math.min(100, Math.max(0, Number(love[i]) || 0))
    if (v > 0) hearts[id] = v * 7 // หัวใจ 0–100 → 0–700
  })
  const vitals = createVitals()
  const state: GameState = {
    clock: { dayIndex: day - 1, minute: time < 360 ? 360 : Math.min(time, 1440) },
    weatherSeed: hashSeed('migrated', String(old.name ?? ''), day),
    vitals: { ...vitals, energy },
    money: Math.max(0, Math.floor(num(old.cash ?? 0, 'cash'))) + MONEY.migrationBonus,
    tool: 'can' satisfies ToolId,
    seed: SEED_CROPS[0],
    bag,
    plots,
    player: { zone: 'z01-farm', x: num(old.x ?? 0, 'x'), z: num(old.z ?? 6, 'z') },
    hearts,
  }
  const rest: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(old)) if (!V2_CONSUMED.has(k)) rest[k] = v
  return { version: 3, savedAt, state, v2: rest }
}

/** โหลดเซฟรุ่นใดก็ได้: รุ่น 3 ตรวจโครง, รุ่น 1–2 ย้ายให้ — คืน migrated=true เมื่อเพิ่งย้าย (ผู้เรียกต้องสำรองของเดิมก่อนเขียนทับ) */
export function loadAnySave(raw: unknown): { save: SaveV3; migrated: boolean } {
  const data = typeof raw === 'string' ? (JSON.parse(raw) as unknown) : raw
  if (isObj(data) && data.version === 3) return { save: validateSave(data), migrated: false }
  return { save: validateSave(migrateV2(data)), migrated: true }
}
