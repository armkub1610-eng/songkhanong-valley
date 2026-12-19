// ค่าการเคลื่อนที่ของผู้เล่น (HARVEST_PLAN 3.2)
export const PLAYER = {
  radius: 0.28,
  height: 1.5,
  walkSpeed: 2.2,
  runSpeed: 4.6,
  walkBand: [0.12, 0.6] as const, // แรงโยก: ต่ำกว่า = หยุด, ในช่วง = เดิน, สูงกว่า = ไล่ขึ้นถึงวิ่ง
  accelTime: 0.09,
  turnTime: 0.07,
  stepHeight: 0.25,
  interactRange: 1.6,
} as const

export const FIXED_DT = 1 / 60
