// ศาลาบัว ภูตบัวช่วยงาน เต่าเฒ่า และเมล็ดคูนทอง (HARVEST_PLAN 12.1–12.2) — ฟังก์ชันล้วน
import { CROP } from '../data/crops'
import { ENERGY } from '../data/energy'
import { ITEMS, baseItem } from '../data/items'
import { GOLDEN_SEEDS, OFFERING, SEED_COST, SEED_LUCK, SPIRITS, SPIRIT_RULES, type GoldenSeed, type SpiritTask } from '../data/lotus'
import { feedHouse, isAway, petAnimal } from './animals'
import { dateOf } from './clock'
import { harvestPlot, isRipe } from './crops'
import { consumeHand, type Stack } from './inventory'
import { nat, obj, strings, withLife } from './patch'
import { createRng, hashSeed } from './rng'
import { putInBox } from './shipping'
import type { GameState } from './state'

export interface SpiritState {
  points: number
  /** วันล่าสุดที่ให้ของ */
  gifted: number
  /** จำนวนครั้งที่จ้างในแต่ละงาน = ฝีมือ */
  skill: Record<SpiritTask, number>
  /** งานที่กำลังทำ: ช่วยทุกเช้าจนถึงวันนี้ (รวม) */
  job: { task: SpiritTask; until: number } | null
}
export interface Lotus {
  spirits: Record<string, SpiritState>
  /** turtle = ถวายผักบุ้งติดกันกี่วัน */
  offered: { day: number; total: number; turtle: number }
  /** เต่าเฒ่าโผล่มาแล้ว */
  turtleSeen: boolean
  seeds: GoldenSeed[]
}
const TASKS: SpiritTask[] = ['water', 'harvest', 'animals']
const createSpirit = (): SpiritState => ({ points: 0, gifted: -1, skill: { water: 0, harvest: 0, animals: 0 }, job: null })
export const createLotus = (): Lotus => ({ spirits: Object.fromEntries(SPIRITS.map((s) => [s.id, createSpirit()])), offered: { day: -1, total: 0, turtle: 0 }, turtleSeen: false, seeds: [] })
export function readLotus(raw: unknown): Lotus {
  const out = createLotus()
  const r = obj(raw)
  for (const { id } of SPIRITS) {
    const s = obj(obj(r.spirits)[id])
    const t = out.spirits[id]
    if (nat(s.points)) t.points = Math.min(SPIRIT_RULES.max, s.points)
    if (nat(s.gifted)) t.gifted = s.gifted
    for (const k of TASKS) {
      const n = obj(s.skill)[k]
      if (nat(n)) t.skill[k] = Math.min(SPIRIT_RULES.skillMax, n)
    }
    const j = obj(s.job)
    if (TASKS.includes(j.task as SpiritTask) && nat(j.until)) t.job = { task: j.task as SpiritTask, until: j.until }
  }
  const o = obj(r.offered)
  if (nat(o.day)) out.offered = { day: o.day, total: nat(o.total) ? o.total : 0, turtle: nat(o.turtle) ? o.turtle : 0 }
  out.turtleSeen = r.turtleSeen === true
  const seeds = strings(r.seeds)
  out.seeds = seeds.filter((x): x is GoldenSeed => GOLDEN_SEEDS.some((g) => g.id === x))
  return out
}

const setLotus = (s: GameState, patch: Partial<Lotus>): GameState => withLife(s, { lotus: { ...s.life.lotus, ...patch } })

// ---------- เมล็ดคูนทอง ----------
/** ได้เมล็ด: ปลูกใต้ต้นคูนใหญ่ทันที พลังสูงสุด +10 (ไม่เกิน 200) — เมล็ดเดิมซ้ำไม่ได้ (คืน null) */
export function giveSeed(s: GameState, id: GoldenSeed): GameState | null {
  if (s.life.lotus.seeds.includes(id)) return null
  const energyMax = Math.min(ENERGY.hardMax, s.vitals.energyMax + ENERGY.perGoldenSeed)
  const g = setLotus(s, { seeds: [...s.life.lotus.seeds, id] })
  return { ...g, vitals: { ...s.vitals, energyMax, energy: Math.min(energyMax, s.vitals.energy + ENERGY.perGoldenSeed) } }
}
/** ระดับการออกดอกของต้นคูนใหญ่ 0–1 */
export const treeBloom = (l: Lotus): number => l.seeds.length / GOLDEN_SEEDS.length
/** ไถ / ขุดแร่ / ตกปลา แล้วลุ้นเมล็ด: at = สิ่งที่ทำ (id ช่อง หิน หรือเวลา) ผลเดิมเสมอเมื่อทำอย่างเดิม */
export function seedLuck(s: GameState, where: 'farm' | 'yard' | 'tide' | 'mouth', at: string | number, floor = 0): GameState | null {
  if ((where === 'yard' || where === 'tide') && floor < SEED_LUCK.mineFrom) return null
  return createRng(hashSeed('golden', s.weatherSeed, s.clock.dayIndex, where, at)).next() < SEED_LUCK[where] ? giveSeed(s, where) : null
}
/** หลังปากเหมืองน้ำลด: เข้าถึงได้เฉพาะฤดูหนาว */
export const searchCaveMouth = (s: GameState): GameState | null => (dateOf(s.clock.dayIndex).season === 'winter' ? giveSeed(s, 'cavemouth') : null)
export function tradeCoins(s: GameState): GameState | null {
  const f = s.life.festival
  const g = f.coins >= SEED_COST.coins ? giveSeed(s, 'coins') : null
  return g && withLife(g, { festival: { ...f, coins: f.coins - SEED_COST.coins } })
}
export const flowerCount = (s: GameState): number => s.plots.filter((p) => p.crop && !p.withered && CROP[p.crop]?.kind === 'flower').length

// ---------- ศาลาบัว ----------
export interface Offered {
  state: GameState
  effect: 'energy' | 'fatigue' | 'spirits'
  /** ได้เมล็ดคูนทองจากการถวายครั้งนี้ */
  seed: boolean
  /** เต่าเฒ่าโผล่ขึ้นมา */
  turtle: boolean
}
/** ถวายของในมือวันละครั้ง — null = วันนี้ถวายแล้ว หรือของถวายไม่ได้ */
export function offer(s: GameState): Offered | null {
  const hand = s.inventory.handItem
  const l = s.life.lotus
  const day = s.clock.dayIndex
  const kind = hand ? ITEMS[hand.id]?.kind : undefined
  if (!hand || l.offered.day === day || !kind || !['crop', 'flower', 'product', 'food', 'forage', 'fish'].includes(kind) || hand.id === 'food:burnt') return null
  const turtleDays = hand.id === OFFERING.turtleItem ? (l.offered.day === day - 1 ? l.offered.turtle : 0) + 1 : 0
  let g = setLotus({ ...s, inventory: consumeHand(s.inventory) }, { offered: { day, total: l.offered.total + 1, turtle: turtleDays } })
  const effect = kind === 'flower' ? 'spirits' : kind === 'crop' || kind === 'forage' ? 'fatigue' : 'energy'
  if (effect === 'energy') g = { ...g, vitals: { ...g.vitals, energy: Math.min(g.vitals.energyMax, g.vitals.energy + OFFERING.energy) } }
  if (effect === 'fatigue') g = { ...g, vitals: { ...g.vitals, fatigue: Math.max(0, g.vitals.fatigue - OFFERING.fatigue) } }
  if (effect === 'spirits') g = setLotus(g, { spirits: Object.fromEntries(Object.entries(g.life.lotus.spirits).map(([id, x]) => [id, { ...x, points: Math.min(SPIRIT_RULES.max, x.points + OFFERING.spirits) }])) })
  const seeded = g.life.lotus.offered.total >= OFFERING.seedAt ? giveSeed(g, 'offering') : null
  const turtle = turtleDays >= OFFERING.turtleDays && !g.life.lotus.turtleSeen
  if (seeded) g = seeded
  if (turtle) g = giveSeed(setLotus(g, { turtleSeen: true }), 'indigo') ?? g
  return { state: g, effect, seed: !!seeded, turtle }
}

// ---------- ภูตบัว ----------
/** ให้ของในมือวันละชิ้นต่อตน — null = วันนี้ให้แล้ว หรือของให้ไม่ได้ */
export function giftSpirit(s: GameState, id: string): { state: GameState; delta: number } | null {
  const def = SPIRITS.find((x) => x.id === id)
  const me = s.life.lotus.spirits[id]
  const hand = s.inventory.handItem
  if (!def || !me || !hand || me.gifted === s.clock.dayIndex) return null
  const kind = ITEMS[hand.id]?.kind
  if (!kind || kind === 'basket' || kind === 'seed' || kind === 'wine') return null
  const bad = hand.id === 'food:burnt' || hand.id === 'scrap'
  const base = def.loved.includes(baseItem(hand.id))
    ? SPIRIT_RULES.loved
    : bad
      ? SPIRIT_RULES.hated
      : ['crop', 'flower', 'product', 'food', 'forage'].includes(kind)
        ? SPIRIT_RULES.liked
        : SPIRIT_RULES.other
  const d = dateOf(s.clock.dayIndex)
  const delta = base * (base > 0 && d.season === def.birthday.season && d.day === def.birthday.day ? SPIRIT_RULES.birthday : 1)
  const next = { ...me, gifted: s.clock.dayIndex, points: Math.min(SPIRIT_RULES.max, Math.max(0, me.points + delta)) }
  return { delta, state: setLotus({ ...s, inventory: consumeHand(s.inventory) }, { spirits: { ...s.life.lotus.spirits, [id]: next } }) }
}
export const working = (l: Lotus): string[] => SPIRITS.map((x) => x.id).filter((id) => l.spirits[id].job)

export type HireError = 'shy' | 'busy' | 'full' | 'days'
export const HIRE_ERROR_TEXT: Record<HireError, string> = { shy: 'ยังไม่สนิทพอ ให้ของขวัญก่อน', busy: 'กำลังช่วยงานอยู่แล้ว', full: 'ช่วยพร้อมกันได้ 3 ตน', days: 'ช่วยได้ครั้งละ 1, 3 หรือ 7 วัน' }
/** ชวนมาช่วยงาน: เริ่มเช้าพรุ่งนี้ ฝีมือของงานนั้น +1 */
export function hire(s: GameState, id: string, task: SpiritTask, days: number): { ok: true; state: GameState } | { ok: false; error: HireError } {
  const l = s.life.lotus
  const me = l.spirits[id]
  if (!me || me.points < SPIRIT_RULES.hireAt) return { ok: false, error: 'shy' }
  if (!(SPIRIT_RULES.days as readonly number[]).includes(days)) return { ok: false, error: 'days' }
  if (me.job) return { ok: false, error: 'busy' }
  if (working(l).length >= SPIRIT_RULES.atOnce) return { ok: false, error: 'full' }
  const next: SpiritState = { ...me, job: { task, until: s.clock.dayIndex + days }, skill: { ...me.skill, [task]: Math.min(SPIRIT_RULES.skillMax, me.skill[task] + 1) } }
  return { ok: true, state: setLotus(s, { spirits: { ...l.spirits, [id]: next } }) }
}
/** ทำได้กี่ช่อง/กี่ตัวต่อวัน */
export function workload(id: string, me: SpiritState, task: SpiritTask): number {
  const n = task === 'animals' ? SPIRIT_RULES.animals + me.skill.animals * SPIRIT_RULES.animalsPerSkill : SPIRIT_RULES.cells + me.skill[task] * SPIRIT_RULES.cellsPerSkill
  return Math.round(n * (SPIRITS.find((x) => x.id === id)?.good === task ? 1.5 : 1))
}

export interface SpiritNight {
  watered: number
  picked: number
  tended: number
  /** ภูตที่ครบกำหนดแล้วกลับศาลา */
  left: string[]
  /** นวลมาเก็บดอกไม้แล้วให้เมล็ดคูนทอง */
  flowers: boolean
}

/** เติมอาหารจากของที่มีและลูบตัว ไม่เกิน limit ตัว */
export function tendAnimals(s: GameState, limit: number): { state: GameState; tended: number } {
  let g = s
  for (const house of ['coop', 'barn', 'stable'] as const) {
    const stock = house === 'coop' ? g.ranch.supplies.chickenfeed : g.hay
    const r = feedHouse(g.ranch, house, Math.min(stock, limit))
    g = house === 'coop' ? { ...g, ranch: { ...r.ranch, supplies: { ...r.ranch.supplies, chickenfeed: stock - r.used } } } : { ...g, hay: stock - r.used, ranch: r.ranch }
  }
  let tended = 0
  for (const a of g.ranch.animals)
    if (tended < limit && !a.petted && !isAway(a)) {
      g = { ...g, ranch: petAnimal(g.ranch, a.id) }
      tended++
    }
  return { state: g, tended }
}
/** รดน้ำช่องที่มีพืชและยังแห้ง ไม่เกิน limit ช่อง */
export function waterCrops(s: GameState, limit: number): { state: GameState; watered: number } {
  let watered = 0
  const plots = s.plots.map((p) => {
    if (watered >= limit || !p.crop || p.wet || p.withered || (isRipe(p) && !CROP[p.crop]?.regrowDays)) return p
    watered++
    return { ...p, wet: true }
  })
  return { state: { ...s, plots }, watered }
}
/** เก็บพืชที่ขายได้ใส่กล่องส่งของ (ดอกไม้และหญ้าปล่อยไว้ให้ผู้เล่น) */
export function pickCrops(s: GameState, limit: number): { state: GameState; picked: number } {
  const box: Stack[] = []
  const plots = s.plots.map((p) => {
    if (box.length >= limit || !isRipe(p) || CROP[p.crop!]?.kind !== 'crop') return p
    const h = harvestPlot(p)
    box.push({ id: h.item!, count: 1 })
    return { ...h.plot, wet: p.wet }
  })
  return { state: { ...s, plots, shipping: putInBox(s.shipping, box) }, picked: box.length }
}

/** เช้าวันใหม่: ภูตที่จ้างไว้ลงมือ (s.clock เป็นวันใหม่แล้ว) */
export function lotusMorning(s: GameState): { state: GameState; night: SpiritNight } {
  const night: SpiritNight = { watered: 0, picked: 0, tended: 0, left: [], flowers: false }
  let g = s
  const day = s.clock.dayIndex
  const spirits = { ...s.life.lotus.spirits }
  for (const id of working(s.life.lotus)) {
    const me = spirits[id]
    const { task, until } = me.job!
    if (day <= until) {
      const n = workload(id, me, task)
      if (task === 'animals') {
        const r = tendAnimals(g, n)
        g = r.state
        night.tended += r.tended
      } else if (task === 'water') {
        const r = waterCrops(g, n)
        g = r.state
        night.watered += r.watered
      } else {
        const r = pickCrops(g, n)
        g = r.state
        night.picked += r.picked
      }
    }
    if (day >= until) {
      spirits[id] = { ...me, job: null }
      night.left.push(id)
    }
  }
  g = setLotus(g, { spirits })
  // ปลูกดอกไม้ครบ 80 ต้น: นวลแวะมาเก็บสีย้อมผ้า (ดอกไม้ยังอยู่ครบ)
  const seeded = flowerCount(g) >= SEED_COST.flowers ? giveSeed(g, 'flowers') : null
  if (seeded) {
    g = seeded
    night.flowers = true
  }
  return { state: g, night }
}
