// ค่าการบังคับ (HARVEST_PLAN 3.0 ฉบับปุ่มน้อย 7 ปุ่ม, 3.2, 3.3) — แก้ที่นี่ที่เดียว
export const CONTROLS = {
  /** เส้นแบ่งฝั่งจอย/ฝั่งกล้องของจอ (สัดส่วนความกว้าง) */
  split: 0.45,
  stick: { radius: 56, deadzone: 0.12, ringOpacity: 0.25, ringFadeMs: 150 },
  /** ขยับเกินนี้ = ลาก ไม่ใช่แตะ; แตะต้องปล่อยภายใน maxMs (กันนิ้วที่วางพักบนจอ) */
  tap: { movePx: 10, maxMs: 800 },
  doubleTapMs: 350,
  doubleTapPx: 40,
  /** กดค้างปุ่ม (วงล้อเลือก / โยนของ) */
  holdMs: 400,
  orbitPerPx: 0.005,
  /** ช่วงแรงโยก: ต่ำกว่า walkFrom = หยุด, ถึง runFrom = เดิน, เกินนั้นไล่ขึ้นถึงวิ่ง */
  walkFrom: 0.12,
  runFrom: 0.6,
  /** ปุ่มโปร่ง 70% จางเหลือ 35% เมื่อไม่ได้แตะ 4 วินาที */
  buttons: { opacity: 0.7, idleOpacity: 0.35, idleMs: 4000, scaleMin: 0.85, scaleMax: 1.2 },
  /** งบพื้นที่ปุ่มและแถบรวมกัน (สัดส่วนของจอ) */
  areaBudget: 0.12,
  vibrateMs: 10,
  /** เดินไปหาเป้าที่แตะ: เลิกเมื่อเกินเวลา (วินาที) */
  autoWalkTimeout: 6,
} as const

/** เครื่องมือในมือ: โผล่เฉพาะตอนใช้ (HARVEST_PLAN 3.0 "มือเปล่าเป็นท่าปกติ") */
export const TOOL_USE = {
  duration: 0.58,
  /** ผลของเครื่องมือเกิดเมื่อท่าเหลือเวลานี้ (ต้นฉบับ 0.22) */
  applyAt: 0.22,
  showTime: 0.12,
  hideTime: 0.15,
  linger: 1.5,
} as const
