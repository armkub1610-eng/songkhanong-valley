// ของป่า (HARVEST_PLAN 9.5): เกิดใหม่ทุกเช้าที่จุดเก็บ สุ่มแบบ seed ต่อวัน เก็บแล้วหายจนถึงเช้า
import { FORAGE_CHANCE, FORAGE_SPOTS, FORAGE_TABLE } from '../data/gather'
import type { Weather } from '../data/weather'
import { dateOf } from './clock'
import { createRng, hashSeed } from './rng'
import type { Gather } from './tools'
import { isWet } from './weather'

export interface ForageItem {
  key: string
  item: string
  at: [x: number, z: number]
}
/** ของป่าทั้งหมดของโซนในวันนั้น (ยังไม่หักที่เก็บไปแล้ว) */
export function forageOn(zone: string, day: number, seed: number, weather: Weather): ForageItem[] {
  const season = dateOf(day).season
  const kinds = FORAGE_TABLE[zone]?.[season]
  if (!kinds) return []
  const chance = isWet(weather) ? FORAGE_CHANCE.wet : season === 'winter' && zone !== 'z08-mudflat' ? FORAGE_CHANCE.winter : FORAGE_CHANCE.normal
  return FORAGE_SPOTS[zone].flatMap((at, i) => {
    const r = createRng(hashSeed('forage', seed, day, zone, i))
    return r.next() < chance ? [{ key: `${zone}:${i}`, item: kinds[r.int(kinds.length)], at }] : []
  })
}
export const forageLeft = (g: Gather, zone: string, day: number, seed: number, weather: Weather): ForageItem[] =>
  forageOn(zone, day, seed, weather).filter((f) => g.forage.day !== day || !g.forage.taken.includes(f.key))
export const takeForage = (g: Gather, day: number, key: string): Gather => ({ ...g, forage: { day, taken: [...(g.forage.day === day ? g.forage.taken : []), key] } })
