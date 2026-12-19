// พารามิเตอร์ URL สำหรับดีบัก/เทสต์ (HARVEST_PLAN 13.5) — เปิดเฉพาะ dev หรือ build ที่ตั้ง VITE_DEBUG=1
import { QUALITY_ORDER, type Quality } from './data/visual'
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
  return out
}
