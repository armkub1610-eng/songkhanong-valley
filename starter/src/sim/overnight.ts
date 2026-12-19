// ประมวลผลข้ามคืน (HARVEST_PLAN 4.4): พืชโต อากาศวันใหม่ ความเสียหายจากพายุ ค่ารักษา
import { RIPE_STAGE } from '../data/farm'
import { WEATHER_RULES, type Weather } from '../data/weather'
import { CALENDAR } from '../data/calendar'
import type { Wake } from './energy'
import type { PlotState } from './plot'
import { createRng, hashSeed } from './rng'
import type { GameState } from './state'
import { pickupIfDue } from './shipping'
import { isStormy, isWet, weatherOn } from './weather'

export interface MorningReport {
  dayIndex: number
  weather: Weather
  grown: string[]
  damaged: string[]
  fee: number
  /** เงินจากกล่องส่งของ ถ้าเข้านอนก่อน 17:00 (ชิดยังมาเก็บตามเวลา) */
  shipped: number
}

/** จบวันนี้แล้วเริ่มเช้าวันใหม่ตามผลการนอน/หมดสติ (wake) */
export function nextMorning(state: GameState, wake: Wake): { state: GameState; report: MorningReport } {
  const today = state.clock.dayIndex
  const todayWeather = weatherOn(state.weatherSeed, today)
  const tomorrow = today + 1
  const weather = weatherOn(state.weatherSeed, tomorrow)
  const grown: string[] = []
  const damaged: string[] = []

  const plots = state.plots.map((p): PlotState => {
    if (!p.crop) return { ...p, wet: false }
    // พายุวันนี้: พืชแต่ละแปลงมีโอกาสเสียหาย (สุ่มแบบ seed ต่อวันต่อแปลง)
    if (isStormy(todayWeather)) {
      const roll = createRng(hashSeed('storm', state.weatherSeed, today, p.id)).next()
      if (roll < WEATHER_RULES.stormCropDamage) {
        damaged.push(p.id)
        return { id: p.id, tilled: false, wet: false, crop: null, stage: 0 }
      }
    }
    // โตวันละ 1 ขั้นเฉพาะวันที่ถูกรด หรือฝน/หมอกรดให้ (เงื่อนไขความเค็มจะเพิ่มในเฟส 4)
    const watered = p.wet || isWet(todayWeather)
    const stage = watered && p.stage < RIPE_STAGE ? p.stage + 1 : p.stage
    if (stage !== p.stage) grown.push(p.id)
    return { ...p, stage, wet: isWet(weather) } // เช้าวันฝนดินเปียกเอง
  })

  // นอนก่อน 17:00: รอบเก็บของของวันนี้ยังเกิดขึ้นตามปกติ
  const pickup = pickupIfDue(state.shipping, today, state.clock.minute, CALENDAR.midnight)

  return {
    state: {
      ...state,
      clock: { dayIndex: tomorrow, minute: wake.wakeMinute },
      vitals: wake.vitals,
      money: state.money - wake.fee + pickup.paid,
      plots,
      shipping: pickup.shipping,
    },
    report: { dayIndex: tomorrow, weather, grown, damaged, fee: wake.fee, shipped: pickup.paid },
  }
}
