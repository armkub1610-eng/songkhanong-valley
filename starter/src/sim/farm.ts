// กติกาเครื่องมือกับช่องดิน (HARVEST_PLAN 6.2): เก็บเศษซาก → ไถ → หว่าน → รด → เก็บ/ตัดทิ้ง
// เมล็ดเป็น "ของ" ในมือ ไม่ใช่เครื่องมือ — หว่านด้วยการกดใช้ขณะถือเมล็ด
import type { Season } from '../data/calendar'
import { CROP } from '../data/crops'
import { FIELD, TOOL_NAME } from '../data/farm'
import { HITS } from '../data/gather'
import type { ToolId } from '../data/hud'
import { canSow, clearPlot, harvestPlot, isRipe } from './crops'
import { isGreenhousePlot, type Debris, type PlotState } from './plot'

export type PlotNeed = ToolId | 'sow'

/** เครื่องมือที่ใช้เก็บเศษซากแต่ละชนิด */
export const DEBRIS_TOOL: Record<Debris, ToolId> = { weed: 'sickle', stone: 'hammer', twig: 'axe', stump: 'axe', boulder: 'hammer' }
export const DEBRIS_NAME: Record<Debris, string> = { weed: 'วัชพืช', stone: 'หินเล็ก', twig: 'กิ่งไม้', stump: 'ตอไม้', boulder: 'ก้อนหินใหญ่' }

/** สิ่งที่ช่องนี้ต้องการตอนนี้ (null = รอโต ทำอะไรไม่ได้) */
export function plotNeed(p: PlotState): PlotNeed | null {
  if (p.debris) return DEBRIS_TOOL[p.debris]
  if (!p.tilled) return 'hoe'
  if (!p.crop) return 'sow'
  if (p.withered || isRipe(p)) return 'sickle'
  return p.wet ? null : 'can'
}

/** ผลสุกที่เก็บด้วยมือเปล่าได้ */
export const pickable = (p: PlotState): boolean => !p.debris && !!p.crop && !p.withered && isRipe(p) && CROP[p.crop]?.kind !== 'fodder'

export const needHint = (need: PlotNeed): string =>
  need === 'sow' ? 'ถือเมล็ดไว้ในมือแล้วกดใช้ (ปุ่มสลับของ)' : `ลองใช้${TOOL_NAME[need]}`

export interface ToolResult {
  plot: PlotState
  ok: boolean
  message: string
  /** ของที่เก็บได้ 1 หน่วย (ผลผลิต ดอกไม้ หรือไม้จากกิ่งไม้) */
  item?: string
  /** จำนวนของที่ได้ (ไม่ระบุ = 1) */
  itemCount?: number
  /** หญ้าแห้งที่ได้ (ตัดหญ้าเลี้ยงสัตว์) */
  hay?: number
}

/** ใช้เครื่องมือกับช่อง — level = ระดับเครื่องมือ (ไม่ระบุ = ตอไม้/หินใหญ่ลดครั้งละ 1) */
export function useToolOnPlot(p: PlotState, tool: ToolId, level?: number): ToolResult {
  const need = plotNeed(p)
  if (!need) return { plot: p, ok: false, message: 'กำลังโต รอให้สุกก่อน' }
  if (need !== tool) return { plot: p, ok: false, message: needHint(need) }
  if (p.debris) {
    const debris = p.debris
    // ตอไม้/ก้อนหินใหญ่ต้องฟันหรือทุบหลายครั้ง
    // ความแรงต่อครั้งตามระดับ (5.3); ไม่ระบุระดับ = ครั้งละ 1
    let hit = 1
    if (level !== undefined && (debris === 'stump' || debris === 'boulder')) {
      const hits = HITS[debris][level]
      if (!hits) return { plot: p, ok: false, message: `${DEBRIS_NAME[debris]}ต้องใช้${TOOL_NAME[tool]}ทองแดงขึ้นไป (โรงตีเหล็กแบรม)` }
      hit = FIELD.hits[debris] / hits
    }
    const left = (p.debrisHp ?? 1) - hit
    if (left > 1e-6) return { plot: { ...p, debrisHp: left }, ok: true, message: `${DEBRIS_NAME[debris]}ยังไม่แตก (อีก ${Math.ceil(left / hit - 1e-6)} ครั้ง)` }
    const { debrisHp: _hp, ...rest } = p
    return { plot: { ...rest, debris: null }, ok: true, message: `เก็บ${DEBRIS_NAME[debris]}แล้ว`, item: debris === 'twig' || debris === 'stump' ? 'wood' : undefined, itemCount: debris === 'stump' ? FIELD.stumpWood : 1 }
  }
  switch (tool) {
    case 'hoe':
      return { plot: { ...p, tilled: true }, ok: true, message: 'พรวนดินแล้ว' }
    case 'can':
      return { plot: { ...p, wet: true }, ok: true, message: 'รดน้ำแล้ว' }
    case 'sickle': {
      const def = CROP[p.crop!]
      if (p.withered) return { plot: clearPlot(p), ok: true, message: `ตัด${def?.name ?? 'ต้น'}ที่เหี่ยวทิ้งแล้ว` }
      const h = harvestPlot(p)
      return { plot: h.plot, ok: true, message: h.hay ? 'ตัดหญ้าได้หญ้าแห้ง' : `เก็บ${def.name}แล้ว`, item: h.item ?? undefined, hay: h.hay || undefined }
    }
    default:
      return { plot: p, ok: false, message: needHint(need) }
  }
}

/** หว่านเมล็ดลงช่องที่พรวนแล้วและยังว่าง (ต้องตรงฤดู ฤดูหนาวปลูกกลางแจ้งไม่ได้) */
export function sowPlot(p: PlotState, crop: string, season: Season): ToolResult {
  if (plotNeed(p) !== 'sow') return { plot: p, ok: false, message: p.crop ? 'ช่องนี้มีพืชอยู่แล้ว' : needHint(plotNeed(p) ?? 'hoe') }
  const allowed = canSow(crop, season, isGreenhousePlot(p.id))
  if (!allowed.ok) return { plot: p, ok: false, message: allowed.reason! }
  return { plot: { ...p, crop, stage: 0, growth: 0, regrown: undefined, withered: undefined }, ok: true, message: `ปลูก${CROP[crop].name}แล้ว` }
}
