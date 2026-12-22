// บ่อน้ำอุ่นเนินเมเปิล (HARVEST_PLAN โน้ต "บ่อน้ำอุ่นลงแช่ได้" ข้อ 3) — ข้อมูลล้วน; พลัง/ล้าต่อ 30 นาทีอยู่ที่ SOAK ใน data/gather.ts
export const SPRING = {
  /** เปิด 06:00–24:00 ทุกวัน */
  open: 6 * 60,
  close: 24 * 60,
  /** ระหว่างแช่: 30 นาทีในเกมต่อ 3 วินาทีจริง */
  gameMinutesPerSecond: 10,
  winterBonus: 1.5,
  /** ไข่สุกใน 1 ชั่วโมงในเกม; ลงบ่อพร้อมกันได้กี่ฟอง (ตั้งเอง) */
  eggMinutes: 60,
  eggMax: 9,
  /** ไข่ที่สุกแล้วเก็บได้เป็น */
  eggItem: 'food:springegg',
} as const
/** ชาวบ้านที่มาแช่ตามกิจวัตร: ช่วงเวลา (ชั่วโมง) — ต้องเป็นคนที่ว่างและที่พักผ่อนอยู่โซน B (ตั้งเอง) */
export const SOAKERS: Record<string, [from: number, to: number]> = { ing: [17, 20], nuan: [18, 20], pan: [18, 20] }
/** เสียงน้ำตก: ดังสุดในระยะ near เมตร เงียบเมื่อเกิน far เมตร */
export const WATERFALL = { near: 3, far: 22 } as const
