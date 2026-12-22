// วิทยุ 4 ช่อง ช้อปทางวิทยุ ตู้จดหมาย และเหตุการณ์สุ่ม (HARVEST_PLAN 12.3–12.4) — ฟังก์ชันล้วน; ข้อความทั้งหมดมาจาก docs/content (ไม่มี = null)
import { CROPS } from '../data/crops'
import { DRAMA_EPISODES, EVENTS, EVENT_RULES, RADIO_GOODS, RADIO_RECIPE_EVERY, RADIO_SHOP_WEEKDAY, type Channel, type Effect, type EventDef } from '../data/daily'
import { FESTIVALS } from '../data/festivals'
import { GIFT_PREFS } from '../data/gifts'
import { RECIPES } from '../data/home'
import { ITEMS, baseItem } from '../data/items'
import { SEED_COST } from '../data/lotus'
import { BUILDING, VILLAGER, VILLAGERS } from '../data/town'
import type { Weather } from '../data/weather'
import { dateOf } from './clock'
import type { Content, Letter } from './content'
import { addStack } from './festival'
import { closeness } from './friendship'
import type { Stack } from './inventory'
import { flowerCount, giveSeed } from './lotus'
import { addPoints, isCandidate, nat, obj, records, strings, withLife } from './patch'
import { createRng, hashSeed } from './rng'
import { festivalOn } from './romance'
import type { GameState } from './state'
import { countItem, takeItem } from './tools'
import { isStormy, weatherOn } from './weather'

export interface Mail {
  /** "letter:<id>" = จดหมายในบท, "festival:<id>" = คำเชิญงานพรุ่งนี้ */
  id: string
  day: number
  read: boolean
}
export interface Request {
  id: string
  item: string
  count: number
  pay: number
  due: number
}
export interface Daily {
  mail: Mail[]
  /** จดหมายในบทที่ส่งแล้ว */
  sent: string[]
  /** ของที่สั่งทางวิทยุ มาถึงเช้าวันที่ day */
  parcels: { id: string; count: number; day: number }[]
  /** วันล่าสุดที่เรียนสูตรจากวิทยุ */
  recipeDay: number
  /** เหตุการณ์ที่รอตอบวันนี้ / คำขอที่ยังไม่ครบกำหนด */
  event: { id: string; day: number } | null
  requests: Request[]
  /** วันล่าสุดที่แต่ละเรื่องเกิด */
  last: Record<string, number>
}
export const createDaily = (): Daily => ({ mail: [], sent: [], parcels: [], recipeDay: -1, event: null, requests: [], last: {} })
const EVENT: Record<string, EventDef> = Object.fromEntries(EVENTS.map((e) => [e.id, e]))
const isEvent = (v: unknown): v is string => typeof v === 'string' && Object.hasOwn(EVENT, v)
const isItem = (v: unknown): v is string => typeof v === 'string' && Object.hasOwn(ITEMS, v)
export function readDaily(raw: unknown): Daily {
  const r = obj(raw)
  const e = obj(r.event)
  return {
    mail: records(r.mail).flatMap((m) => (typeof m.id === 'string' && nat(m.day) ? [{ id: m.id, day: m.day, read: m.read === true }] : [])),
    sent: strings(r.sent),
    parcels: records(r.parcels).flatMap((p) => (isItem(p.id) && nat(p.count) && p.count > 0 && nat(p.day) ? [{ id: p.id, count: p.count, day: p.day }] : [])),
    recipeDay: nat(r.recipeDay) ? r.recipeDay : -1,
    event: isEvent(e.id) && nat(e.day) ? { id: e.id, day: e.day } : null,
    requests: records(r.requests).flatMap((q) => (isEvent(q.id) && isItem(q.item) && nat(q.count) && q.count > 0 && nat(q.pay) && nat(q.due) ? [{ id: q.id, item: q.item, count: q.count, pay: q.pay, due: q.due }] : [])),
    last: Object.fromEntries(Object.entries(obj(r.last)).filter((x): x is [string, number] => nat(x[1]))),
  }
}
const setDaily = (s: GameState, patch: Partial<Daily>): GameState => withLife(s, { daily: { ...s.life.daily, ...patch } })
const text = (v: unknown): string | null => {
  if (typeof v === 'string') return v
  const t = obj(v).text
  return typeof t === 'string' ? t : null
}

// ---------- วิทยุ ----------
export type Broadcast =
  | { channel: 'static' }
  | { channel: 'forecast'; weather: Weather; text: string | null }
  | { channel: 'news'; festival: { id: string; name: string; inDays: number } | null; birthdays: { id: string; inDays: number }[]; text: string | null }
  /** recipe = สูตรที่จะได้เรียนวันนี้ (null = วันนี้เป็นเคล็ดลับทำสวน) */
  | { channel: 'lesson'; recipe: string | null; text: string | null }
  | { channel: 'drama'; episode: number; text: string | null }

/** เปิดช่อง: today = อากาศวันนี้ (พายุ = สัญญาณหาย) */
export function listen(c: Content, s: GameState, channel: Channel, today: Weather): Broadcast {
  if (isStormy(today)) return { channel: 'static' }
  const day = s.clock.dayIndex
  const pick = (list: unknown[] | undefined, i: number) => (list?.length ? text(list[i % list.length]) : null)
  switch (channel) {
    case 'forecast': {
      const weather = weatherOn(s.weatherSeed, day + 1)
      const season = dateOf(day + 1).season
      const f = obj(c.radio?.forecast)
      return { channel, weather, text: text(obj(f[season])[weather]) ?? text(obj(f[weather])[season]) ?? text(f[weather]) }
    }
    case 'news': {
      const ahead = Array.from({ length: 8 }, (_, i) => ({ i, f: festivalOn(day + i) })).find((x) => x.f)
      const birthdays = Array.from({ length: 4 }, (_, i) => i).flatMap((i) => {
        const d = dateOf(day + i)
        return VILLAGERS.filter((v) => GIFT_PREFS[v.id]?.birthday.season === d.season && GIFT_PREFS[v.id]?.birthday.day === d.day).map((v) => ({ id: v.id, inDays: i }))
      })
      return { channel, festival: ahead?.f ? { id: ahead.f.id, name: ahead.f.name, inDays: ahead.i } : null, birthdays, text: pick(c.radio?.news, day) }
    }
    case 'lesson':
      return { channel, recipe: radioRecipe(s), text: pick(c.radio?.tips, day) }
    case 'drama': {
      const episode = Math.floor(day / 7) % DRAMA_EPISODES
      return { channel, episode, text: pick(c.radio?.drama, episode) }
    }
  }
}
/** สูตรที่ออกอากาศวันนี้และยังไม่รู้ (วันที่ 14 และ 28 ของฤดู) */
export function radioRecipe(s: GameState): string | null {
  const day = s.clock.dayIndex
  if (dateOf(day).day % RADIO_RECIPE_EVERY !== 0 || s.life.daily.recipeDay === day) return null
  return RECIPES.find((r) => !s.home.recipes.includes(r.id))?.id ?? null
}
export function learnFromRadio(s: GameState): GameState | null {
  const id = radioRecipe(s)
  return id && !isStormy(weatherOn(s.weatherSeed, s.clock.dayIndex)) ? setDaily({ ...s, home: { ...s.home, recipes: [...s.home.recipes, id] } }, { recipeDay: s.clock.dayIndex }) : null
}

/** ของวันเสาร์: เมล็ดคูนทอง (จนกว่าจะซื้อ) + ของหมุน 2 อย่าง — วันอื่นหรือวันพายุว่าง */
export function radioShop(s: GameState): { id: string; count: number; price: number }[] {
  const day = s.clock.dayIndex
  if (dateOf(day).weekday !== RADIO_SHOP_WEEKDAY || isStormy(weatherOn(s.weatherSeed, day))) return []
  const week = Math.floor(day / 7)
  const goods = [0, 1].map((i) => RADIO_GOODS[(week * 2 + i) % RADIO_GOODS.length])
  return [...(s.life.lotus.seeds.includes('radio') ? [] : [{ id: 'golden-seed', count: 1, price: SEED_COST.radio }]), ...goods]
}
export function orderRadio(s: GameState, id: string): GameState | null {
  const o = radioShop(s).find((x) => x.id === id)
  if (!o || s.money < o.price) return null
  const paid = { ...s, money: s.money - o.price }
  return id === 'golden-seed' ? giveSeed(paid, 'radio') : setDaily(paid, { parcels: [...s.life.daily.parcels, { id, count: o.count, day: s.clock.dayIndex + 1 }] })
}

// ---------- ตู้จดหมาย ----------
/**
 * เงื่อนไขของจดหมายในบท (ทุกข้อที่เขียนต้องจริง): { year, season, day, afterDay, friend: {id: 0–1}, gates, built, festival, married }
 * เงื่อนไขที่ไม่รู้จักหรือว่างเปล่า = ไม่ส่ง (กันจดหมายโผล่ผิดเวลา)
 */
export function letterDue(s: GameState, l: Letter): boolean {
  const t = obj(l.trigger)
  const d = dateOf(s.clock.dayIndex)
  const checks: Record<string, (v: unknown) => boolean> = {
    year: (v) => d.year === v,
    season: (v) => d.season === v,
    day: (v) => d.day === v,
    afterDay: (v) => nat(v) && s.clock.dayIndex >= v,
    friend: (v) => Object.entries(obj(v)).every(([id, at]) => typeof at === 'number' && closeness(s.hearts, id) >= at),
    gates: (v) => nat(v) && s.gate.repaired >= v,
    built: (v) => s.home.built.some((b) => b === v),
    festival: (v) => festivalOn(s.clock.dayIndex + 1)?.id === v,
    married: (v) => (s.life.family.spouse !== null) === v,
  }
  const keys = Object.keys(t)
  return keys.length > 0 && keys.every((k) => Object.hasOwn(checks, k) && checks[k](t[k]))
}
export const MAIL_KEEP = 60
/** หัวเรื่องและเนื้อความ (null = บทยังไม่มา) */
export function openMail(c: Content, m: Mail): { from: string | null; title: string; text: string | null } {
  const at = m.id.indexOf(':')
  const [kind, id] = [m.id.slice(0, at), m.id.slice(at + 1)]
  if (kind === 'festival') return { from: null, title: `คำเชิญ: ${FESTIVALS.find((f) => f.id === id)?.name ?? ''}`, text: c.festivals?.[id]?.announce ?? null }
  const l = c.letters.find((x) => x.id === id)
  const from = l?.from ?? ''
  return { from: l?.from ?? null, title: `จดหมายจาก${VILLAGER[from]?.name ?? BUILDING[from]?.name ?? 'เพื่อนบ้าน'}`, text: l?.text ?? null }
}
export const readMail = (s: GameState, id: string, day: number): GameState => setDaily(s, { mail: s.life.daily.mail.map((m) => (m.id === id && m.day === day ? { ...m, read: true } : m)) })
export const unread = (s: GameState): number => s.life.daily.mail.filter((m) => !m.read).length

// ---------- เหตุการณ์สุ่ม ----------
function eligible(s: GameState, e: EventDef): boolean {
  const day = s.clock.dayIndex
  const last = s.life.daily.last[e.id]
  if (last !== undefined && day - last < EVENT_RULES.repeatAfter) return false
  if (day < (e.fromDay ?? 1) || (e.seasons && !e.seasons.includes(dateOf(day).season))) return false
  if (e.kind === 'request' && s.life.daily.requests.length > 0) return false
  if (e.cost?.item && !findCost(s, e.cost.item)) return false
  switch (e.needs) {
    case 'animals':
      return s.ranch.animals.length > 0
    case 'flower':
      return flowerCount(s) > 0
    case 'crop':
      return s.plots.some((p) => p.crop && !p.withered)
    case 'dog':
      return s.ranch.dog.heart >= 2
    default:
      return true
  }
}
/** ของที่ใช้จ่ายได้ในกระเป๋า/มือ: id ตรง ๆ หรือทั้งหมวด ('flower', 'crop') */
function findCost(s: GameState, need: string): string | null {
  const all = [s.inventory.handItem, ...s.inventory.items].filter((x): x is Stack => !!x)
  return all.find((x) => x.id === need || baseItem(x.id) === need || ITEMS[x.id]?.kind === need)?.id ?? null
}
export function applyEffect(s: GameState, e: Effect | undefined, who?: string): GameState {
  if (!e) return s
  let g: GameState = { ...s, money: Math.max(0, s.money + (e.money ?? 0)), hay: s.hay + (e.hay ?? 0) }
  if (e.wood) g = { ...g, home: { ...g.home, wood: g.home.wood + e.wood } }
  if (e.energy) g = { ...g, vitals: { ...g.vitals, energy: Math.min(g.vitals.energyMax, Math.max(0, g.vitals.energy + e.energy)) } }
  const love = e.animals
  if (love) g = { ...g, ranch: { ...g.ranch, animals: g.ranch.animals.map((a) => ({ ...a, heart: Math.min(10, Math.max(0, a.heart + love)) })) } }
  if (e.points && who) g = addPoints(g, who, e.points * (isCandidate(who) ? EVENT_RULES.candidateScale : 1))
  if (e.item) g = withLife(g, { porch: addStack(g.life.porch, e.item.id, e.item.count) })
  return g
}
/** ตอบเหตุการณ์วันนี้ — null = ไม่มีเรื่องรอตอบ หรือจ่ายไม่ไหว */
export function answerEvent(s: GameState, yes: boolean): GameState | null {
  const e = s.life.daily.event && EVENT[s.life.daily.event.id]
  if (!e) return null
  let g = setDaily(s, { event: null })
  if (!yes) return applyEffect(g, e.no, e.who)
  const money = e.cost?.money ?? 0
  const energy = e.cost?.energy ?? 0
  if (s.money < money || s.vitals.energy < energy) return null
  if (e.cost?.item) {
    const id = findCost(s, e.cost.item)
    if (!id) return null
    g = { ...g, inventory: takeItem(g.inventory, id, 1) }
  }
  g = { ...g, money: g.money - money, vitals: { ...g.vitals, energy: g.vitals.energy - energy } }
  return applyEffect(g, e.yes, e.who)
}
/** ส่งของตามคำขอจากกระเป๋า/มือ — null = ไม่มีคำขอนี้หรือของไม่พอ */
export function fulfil(s: GameState, id: string): GameState | null {
  const q = s.life.daily.requests.find((x) => x.id === id)
  if (!q || countItem(s.inventory, q.item) < q.count) return null
  const g = setDaily({ ...s, inventory: takeItem(s.inventory, q.item, q.count) }, { requests: s.life.daily.requests.filter((x) => x !== q) })
  return applyEffect(g, { money: q.pay, points: EVENT_RULES.requestPoints }, EVENT[id].who)
}
function makeRequest(s: GameState, e: EventDef): Request {
  const r = createRng(hashSeed('request', s.weatherSeed, s.clock.dayIndex, e.id))
  const season = dateOf(s.clock.dayIndex).season
  // ขอของที่ผู้เล่นหาได้จริง: ที่เคยส่ง + พืชพื้นฐานของฤดู
  const shipped = Object.keys(s.shipping.shipped).filter((id) => ['crop', 'product', 'forage'].includes(ITEMS[id]?.kind ?? '') && (ITEMS[id].sell ?? 0) <= 150)
  const basic = CROPS.filter((c) => c.source === 'grocery' && c.kind === 'crop' && !c.bonus && c.seasons.includes(season)).map((c) => c.id)
  const pool = [...new Set([...shipped, ...basic])]
  const item = pool.length ? pool[r.int(pool.length)] : 'egg'
  const [lo, hi] = EVENT_RULES.requestCount
  const count = lo + r.int(hi - lo + 1)
  return { id: e.id, item, count, pay: Math.round((ITEMS[item].sell ?? 50) * count * EVENT_RULES.requestPay), due: s.clock.dayIndex + EVENT_RULES.requestDays }
}

export interface DailyNight {
  /** จดหมายใหม่ */
  mail: string[]
  /** เรื่องที่เกิดเช้านี้ (kind 'now' ให้ผลไปแล้ว) */
  event: string | null
  parcels: number
  /** คำขอที่หมดเวลา */
  missed: string[]
}
/** เช้าวันใหม่ (s.clock เป็นวันใหม่แล้ว) */
export function dailyMorning(s: GameState, letters: Letter[], weather: Weather): { state: GameState; night: DailyNight } {
  const day = s.clock.dayIndex
  const d = s.life.daily
  const night: DailyNight = { mail: [], event: null, parcels: 0, missed: d.requests.filter((q) => q.due < day).map((q) => q.id) }
  let g = setDaily(s, { event: null, requests: d.requests.filter((q) => q.due >= day), parcels: d.parcels.filter((p) => p.day > day) })
  for (const p of d.parcels.filter((x) => x.day <= day)) {
    g = withLife(g, { porch: addStack(g.life.porch, p.id, p.count) })
    night.parcels++
  }
  const due = letters.filter((l) => !d.sent.includes(l.id) && letterDue(g, l)).slice(0, 2)
  const invite = festivalOn(day + 1)
  night.mail = [...due.map((l) => `letter:${l.id}`), ...(invite ? [`festival:${invite.id}`] : [])]
  if (night.mail.length) g = setDaily(g, { sent: [...d.sent, ...due.map((l) => l.id)], mail: [...d.mail, ...night.mail.map((id) => ({ id, day, read: false }))].slice(-MAIL_KEEP) })
  // วันงานและวันพายุไม่มีเรื่องแทรก
  const r = createRng(hashSeed('event', s.weatherSeed, day))
  if (!festivalOn(day) && !isStormy(weather) && r.next() < EVENT_RULES.chance) {
    const pool = EVENTS.filter((e) => eligible(g, e))
    if (pool.length) {
      const e = pool[r.int(pool.length)]
      night.event = e.id
      g = setDaily(g, { last: { ...g.life.daily.last, [e.id]: day } })
      if (e.kind === 'now') g = applyEffect(g, e.yes, e.who)
      else if (e.kind === 'ask') g = setDaily(g, { event: { id: e.id, day } })
      else g = setDaily(g, { requests: [...g.life.daily.requests, makeRequest(g, e)] })
    }
  }
  return { state: g, night }
}
