// อากาศ (HARVEST_PLAN 4.2) — โอกาสต่อฤดูรวมกันต้องได้ 100
import type { Season } from './calendar'

export const WEATHERS = ['sun', 'rain', 'storm', 'fog', 'blizzard'] as const
export type Weather = (typeof WEATHERS)[number]

export const WEATHER_NAME: Record<Weather, string> = {
  sun: 'แดด',
  rain: 'ฝน',
  storm: 'พายุ',
  fog: 'ลมหนาวหมอกลง',
  blizzard: 'พายุหนาว',
}

export const WEATHER_CHANCE: Record<Season, Partial<Record<Weather, number>>> = {
  spring: { sun: 70, rain: 30 },
  summer: { sun: 78, rain: 14, storm: 8 },
  autumn: { sun: 75, rain: 25 },
  winter: { sun: 50, fog: 42, blizzard: 8 },
}

export const WEATHER_RULES = {
  /** ฝน/หมอกลง: ไม่ต้องรดน้ำ และใช้เครื่องมือเปลืองพลังขึ้น */
  wetWeather: ['rain', 'fog', 'storm', 'blizzard'] as Weather[],
  toolCostMultiplier: 1.5,
  /** พายุ/พายุหนาว: ออกจากบ้านไม่ได้ทั้งวัน และพืชเสียหาย (CAST_AND_TOWN หลักความง่าย: ไม่เกิน 10%) */
  stormy: ['storm', 'blizzard'] as Weather[],
  stormCropDamage: 0.1,
} as const
