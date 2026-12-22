// ไฟล์เซฟรุ่น 3 + ย้ายเซฟรุ่น 1–2 ของเกมต้นฉบับ (HARVEST_PLAN 13.4) — ฟังก์ชันล้วน ทดสอบได้
import { GIFT_REACTION, type GiftLevel } from '../data/gifts'
import { MONEY } from '../data/energy'
import { SEED_CROPS } from '../data/farm'
import { BAG_SIZES, START_KIT } from '../data/items'
import { createRanch, readRanch } from './animals'
import { createVitals } from './energy'
import { createHome, readHome } from './home'
import { createLife, readLife } from './life'
import { createGather, readGather } from './tools'
import { addToBag, createInventory, type Inventory } from './inventory'
import type { PlotState } from './plot'
import { hashSeed } from './rng'
import { createShipping, putInBox } from './shipping'
import { createGate, type GameState } from './state'
import { storyFromV2 } from './story'

import { readProfile } from './profile'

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

/** ตารางนับ: ทิ้งเฉพาะรายการที่ไม่ใช่ตัวเลข */
const counts = (o: Record<string, unknown>): Record<string, number> => Object.fromEntries(Object.entries(o).filter((e): e is [string, number] => typeof e[1] === 'number' && Number.isFinite(e[1])))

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
  upgradeEarlyV3(s)
  // ฟิลด์ที่เพิ่มในเฟส 4: เซฟก่อนหน้าได้ค่าเริ่มต้น
  s.gate = createGate(isObj(s.gate) ? Number(s.gate.repaired) : 0) // open/flushed ของระบบน้ำเค็มเดิมทิ้งไป (ตัดออก 21 ธ.ค. 2026)
  if (!Array.isArray(s.chest)) s.chest = [...START_KIT.chest]
  if (typeof s.hay !== 'number') s.hay = 0
  s.ranch = readRanch(s.ranch) // เพิ่มในเฟส 6: เซฟก่อนหน้าได้คอกว่าง
  s.home = readHome(s.home) // เพิ่มในเฟส 7
  s.gather = readGather(s.gather) // เพิ่มในเฟส 8
  s.life = readLife(s.life) // เพิ่มในเฟส 9–12 และบ่อน้ำอุ่น
  s.profile = readProfile(s.profile)
  if (s.profile === undefined) delete s.profile
  if (s.hearts === undefined) s.hearts = {} // เซฟรุ่น 3 ช่วงแรกยังไม่มีตารางหัวใจ
  if (!isObj(s.hearts)) throw new SaveError('เซฟเสียหาย: หัวใจ')
  s.hearts = counts(s.hearts)
  // บทสนทนาล่าสุด (เพิ่มในเฟส 5): เซฟรุ่นก่อนไม่มี → เริ่มว่าง; รายการที่รูปร่างผิดถูกทิ้ง
  const talk: Record<string, { day: number; line: string }> = {}
  if (isObj(s.talk))
    for (const [id, t] of Object.entries(s.talk))
      if (isObj(t) && typeof t.day === 'number' && typeof t.line === 'string') talk[id] = { day: t.day, line: t.line }
  s.talk = talk
  const gifted: Record<string, number> = {}
  if (isObj(s.gifted)) for (const [id, d] of Object.entries(s.gifted)) if (typeof d === 'number') gifted[id] = d
  s.gifted = gifted
  const giftLog: Record<string, Record<string, GiftLevel>> = {}
  if (isObj(s.giftLog))
    for (const [id, log] of Object.entries(s.giftLog))
      if (isObj(log)) giftLog[id] = Object.fromEntries(Object.entries(log).filter((e): e is [string, GiftLevel] => typeof e[1] === 'string' && e[1] in GIFT_REACTION))
  s.giftLog = giftLog
  const inv = s.inventory
  if (!isObj(inv) || !(String(inv.size) in BAG_SIZES)) throw new SaveError('เซฟเสียหาย: กระเป๋า')
  if (!Array.isArray(inv.tools) || !Array.isArray(inv.items) || !Array.isArray(inv.basket)) throw new SaveError('เซฟเสียหาย: ช่องกระเป๋า')
  const stack = (v: unknown, where: string) => {
    if (v === null) return
    if (!isObj(v) || typeof v.id !== 'string' || num(v.count, where) <= 0) throw new SaveError(`เซฟเสียหาย: ${where}`)
  }
  stack(inv.handItem ?? null, 'ของในมือ')
  inv.items.forEach((v) => stack(v, 'ของในกระเป๋า'))
  inv.basket = inv.basket.filter((v) => v !== null)
  ;(inv.basket as unknown[]).forEach((v) => stack(v, 'ของในตะกร้า'))
  for (const t of [inv.handTool, ...inv.tools]) if (t !== null && typeof t !== 'string') throw new SaveError('เซฟเสียหาย: เครื่องมือ')
  // ไม้เคยเป็นของในกระเป๋า (ก่อนเฟส 7) → ย้ายไปกองไม้ข้างบ้าน
  const isWood = (v: unknown): v is { count: number } => isObj(v) && v.id === 'wood'
  const home = s.home as { wood: number }
  for (const v of [inv.handItem, ...inv.items, ...(inv.basket as unknown[])]) if (isWood(v)) home.wood += v.count
  if (isWood(inv.handItem)) inv.handItem = null
  inv.items = inv.items.map((v) => (isWood(v) ? null : v))
  inv.basket = (inv.basket as unknown[]).filter((v) => !isWood(v))
  const ship = s.shipping
  if (!isObj(ship) || !Array.isArray(ship.box) || !isObj(ship.shipped)) throw new SaveError('เซฟเสียหาย: กล่องส่งของ')
  ship.box = ship.box.filter((v) => v !== null)
  ;(ship.box as unknown[]).forEach((v) => stack(v, 'ของในกล่องส่งของ'))
  ship.shipped = counts(ship.shipped)
  if (!Array.isArray(s.plots)) throw new SaveError('เซฟเสียหาย: ไม่มีแปลง')
  for (const p of s.plots) {
    if (!isObj(p) || typeof p.id !== 'string' || typeof p.tilled !== 'boolean' || typeof p.wet !== 'boolean')
      throw new SaveError('เซฟเสียหาย: แปลงผิดโครง')
    if (p.crop !== null && typeof p.crop !== 'string') throw new SaveError('เซฟเสียหาย: พืชในแปลง')
    num(p.stage, 'ระยะโต')
    if (p.growth !== undefined && !(typeof p.growth === 'number' && Number.isFinite(p.growth))) delete p.growth // ประมาณจากระยะแทน
    delete p.wetSalt // ค่าความเค็มในเซฟเก่า ไม่ใช้แล้ว
    delete p.saltDays
  }
  if (!isObj(s.player) || typeof s.player.zone !== 'string') throw new SaveError('เซฟเสียหาย: ตำแหน่งผู้เล่น')
  num(s.player.x, 'x')
  num(s.player.z, 'z')
  // ของบนพื้น: ทิ้งเฉพาะรายการที่อ่านไม่ได้
  if (s.ground !== undefined)
    s.ground = (Array.isArray(s.ground) ? s.ground : []).filter((g) => isObj(g) && typeof g.zone === 'string' && typeof g.id === 'string' && [g.count, g.x, g.z].every((v) => typeof v === 'number' && Number.isFinite(v)) && (g.count as number) > 0)
  if (typeof raw.savedAt !== 'string') throw new SaveError('เซฟเสียหาย: เวลาบันทึก')
  return raw as unknown as SaveV3
}

/** ผลผลิตแบบนับจำนวน → ช่องกระเป๋า; ที่ล้นช่องใส่กล่องส่งของให้ (ไม่มีของหาย) */
function stashCounts(counts: Record<string, number>): { inventory: Inventory; overflow: { id: string; count: number }[] } {
  let inventory: Inventory = { ...createInventory(), handItem: null }
  const overflow: { id: string; count: number }[] = []
  for (const [id, n] of Object.entries(counts)) {
    if (!(n > 0)) continue
    const r = addToBag(inventory, id, n)
    inventory = r.inv
    if (r.left > 0) overflow.push({ id, count: r.left })
  }
  return { inventory, overflow }
}

/** เซฟรุ่น 3 ช่วงเฟส 2 (ยังเป็น tool/seed/bag แบบนับจำนวน) → โครงกระเป๋าของเฟส 3 */
function upgradeEarlyV3(s: Record<string, unknown>): void {
  if (isObj(s.inventory)) return
  const { inventory, overflow } = stashCounts(isObj(s.bag) ? (s.bag as Record<string, number>) : {})
  s.inventory = inventory
  s.shipping = putInBox(createShipping(), overflow)
  delete s.bag
  delete s.tool
  delete s.seed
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
  const counts: Record<string, number> = {}
  SEED_CROPS.forEach((crop, i) => {
    const n = Math.max(0, Math.floor(Number(bagOld[i]) || 0))
    if (n > 0) counts[crop] = n
  })
  // กระเป๋านับจำนวนของเดิม → ช่องกระเป๋า (เครื่องมือ 3 ชิ้นเดิมติดมาด้วย)
  const { inventory, overflow } = stashCounts(counts)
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
    inventory,
    shipping: putInBox(createShipping(), overflow),
    // ประตูน้ำ: extra ของเซฟเดิม = จำนวนประตูที่ซ่อม
    gate: createGate(Number(old.extra)),
    chest: [...START_KIT.chest],
    hay: 0,
    ranch: createRanch(),
    home: createHome(),
    gather: createGather(),
    life: { ...createLife(), story: storyFromV2(old.legacy) },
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
