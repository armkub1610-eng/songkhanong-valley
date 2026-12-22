// ซูม 3 ระดับของฉาก 2D: ไกล / ปกติ / ใกล้ — ทุกระดับเป็นตัวคูณจำนวนเต็มของพิกเซลจอ ภาพพิกเซลคมเสมอ
// ตรรกะล้วน ไม่แตะ DOM (tests/unit/zoom2d.test.ts)

/** −1 ไกล · 0 ปกติ · 1 ใกล้ */
export type ZoomLevel = -1 | 0 | 1
export const ZOOM_NAME: Record<ZoomLevel, string> = { [-1]: 'ไกล', 0: 'ปกติ', 1: 'ใกล้' }
export const ZOOM = {
  /** เวลาเลื่อนเข้าระดับ (วินาที) */
  settle: 0.15,
  /** บีบนิ้วเกินระดับใกล้ได้เท่านี้ก่อนดีดกลับ */
  overshoot: 1.15,
  /** ล้อเมาส์: ผลรวม ln(ตัวคูณ) ที่นับเป็นหนึ่งขั้น และเวลาพักหลังเปลี่ยนขั้น (ms) */
  wheelStep: 0.12,
  wheelRestMs: 220,
} as const

export const clampLevel = (n: number): ZoomLevel => (n <= -1 ? -1 : n >= 1 ? 1 : 0)

/** ตัวคูณระดับปกติ: จำนวนเต็มที่ทำให้จอใกล้ view (480×270) ที่สุด */
export function baseScale(dw: number, dh: number, view: readonly [number, number]): number {
  const long = Math.max(dw, dh)
  const short = Math.min(dw, dh)
  return Math.max(1, Math.round(Math.min(long / view[0], short / view[1]) - 0.1))
}

/**
 * ตัวคูณของ [ไกล, ปกติ, ใกล้] (เรียงจากน้อยไปมาก) สำหรับจอ dw×dh พิกเซลจริง และแผนที่ bw×bh พิกเซลภาพ
 * ไกล = ปกติ − 1 แต่ต้องไม่เห็นเลยขอบแผนที่ ถ้าเห็นให้เท่าปกติ (จอเล็กมาก หรือห้องที่เล็กกว่าจอ)
 */
export function zoomScales(dw: number, dh: number, bw: number, bh: number, view: readonly [number, number]): [number, number, number] {
  const normal = baseScale(dw, dh, view)
  const far = normal - 1
  const fits = far >= 1 && Math.ceil(dw / far) <= bw && Math.ceil(dh / far) <= bh
  return [fits ? far : normal, normal, normal + 1]
}

/** ระดับที่ใกล้ตัวคูณ e ที่สุด (วัดแบบสัดส่วน) — เท่ากันให้ปกติก่อน */
export function nearestLevel(scales: readonly [number, number, number], e: number): ZoomLevel {
  let best: ZoomLevel = 0
  let gap = Math.abs(Math.log(e / scales[1]))
  for (const l of [-1, 1] as const) {
    const g = Math.abs(Math.log(e / scales[l + 1]))
    if (g < gap - 1e-9) [best, gap] = [l, g]
  }
  return best
}

/** ตัวคูณที่ใช้วาดจริงขณะเลื่อน: ระดับใหญ่สุดที่ไม่เกิน e — ภาพที่ขยายด้วย CSS จึงคลุมจอเสมอ (ไม่ย่อจนเห็นขอบ) */
export function renderScale(scales: readonly [number, number, number], e: number): number {
  let s = scales[0]
  for (const v of scales) if (v <= e * (1 + 1e-6)) s = v
  return s
}

/** ล้อเมาส์/ทัชแพด → ขั้นซูม: +1 = ถอยออก (ไกลขึ้น), −1 = เข้าใกล้, 0 = ยังไม่ครบขั้น */
export function createWheelStep(step: number = ZOOM.wheelStep, restMs: number = ZOOM.wheelRestMs) {
  let acc = 0
  let until = -Infinity
  return (logFactor: number, now: number): -1 | 0 | 1 => {
    if (now < until) return 0
    acc += logFactor
    if (Math.abs(acc) < step) return 0
    const d = acc > 0 ? 1 : -1
    acc = 0
    until = now + restMs
    return d
  }
}
