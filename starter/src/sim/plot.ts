// สถานะช่องดินหนึ่งช่อง (HARVEST_PLAN 6.2): รก → โล่ง → ไถ → หว่าน → รด → โต → สุก → (เก็บซ้ำ)
export type Debris = 'weed' | 'stone' | 'twig' | 'stump' | 'boulder'

export interface PlotState {
  id: string
  tilled: boolean
  wet: boolean
  crop: string | null
  /** ระยะที่ตาเห็น 0–3 (3 = สุก) — คำนวณจาก growth ทุกครั้งที่โต */
  stage: number
  /** จำนวนวันที่โตแล้ว (นับเฉพาะวันที่ได้น้ำจืดพอ) */
  growth?: number
  /** เคยเก็บแล้วและกำลังออกผลรอบใหม่ (พืชเก็บซ้ำ) */
  regrown?: boolean
  /** เหี่ยว/เฉา: ต้องตัดทิ้งด้วยเคียว */
  withered?: boolean
  /** ความเค็ม (‰) ของน้ำที่รดวันนี้ (ไม่มี = น้ำจืด/ฝน) */
  wetSalt?: number
  /** จำนวนวันติดกันที่ถูกรดด้วยน้ำเค็มเกินเกณฑ์ */
  saltDays?: number
  /** เศษซากที่ต้องเก็บก่อนไถ (ช่องที่ยังรก) */
  debris?: Debris | null
  /** จำนวนครั้งที่ต้องฟัน/ทุบอีก (ตอไม้ ก้อนหินใหญ่) — ไม่มี = ครั้งเดียวหมด */
  debrisHp?: number
}

/** ช่องในเรือนกระจก: ปลูกได้ทุกฤดู ไม่โดนฝน พายุ หรือการเปลี่ยนฤดู */
export const isGreenhousePlot = (id: string): boolean => id.startsWith('gh')

export const createPlot = (
  id: string,
  crop: string | null = null,
  stage = 0,
  tilled = crop !== null,
  wet = false,
): PlotState => ({ id, tilled: tilled || crop !== null, wet, crop, stage })

/** ชื่อระยะที่ใช้ขอชิ้นงานจาก registry (หมวด flowers): seedling young growing ripe regrowth spent */
export function visualStage(p: PlotState): string {
  if (p.withered) return 'spent'
  if (p.regrown && p.stage < 3) return 'regrowth'
  return ['seedling', 'young', 'growing', 'ripe'][Math.min(3, Math.max(0, p.stage))]
}

/** กุญแจที่ render ใช้ตัดสินว่าต้องสร้างแปลงใหม่หรือไม่ (Handoff หน้า 3) */
export function plotVisualKey(p: PlotState): string {
  return `${p.crop ?? '-'}|${visualStage(p)}|${p.wet ? 'w' : 'd'}|${p.tilled ? 't' : 'f'}|${p.debris ?? ''}`
}

export function soilKind(p: PlotState): 'dry' | 'tilled' | 'wet' {
  return p.wet ? 'wet' : p.tilled ? 'tilled' : 'dry'
}
