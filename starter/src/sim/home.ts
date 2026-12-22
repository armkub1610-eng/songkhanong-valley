// บ้านผู้เล่น: กองไม้ ต่อเติม ครัว ตู้เก็บของ สูตรอาหาร (HARVEST_PLAN 9.1–9.2) — ฟังก์ชันล้วน
import { ALL_BUILDS, BUILDS, BUILD_DAYS, BURNT, COOKWARE, DELIVERY_DAYS, FIRST_RECIPES, MAX_INGREDIENTS, RECIPE, RECIPES, type BuildDef, type BuildId, type Cookware, type Recipe } from '../data/home'
import { ITEMS, baseItem } from '../data/items'
import type { Ranch } from './animals'
import type { Inventory, Stack } from './inventory'
import { readWine, type Wine } from './wine'

export interface Home {
  /** กองไม้ข้างบ้าน */
  wood: number
  built: BuildId[]
  /** งานที่ช่างโต้งกำลังทำ: เสร็จเช้าวันที่ done (dayIndex) */
  job: { id: BuildId; done: number } | null
  cookware: Cookware[]
  /** ของที่สั่งไว้: มาถึงเช้าวันที่ day */
  orders: { id: Cookware; day: number }[]
  /** ตู้เย็น + ตู้เก็บของ */
  storage: Stack[]
  recipes: string[]
  /** จำนวนครั้งที่ทำอาหารแต่ละอย่าง */
  cooked: Record<string, number>
  /** สัปดาห์ล่าสุดที่อ่านตำราห้องสมุด */
  readWeek: number
  /** เรือนกระจกพังเพราะพายุ (พืชในเรือนไม่โตจนกว่าจะซ่อม) — เซฟเก่าไม่มี = ไม่พัง */
  greenhouseBroken?: boolean
  /** ถังและชั้นของห้องบ่มไวน์ (ไม่มี = ยังไม่เคยหมัก) */
  wine?: Wine
}

export const createHome = (): Home => ({ wood: 0, built: [], job: null, cookware: [], orders: [], storage: [], recipes: [...FIRST_RECIPES], cooked: {}, readWeek: -1 })

/** อ่านบ้านจากไฟล์เซฟ: เซฟก่อนเฟส 7 ได้บ้านเริ่มต้น ค่าที่รูปร่างผิดถูกทิ้ง */
export function readHome(raw: unknown): Home {
  const h = createHome()
  if (typeof raw !== 'object' || raw === null) return h
  const r = raw as Record<string, unknown>
  const list = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x) => typeof x === 'object' && x !== null) : [])
  const nat = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0
  const strings = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : [])
  const isBuild = (v: unknown): v is BuildId => ALL_BUILDS.some((b) => b.id === v)
  const isCookware = (v: unknown): v is Cookware => typeof v === 'string' && Object.hasOwn(COOKWARE, v)
  const job = list([r.job])[0]
  return {
    wood: nat(r.wood) ? r.wood : 0,
    built: strings(r.built).filter(isBuild),
    job: job && isBuild(job.id) && nat(job.done) ? { id: job.id, done: job.done } : null,
    cookware: strings(r.cookware).filter(isCookware),
    orders: list(r.orders).flatMap((o) => (isCookware(o.id) && nat(o.day) ? [{ id: o.id, day: o.day }] : [])),
    storage: list(r.storage).flatMap((s) => (typeof s.id === 'string' && nat(s.count) && s.count > 0 ? [{ id: s.id, count: s.count }] : [])),
    recipes: [...new Set([...FIRST_RECIPES, ...strings(r.recipes).filter((id) => Object.hasOwn(RECIPE, id))])],
    cooked: Object.fromEntries(Object.entries((r.cooked ?? {}) as object).filter(([, n]) => nat(n))) as Record<string, number>,
    readWeek: typeof r.readWeek === 'number' ? r.readWeek : -1,
    ...(r.greenhouseBroken === true ? { greenhouseBroken: true } : {}),
    ...(r.wine ? { wine: readWine(r.wine) } : {}),
  }
}

// ---------- ต่อเติม ----------
export const hasKitchen = (h: Home): boolean => h.built.includes('house1')
export const hasGreenhouse = (h: Home): boolean => h.built.includes('greenhouse')
export const houseLevel = (h: Home): 1 | 2 | 3 => (h.built.includes('house2') ? 3 : hasKitchen(h) ? 2 : 1)
/** งานถัดไปตามลำดับ (null = ครบแล้ว) */
export const nextBuild = (h: Home): BuildDef | null => BUILDS.find((b) => !h.built.includes(b.id) && h.job?.id !== b.id) ?? null

export type BuildError = 'busy' | 'money' | 'wood' | 'done'
export const BUILD_ERROR_TEXT: Record<BuildError, string> = { busy: 'ช่างกัสกำลังทำงานเดิมอยู่', money: 'เงินไม่พอ', wood: 'ไม้ไม่พอ ฟันกิ่งไม้ ตอไม้ หรือซื้อที่นี่', done: 'ต่อเติมครบแล้ว' }
/** extra = งานเสริมที่ไม่อยู่ในลำดับ (ห้องบ่มไวน์) */
export function startBuild(h: Home, money: number, today: number, extra?: BuildDef): { ok: true; home: Home; money: number } | { ok: false; error: BuildError } {
  if (h.job) return { ok: false, error: 'busy' }
  const b = extra ? (h.built.includes(extra.id) ? null : extra) : nextBuild(h)
  if (!b) return { ok: false, error: 'done' }
  if (money < b.money) return { ok: false, error: 'money' }
  if (h.wood < b.wood) return { ok: false, error: 'wood' }
  return { ok: true, money: money - b.money, home: { ...h, wood: h.wood - b.wood, job: { id: b.id, done: today + BUILD_DAYS } } }
}

export interface HomeNight {
  finished: BuildId | null
  delivered: Cookware[]
}
/** เช้าวันใหม่: งานต่อเติมที่ครบกำหนดเสร็จ ของที่สั่งมาถึง */
export function homeOvernight(h: Home, ranch: Ranch, tomorrow: number): { home: Home; ranch: Ranch; night: HomeNight } {
  let home = h
  let next = ranch
  const night: HomeNight = { finished: null, delivered: [] }
  if (h.job && tomorrow >= h.job.done) {
    const id = h.job.id
    night.finished = id
    home = { ...home, job: null, built: [...home.built, id] }
    if (id === 'coop' || id === 'barn') next = { ...ranch, level: { ...ranch.level, [id]: 2 } }
  }
  const here = home.orders.filter((o) => tomorrow >= o.day)
  if (here.length) {
    night.delivered = here.map((o) => o.id)
    home = { ...home, orders: home.orders.filter((o) => tomorrow < o.day), cookware: [...new Set([...home.cookware, ...night.delivered])] }
  }
  return { home, ranch: next, night }
}
export const orderCookware = (h: Home, id: Cookware, today: number): Home => ({ ...h, orders: [...h.orders, { id, day: today + DELIVERY_DAYS }] })
export const canOrder = (h: Home, id: Cookware): boolean => hasKitchen(h) && !h.cookware.includes(id) && !h.orders.some((o) => o.id === id)

// ---------- ตู้เก็บของ ----------
export function store(h: Home, stack: Stack): Home {
  const have = h.storage.some((s) => s.id === stack.id)
  return { ...h, storage: have ? h.storage.map((s) => (s.id === stack.id ? { ...s, count: s.count + stack.count } : s)) : [...h.storage, { id: stack.id, count: stack.count }] }
}
export const unstore = (h: Home, id: string, count: number): Home => ({ ...h, storage: h.storage.flatMap((s) => (s.id !== id ? [s] : s.count > count ? [{ ...s, count: s.count - count }] : [])) })

// ---------- ทำอาหาร ----------
/** ของชิ้นนี้ใช้เป็นวัตถุดิบชนิดไหน (null = ใช้ทำอาหารไม่ได้) */
export function ingredientOf(id: string): string | null {
  const kind = ITEMS[id]?.kind
  if (kind === 'fish') return 'fish'
  return kind === 'crop' || kind === 'flower' || kind === 'product' || kind === 'pantry' || kind === 'forage' ? baseItem(id) : null
}
const stacksOf = (h: Home, inv: Inventory): Stack[] => [...h.storage, ...inv.items.filter((s): s is Stack => !!s), ...(inv.handItem ? [inv.handItem] : [])]
/** วัตถุดิบที่มีในตู้ กระเป๋า และมือ (ชนิด → จำนวน) */
export function pantry(h: Home, inv: Inventory): Record<string, number> {
  const out: Record<string, number> = {}
  for (const s of stacksOf(h, inv)) {
    const k = ingredientOf(s.id)
    if (k) out[k] = (out[k] ?? 0) + s.count
  }
  return out
}
/** หยิบวัตถุดิบ 1 ชิ้น: ตู้ก่อน แล้วกระเป๋า แล้วมือ; ของราคาถูกสุดก่อน (เกรดดีเก็บไว้ขาย) */
function takeOne(h: Home, inv: Inventory, need: string): { home: Home; inv: Inventory } | null {
  const cheapest = (list: Stack[]) => list.filter((s) => ingredientOf(s.id) === need).sort((a, b) => (ITEMS[a.id].sell ?? 0) - (ITEMS[b.id].sell ?? 0))[0]
  const shelf = cheapest(h.storage)
  if (shelf) return { home: unstore(h, shelf.id, 1), inv }
  const bag = cheapest(inv.items.filter((s): s is Stack => !!s))
  if (bag) {
    const i = inv.items.indexOf(bag)
    return { home: h, inv: { ...inv, items: inv.items.map((s, j) => (j !== i ? s : bag.count > 1 ? { ...bag, count: bag.count - 1 } : null)) } }
  }
  const hand = inv.handItem
  if (hand && ingredientOf(hand.id) === need) return { home: h, inv: { ...inv, handItem: hand.count > 1 ? { ...hand, count: hand.count - 1 } : null } }
  return null
}
export const missingTools = (h: Home, r: Recipe): Cookware[] => r.tools.filter((t) => !h.cookware.includes(t))
export const canCook = (h: Home, inv: Inventory, r: Recipe): boolean => {
  const have = pantry(h, inv)
  return hasKitchen(h) && !missingTools(h, r).length && r.needs.every((n) => (have[n] ?? 0) > 0)
}

export type Cooked = { ok: true; home: Home; inv: Inventory; dish: string; learned: boolean } | { ok: false; error: 'kitchen' | 'ingredients' | 'tools'; tools?: Cookware[] }
/** ลงมือทำจากวัตถุดิบที่เลือก: ตรงสูตร = ได้อาหารและจำสูตร, ไม่ตรง = อาหารพัง, ตรงแต่ขาดอุปกรณ์ = ยังไม่เสียของ */
export function cook(h: Home, inv: Inventory, picked: string[]): Cooked {
  if (!hasKitchen(h)) return { ok: false, error: 'kitchen' }
  const set = [...new Set(picked)].slice(0, MAX_INGREDIENTS)
  if (!set.length) return { ok: false, error: 'ingredients' }
  const recipe = RECIPES.find((r) => r.needs.length === set.length && r.needs.every((n) => set.includes(n)))
  if (recipe) {
    const tools = missingTools(h, recipe)
    if (tools.length) return { ok: false, error: 'tools', tools }
  }
  let at = { home: h, inv }
  for (const n of set) {
    const t = takeOne(at.home, at.inv, n)
    if (!t) return { ok: false, error: 'ingredients' }
    at = t
  }
  const dish = recipe?.id ?? BURNT.id
  const learned = !!recipe && !h.recipes.includes(recipe.id)
  return {
    ok: true,
    inv: at.inv,
    dish,
    learned,
    home: { ...at.home, recipes: learned ? [...h.recipes, dish] : h.recipes, cooked: recipe ? { ...h.cooked, [dish]: (h.cooked[dish] ?? 0) + 1 } : h.cooked },
  }
}

/** ตำราอาหารในห้องสมุด: สัปดาห์ละสูตร — null = สัปดาห์นี้อ่านแล้วหรือรู้ครบแล้ว */
export function readCookbook(h: Home, dayIndex: number): { home: Home; recipe: Recipe } | null {
  const week = Math.floor(dayIndex / 7)
  const recipe = RECIPES.find((r) => !h.recipes.includes(r.id))
  return week === h.readWeek || !recipe ? null : { recipe, home: { ...h, readWeek: week, recipes: [...h.recipes, recipe.id] } }
}
