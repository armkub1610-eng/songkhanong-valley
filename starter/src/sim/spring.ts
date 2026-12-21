// บ่อน้ำอุ่น: แช่ ฟื้นพลัง ต้มไข่ ชาวบ้านที่มาแช่ (ฟังก์ชันล้วน ฝั่งแสดงผลเรียก stepSoak ทุกเฟรมระหว่างแช่)
import type { Season } from '../data/calendar'
import { SOAK } from '../data/gather'
import { SOAKERS, SPRING, WATERFALL } from '../data/spring'
import { VILLAGER } from '../data/town'
import type { Weather } from '../data/weather'
import { dateOf, type Clock } from './clock'
import type { Vitals } from './energy'
import { consumeHand, pickUp, type Inventory } from './inventory'
import { whereIs } from './schedule'

export interface Spring {
  /** ไข่ในบ่อ: เวลาที่สุก (นาทีนับจากวันแรกของเกม) */
  eggs: number[]
}
export const createSpring = (): Spring => ({ eggs: [] })
export function readSpring(raw: unknown): Spring {
  const eggs = (raw as { eggs?: unknown } | null)?.eggs
  return { eggs: Array.isArray(eggs) ? eggs.filter((e): e is number => typeof e === 'number' && Number.isFinite(e)).slice(0, SPRING.eggMax) : [] }
}

export const springOpen = (minute: number): boolean => minute >= SPRING.open && minute < SPRING.close
const now = (c: Clock) => c.dayIndex * 1440 + c.minute

export interface SoakStep {
  clock: Clock
  vitals: Vitals
  /** ถึงเวลาปิด: ต้องลุกจากบ่อ */
  closed: boolean
}
/** แช่ต่ออีก realSeconds วินาทีจริง: เวลาเดินเร็วขึ้น พลังและความล้าฟื้นตามนาทีในเกมที่ผ่านไปจริง */
export function stepSoak(clock: Clock, vitals: Vitals, realSeconds: number): SoakStep {
  const minutes = Math.max(0, Math.min(realSeconds * SPRING.gameMinutesPerSecond, SPRING.close - clock.minute))
  const rate = (minutes / SOAK.minutes) * (dateOf(clock.dayIndex).season === ('winter' satisfies Season) ? SPRING.winterBonus : 1)
  const minute = clock.minute + minutes
  return {
    clock: { ...clock, minute },
    vitals: { ...vitals, energy: Math.min(vitals.energyMax, vitals.energy + SOAK.energy * rate), fatigue: Math.max(0, vitals.fatigue - SOAK.fatigue * rate) },
    closed: minute >= SPRING.close,
  }
}

/** โยนไข่ในมือลงบ่อ 1 ฟอง — null = ไม่ได้ถือไข่ หรือบ่อมีไข่เต็มแล้ว (ไข่ทองไม่ลงบ่อ กันกดพลาด) */
export function dropEgg(s: Spring, inv: Inventory, clock: Clock): { spring: Spring; inv: Inventory } | null {
  if (inv.handItem?.id !== 'egg' || s.eggs.length >= SPRING.eggMax) return null
  return { spring: { eggs: [...s.eggs, now(clock) + SPRING.eggMinutes] }, inv: consumeHand(inv) }
}
export const eggsReady = (s: Spring, clock: Clock): number => s.eggs.filter((t) => t <= now(clock)).length
/** นาทีที่ต้องรอจนฟองแรกสุก (null = ไม่มีไข่ในบ่อ) */
export const eggWait = (s: Spring, clock: Clock): number | null => (s.eggs.length ? Math.max(0, Math.ceil(Math.min(...s.eggs) - now(clock))) : null)
/** ตักไข่ที่สุกแล้วขึ้น: ที่ถือไม่ไหวคงอยู่ในบ่อ */
export function takeEggs(s: Spring, inv: Inventory, clock: Clock): { spring: Spring; inv: Inventory; taken: number } {
  const ready = s.eggs.filter((t) => t <= now(clock))
  if (!ready.length) return { spring: s, inv, taken: 0 }
  const r = pickUp(inv, SPRING.eggItem, ready.length)
  const taken = ready.length - r.left
  return { taken, inv: r.inv, spring: { eggs: [...ready.slice(taken), ...s.eggs.filter((t) => t > now(clock))] } }
}

/** ชาวบ้านที่กำลังแช่อยู่ (คุยด้วยได้): ต้องว่างและไม่ใช่วันฝน */
export function whoSoaks(dayIndex: number, minute: number, weather: Weather): string[] {
  const hour = minute / 60
  return Object.keys(SOAKERS).filter((id) => {
    const [from, to] = SOAKERS[id]
    if (hour < from || hour >= to) return false
    const w = whereIs(VILLAGER[id], dayIndex, minute, weather)
    return w.activity === 'leisure' && w.zone === 'B'
  })
}

/** ความดังเสียงน้ำตก 0–1 ตามระยะ (เมตร) */
export function waterfallVolume(distance: number): number {
  const t = Math.min(1, Math.max(0, (WATERFALL.far - distance) / (WATERFALL.far - WATERFALL.near)))
  return t * t
}
