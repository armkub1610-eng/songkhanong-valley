// อากาศแบบ seed: วันเดียวกันใน seed เดียวกันได้อากาศเดิมเสมอ จึง "รู้ล่วงหน้า 1 วัน" ได้ (วิทยุพยากรณ์)
import { WEATHER_CHANCE, WEATHER_RULES, type Weather } from '../data/weather'
import { dateOf, isFestival } from './clock'
import { createRng, hashSeed } from './rng'

export function weatherOn(seed: number, dayIndex: number): Weather {
  if (isFestival(dayIndex)) return 'sun' // วันเทศกาลบังคับแดด
  const table = WEATHER_CHANCE[dateOf(dayIndex).season]
  let roll = createRng(hashSeed('weather', seed, dayIndex)).next() * 100
  for (const [kind, chance] of Object.entries(table) as [Weather, number][]) {
    roll -= chance
    if (roll < 0) return kind
  }
  return 'sun'
}

export const isWet = (w: Weather): boolean => WEATHER_RULES.wetWeather.includes(w)
export const isStormy = (w: Weather): boolean => WEATHER_RULES.stormy.includes(w)
export const toolCostMultiplier = (w: Weather): number => (isWet(w) ? WEATHER_RULES.toolCostMultiplier : 1)
