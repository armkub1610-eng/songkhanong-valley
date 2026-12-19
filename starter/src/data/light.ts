// ค่าแสงตามเวลาและน้ำขึ้นลง (ตามเกมต้นฉบับ) — sim/daylight.ts และ render/sky.ts ใช้ร่วมกัน
export const LIGHT = {
  sunrise: 6,
  /** ความสว่างต่ำสุดตอนกลางคืน */
  minDay: 0.1,
  sunMax: 2.25,
  hemiBase: 0.58,
  hemiRange: 1.48,
  /** สีพื้นหลัง/หมอกตอนสว่างเต็ม คูณด้วยความสว่างกลางวัน */
  background: 0x77d4ff,
  tideZero: 8,
  /** ระดับผิวน้ำ = base + tide × amplitude + ripple × sin(2t) */
  water: { base: -0.32, amplitude: 0.078, ripple: 0.015 },
} as const
