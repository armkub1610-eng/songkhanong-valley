// กติกาเครื่องมือกับแปลงดิน (ตามเกมต้นฉบับ MK() บรรทัด 34277): พรวน → หว่าน → รด → เก็บ
// เฟส 3: เมล็ดเป็น "ของ" ในมือ ไม่ใช่เครื่องมือ — หว่านด้วยการกดใช้ขณะถือเมล็ด
import { CROP_NAME, RIPE_STAGE, TOOL_NAME } from '../data/farm'
import type { ToolId } from '../data/hud'
import type { PlotState } from './plot'

export type PlotNeed = ToolId | 'sow'

/** สิ่งที่แปลงนี้ต้องการตอนนี้ (null = รอโต ทำอะไรไม่ได้) */
export function plotNeed(p: PlotState): PlotNeed | null {
  if (!p.tilled) return 'hoe'
  if (!p.crop) return 'sow'
  if (!p.wet) return 'can'
  return p.stage >= RIPE_STAGE ? 'sickle' : null
}

export const NEED_HINT: Record<PlotNeed, string> = {
  hoe: `ลองใช้${TOOL_NAME.hoe}`,
  sow: 'ถือเมล็ดไว้ในมือแล้วกดใช้ (ปุ่มสลับของ)',
  can: `ลองใช้${TOOL_NAME.can}`,
  sickle: `ลองใช้${TOOL_NAME.sickle}`,
}

export interface ToolResult {
  plot: PlotState
  ok: boolean
  message: string
  /** พืชที่เก็บได้ 1 หน่วย */
  harvested?: string
}

export function useToolOnPlot(p: PlotState, tool: ToolId): ToolResult {
  const need = plotNeed(p)
  if (!need) return { plot: p, ok: false, message: 'กำลังโต รอให้สุกก่อน' }
  if (need !== tool) return { plot: p, ok: false, message: NEED_HINT[need] }
  switch (tool) {
    case 'hoe':
      return { plot: { ...p, tilled: true }, ok: true, message: 'พรวนดินแล้ว' }
    case 'can':
      return { plot: { ...p, wet: true }, ok: true, message: 'รดน้ำแล้ว' }
    case 'sickle':
      return {
        plot: { id: p.id, tilled: false, wet: false, crop: null, stage: 0 },
        ok: true,
        message: `เก็บ${CROP_NAME[p.crop!] ?? p.crop}แล้ว`,
        harvested: p.crop!,
      }
  }
}

/** หว่านเมล็ดลงแปลงที่พรวนแล้วและยังว่าง */
export function sowPlot(p: PlotState, crop: string): ToolResult {
  if (plotNeed(p) !== 'sow') return { plot: p, ok: false, message: p.tilled ? 'แปลงนี้มีพืชอยู่แล้ว' : NEED_HINT.hoe }
  return { plot: { ...p, crop, stage: 0 }, ok: true, message: `ปลูก${CROP_NAME[crop] ?? crop}แล้ว` }
}
