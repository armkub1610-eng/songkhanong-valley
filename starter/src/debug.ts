// พารามิเตอร์ URL สำหรับดีบัก/เทสต์ (HARVEST_PLAN 13.5) — เปิดเฉพาะ dev หรือ build ที่ตั้ง VITE_DEBUG=1
import { CALENDAR, SEASONS } from './data/calendar'
import { QUALITY_ORDER, type Quality } from './data/visual'
import { WEATHERS, type Weather } from './data/weather'
import type { GameOptions } from './game'

export const DEBUG_ENABLED = import.meta.env.DEV || import.meta.env.VITE_DEBUG === '1'

/** แปลง "9", "9.5" หรือ "09:30" เป็นชั่วโมงทศนิยม */
export function parseTime(text: string): number | undefined {
  const m = /^(\d{1,2})(?::(\d{2}))?$/.exec(text.trim())
  if (m) {
    const h = Number(m[1]) + Number(m[2] ?? 0) / 60
    return h >= 0 && h <= 24 ? h : undefined
  }
  const n = Number(text)
  return Number.isFinite(n) && n >= 0 && n <= 24 ? n : undefined
}

export function parseDebugParams(search: string, enabled = DEBUG_ENABLED): GameOptions {
  const out: GameOptions = {}
  if (!enabled) return out
  const q = new URLSearchParams(search)
  const time = q.get('time')
  if (time !== null) {
    const h = parseTime(time)
    if (h !== undefined) out.hour = h
  }
  const quality = q.get('quality')
  if (quality && (QUALITY_ORDER as string[]).includes(quality)) out.quality = quality as Quality
  const zone = q.get('zone')
  if (zone) out.zone = zone
  if (q.get('debug') === '1') out.debug = true
  if (q.get('fast') === '1') out.fast = true
  const int = (name: string, min: number, max: number) => {
    const v = Number(q.get(name))
    return q.get(name) !== null && Number.isInteger(v) && v >= min && v <= max ? v : undefined
  }
  const day = int('day', 1, CALENDAR.daysPerSeason)
  if (day !== undefined) out.day = day
  const year = int('year', 1, 99)
  if (year !== undefined) out.year = year
  const season = q.get('season')
  if (season !== null) {
    const i = (SEASONS as readonly string[]).indexOf(season)
    const n = i >= 0 ? i : Number(season)
    if (Number.isInteger(n) && n >= 0 && n < SEASONS.length) out.season = n
  }
  const money = int('money', 0, 9_999_999)
  if (money !== undefined) out.money = money
  const weather = q.get('weather')
  if (weather && (WEATHERS as readonly string[]).includes(weather)) out.weather = weather as Weather
  return out
}
