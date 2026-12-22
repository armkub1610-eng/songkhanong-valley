// กติกาการโตของพืช (HARVEST_PLAN 6.2–6.3): โตวันละ 1 เฉพาะวันที่รดน้ำหรือฝนตก, เก็บซ้ำ, เหี่ยวนอกฤดู
import type { Season } from '../data/calendar'
import { CROP, FARM_RULES, UNLOCK_SHIPPED, CROPS, type CropDef } from '../data/crops'
import type { PlotState } from './plot'

export const RIPE = 3

/** ระยะที่ตาเห็นจากจำนวนวันที่โต: 0 ต้นกล้า → 3 สุก (ครบ growDays) */
export function stageFor(def: CropDef, growth: number): number {
  if (growth >= def.growDays) return RIPE
  return Math.min(RIPE - 1, Math.floor((growth / def.growDays) * RIPE))
}

/** จำนวนวันที่โตของแปลง (เซฟ/ข้อมูลเก่าที่มีแต่ stage → ประมาณจากระยะ) */
export function growthOf(p: PlotState): number {
  const def = p.crop ? CROP[p.crop] : undefined
  if (!def) return 0
  if (p.growth !== undefined) return p.growth
  return p.stage >= RIPE ? def.growDays : Math.round((Math.max(0, p.stage) / RIPE) * def.growDays)
}

/**
 * ยังเป็นเมล็ดในดินไหม: หว่านแล้วเห็นเมล็ดก่อน ต้องรดน้ำข้ามคืนถึงจะงอก (เจ้าของสั่ง 22 ธ.ค. 2026 14:49)
 * นานราวครึ่งหนึ่งของระยะแรก: ผักโตไว 1 วัน ผักโตช้า 2–3 วัน
 */
export function isSeed(p: PlotState): boolean {
  const def = p.crop ? CROP[p.crop] : undefined
  if (!def || p.withered || p.regrown || p.stage > 0) return false
  let first = 1
  while (stageFor(def, first) === 0) first++
  return growthOf(p) < Math.max(1, Math.ceil(first / 2))
}

export const isRipe = (p: PlotState): boolean => !!p.crop && !p.withered && p.stage >= RIPE

export const inSeason = (def: CropDef, season: Season): boolean => def.seasons.includes(season) && !def.greenhouseOnly

/** หว่านได้ไหมในฤดูนี้ (กลางแจ้ง): ฤดูหนาวปลูกไม่ได้ พืชต้องตรงฤดู */
export function canSow(cropId: string, season: Season, greenhouse = false): { ok: boolean; reason?: string } {
  const def = CROP[cropId]
  if (!def) return { ok: false, reason: 'ไม่รู้จักเมล็ดนี้' }
  if (greenhouse) return { ok: true }
  if (def.greenhouseOnly) return { ok: false, reason: `${def.name}ปลูกได้เฉพาะในเรือนกระจก` }
  if (season === 'winter') return { ok: false, reason: 'ฤดูหนาวปลูกกลางแจ้งไม่ได้ ต้องใช้เรือนกระจก' }
  if (!def.seasons.includes(season)) return { ok: false, reason: `${def.name}ไม่ใช่พืชของฤดูนี้` }
  return { ok: true }
}

export interface GrowContext {
  /** ฝน/หมอกรดให้วันนี้ */
  rained: boolean
  /** ฤดูของวันพรุ่งนี้ และฤดูเปลี่ยนคืนนี้ไหม (พืชนอกฤดูเหี่ยวตอนเปลี่ยนฤดูเท่านั้น) */
  nextSeason: Season
  seasonChanged: boolean
}

/** ผลของหนึ่งคืนกับแปลงที่มีพืช */
export function growOvernight(p: PlotState, ctx: GrowContext): { plot: PlotState; grew: boolean; wilted: 'season' | null } {
  const def = p.crop ? CROP[p.crop] : undefined
  if (!def || p.withered) return { plot: { ...p, wet: false }, grew: false, wilted: null }
  let growth = growthOf(p)
  const grew = (p.wet || ctx.rained) && growth < def.growDays
  if (grew) growth++
  const withered = ctx.seasonChanged && !inSeason(def, ctx.nextSeason) // เปลี่ยนฤดู พืชนอกฤดูเหี่ยวทันที
  return {
    plot: { ...p, growth, stage: stageFor(def, growth), withered: withered || undefined, wet: false },
    grew,
    wilted: withered ? 'season' : null,
  }
}

/** เก็บผล: พืชเก็บซ้ำกลับไปรอ regrowDays; พืชเก็บครั้งเดียวกลับเป็นดินโล่ง */
export function harvestPlot(p: PlotState): { plot: PlotState; item: string | null; hay: number } {
  const def = CROP[p.crop!]
  const hay = def.kind === 'fodder' ? FARM_RULES.hayPerCut : 0
  const item = def.kind === 'fodder' ? null : def.id
  if (def.regrowDays) {
    const growth = def.growDays - def.regrowDays
    return { plot: { ...p, growth, stage: Math.min(RIPE - 1, stageFor(def, growth)), regrown: true }, item, hay }
  }
  return { plot: clearPlot(p), item, hay }
}

/** ช่องกลับเป็นดินโล่งยังไม่ไถ (หลังเก็บพืชครั้งเดียว/ตัดต้นเหี่ยว/พายุ) */
export const clearPlot = (p: PlotState): PlotState => ({ id: p.id, tilled: false, wet: false, crop: null, stage: 0 })

/** พืชที่ร้านของชำขายในฤดูนี้: พืชพื้นฐาน + พืชปลดล็อกเมื่อส่งอีก 4 ชนิดของฤดูครบชนิดละ 60 */
export function grocerySeeds(season: Season, shipped: Record<string, number>): CropDef[] {
  const ofSeason = CROPS.filter((c) => c.kind === 'crop' && !c.greenhouseOnly && c.seasons.length === 1 && c.seasons[0] === season)
  const others = ofSeason.filter((c) => c.source !== 'unlock' && !c.bonus)
  const unlocked = others.every((c) => (shipped[c.id] ?? 0) >= UNLOCK_SHIPPED)
  return ofSeason.filter((c) => c.source === 'grocery' || (c.source === 'unlock' && unlocked))
}
