// เสียงตอนตัวอักษรไหล (HARVEST_PLAN 13.2) — โปรไฟล์ต่อคน; คนที่ไม่ระบุใช้ค่าคงที่ที่คำนวณจาก id
export interface Voice {
  /** ความถี่กลาง (Hz) */
  pitch: number
  /** ช่วงสุ่มสูงต่ำ (สัดส่วนของ pitch) */
  range: number
  wave: OscillatorType
  /** ความยาวเสียงต่อครั้ง (วินาที) */
  length: number
}

const VOICES: Record<string, Voice> = {
  ploy: { pitch: 420, range: 0.08, wave: 'sine', length: 0.06 },
  ing: { pitch: 540, range: 0.08, wave: 'sine', length: 0.06 },
  rin: { pitch: 250, range: 0.03, wave: 'triangle', length: 0.06 },
  june: { pitch: 580, range: 0.12, wave: 'triangle', length: 0.04 },
  maprang: { pitch: 400, range: 0.05, wave: 'triangle', length: 0.05 },
  bua: { pitch: 470, range: 0.12, wave: 'triangle', length: 0.06 },
  kheng: { pitch: 160, range: 0.05, wave: 'triangle', length: 0.08 },
}

export function voiceOf(id: string): Voice {
  const own = VOICES[id]
  if (own) return own
  let h = 7
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 997
  return { pitch: 200 + (h % 23) * 15, range: 0.04 + (h % 5) * 0.015, wave: h % 2 ? 'sine' : 'triangle', length: 0.05 + (h % 3) * 0.01 }
}

/** ตัวอักษรต่อวินาที */
export const TEXT_SPEED = { slow: 18, mid: 30, fast: 60, instant: Infinity } as const
export type TextSpeed = keyof typeof TEXT_SPEED
export const TEXT_SPEED_NAME: Record<TextSpeed, string> = { slow: 'ช้า', mid: 'กลาง', fast: 'เร็ว', instant: 'ทันที' }
/** หยุดหายใจหลังเว้นวรรค / ท้ายประโยค (วินาที) */
export const TEXT_PAUSE = { space: 0.06, end: 0.22 } as const
