// กติกาเทศกาล 20 งาน (HARVEST_PLAN 11): ที่จัดตามประกาศใน docs/content/festivals.json, เวลา รางวัล และตัวเลขมินิเกม "ตั้งเอง" ทั้งหมด
import type { AnimalKind } from './animals'
import type { ZoneKey } from './town'

/** สิ่งที่ผู้เล่นทำในงาน */
export type FestivalPlay = 'circle' | 'tea' | 'date' | 'sweets' | 'race' | 'swim' | 'mud' | 'flute' | 'dish' | 'stew' | 'animal' | 'fetch' | 'thanks' | 'summary'
export interface FestivalRule {
  zone: ZoneKey
  /** เวลาจัดงาน (ชั่วโมง) */
  hours: [from: number, to: number]
  play: FestivalPlay
  /** ลงแข่งได้ตั้งแต่ปีนี้ (ปีแรกบางงานได้แค่ดู) */
  fromYear?: number
  animal?: AnimalKind
}
const DAY: [number, number] = [10, 17]
const EVENING: [number, number] = [18, 23]
export const FESTIVAL_RULE: Record<string, FestivalRule> = {
  newyear: { zone: 'F', hours: [7, 14], play: 'circle' },
  tea: { zone: 'H', hours: [13, 17], play: 'tea' },
  flowers: { zone: 'F', hours: DAY, play: 'date' },
  sweets: { zone: 'F', hours: [6, 20], play: 'sweets' },
  rowing: { zone: 'E', hours: DAY, play: 'race', fromYear: 2 },
  feast: { zone: 'F', hours: DAY, play: 'dish' },
  opening: { zone: 'E', hours: DAY, play: 'swim', fromYear: 2 },
  hen: { zone: 'C', hours: DAY, play: 'animal', animal: 'hen' },
  mud: { zone: 'E', hours: DAY, play: 'mud', fromYear: 2 },
  cow: { zone: 'C', hours: DAY, play: 'animal', animal: 'cow' },
  fireworks: { zone: 'E', hours: EVENING, play: 'date' },
  bells: { zone: 'D', hours: EVENING, play: 'flute' },
  harvest: { zone: 'F', hours: DAY, play: 'stew' },
  moon: { zone: 'H', hours: EVENING, play: 'date' },
  regatta: { zone: 'E', hours: DAY, play: 'race', fromYear: 2 },
  sheep: { zone: 'C', hours: DAY, play: 'animal', animal: 'sheep' },
  dog: { zone: 'F', hours: DAY, play: 'fetch' },
  thanks: { zone: 'A', hours: [6, 20], play: 'thanks' },
  stars: { zone: 'F', hours: EVENING, play: 'date' },
  farewell: { zone: 'H', hours: [16, 24], play: 'summary' },
}

/** จุดร่วมงานของแต่ละโซน: ที่ว่างกลางลาน ไม่ทับที่ยืนของชาวบ้าน */
export const FESTIVAL_SPOT = { A: [-10.5, 1.2], B: [-4, 4], C: [6, 2.9], D: [0, 16.4], E: [-11, 1.6], F: [0, 4.6], G: [11, 3], H: [-3, -14.6] } as const

/** ทักคนในงานครั้งแรกของงานนั้น: ชาวบ้าน / คู่จีบ (คนละสเกล) */
export const FESTIVAL_POINTS = { greet: 2, greetCandidate: 8, sweets: 3, sweetsCandidate: 16, stew: 2, stewCandidate: 8 } as const

/** มินิเกมจังหวะ: จำนวนจังหวะ วินาทีต่อจังหวะ ปุ่มที่ใช้ และระดับคู่แข่ง (0–1) */
export interface RhythmRule {
  beats: number
  gap: number
  keys: number
  rivals: string[]
  strength: [low: number, high: number]
}
export const RHYTHM: Record<'race' | 'swim' | 'flute' | 'fetch', RhythmRule> = {
  race: { beats: 24, gap: 0.8, keys: 2, rivals: ['natee', 'jet', 'saeng', 'it', 'phanadet'], strength: [0.5, 0.88] },
  /** ปุ่ม 0 = จ้วง, ทุกจังหวะที่ 4 = ปุ่ม 1 หายใจ */
  swim: { beats: 28, gap: 0.65, keys: 2, rivals: ['jet', 'natee', 'chit', 'dao', 'hin'], strength: [0.5, 0.88] },
  /** วงร่วม: ไม่มีคู่แข่ง */
  flute: { beats: 20, gap: 0.6, keys: 3, rivals: [], strength: [0, 0] },
  fetch: { beats: 5, gap: 2.2, keys: 1, rivals: ['chan', 'jet', 'taphan', 'piak'], strength: [0.45, 0.85] },
}
/** กดห่างจังหวะไม่เกินกี่วินาที: เป๊ะ (1 แต้ม) / พอใช้ (0.6) — กดเกินหักครั้งละ extra */
export const RHYTHM_WINDOW = { perfect: 0.09, good: 0.2, goodScore: 0.6, extra: 0.3 } as const

export interface Prize {
  money?: number
  coins?: number
  item?: string
}
/** รางวัลที่ 1–3 */
export const PRIZE: Record<string, Prize[]> = {
  rowing: [{ money: 3000, coins: 300 }, { money: 1000, coins: 150 }, { coins: 60 }],
  regatta: [{ money: 4000, coins: 500 }, { money: 1500, coins: 200 }, { coins: 80 }],
  opening: [{ money: 2000 }, { money: 800 }, {}],
  mud: [{ money: 1500 }, { money: 500 }, {}],
  feast: [{ money: 2500, item: 'food:cake' }, { money: 800 }, {}],
  hen: [{ money: 1500 }, {}, {}],
  cow: [{ money: 3000 }, {}, {}],
  sheep: [{ money: 2500 }, {}, {}],
  dog: [{ money: 1500, item: 'jewelry' }, { money: 500 }, {}],
}

/** เหรียญงานแข่งเรือ: ซื้อ ทายผล อัตราจ่ายตามโอกาสชนะ */
export const RACE_COINS = { price: 10, maxBuy: 100, maxBet: 100 } as const
export const BOATS = [
  { id: 'kingfisher', name: 'กระเต็น', chance: 0.4, pays: 2 },
  { id: 'nipa', name: 'ใบเมเปิล', chance: 0.3, pays: 3 },
  { id: 'lotus', name: 'บัวสาย', chance: 0.2, pays: 4 },
  { id: 'mudskipper', name: 'กบบึง', chance: 0.1, pays: 8 },
] as const

/** ประกวดสัตว์: คะแนน = หัวใจ×7 + เกรด + ดวง; คู่แข่งเก่งขึ้นตามปีจนถึงเพดาน */
export const SHOW = { perHeart: 7, champion: 8, luck: 10, rivals: 3, rivalFrom: 45, rivalSpread: 22, perYear: 3, rivalMax: 78 } as const
/** ประชันสำรับ: คะแนน = ราคา + จำนวนวัตถุดิบ + ดวงของกรรมการ */
export const COOKOFF = { priceFor60: 450, perNeed: 7, luck: 12, rivals: ['pen', 'lamiet', 'khram'], rivalFrom: 42, rivalSpread: 28 } as const
/** แกงหม้อรวม: รสของวัตถุดิบ */
export const STEW: { great: number; good: number; kinds: Record<string, number>; villagers: [low: number, high: number] } = {
  great: 9,
  good: 4,
  kinds: { crop: 4, product: 4, fish: 3, forage: 3, food: 1, pantry: 1, flower: -2, seed: -3, ore: -8, material: -8, gift: -8, basket: -8 },
  villagers: [3, 7],
}
/** ศึกปาโคลน: 5 เลน 45 วินาที */
export const MUD = { lanes: 5, seconds: 45, throwEvery: 0.9, reload: 0.5, flight: 0.7, teams: [6, 16] as [number, number] } as const
/** วันหมาสวน: ข้าวตังต้องสนิทถึงเท่านี้จึงลงแข่งได้ */
export const DOG_HEART = 3
/** วันขอบคุณ: คนที่สนิทถึงสัดส่วนนี้เอาขนมมาแขวนหน้าประตู */
export const THANKS = { at: 0.5, max: 6, foods: ['food:nipa', 'food:biscuit', 'food:muffin', 'food:pancake', 'food:jam', 'food:buns'] } as const
/** เช้าปีใหม่: วงคนหนุ่มสาว (ที่เหลือคือวงผู้ใหญ่) */
export const YOUNG = ['ploy', 'ing', 'rin', 'june', 'bua', 'maprang', 'it', 'jet', 'natee', 'phakin', 'dao', 'pan', 'busaba', 'phanadet', 'saeng', 'nueng', 'khram', 'chit']
