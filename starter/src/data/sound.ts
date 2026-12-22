// ระดับและจังหวะเสียง (HARVEST_PLAN 13.3)
export const SOUND = {
  /** เพลงเบาลงตามสถานการณ์ */
  rainMusic: 0.6,
  indoorMusic: 0.7,
  /** เพลงกลางคืนตั้งแต่ชั่วโมงนี้ ถึงเช้า */
  nightFrom: 18,
  nightTo: 5,
  /** เสียงฝนยาว 2.4 วิ เล่นซ้ำซ้อนกันเล็กน้อย */
  rainEvery: 1.9,
  rainVolume: 0.5,
  /** ก้าวเดินทุกกี่เมตร (sys-music ข้อ 4: ห่างขึ้น 0.85 → 1.3 และเบาลง 0.35 → 0.18) */
  stride: 1.3,
  stepVolume: 0.18,
  /** เสียงติ๊ดตัวอักษร: เบาลง 0.1 → 0.045 และติ๊ดห่างกันอย่างน้อย blipGap วินาที (ไม่ใช่ทุกตัวอักษร) */
  voiceVolume: 0.045,
  blipGap: 0.11,
} as const

/** เสียงเหตุการณ์: ใช้เสียงแรกที่ฝั่งกราฟิกมีใน SFX ตัวท้ายเป็นเสียงตัวแทนที่มีอยู่แล้ว */
export const CUES = {
  refill: { ids: ['refill', 'water'], volume: 1 },
  canEmpty: { ids: ['canEmpty', 'click'], volume: 0.7 },
  doorWood: { ids: ['doorWood', 'step'], volume: 0.9 },
  doorSlide: { ids: ['doorSlide', 'brush'], volume: 0.6 },
  doorGlass: { ids: ['shopBell', 'bell'], volume: 0.5 },
  doorClose: { ids: ['doorClose', 'step'], volume: 0.4 },
  locked: { ids: ['locked', 'hammer'], volume: 0.25 },
  soak: { ids: ['soak', 'water'], volume: 0.35 },
} as const
export type CueId = keyof typeof CUES
