// กติกาเครื่องมือกับแปลงดิน (ตามเกมต้นฉบับ MK() บรรทัด 34277): พรวน → หว่าน → รด → เก็บ
import { CROP_NAME, RIPE_STAGE, TOOL_NAME } from '../data/farm'
import type { ToolId } from '../data/hud'
import type { PlotState } from './plot'

/** เครื่องมือที่แปลงนี้ต้องการตอนนี้ (null = รอโต ทำอะไรไม่ได้) */
export function neededTool(p: PlotState): ToolId | null {
  if (!p.tilled) return 'hoe'
  if (!p.crop) return 'seed'
  if (!p.wet) return 'can'
  return p.stage >= RIPE_STAGE ? 'sickle' : null
}

export interface ToolResult {
  plot: PlotState
  ok: boolean
  message: string
  /** พืชที่เก็บได้ (เข้ากระเป๋า 1 หน่วย) */
  harvested?: string
}

const ACTION: Record<ToolId, string> = { hoe: 'พรวนดิน', seed: 'หว่านเมล็ด', can: 'รดน้ำ', sickle: 'เก็บผล' }

/** ข้อความคำใบ้ของแปลงกับเครื่องมือที่ถือ ('' = ไม่มีอะไรให้ทำ) */
export function plotHint(p: PlotState, tool: ToolId): string {
  const need = neededTool(p)
  if (!need) return 'กำลังโต'
  return need === tool ? ACTION[need] : `ลองใช้${TOOL_NAME[need]}`
}

export function useToolOnPlot(p: PlotState, tool: ToolId, seed: string): ToolResult {
  const need = neededTool(p)
  if (!need) return { plot: p, ok: false, message: 'กำลังโต รอให้สุกก่อน' }
  if (need !== tool) return { plot: p, ok: false, message: `ลองใช้${TOOL_NAME[need]}` }
  switch (tool) {
    case 'hoe':
      return { plot: { ...p, tilled: true }, ok: true, message: 'พรวนดินแล้ว' }
    case 'seed':
      return { plot: { ...p, crop: seed, stage: 0 }, ok: true, message: `ปลูก${CROP_NAME[seed] ?? seed}แล้ว` }
    case 'can':
      return { plot: { ...p, wet: true }, ok: true, message: 'รดน้ำแล้ว' }
    case 'sickle':
      return {
        plot: { id: p.id, tilled: false, wet: false, crop: null, stage: 0 },
        ok: true,
        message: 'เก็บเข้ากระเป๋าแล้ว',
        harvested: p.crop!,
      }
  }
}
