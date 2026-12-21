// ตกปลา (HARVEST_PLAN 9.4): ปลาตามที่ × ฤดู × เวลา × อากาศ และมินิเกมแรงตึงเดิมของต้นฉบับ
import type { Season } from '../data/calendar'
import { FISH, FISH_BY, FISH_SIZE, FISHING, type FishDef, type Water } from '../data/gather'
import type { Weather } from '../data/weather'
import type { Rng } from './rng'
import type { Gather } from './tools'

export interface FishWhen {
  water: Water
  season: Season
  minute: number
  weather: Weather
}
export const isNight = (minute: number): boolean => minute >= FISHING.nightFrom * 60 || minute < FISHING.nightTo * 60
export const fishHere = (w: FishWhen): FishDef[] =>
  FISH.filter((f) => f.at.includes(w.water) && (!f.seasons || f.seasons.includes(w.season)) && (!f.time || (f.time === 'night') === isNight(w.minute)) && (!f.weather || f.weather.includes(w.weather)))

export type Catch = { kind: 'junk'; name: string } | { kind: 'fish'; id: string; size: number }
export function rollCatch(w: FishWhen, rng: Rng): Catch {
  if (rng.next() < FISHING.junkChance) return { kind: 'junk', name: FISHING.junk[rng.int(FISHING.junk.length)] }
  const all = fishHere(w)
  const legends = all.filter((f) => f.legend)
  const common = all.filter((f) => !f.legend)
  const pool = legends.length && rng.next() < FISHING.legendChance ? legends : common
  const f = pool[rng.int(pool.length)]
  const roll = rng.next()
  return { kind: 'fish', id: f.id, size: roll < FISH_SIZE[0].chance ? 0 : roll < FISH_SIZE[0].chance + FISH_SIZE[1].chance ? 1 : 2 }
}
export const fishItem = (id: string, size: number): string => `fish:${id}${FISH_SIZE[size].key}`

// ---------- มินิเกม (ตัวเลขเดิมของต้นฉบับ) ----------
export interface Reel {
  tension: number
  progress: number
  time: number
}
export const createReel = (): Reel => ({ tension: 35, progress: 0, time: 0 })
/** เดินหนึ่งก้าว: 1 = จับได้, −1 = หลุด, 0 = ยังสู้อยู่; rod = ระดับเบ็ด 1–3 */
export function stepReel(r: Reel, pull: boolean, dt: number, rod: number): { reel: Reel; done: -1 | 0 | 1 } {
  const time = r.time + dt
  const tension = Math.max(0, r.tension + dt * ((pull ? 35 : -27) + Math.sin(time * 3.4) * 11))
  if (tension > FISHING.snap || time > FISHING.seconds) return { reel: { ...r, tension, time }, done: -1 }
  const green = tension >= FISHING.greenFrom && tension <= FISHING.greenTo
  const progress = green ? r.progress + dt * (pull ? 23 + (rod - 1) * 8 : 4) : Math.max(0, r.progress - dt * 7)
  return { reel: { tension, progress, time }, done: progress >= 100 ? 1 : 0 }
}
export function logFish(g: Gather, id: string, size: number): { gather: Gather; isNew: boolean } {
  const old = g.fish[id]
  return { isNew: !old && !!FISH_BY[id], gather: { ...g, fish: { ...g.fish, [id]: { count: (old?.count ?? 0) + 1, best: Math.max(old?.best ?? 0, size) } } } }
}
