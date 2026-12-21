// เนื้อเรื่องหลัก แต่งงาน ลูก และการประเมิน 3 ปี (HARVEST_PLAN 10.5, 12.5)
// ข้อความเรื่องเดิมทั้งหมดดึงจากเกมต้นฉบับด้วย scripts/extract-data.mjs (generated/story.json) — ไฟล์นี้มีแต่จังหวะเวลาและตัวเลข (ตั้งเอง)
import raw from './generated/story.json'
import type { SpiritTask } from './lotus'

export interface GateStory {
  place: string
  title: string
  who: string
  /** null = บานแรก: ซ่อมด้วยไม้ ไม่มีปริศนา */
  before: string | null
  /** สมุดที่เจอใต้บานประตู */
  note: string
  spot: string | null
  inspect: string | null
  choices: [string, string] | null
  answer: 0 | 1 | null
  after: string
}
export interface StoryText {
  /** บทนำ 4 หน้า (หน้า 2 มีให้เลือกคำสัญญา) */
  intro: string[]
  promises: [string, string]
  clues: string[]
  /** สมุดสีแดง 3 ตอน ({promise} = คำสัญญาที่เลือก) */
  book: string[]
  gates: GateStory[]
  /** {spouse} = ชื่อคู่ */
  wedding: { title: string; text: string }
  verdict: { pass: { title: string; text: string }; fail: { title: string; text: string } }
  /** 3 แบบ: ไม่มีใคร / มีเพื่อน / มีคู่ ({spouse} = บทของคู่) */
  epilogues: { title: string; text: string }[]
  /** บทส่งท้ายเดิมของคู่ที่ยังจีบได้ */
  epilogueSpouse: Record<string, string>
}
export const STORY = raw as unknown as StoryText

/** ประตูน้ำแต่ละบาน: เริ่มทำได้ตั้งแต่ [ปี, ฤดู 0–3, วัน] · จุดในเมืองรุ่นใหม่ · คนเปิดเรื่อง */
export const GATE_PLAN: { from: [year: number, season: number, day: number]; zone: string; who: string; wood?: number }[] = [
  { from: [1, 0, 5], zone: 'z01-farm', who: 'kheng', wood: 20 },
  { from: [1, 1, 3], zone: 'z02-riverside', who: 'lamiet' },
  { from: [1, 2, 6], zone: 'z05-nipa-forest', who: 'tong' },
  { from: [2, 0, 12], zone: 'z02-riverside', who: 'waew' },
  { from: [3, 0, 12], zone: 'z08-mudflat', who: 'kheng' },
]
/** เบาะแสของปู่ 7 ชิ้น: วันที่เริ่มได้ และคนที่ต้องคุย (null = หาเองในบ้าน) */
export const CLUE_PLAN: { fromDay: number; who: string | null }[] = [
  { fromDay: 2, who: null },
  { fromDay: 12, who: 'ploy' },
  { fromDay: 35, who: 'lamiet' },
  { fromDay: 70, who: 'tong' },
  { fromDay: 125, who: 'waew' },
  { fromDay: 190, who: 'pan' },
  { fromDay: 250, who: 'yaibua' },
]
/** สมุดแดงแต่ละตอน: แต้มพลอยที่ได้, และเงื่อนไขของตอนที่ 3 */
export const BOOK = { points: 70, ployAt: 210 } as const

// ---------- แต่งงาน ----------
export const PAIR_KEY = { id: 'pairkey', name: 'กุญแจคู่', price: 1000 } as const
export const MARRIAGE = {
  /** ขอแล้วจัดงานอีกกี่วัน */
  wait: 7,
  /** แขก: คนที่สนิทถึงสัดส่วนนี้ */
  guestAt: 0.3,
  /** ทำอาหารเช้าโดยเฉลี่ยกี่วันครั้ง */
  breakfastEvery: 3,
  breakfasts: ['food:rice', 'food:warmmilk', 'food:toast', 'food:porridge', 'food:pancake'],
  /** ไม่คุยทั้งวัน / กลับดึก (หลังเที่ยงคืน) นับวันละ 1; ครบเท่านี้หัวใจเริ่มลด */
  neglectAt: 3,
  neglectLoss: 15,
  /** ครบเท่านี้ = งอน (ไม่ช่วยงาน ไม่ทำกับข้าว) */
  sulkAt: 7,
  /** คุยหรือให้ของ ลดความน้อยใจลงวันละเท่านี้ */
  mend: 2,
} as const
/** งานบ้านที่คู่แต่ละคนช่วยทุกเช้า */
export const SPOUSE_HELP: Record<string, { task: SpiritTask; count: number }> = {
  ploy: { task: 'harvest', count: 8 },
  ing: { task: 'animals', count: 6 },
  rin: { task: 'water', count: 9 },
  june: { task: 'harvest', count: 8 },
  bua: { task: 'animals', count: 10 },
  maprang: { task: 'water', count: 15 },
}
// ---------- ลูก ----------
export const CHILD = {
  /** วันหลังแต่งจึงรู้ข่าว แล้วอีกกี่วันคลอด */
  news: 30,
  birth: 60,
  /** อายุที่เริ่มคลาน / เดินและพูด (1 ปี = 120 วัน) */
  crawl: 60,
  walk: 120,
  heartPerPlay: 0.2,
  heartMax: 10,
} as const

// ---------- ประเมิน 3 ปี ----------
export const EVALUATION = {
  years: 3,
  /** เต็ม 100: สี่หมวด หมวดละ 25 */
  pass: 50,
  farm: { shipped: 1500, animals: 8, builds: 5, points: [10, 5, 10] },
  community: { friendAt: 0.5, friends: 12, festivals: 25, points: [15, 10] },
  water: 5,
  family: { spouse: 15, child: 5, house: 5 },
} as const
