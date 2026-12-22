// นาฬิกาและปฏิทิน (HARVEST_PLAN 4.1) — ฟังก์ชันล้วน
import { CALENDAR, SEASONS, SEASON_NAME, WEEKDAY_NAME, FESTIVAL_DAYS, type Season } from '../data/calendar'

export interface Clock {
  /** วันที่นับจาก 0 (วันแรกของเกม = 0) */
  dayIndex: number
  /** นาทีของวัน: 360 = 06:00, เกิน 1440 = หลังเที่ยงคืนของคืนเดียวกัน (เช่น 1500 = 01:00) */
  minute: number
}

export const createClock = (dayIndex = 0, minute: number = CALENDAR.wakeMinute): Clock => ({ dayIndex, minute })

const DAYS_PER_YEAR = CALENDAR.daysPerSeason * CALENDAR.seasonsPerYear

export interface DateParts {
  year: number
  season: Season
  seasonIndex: number
  day: number
  weekday: number
}

export function dateOf(dayIndex: number): DateParts {
  const seasonIndex = Math.floor(dayIndex / CALENDAR.daysPerSeason) % CALENDAR.seasonsPerYear
  return {
    year: Math.floor(dayIndex / DAYS_PER_YEAR) + 1,
    season: SEASONS[seasonIndex],
    seasonIndex,
    day: (dayIndex % CALENDAR.daysPerSeason) + 1,
    weekday: dayIndex % CALENDAR.daysPerWeek,
  }
}

export function dayIndexOf(year: number, seasonIndex: number, day: number): number {
  return (year - 1) * DAYS_PER_YEAR + seasonIndex * CALENDAR.daysPerSeason + (day - 1)
}

export function isFestival(dayIndex: number): boolean {
  const d = dateOf(dayIndex)
  return FESTIVAL_DAYS[d.season].includes(d.day)
}

/**
 * ร้านปิดเพราะเทศกาลไหม: วันแรกของเกม (เช้าปีใหม่ปี 1) ร้านเปิดปกติ
 * ผู้เล่นใหม่จะได้ซื้อเมล็ดได้ตั้งแต่วันแรก (เจ้าของแจ้ง 22 ธ.ค. 2026 14:41)
 */
export const festivalClosed = (dayIndex: number): boolean => dayIndex > 0 && isFestival(dayIndex)

/** ชั่วโมงทศนิยม 0–24 ของนาฬิกา (หลังเที่ยงคืนวนกลับ) — ใช้กับแสงตามเวลา */
export const hourOf = (clock: Clock): number => (clock.minute % CALENDAR.midnight) / 60

export function formatDate(dayIndex: number): string {
  const d = dateOf(dayIndex)
  return `ปี ${d.year} · ${SEASON_NAME[d.season]} ${d.day} ${WEEKDAY_NAME[d.weekday]}.`
}

export function formatTime(minute: number): string {
  const m = Math.floor(minute) % CALENDAR.midnight
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

export interface ClockTick {
  clock: Clock
  /** จำนวนชั่วโมงเต็มหลังเที่ยงคืนที่เพิ่งผ่านไปในก้าวนี้ (แต่ละชั่วโมงเพิ่มความล้า) */
  lateHours: number
  /** ถึง 05:00 แล้ว → ล้มหลับ */
  collapsed: boolean
}

/** เดินเวลา realSeconds วินาทีจริง (เรียกเฉพาะตอนเวลาเดิน: กลางแจ้ง ไม่เปิดเมนู/บทสนทนา) */
export function advanceClock(clock: Clock, realSeconds: number, multiplier = 1): ClockTick {
  const before = clock.minute
  const minute = Math.min(
    CALENDAR.collapseMinute,
    before + (realSeconds / CALENDAR.realSecondsPerMinute) * multiplier,
  )
  const lateFrom = Math.max(before, CALENDAR.midnight)
  const lateHours = minute > CALENDAR.midnight ? Math.floor((minute - CALENDAR.midnight) / 60) - Math.floor((lateFrom - CALENDAR.midnight) / 60) : 0
  return { clock: { dayIndex: clock.dayIndex, minute }, lateHours, collapsed: minute >= CALENDAR.collapseMinute }
}
