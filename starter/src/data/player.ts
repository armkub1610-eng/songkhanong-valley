// ค่าการเคลื่อนที่ของผู้เล่น (HARVEST_PLAN 3.2)
export const PLAYER = {
  // ขนาด/ความเร็วตามสเกลโลกของเกมต้นฉบับ (ตัวละครสูง ~2.2 หน่วย, เดิน 3.6 วิ่ง 6 หน่วย/วิ)
  // แผน 3.2 กำหนด 2.2/4.6 ม./วิ บนตาราง 1 ม. — จะปรับเมื่อกำหนดสเกลโลกสุดท้ายในเฟส 4
  radius: 0.32,
  height: 2.1,
  walkSpeed: 3.6,
  runSpeed: 6,
  /** เดินบนทางดิน ถนน ทางเท้า เร็วขึ้น (CAST_AND_TOWN 2.1) */
  pathBoost: 1.1,
  walkBand: [0.12, 0.6] as const, // แรงโยก: ต่ำกว่า = หยุด, ในช่วง = เดิน, สูงกว่า = ไล่ขึ้นถึงวิ่ง
  accelTime: 0.09,
  turnTime: 0.07,
  stepHeight: 0.25,
  interactRange: 1.35,
} as const

export const FIXED_DT = 1 / 60
