// ประมวลผลข้ามคืน (HARVEST_PLAN 4.4): พืชโต อากาศวันใหม่ ความเสียหายจากพายุ ค่ารักษา
import { WEATHER_RULES, type Weather } from '../data/weather'
import { CALENDAR } from '../data/calendar'
import { ranchOvernight, type AnimalNight } from './animals'
import { dateOf } from './clock'
import { clearPlot, growOvernight } from './crops'
import type { Letter } from './content'
import { dailyMorning, type DailyNight } from './daily'
import type { Wake } from './energy'
import { familyMorning, type FamilyNight } from './family'
import { festivalMorning } from './festival'
import { homeOvernight, type HomeNight } from './home'
import { lotusMorning, type SpiritNight } from './lotus'
import { isGreenhousePlot, type PlotState } from './plot'
import { createRng, hashSeed } from './rng'
import type { GameState } from './state'
import { pickupIfDue } from './shipping'
import { socialMorning, type SocialNight } from './social'
import { evaluateIfDue, type Verdict } from './story'
import { gatherOvernight } from './tools'
import { greenhouseBroken, stormGreenhouse } from './workshop'
import type { LevelTool } from '../data/gather'
import { isStormy, isWet, weatherOn } from './weather'

export interface MorningReport {
  dayIndex: number
  weather: Weather
  grown: string[]
  damaged: string[]
  /** ช่องที่พืชเหี่ยว (เปลี่ยนฤดู) */
  wilted: string[]
  /** เรือนกระจกพังเพราะพายุเมื่อวาน */
  greenhouseBroke?: boolean
  fee: number
  /** เงินจากกล่องส่งของ ถ้าเข้านอนก่อน 17:00 (ชิดยังมาเก็บตามเวลา) */
  shipped: number
  /** เหตุการณ์ของสัตว์เลี้ยงเมื่อคืน */
  animals: AnimalNight
  /** งานต่อเติมที่เสร็จและของที่มาส่ง */
  home: HomeNight
  /** เครื่องมือที่ช่างบูรณ์อัปเกรดเสร็จ */
  tool: { tool: LevelTool; level: number } | null
  social: SocialNight
  /** วันขอบคุณ: คนที่เอาขนมมาแขวนหน้าประตู */
  thanks: string[]
  spirits: SpiritNight
  daily: DailyNight
  family: FamilyNight
  /** ผลประเมิน 3 ปี (เกิดครั้งเดียว) */
  verdict: Verdict | null
}

/** จบวันนี้แล้วเริ่มเช้าวันใหม่ตามผลการนอน/หมดสติ (wake) */
export function nextMorning(state: GameState, wake: Wake, forcedToday: Weather | null = null, hardAnimals = false, letters: Letter[] = []): { state: GameState; report: MorningReport } {
  const today = state.clock.dayIndex
  const todayWeather = forcedToday ?? weatherOn(state.weatherSeed, today) // forcedToday = อากาศที่บังคับไว้ (ดีบัก)
  const tomorrow = today + 1
  const weather = weatherOn(state.weatherSeed, tomorrow)
  const grown: string[] = []
  const damaged: string[] = []
  const wilted: string[] = []

  const nextSeason = dateOf(tomorrow).season
  const seasonChanged = nextSeason !== dateOf(today).season
  const rained = isWet(todayWeather)
  const plots = state.plots.map((p): PlotState => {
    if (!p.crop) return { ...p, wet: false }
    if (isGreenhousePlot(p.id)) {
      if (greenhouseBroken(state.home)) return { ...p, wet: false } // เรือนกระจกพัง: พืชในเรือนหยุดโตจนกว่าจะซ่อม
      const r = growOvernight(p, { rained: false, nextSeason, seasonChanged: false })
      if (r.grew) grown.push(p.id)
      if (r.wilted) wilted.push(p.id)
      return r.plot
    }
    // พายุวันนี้: พืชแต่ละช่องมีโอกาสเสียหาย (สุ่มแบบ seed ต่อวันต่อช่อง)
    if (isStormy(todayWeather)) {
      const roll = createRng(hashSeed('storm', state.weatherSeed, today, p.id)).next()
      if (roll < WEATHER_RULES.stormCropDamage) {
        damaged.push(p.id)
        return clearPlot(p)
      }
    }
    // โตวันละ 1 เฉพาะวันที่รดน้ำหรือฝนตก; เปลี่ยนฤดู/เค็มจัดติดกัน → เหี่ยว
    const r = growOvernight(p, { rained, nextSeason, seasonChanged })
    if (r.grew) grown.push(p.id)
    if (r.wilted) wilted.push(p.id)
    return { ...r.plot, wet: isWet(weather) && !r.plot.withered } // เช้าวันฝนดินเปียกเอง
  })

  // นอนก่อน 17:00: รอบเก็บของของวันนี้ยังเกิดขึ้นตามปกติ
  const pickup = pickupIfDue(state.shipping, today, state.clock.minute, CALENDAR.midnight)

  const herd = ranchOvernight(state.ranch, { weather: todayWeather, tomorrow, hard: hardAnimals })

  const built = homeOvernight(state.home, herd.ranch, tomorrow)
  // พายุวันนี้: เรือนกระจกมีโอกาสพัง (HARVEST_PLAN 4)
  const storm = isStormy(todayWeather) ? stormGreenhouse(built.home, state.weatherSeed, today) : { home: built.home, broke: false }
  const house = { ...built, home: storm.home }

  const smith = gatherOvernight(state.gather, state.inventory, state.chest, tomorrow)

  const next: GameState = {
      ...state,
      gather: smith.gather,
      inventory: smith.inv,
      chest: smith.chest,
      ranch: house.ranch,
      home: house.home,
      clock: { dayIndex: tomorrow, minute: wake.wakeMinute },
      vitals: wake.vitals,
      money: state.money - wake.fee + pickup.paid,
      plots,
      shipping: pickup.shipping,
  }
  // ผู้คน: คิดหลังขึ้นวันใหม่แล้ว
  const social = socialMorning(next)
  const fest = festivalMorning(social.state)
  const lotus = lotusMorning(fest.state)
  const daily = dailyMorning(lotus.state, letters, weather)
  const family = familyMorning(daily.state, state)
  const judged = evaluateIfDue(family.state)
  return {
    state: judged.state,
    report: { dayIndex: tomorrow, weather, grown, damaged, wilted, fee: wake.fee, shipped: pickup.paid, animals: herd.night, home: house.night, tool: smith.done, social: social.night, thanks: fest.thanks, spirits: lotus.night, daily: daily.night, family: family.night, verdict: judged.verdict, greenhouseBroke: storm.broke },
  }
}
