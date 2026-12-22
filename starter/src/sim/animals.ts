// วงจรสัตว์เลี้ยง (HARVEST_PLAN 7) — ฟังก์ชันล้วน ไม่แก้ค่าที่รับเข้ามา
import { ANIMAL_NAMES } from '../data/names'
import { ANIMAL_HEALTH, ANIMAL_HEART, BREEDING, HOUSE_CAPACITY, POND, PRODUCT_GEAR, RESALE, SPECIES, type AnimalKind, type Grade, type House, type Product, type RanchGear, type Supply } from '../data/animals'
import type { Weather } from '../data/weather'
import { isWet } from './weather'

export interface Animal {
  id: string
  kind: AnimalKind
  name: string
  /** อายุที่โตแล้ว (วัน) */
  age: number
  heart: number
  fed: boolean
  petted: boolean
  brushed: boolean
  outside: boolean
  hungryDays: number
  /** ป่วยมากี่วัน (0 = แข็งแรง) */
  sickDays: number
  /** อยู่ที่คอกรักษาจนถึงเช้าวันนี้ (dayIndex) */
  awayUntil: number | null
  /** วันที่สะสมก่อนออกผลผลิต และผลผลิตพร้อมเก็บหรือยัง */
  productDays: number
  ready: boolean
  /** ตั้งท้องมากี่วัน (null = ไม่ท้อง) */
  pregnant: number | null
  /** เคยชนะประกวด (เยี่ยม → ทอง) */
  champion: boolean
}

export interface Ranch {
  animals: Animal[]
  /** ระดับต่อเติม 1–2 */
  level: { coop: number; barn: number }
  /** ไข่ในตู้ฟัก: ฟักมากี่วัน */
  incubator: number[]
  /** ตัวนับสำหรับ id ใหม่ */
  nextId: number
  dog: { heart: number; played: boolean }
  pond: { fish: number; fed: boolean; eventSeen: boolean }
  /** ตู้ข้างคอก (หญ้าแห้งอยู่ในไซโล = GameState.hay) */
  supplies: Record<Exclude<Supply, 'hay'>, number>
  gear: Record<RanchGear, boolean>
}

export const createRanch = (): Ranch => ({
  animals: [],
  level: { coop: 1, barn: 1 },
  incubator: [],
  nextId: 1,
  dog: { heart: 0, played: false },
  pond: { fish: 0, fed: false, eventSeen: false },
  supplies: { chickenfeed: 0, medicine: 0, breeding: 0 },
  gear: { brush: false, pail: false, shears: false },
})

/** อ่านคอกจากไฟล์เซฟ: เซฟก่อนมีระบบสัตว์ได้คอกว่าง ตัวที่รูปร่างผิดถูกทิ้ง ค่าที่ขาดเติมค่าเริ่มต้น */
export function readRanch(raw: unknown): Ranch {
  const base = createRanch()
  const obj = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {})
  const n = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : d)
  const r = obj(raw)
  const seen = new Set<string>()
  const animals = (Array.isArray(r.animals) ? r.animals : []).map(obj).flatMap((a): Animal[] => {
    if (typeof a.id !== 'string' || !/^a\d+$/.test(a.id) || seen.has(a.id) || typeof a.kind !== 'string' || !Object.hasOwn(SPECIES, a.kind)) return []
    seen.add(a.id)
    const kind = a.kind as AnimalKind
    return [
      {
        id: a.id,
        kind,
        name: typeof a.name === 'string' && a.name ? (kind === 'horse' && a.name === HORSE_NAME_LEGACY ? HORSE_NAME : a.name) : SPECIES[kind].name,
        age: n(a.age, 0),
        heart: clampHeart(n(a.heart, 0)),
        fed: a.fed === true,
        petted: a.petted === true,
        brushed: a.brushed === true,
        outside: a.outside === true,
        hungryDays: n(a.hungryDays, 0),
        sickDays: n(a.sickDays, 0),
        awayUntil: typeof a.awayUntil === 'number' ? a.awayUntil : null,
        productDays: n(a.productDays, 0),
        ready: a.ready === true,
        pregnant: typeof a.pregnant === 'number' ? a.pregnant : null,
        champion: a.champion === true,
      },
    ]
  })
  const level = obj(r.level), dog = obj(r.dog), pond = obj(r.pond), supplies = obj(r.supplies), gear = obj(r.gear)
  const lv = (v: unknown) => (v === 2 ? 2 : 1)
  return {
    animals,
    level: { coop: lv(level.coop), barn: lv(level.barn) },
    incubator: (Array.isArray(r.incubator) ? r.incubator : []).filter((d): d is number => typeof d === 'number'),
    nextId: Math.max(n(r.nextId, 1), ...animals.map((a) => Number(a.id.slice(1)) + 1)),
    dog: { heart: clampHeart(n(dog.heart, 0)), played: dog.played === true },
    pond: { fish: n(pond.fish, 0), fed: pond.fed === true, eventSeen: pond.eventSeen === true },
    supplies: { chickenfeed: n(supplies.chickenfeed, base.supplies.chickenfeed), medicine: n(supplies.medicine, 0), breeding: n(supplies.breeding, 0) },
    gear: { brush: gear.brush === true, pail: gear.pail === true, shears: gear.shears === true },
  }
}

/** สิ่งที่ตัวนี้ต้องการที่สุดตอนนี้ */
export type AnimalNeed = 'sick' | 'collect' | 'feed' | 'pet' | 'none'
export const animalNeed = (a: Animal): AnimalNeed => (a.sickDays > 0 ? 'sick' : a.ready ? 'collect' : !a.fed && !a.outside ? 'feed' : !a.petted ? 'pet' : 'none')
/** เครื่องมือที่ยังขาดสำหรับเก็บผลผลิตของตัวนี้ (null = เก็บได้เลย) */
export function missingGear(r: Ranch, a: Animal): RanchGear | null {
  const p = SPECIES[a.kind].product
  const g = p && PRODUCT_GEAR[p]
  return g && !r.gear[g] ? g : null
}
/** ใช้ยาในตู้กับตัวนี้ — null = ไม่มียา หรือไม่ได้ป่วย */
export function useMedicine(r: Ranch, id: string): Ranch | null {
  if (r.supplies.medicine < 1 || !r.animals.some((a) => a.id === id && a.sickDays > 0 && !isAway(a))) return null
  return { ...cure(r, id), supplies: { ...r.supplies, medicine: r.supplies.medicine - 1 } }
}
/** ใช้ยาบำรุงแม่พันธุ์ในตู้ — null = ไม่มียา หรือผสมไม่ได้ */
export function useBreeding(r: Ranch, id: string): Ranch | null {
  const next = r.supplies.breeding > 0 ? breed(r, id) : null
  return next && { ...next, supplies: { ...r.supplies, breeding: r.supplies.breeding - 1 } }
}
export const renameAnimal = (r: Ranch, id: string, name: string): Ranch => {
  const clean = name.trim().slice(0, 16)
  return clean ? { ...r, animals: r.animals.map((a) => (a.id === id ? { ...a, name: clean } : a)) } : r
}

const clampHeart = (v: number) => Math.round(Math.min(ANIMAL_HEART.max, Math.max(0, v)) * 10) / 10
const adultAge = (kind: AnimalKind) => SPECIES[kind].growDays.reduce((a, b) => a + b, 0)
export const isAdult = (a: Animal): boolean => a.age >= adultAge(a.kind)
export const isAway = (a: Animal): boolean => a.awayUntil !== null

/** ระยะ: 0 = เด็ก, 1 = วัยรุ่น (วัว/แกะ), ตัวสุดท้าย = โตเต็มวัย */
export function growthStage(a: Animal): number {
  let left = a.age
  let i = 0
  for (const d of SPECIES[a.kind].growDays) {
    if (left < d) return i
    left -= d
    i++
  }
  return i
}

export const capacity = (r: Ranch, house: House): number => HOUSE_CAPACITY[house][(house === 'stable' ? 1 : r.level[house]) - 1]
/** ที่ที่ใช้ไปแล้ว: ตัวที่อยู่คอกรักษา ไข่ในตู้ฟัก และลูกในท้องก็จองที่ไว้ */
export const occupancy = (r: Ranch, house: House): number =>
  r.animals.filter((a) => SPECIES[a.kind].house === house).length +
  (house === 'coop' ? r.incubator.length : r.animals.filter((a) => SPECIES[a.kind].house === house && a.pregnant !== null).length)
export const hasRoom = (r: Ranch, kind: AnimalKind): boolean => occupancy(r, SPECIES[kind].house) < capacity(r, SPECIES[kind].house)

export function grade(a: Animal): Grade {
  if (a.heart >= ANIMAL_HEART.excellent) return a.champion ? 'gold' : 'excellent'
  return a.heart >= ANIMAL_HEART.good ? 'good' : 'normal'
}
/** id ของผลผลิตในบัญชีของ: เกรดธรรมดา = "milk", อื่น ๆ = "milk-good"; ไข่มีแค่ egg กับ egg-gold */
export function productItem(p: Product, g: Grade): string {
  if (g === 'normal' || (p === 'egg' && g !== 'gold')) return p
  return `${p}-${g}`
}

function newborn(r: Ranch, kind: AnimalKind, heart: number, age: number, name?: string): Ranch {
  const id = `a${r.nextId}`
  // ชื่อตั้งต้น: ชื่อแรกในรายการที่ยังไม่มีใครใช้ (ครบแล้วต่อท้ายด้วยเลข)
  const pool = ANIMAL_NAMES[kind]
  const at = (i: number) => (i < pool.length ? pool[i] : `${pool[i % pool.length]} ${Math.floor(i / pool.length) + 1}`)
  let no = 0
  while (r.animals.some((x) => x.name === at(no))) no++
  const a: Animal = {
    id,
    kind,
    name: name ?? at(no),
    age,
    heart,
    fed: false,
    petted: false,
    brushed: false,
    outside: false,
    hungryDays: 0,
    sickDays: 0,
    awayUntil: null,
    productDays: 0,
    ready: false,
    pregnant: null,
    champion: false,
  }
  return { ...r, nextId: r.nextId + 1, animals: [...r.animals, a] }
}

export type BuyAnimal = { ok: true; ranch: Ranch; money: number } | { ok: false; error: 'money' | 'room' | 'not-sold' }
/** ซื้อจากบัวผัน/เดช: ได้ตัวโตเต็มวัย วันที่ซื้อผู้ขายให้อาหารมาแล้ว */
export function buyAnimal(r: Ranch, kind: AnimalKind, money: number, name?: string): BuyAnimal {
  const price = SPECIES[kind].price
  if (price === undefined) return { ok: false, error: 'not-sold' }
  if (!hasRoom(r, kind)) return { ok: false, error: 'room' }
  if (money < price) return { ok: false, error: 'money' }
  const next = newborn(r, kind, ANIMAL_HEART.bought, adultAge(kind), name)
  next.animals[next.animals.length - 1].fed = true
  return { ok: true, ranch: next, money: money - price }
}
/** ชื่อลูกม้าที่เดซี่ฝากเลี้ยง (PROPOSAL_V4) · เซฟก่อนหน้าใช้ชื่อเดิม เปลี่ยนให้ตอนโหลด */
export const HORSE_NAME = 'วินดี้'
export const HORSE_NAME_LEGACY = 'ลมใต้'
/** เดซี่ฝากลูกม้า "วินดี้" */
export const adoptHorse = (r: Ranch): Ranch => (r.animals.some((a) => a.kind === 'horse') ? r : newborn(r, 'horse', ANIMAL_HEART.bought, 0, HORSE_NAME))

export function resalePrice(a: Animal): number {
  const base = SPECIES[a.kind].price
  if (base === undefined) return 0
  return Math.round(base * (RESALE.atZero + (RESALE.atMax - RESALE.atZero) * (a.heart / ANIMAL_HEART.max)))
}
/** ขายคืน: ตัวที่ท้อง ป่วย หรืออยู่คอกรักษาขายไม่ได้ */
export function sellAnimal(r: Ranch, id: string): { ranch: Ranch; paid: number } | null {
  const a = r.animals.find((x) => x.id === id)
  if (!a || SPECIES[a.kind].price === undefined || a.pregnant !== null || a.sickDays > 0 || isAway(a)) return null
  return { ranch: { ...r, animals: r.animals.filter((x) => x !== a) }, paid: resalePrice(a) }
}

const patch = (r: Ranch, id: string, f: (a: Animal) => Animal): Ranch => ({ ...r, animals: r.animals.map((a) => (a.id === id && !isAway(a) ? f(a) : a)) })
export const petAnimal = (r: Ranch, id: string): Ranch => patch(r, id, (a) => (a.petted ? a : { ...a, petted: true, heart: clampHeart(a.heart + ANIMAL_HEART.pet) }))
export const brushAnimal = (r: Ranch, id: string): Ranch =>
  patch(r, id, (a) => (a.brushed || a.kind === 'hen' ? a : { ...a, brushed: true, heart: clampHeart(a.heart + ANIMAL_HEART.brush) }))
export const winContest = (r: Ranch, id: string): Ranch => patch(r, id, (a) => ({ ...a, champion: true, heart: clampHeart(a.heart + ANIMAL_HEART.contestWin) }))
export const setOutside = (r: Ranch, house: House, outside: boolean): Ranch => ({
  ...r,
  animals: r.animals.map((a) => (SPECIES[a.kind].house === house && !isAway(a) ? { ...a, outside } : a)),
})

/** ใส่อาหารในราง: ให้ตัวที่ยังไม่ได้กินตามลำดับจนอาหารหมด — คืนจำนวนที่ใช้ไป */
export function feedHouse(r: Ranch, house: House, stock: number): { ranch: Ranch; used: number } {
  let used = 0
  const animals = r.animals.map((a) => {
    if (SPECIES[a.kind].house !== house || a.fed || isAway(a) || used >= stock) return a
    used++
    return { ...a, fed: true }
  })
  return { ranch: used ? { ...r, animals } : r, used }
}

export const cure = (r: Ranch, id: string): Ranch => patch(r, id, (a) => ({ ...a, sickDays: 0, hungryDays: 0 }))

/** เก็บผลผลิตของตัวนี้ (ไข่ / รีดนม / ตัดขน) */
export function collect(r: Ranch, id: string): { ranch: Ranch; item: string } | null {
  const a = r.animals.find((x) => x.id === id)
  const p = a && SPECIES[a.kind].product
  if (!a || !p || !a.ready || isAway(a)) return null
  return { ranch: patch(r, id, (x) => ({ ...x, ready: false, productDays: 0 })), item: productItem(p, grade(a)) }
}

/** วางไข่ในตู้ฟัก (ต้องมีที่ในเล้า) */
export const incubate = (r: Ranch): Ranch | null => (hasRoom(r, 'hen') ? { ...r, incubator: [...r.incubator, 0] } : null)
/** ยาบำรุงแม่พันธุ์: วัว/แกะโตเต็มวัย แข็งแรง ยังไม่ท้อง และมีที่ให้ลูก */
export function breed(r: Ranch, id: string): Ranch | null {
  const a = r.animals.find((x) => x.id === id)
  if (!a || (a.kind !== 'cow' && a.kind !== 'sheep') || !isAdult(a) || a.sickDays > 0 || a.pregnant !== null || isAway(a) || !hasRoom(r, a.kind)) return null
  return patch(r, id, (x) => ({ ...x, pregnant: 0 }))
}

export interface AnimalNight {
  /** id ของตัวที่เกิดเหตุการณ์ */
  born: string[]
  grown: string[]
  sick: string[]
  /** ถูกรับไปรักษา / กลับมาแล้ว / ตาย (โหมดยาก) / ม้าถูกเอาคืน */
  taken: string[]
  returned: string[]
  died: string[]
  horseReturned: boolean
  pondEvent: boolean
}

/** ข้ามคืน: today = อากาศของวันที่เพิ่งจบ, tomorrow = dayIndex ของเช้าวันใหม่ */
export function ranchOvernight(r: Ranch, ctx: { weather: Weather; tomorrow: number; hard?: boolean }): { ranch: Ranch; night: AnimalNight } {
  const night: AnimalNight = { born: [], grown: [], sick: [], taken: [], returned: [], died: [], horseReturned: false, pondEvent: false }
  const wet = isWet(ctx.weather)
  const animals: Animal[] = []
  const births: AnimalKind[] = []
  for (const before of r.animals) {
    const a: Animal = { ...before, fed: false, petted: false, brushed: false }
    if (a.awayUntil !== null) {
      if (ctx.tomorrow >= a.awayUntil) {
        // กลับจากคอกรักษา: หายแล้ว กินอิ่มมาแล้ว หัวใจลด
        Object.assign(a, { awayUntil: null, sickDays: 0, hungryDays: 0, outside: false, heart: clampHeart(a.heart + ANIMAL_HEART.afterVet) })
        night.returned.push(a.id)
      }
      animals.push(a)
      continue
    }
    // ปล่อยกินหญ้าในทุ่งวันที่ไม่มีฝน = อิ่มโดยไม่ต้องให้อาหาร
    const ate = before.fed || (a.outside && !wet)
    a.hungryDays = ate ? 0 : a.hungryDays + 1
    if (!ate) a.heart = clampHeart(a.heart + ANIMAL_HEART.hungry)
    if (a.outside) a.heart = clampHeart(a.heart + (wet ? ANIMAL_HEART.rainedOn : ANIMAL_HEART.sunshine))

    if (a.kind === 'horse' && a.hungryDays >= ANIMAL_HEALTH.horseTakenBack) {
      night.horseReturned = true
      continue
    }
    if (a.sickDays > 0) a.sickDays++
    else if ((a.outside && wet) || a.hungryDays >= ANIMAL_HEALTH.hungryDays) {
      a.sickDays = 1
      night.sick.push(a.id)
    }
    if (a.sickDays > ANIMAL_HEALTH.sickLimit) {
      if (ctx.hard) {
        night.died.push(a.id)
        continue
      }
      a.awayUntil = ctx.tomorrow + ANIMAL_HEALTH.vetDays
      a.outside = false
      night.taken.push(a.id)
      animals.push(a)
      continue
    }
    // โต ออกผลผลิต และท้อง เดินต่อเฉพาะวันที่อิ่มและไม่ป่วย (ผลผลิตที่พร้อมเก็บอยู่แล้วไม่หาย)
    if (ate && a.sickDays === 0) {
      const wasAdult = isAdult(a)
      if (!wasAdult) {
        a.age++
        if (isAdult(a)) night.grown.push(a.id)
      } else if (SPECIES[a.kind].product && !a.ready) {
        a.productDays++
        a.ready = a.productDays >= SPECIES[a.kind].every!
      }
      if (a.pregnant !== null && ++a.pregnant >= BREEDING.pregnantDays) {
        a.pregnant = null
        births.push(a.kind)
      }
    }
    animals.push(a)
  }
  let next: Ranch = { ...r, animals }
  const eggs = r.incubator.map((d) => d + 1)
  next.incubator = eggs.filter((d) => d < BREEDING.incubateDays)
  for (let i = next.incubator.length; i < eggs.length; i++) births.push('hen')
  for (const kind of births) {
    night.born.push(`a${next.nextId}`)
    next = newborn(next, kind, ANIMAL_HEART.born, 0)
    next.animals[next.animals.length - 1].fed = false
  }
  next.dog = { ...r.dog, played: false }
  const p = r.pond
  const grow = p.fed && p.fish >= POND.minBreed ? Math.ceil(p.fish / POND.perNewFish) : 0
  const fish = Math.max(p.fish, Math.min(POND.max, p.fish + grow))
  night.pondEvent = !p.eventSeen && fish >= POND.event
  next.pond = { fish, fed: false, eventSeen: p.eventSeen || night.pondEvent }
  return { ranch: next, night }
}

/** เล่นบอล/อุ้มข้าวตังวันละครั้ง */
export const playWithDog = (r: Ranch): Ranch => (r.dog.played ? r : { ...r, dog: { played: true, heart: clampHeart(r.dog.heart + ANIMAL_HEART.pet) } })
export const addFish = (r: Ranch): Ranch => ({ ...r, pond: { ...r.pond, fish: Math.min(POND.max, r.pond.fish + 1) } })
export const feedFish = (r: Ranch): Ranch => ({ ...r, pond: { ...r.pond, fed: true } })
