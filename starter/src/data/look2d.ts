// ค่าภาพของฟาร์ม 2D (docs/tasks/remodel-2d-farm.md เฟส 1, 2, 6, 7) — ปรับตัวเลขที่นี่ที่เดียว
/** ใช้ตัววาด 2D ไหม: ค่าตั้งต้น = ใช้; ?render=3d = ฉากเดิม (เก็บไว้จนกว่าตัวใหม่ผ่านตรวจ) */
export const FLAT_ENABLED = typeof location === 'undefined' || new URLSearchParams(location.search).get('render') !== '3d'

export const LOOK2D = {
  /** พิกเซลภาพต่อเมตร (1 ช่อง = 32×32) */
  px: 32,
  /** พิกเซลต่อความสูง 1 เมตรของป้ายที่ลอยเหนือวัตถุ */
  lift: 24,
  /** จอเป้าหมาย: ตัวคูณจำนวนเต็มที่ใกล้ 480×270 ที่สุด — ผู้เล่น 64 px สูงราว 1/4 จอเท่าภาพมาตรฐาน v3 */
  view: [480, 270] as const,
  camera: { follow: 7, /** จุดกลางจออยู่เหนือเท้าผู้เล่นกี่ px: เห็นยอดไม้กับอาคารด้านบนมากกว่าพื้นด้านล่าง แบบภาพมาตรฐาน */ up: 44, lead: 0.7, talk: 2.2 },
  /** ระยะ (ม.) ต่อเวลาท่าเดิน/วิ่ง 1 วินาที: จังหวะก้าวตามระยะจริง ความเร็วใช้ PLAYER ชุดเดียวกับโหมดเดิม */
  stride: { walk: 2.7, run: 5 },
  /** ความทึบของสิ่งที่บังผู้เล่น */
  fade: { alpha: 0.4, speed: 7, /** ของที่สูงเกินนี้ (px) จางเองเมื่อบังผู้เล่น */ tall: 44 },
  shadow: { color: 0x1c3a44, alpha: 0.3 },
} as const

export const COLOR = {
  grass: 0x9ecf47, grassShadow: 0x578b39, foliage: 0x285e3a, water: 0x32a8b4, waterShadow: 0x176779,
  road: 0xfdca57, sand: 0xffefd1, roof: 0xc96536, wood: 0xa86437, woodShadow: 0x633d2b, sky: 0x85dcff, ink: 0x3a2a26,
} as const

/** ของที่เปลี่ยนตามฤดู [ผลิ ร้อน ร่วง หนาว]: null = ไม่วาดในฤดูนั้น · ใบเมเปิลร่วงมีเฉพาะใบไม้ร่วง */
export const SEASONAL: Record<string, (string | null)[]> = {
  'small@0': [null, null, 'small@0', null],
  'small@1': [null, null, 'small@1', null],
  lupine: ['lupine', 'lupine', 'lupine', null],
  daisy: ['daisy', 'daisy', 'daisy', null],
  snapdragon: ['snapdragon', 'snapdragon', 'snapdragon', null],
  hydrangea: ['hydrangea', 'hydrangea', 'hydrangea', 'bush-green'],
  // หน้าหนาวไม่มีดอกบาน: พุ่มเหลือใบเคลือบน้ำแข็ง บัวหลบใต้น้ำ ดอกหญ้าในสนามไม่มี
  lotus: ['lotus', 'lotus', 'lotus', null],
  'lotus-c': ['lotus-c', 'lotus-c', 'lotus-c', null],
  'bush-flower': ['bush-flower', 'bush-flower', 'bush-flower', 'bush-green'],
  'bush-yellow': ['bush-yellow', 'bush-yellow', 'bush-yellow', null],
  'bush-gold': ['bush-gold', 'bush-gold', 'bush-gold', null],
  wild: ['wild', 'wild', 'wild', null],
  'decor@1': ['decor@1', 'decor@1', 'decor@1', null],
  'decor@2': ['decor@2', 'decor@2', 'decor@2', null],
  // แปลงในทุ่งสัตว์: เก็บเกี่ยวหมดก่อนหน้าหนาว
  'plant-corn@3': ['plant-corn@2', 'plant-corn@3', 'plant-corn@3', null],
  'plant-fodder@3': ['plant-fodder@3', 'plant-fodder@3', 'plant-fodder@3', null],
  'plant-sunflower@3': ['plant-sunflower@3', 'plant-sunflower@3', 'plant-sunflower@4', null],
  'barrel-sun': ['barrel-sun', 'barrel-sun', 'barrel-sun', 'barrel'],
  'barrel-flower': ['barrel-flower', 'barrel-flower', 'barrel-flower', 'barrel'],
}

/** สีหญ้า 5 ระดับ (มืด → สว่าง) ต่อฤดู: ใบไม้ผลิ ร้อน ใบไม้ร่วง หนาว (เข้ากับ 2d-v3/tiles/seasons-grass.png) */
export const GRASS: [number, number, number, number, number][] = [
  [0x4c7b10, 0x80a013, 0xa5b60f, 0xbcc80e, 0xdce03a],
  [0x2f6b1c, 0x5a9418, 0x7cb01c, 0x93c424, 0xbbdc42],
  [0x7a4a10, 0xa8701a, 0xc88a1e, 0xdc9c28, 0xf0bc4a],
  [0x5c8068, 0x86a68a, 0xa4c0a4, 0xb8d0b6, 0xd6e6d2],
]

/** แสงตามเวลา: [ชั่วโมง, สีคูณพื้น, ความมืด 0–1 (เปิดไฟ/หิ่งห้อย), หมอก] — ระหว่างจุดผสมต่อเนื่อง
 * สีคูณวัดจากฉาก v3 เทียบเช้า: ทรายเย็น ×(1, .8, .72) · ทรายคืน ×(.55, .56, 1.3) */
export const DAYLIGHT: [number, number, number, number][] = [
  // กลางคืนมืดอุ่นแบบ 2d-v3/scenes/zone-a-farm-night.png: ดินและอิฐเป็นน้ำตาลเทา ใบไม้เขียวเข้ม แสงโคมสีอำพัน
  [0, 0x81828f, 1, 0],
  [4.6, 0x81828f, 1, 0.1],
  [5.4, 0xc9a08c, 0.55, 0.5],
  [6.3, 0xffdcb0, 0.12, 0.6],
  [7.4, 0xfff4dc, 0, 0.15],
  [9, 0xffffff, 0, 0],
  [15.6, 0xffffff, 0, 0],
  [17, 0xffd79c, 0, 0],
  [18.2, 0xf6b892, 0.25, 0],
  [18.9, 0xd49c80, 0.6, 0],
  [20, 0x948a90, 0.95, 0],
  [21.5, 0x81828f, 1, 0],
  [24, 0x81828f, 1, 0],
]
/** ของที่ตั้งบนพื้น (คน ต้นไม้ ผัก) รับสีแสงเพียงส่วนนี้ — ภาพมาตรฐานคืนยังเห็นสีตัวละครชัด */
export const LIT = 0.7
/** ม่านสีบนพื้นตอนมืด (คูณกับความมืด 0–1) */
export const NIGHT_WASH = { color: 0x16203c, alpha: 0.24 } as const
/** สีคูณเพิ่มตามอากาศ และความหนาแน่นฝน (เม็ดต่อจอ) */
export const WEATHER_LOOK: Record<string, { tint: number; rain: number }> = {
  rain: { tint: 0xa9bccb, rain: 110 },
  storm: { tint: 0x7f93ab, rain: 220 },
  fog: { tint: 0xdfe6e4, rain: 0 },
  blizzard: { tint: 0xc4d2e4, rain: 0 },
}
