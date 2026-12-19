// สถานะแปลงดินขั้นต้นของ milestone เฟส 0 (เฟส 4 จะขยายเป็นไร่ตาราง)
export interface PlotState {
  id: string
  tilled: boolean
  wet: boolean
  crop: string | null
  stage: number
}

export const createPlot = (
  id: string,
  crop: string | null = null,
  stage = 0,
  tilled = crop !== null,
  wet = false,
): PlotState => ({ id, tilled: tilled || crop !== null, wet, crop, stage })

/** กุญแจที่ render ใช้ตัดสินว่าต้องสร้างแปลงใหม่หรือไม่ (Handoff หน้า 3) */
export function plotVisualKey(p: PlotState): string {
  return `${p.crop ?? '-'}|${p.stage}|${p.wet ? 'w' : 'd'}|${p.tilled ? 't' : 'f'}`
}

export function soilKind(p: PlotState): 'dry' | 'tilled' | 'wet' {
  return p.wet ? 'wet' : p.tilled ? 'tilled' : 'dry'
}
