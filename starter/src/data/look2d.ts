// ค่าภาพของฟาร์ม 2D (docs/tasks/remodel-2d-farm.md เฟส 1, 2, 6, 7) — ปรับตัวเลขที่นี่ที่เดียว
/** ใช้ตัววาด 2D ไหม: ค่าตั้งต้น = ใช้; ?render=3d = ฉากเดิม (เก็บไว้จนกว่าตัวใหม่ผ่านตรวจ) */
export const FLAT_ENABLED = typeof location === 'undefined' || new URLSearchParams(location.search).get('render') !== '3d'

export const LOOK2D = {
  /** พิกเซลภาพต่อเมตร (1 ช่อง = 32×32) */
  px: 32,
  /** พิกเซลต่อความสูง 1 เมตรของป้ายที่ลอยเหนือวัตถุ */
  lift: 24,
  /** จอเป้าหมาย: เลือกตัวคูณจำนวนเต็มที่ทำให้เห็นใกล้ 640×360 ที่สุด (≈ 20×11 ช่อง) */
  view: [640, 360] as const,
  camera: { follow: 7, lead: 0.7, talk: 2.2 },
  /** ความเร็ว (ม./วิ) เฟส 7 */
  pace: { walk: 2.2, run: 4.6 },
  /** หันหน้าก่อนออกเดินจากท่ายืน (วินาที): แตะสั้น ๆ = หันอย่างเดียว */
  turnHold: 0.07,
  stopTime: 0.03,
  /** ความทึบของสิ่งที่บังผู้เล่น */
  fade: { alpha: 0.42, speed: 7 },
  shadow: { color: 0x1c3a44, alpha: 0.3 },
} as const

export const COLOR = {
  grass: 0x9ecf47, grassShadow: 0x578b39, foliage: 0x285e3a, water: 0x32a8b4, waterShadow: 0x176779,
  road: 0xe6bb78, sand: 0xffefd1, roof: 0xc96536, wood: 0xa86437, woodShadow: 0x633d2b, sky: 0x85dcff, ink: 0x3a2a26,
} as const

/** สีหญ้า 5 ระดับ (มืด → สว่าง) ต่อฤดู: ร้อนต้นปี ร้อน ฝน หนาว */
export const GRASS: [number, number, number, number, number][] = [
  [0x578b39, 0x7db33f, 0x92c643, 0x9ecf47, 0xb8de55],
  [0x5f8a35, 0x8ab03c, 0xa0c444, 0xafcf4b, 0xc9de5e],
  [0x447f3a, 0x64a540, 0x78b845, 0x86c44b, 0xa3d55a],
  [0x74813a, 0xa1a545, 0xb7b650, 0xc6c35a, 0xddd676],
]

/** แสงตามเวลา: [ชั่วโมง, สีคูณ, ความมืด 0–1 (เปิดไฟ/หิ่งห้อย), หมอก] — ระหว่างจุดผสมต่อเนื่อง */
export const DAYLIGHT: [number, number, number, number][] = [
  [0, 0x4a5fa8, 1, 0],
  [4.6, 0x4a5fa8, 1, 0.1],
  [5.4, 0xc99a94, 0.55, 0.55],
  [6.3, 0xffd9ac, 0.12, 0.7],
  [7.4, 0xfff0d2, 0, 0.18],
  [9, 0xffffff, 0, 0],
  [15.6, 0xffffff, 0, 0],
  [17, 0xffdf9e, 0, 0],
  [18.2, 0xffb97c, 0.18, 0],
  [18.9, 0xc58bb0, 0.6, 0],
  [20, 0x6a72b8, 0.95, 0],
  [21.5, 0x4a5fa8, 1, 0],
  [24, 0x4a5fa8, 1, 0],
]
/** สีคูณเพิ่มตามอากาศ และความหนาแน่นฝน (เม็ดต่อจอ) */
export const WEATHER_LOOK: Record<string, { tint: number; rain: number }> = {
  rain: { tint: 0xa9bccb, rain: 110 },
  storm: { tint: 0x7f93ab, rain: 220 },
  cloudy: { tint: 0xd8e0e4, rain: 0 },
}
