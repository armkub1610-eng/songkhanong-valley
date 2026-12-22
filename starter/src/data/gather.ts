// เครื่องมือ 5 ระดับ เหมือง ตกปลา ของป่า เครื่องแปรรูป (HARVEST_PLAN 5.3, 7, 9.3–9.5) — ตัวเลขที่แผนไม่กำหนดเขียนว่า "ตั้งเอง"
import type { Season } from './calendar'
import type { Weather } from './weather'

// ---------- เครื่องมือ ----------
export type LevelTool = 'hoe' | 'can' | 'sickle' | 'axe' | 'hammer' | 'rod'
export const LEVEL_NAME = ['', 'เก่า', 'ทองแดง', 'เงิน', 'ทอง', 'ดาวลำธาร'] as const
export const MAX_LEVEL: Record<LevelTool, number> = { hoe: 5, can: 5, sickle: 5, axe: 5, hammer: 5, rod: 3 }
/** แร่และค่าจ้างของการขึ้นไประดับ 2, 3, 4, 5 */
export const UPGRADE = [
  { ore: 'copper', fee: 1000 },
  { ore: 'silver', fee: 2000 },
  { ore: 'gold', fee: 3500 },
  { ore: 'canalstar', fee: 6000 },
] as const
export const UPGRADE_DAYS = 3
/** ความชำนาญต่อการใช้ 1 ครั้ง (%) — ตั้งเอง: 50 ครั้งต่อระดับ */
export const SKILL_PER_USE = 2
/** ผังช่องของแต่ละระดับชาร์จ [กว้าง, ลึกไปข้างหน้า] */
export const PATTERN: Record<'hoe' | 'can' | 'sickle', readonly [across: number, forward: number][]> = {
  hoe: [[1, 1], [1, 2], [1, 3], [1, 5], [3, 3]],
  can: [[1, 1], [3, 1], [3, 2], [3, 3], [3, 5]],
  sickle: [[1, 1], [3, 1], [3, 3], [5, 3], [5, 5]],
}
export const CAN_CAPACITY = [0, 20, 30, 40, 55, 70] as const
/** จำนวนครั้งที่ต้องฟัน/ทุบ ตามระดับเครื่องมือ (0 = ยังทำไม่ได้) */
export const HITS = { stump: [0, 0, 6, 3, 2, 1], boulder: [0, 0, 9, 5, 3, 2], rock: [0, 3, 2, 2, 1, 1] } as const
/** กดค้างเท่านี้วินาทีต่อการชาร์จ 1 ระดับ */
export const CHARGE_SECONDS = 0.45

// ---------- แร่และเหมือง ----------
export const ORES = [
  { id: 'scrap', name: 'แร่ขยะ', sell: 1, color: '#6a5a4a' },
  { id: 'copper', name: 'แร่ทองแดง', sell: 15, color: '#d9793f' },
  { id: 'silver', name: 'แร่เงิน', sell: 20, color: '#e9eef2' },
  { id: 'gold', name: 'แร่ทอง', sell: 30, color: '#f6c431' },
  { id: 'canalstar', name: 'แร่ดาวลำธาร', sell: 45, color: '#7fd8f0' },
  { id: 'flake', name: 'แร่เกล็ดน้ำ', sell: 60, color: '#8fd0d8' },
  { id: 'shimmer', name: 'แร่ประกายลำธาร', sell: 60, color: '#c9a8f0' },
] as const
export type MineId = 'yard' | 'tide'
export const MINE_NAME: Record<MineId, string> = { yard: 'เหมืองท้ายโรงตีเหล็ก', tide: 'เหมืองน้ำลด' }
export const MINE = {
  floors: 30,
  shortcut: 5,
  /** ขุดปากหลุมกี่ครั้งถึงลงได้ (ตั้งเอง) */
  digs: 2,
  /** โอกาสตกลงไปหลายชั้น และจำนวนชั้นมากสุด (ตั้งเอง) */
  fallChance: 0.15,
  fallMax: 3,
  /** หินธรรมดามีโอกาสได้แร่ขยะ; เหมืองน้ำลดมีโอกาสได้แร่พิเศษแทนแร่ปกติ (ตั้งเอง) */
  scrapChance: 0.35,
  specialChance: 0.4,
  cells: { cols: 6, rows: 5 },
} as const

// ---------- เครื่องแปรรูป ----------
export type Machine = 'mayo' | 'cheese' | 'yarn'
export const MACHINES: Record<Machine, { name: string; from: 'egg' | 'milk' | 'wool'; house: 'coop' | 'barn' }> = {
  mayo: { name: 'เครื่องทำมายองเนส', from: 'egg', house: 'coop' },
  cheese: { name: 'เครื่องทำชีส', from: 'milk', house: 'barn' },
  yarn: { name: 'เครื่องปั่นไหม', from: 'wool', house: 'barn' },
}
export const MACHINE_COST = { money: 18000, ore: 'flake', count: 1 } as const

// ---------- ปลา (ราคาตั้งเอง) ----------
export type Water = 'canal' | 'pond' | 'mouth' | 'forest'
export const WATER_NAME: Record<Water, string> = { canal: 'ลำธาร', pond: 'บ่อปลา', mouth: 'ปากลำธาร', forest: 'บึงบัวสาย' }
export interface FishDef {
  id: string
  name: string
  at: Water[]
  sell: number
  seasons?: Season[]
  time?: 'day' | 'night'
  weather?: Weather[]
  legend?: boolean
}
export const FISH: FishDef[] = [
  { id: 'tilapia', name: 'ปลาเทราต์', at: ['canal', 'pond'], sell: 40 },
  { id: 'carp', name: 'ปลาไน', at: ['pond', 'forest'], sell: 45 },
  { id: 'catla', name: 'ปลาสเตอร์เจียน', at: ['canal'], sell: 95, seasons: ['summer', 'autumn'] },
  { id: 'climbingperch', name: 'ปลาซันฟิช', at: ['canal', 'pond'], sell: 55, weather: ['rain', 'fog'] },
  { id: 'mullet', name: 'ปลากระบอก', at: ['mouth', 'canal'], sell: 55 },
  { id: 'needlefish', name: 'ปลาไพค์', at: ['canal'], sell: 35 },
  { id: 'goby', name: 'ปลาคาร์ปเงิน', at: ['canal', 'mouth'], sell: 80, time: 'night' },
  { id: 'eel', name: 'ปลาไหล', at: ['pond', 'forest'], sell: 110, time: 'night' },
  { id: 'pangasius', name: 'ปลาดุกแม่น้ำ', at: ['canal'], sell: 80, seasons: ['spring', 'summer', 'winter'] },
  { id: 'trevally', name: 'ปลาบาส', at: ['mouth'], sell: 120, seasons: ['summer'] },
  { id: 'pomfret', name: 'ปลาเฮอริง', at: ['mouth'], sell: 140, seasons: ['autumn', 'winter'] },
  { id: 'snapper', name: 'ปลาสแนปเปอร์แดง', at: ['mouth'], sell: 160, seasons: ['spring', 'autumn'] },
  { id: 'mackerel', name: 'ปลาซาร์ดีน', at: ['mouth'], sell: 60 },
  { id: 'archer', name: 'ปลาเพิร์ช', at: ['mouth', 'canal'], sell: 65, time: 'day' },
  { id: 'featherback', name: 'ปลาวอลอาย', at: ['canal', 'forest'], sell: 130, seasons: ['spring', 'autumn'] },
  { id: 'loach', name: 'ปลาโลช', at: ['forest'], sell: 45 },
  { id: 'ray', name: 'ปลากระเบน', at: ['mouth'], sell: 180, time: 'night' },
  { id: 'betta', name: 'ปลาสติกเกิลแบ็ก', at: ['pond', 'forest'], sell: 75, seasons: ['spring', 'summer'] },
  { id: 'moonfin', name: 'ครีบจันทร์', at: ['mouth'], sell: 1200, seasons: ['autumn'], time: 'night', legend: true },
  { id: 'sunscale', name: 'เกล็ดตะวัน', at: ['canal'], sell: 1200, seasons: ['summer'], time: 'day', weather: ['sun'], legend: true },
  { id: 'reedking', name: 'ราชาดงกก', at: ['pond'], sell: 1000, seasons: ['spring'], weather: ['rain'], legend: true },
  { id: 'fogcarp', name: 'ไนหมอก', at: ['forest'], sell: 1100, seasons: ['winter'], weather: ['fog'], legend: true },
  { id: 'pearlray', name: 'กระเบนมุก', at: ['mouth'], sell: 1500, seasons: ['winter'], time: 'night', legend: true },
  { id: 'thunderbarb', name: 'ปลาสายฟ้า', at: ['canal'], sell: 1300, seasons: ['summer', 'autumn'], weather: ['rain'], legend: true },
]
export const FISH_BY: Record<string, FishDef> = Object.fromEntries(FISH.map((f) => [f.id, f]))
/** ขนาด: โอกาส ตัวคูณราคา (ตั้งเอง) */
export const FISH_SIZE = [
  { key: '', name: 'เล็ก', chance: 0.55, price: 1 },
  { key: '-m', name: 'กลาง', chance: 0.33, price: 1.5 },
  { key: '-l', name: 'ใหญ่', chance: 0.12, price: 2.2 },
] as const
export const FISHING = { legendChance: 0.04, junkChance: 0.1, junk: ['รองเท้าเก่า', 'กระป๋อง', 'ขวดเปล่า'], nightFrom: 18, nightTo: 6, greenFrom: 27, greenTo: 76, snap: 98, seconds: 22 } as const
/** จุดตกปลาในโซน: "โซน:ป้าย" → แหล่งน้ำ */
export const FISH_SPOTS: Record<string, Water> = {
  'z01-farm:pier': 'canal',
  'z01-farm:pond': 'pond',
  'z08-mudflat:fishing': 'mouth',
  'z08-mudflat:pier': 'mouth',
  'z06-mountain:lotus-pond': 'forest',
}

// ---------- ของป่า ----------
/** จุดเก็บที่เดินถึงได้จริง (หาจากตารางเดินของโซน มีเทสต์คุม) */
export const FORAGE_SPOTS: Record<string, [x: number, z: number][]> = {
  'z05-nipa-forest': [[-20.4, -4.4], [-20.6, -0.6], [-6, -2.2], [-24.6, -8.4], [-28, 0.4], [-24, 8.6], [-16, 11], [-28, 13.6], [-10.6, 16.8], [1.4, 11], [8.6, 14.6], [10, 8.6], [12, -1.4], [11, -9.4], [22.6, -6.4], [27.6, -9], [27.4, 0], [22.4, 9], [28, 13.4], [21, 17]],
  'z04-forest': [[8, -8.6], [16.4, -4.6], [22, -8], [-9, -10], [-16.6, -7], [-12, -2.6], [-27.6, 8], [-15.6, 10], [-7, 12.4], [27.4, 1], [23.4, 11.4], [14.6, 3.8], [-28, -8], [18, 18.6]],
  'z06-mountain': [[-24.6, 17], [-6, 12.4], [12.6, 17], [26.8, 11.6], [24.8, -4.4], [-28, 3.2], [13.6, -1.6], [-16, -18.6], [2, -20.4], [23.4, -17], [-27, -14.4]],
  'z08-mudflat': [[-30, 3.4], [-15, 6.4], [-24, 8.6], [16.4, 1.4], [24.4, -7], [-6.4, 6.4]],
  'z07-ranch': [[-31, 6], [-22.4, 9.4], [-11.4, 6], [16.4, 9.8], [31.6, 6.2], [16.8, -4.4]],
}
export const FORAGE_TABLE: Record<string, Record<Season, string[]>> = {
  'z04-forest': { spring: ['shoot', 'greenherb', 'mushroom'], summer: ['berries', 'redherb', 'nipafruit'], autumn: ['mushroom', 'honey', 'blueherb'], winter: ['blueherb'] },
  'z06-mountain': { spring: ['shoot', 'greenherb', 'mushroom'], summer: ['berries', 'redherb', 'nipafruit'], autumn: ['mushroom', 'honey', 'blueherb'], winter: ['blueherb'] },
  'z08-mudflat': { spring: ['seashell'], summer: ['seashell'], autumn: ['seashell'], winter: ['seashell'] },
}
/** ดอกไม้ป่าตามฤดู (หน้าหนาวไม่บาน) */
const WILD_FLOWERS: Record<Season, string[]> = { spring: ['marigold', 'zinnia', 'jasmine'], summer: ['sunflower', 'jasmine'], autumn: ['butterflypea', 'ixora'], winter: [] }
/** จุดในฉากที่ยังไม่มีของ: จำนวนจุดที่มีของรวมทุกโซนเท่าแผนที่เดิม (รายได้ของป่าไม่เปลี่ยน) */
const NOTHING: Record<Season, string[]> = { spring: [], summer: [], autumn: [], winter: [] }
const idle = (from: number, to: number) => Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [from + i, { kinds: NOTHING }]))
/**
 * จุดที่มีของชนิดของตัวเอง (ลำดับจุดใน FORAGE_SPOTS → ของตามฤดู) ไม่ใช้ตารางรวมของโซน
 * sure = มีทุกเช้าไม่ต้องสุ่ม: รอบบ่อน้ำอุ่น 3 จุด (เจ้าของเกมสั่ง 22 ธ.ค. 2026 11:17)
 */
export const FORAGE_OWN: Record<string, Record<number, { kinds: Record<Season, string[]>; sure?: boolean }>> = {
  // รอบบ่อน้ำอุ่น 3 จุดทุกวัน
  'z05-nipa-forest': {
    0: { sure: true, kinds: { spring: ['shoot'], summer: ['berries'], autumn: ['mushroom'], winter: ['blueherb'] } },
    1: { sure: true, kinds: { spring: ['greenherb', 'mushroom'], summer: ['redherb'], autumn: ['honey', 'blueherb'], winter: ['blueherb'] } },
    2: { sure: true, kinds: { ...WILD_FLOWERS, winter: ['blueherb'] } },
    ...idle(3, 19),
  },
  // ทุ่งดอกไม้ป่า 3 จุดแรก ที่เหลือเป็นของป่าตามฤดู
  'z04-forest': Object.fromEntries([0, 1, 2].map((i) => [i, { kinds: WILD_FLOWERS }])),
  'z06-mountain': { 0: { kinds: WILD_FLOWERS }, ...idle(6, 10) },
  'z07-ranch': Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [i, { kinds: WILD_FLOWERS, sure: i < 2 }])),
}
/** โอกาสที่จุดหนึ่งมีของในวันนั้น (ตั้งเอง) */
export const FORAGE_CHANCE = { normal: 0.65, wet: 0.4, winter: 0.25 } as const

/** แช่บ่อน้ำอุ่น (4.3): ต่อ 30 นาทีในเกม */
export const SOAK = { minutes: 30, energy: 30, fatigue: 20 } as const

/** ตอไม้และท่อนไม้ในป่าเมเปิล: ผ่าได้วันละครั้งต่อจุด ได้ไม้เข้ากองไม้ (เท่าตอไม้ในไร่) */
export const STUMP = { zone: 'z04-forest', wood: 1 } as const
