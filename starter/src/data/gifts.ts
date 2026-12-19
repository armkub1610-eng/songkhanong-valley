// มิตรภาพ ของขวัญ สีหน้า ฟองอารมณ์ (CAST_AND_TOWN 4, 5.1; HARVEST_PLAN 10.1, 10.3) — ข้อมูลล้วน
import type { Season } from './calendar'

export type GiftLevel = 'loved' | 'liked' | 'neutral' | 'disliked' | 'hated'
export type Face = 'normal' | 'smile' | 'shy' | 'sad' | 'angry' | 'surprised'
export type Bubble = 'heart' | 'note' | 'dots' | 'sweat' | 'anger' | 'surprise'

export const FRIENDSHIP = {
  /** ชาวบ้านทั่วไป 0–100, คู่จีบ 0–700 (HARVEST_PLAN 10.1) */
  max: 100,
  maxCandidate: 700,
  /** คุยครั้งแรกของวัน */
  talk: 1,
  talkCandidate: 2,
  /**
   * แต้มของขวัญ: ใช้มาตรา HARVEST_PLAN 10.1 (สเกลเดียวกับเกณฑ์สีหัวใจ 100 ต่อสี และตัวเลือกฉากหัวใจ +30/−10)
   * CAST_AND_TOWN 5.1 เขียน +800/+300/+50/−300/−800 ซึ่งเกินเพดาน 700 ของสเกลนี้ — จดเป็นข้อขัดแย้งใน PROGRESS รอเจ้าของเกมตัดสิน
   */
  gift: { loved: 16, liked: 6, neutral: 2, disliked: -6, hated: -16 } as Record<GiftLevel, number>,
  /** วันเกิด: ผลบวกคูณ 2 (CAST_AND_TOWN 5.1) */
  birthdayMultiplier: 2,
  /** สีหัวใจ 7 สี (HARVEST_PLAN 10.3): แต้มขั้นต่ำของแต่ละสี */
  heartAt: { black: 0, purple: 100, blue: 200, green: 300, yellow: 400, orange: 500, red: 600 },
  bubbleSeconds: 1.2,
} as const

/** ปฏิกิริยาตอนรับของ 5 ระดับ (CAST_AND_TOWN 5.1) — ท่า 3D เป็นชื่อคลิปที่ฝั่งกราฟิกทำ */
export const GIFT_REACTION: Record<GiftLevel, { face: Face; bubble: Bubble; pose: string | null; label: string }> = {
  loved: { face: 'shy', bubble: 'heart', pose: 'gift-loved', label: 'ชอบมาก' },
  liked: { face: 'smile', bubble: 'note', pose: 'gift-liked', label: 'ชอบ' },
  neutral: { face: 'normal', bubble: 'dots', pose: null, label: 'เฉย ๆ' },
  disliked: { face: 'sad', bubble: 'sweat', pose: 'gift-disliked', label: 'ไม่ชอบ' },
  hated: { face: 'angry', bubble: 'anger', pose: 'gift-hated', label: 'เกลียด' },
}
/** ให้ซ้ำคนเดิมวันเดียวกัน: ตกใจ + บทตามเอกสาร ไม่ได้แต้ม */
export const GIFT_REPEAT = { face: 'surprised' as Face, bubble: 'surprise' as Bubble, line: 'วันนี้ให้แล้วนี่' }

/** ของที่ทุกคนเกลียด: วัชพืช หญ้าป่า หิน กิ่งไม้ ขยะ ของเน่า — ยกเว้นบัวผันกับเดช (เอาไปให้สัตว์กิน = เฉย ๆ) */
export const UNIVERSAL_HATED = ['weed', 'wildgrass', 'stone', 'twig', 'trash', 'rotten']
export const HATED_EXEMPT = ['bua', 'phanadet']

export interface GiftPrefs {
  birthday: { season: Season; day: number }
  loved: string[]
  liked: string[]
  disliked: string[]
  hated: string[]
  /** ชอบของทั้งหมวด (เช่น ดอกไม้ทุกชนิด ผักทุกชนิดที่ปลูกเอง) */
  likedKinds?: ('crop' | 'flower')[]
  /** ไม่ชอบของทั้งหมวด */
  dislikedKinds?: ('crop' | 'flower')[]
}

// รายการของคู่จีบ 6 คน (ตาราง CAST_AND_TOWN หัวข้อ 4) — id ของที่ยังไม่มีในเกม (เห็ด นม แร่ ปลา อาหาร ฯลฯ) ใส่ไว้ล่วงหน้า จะมีผลเมื่อของนั้นเข้าเกม
export const GIFT_PREFS: Record<string, GiftPrefs> = {
  ploy: {
    birthday: { season: 'spring', day: 12 },
    loved: ['mushroom', 'rice-in-banana-leaf', 'cassia-flower'],
    liked: ['herb', 'bamboo-shoot', 'meal:lemongrass', 'morningglory'],
    likedKinds: ['flower'],
    disliked: ['fish', 'ore', 'chili'],
    hated: ['trash', 'weed'],
  },
  ing: {
    birthday: { season: 'spring', day: 24 },
    loved: ['meal:lemongrass', 'jasmine', 'hot-spring-egg'],
    liked: ['milk', 'herb', 'wild-fruit', 'cucumber', 'meal:khanom-jak'],
    disliked: ['ore', 'bait', 'fried-food'],
    hated: ['trash', 'poison-mushroom'],
  },
  rin: {
    birthday: { season: 'autumn', day: 17 },
    loved: ['blue-herb', 'big-fish', 'milk-gold'],
    liked: ['vegetable-juice', 'tomato', 'mushroom', 'egg', 'honey'],
    disliked: ['sweets', 'corn'],
    dislikedKinds: ['flower'],
    hated: ['trash', 'poison-mushroom'],
  },
  june: {
    birthday: { season: 'summer', day: 15 },
    loved: ['grilled-fish', 'jewelry', 'nipa-soda'],
    liked: ['corn', 'chili', 'eggplant', 'pretty-shell', 'papaya-salad'],
    disliked: ['milk', 'meal:khanom-jak', 'herb'],
    hated: ['trash', 'weed'],
  },
  bua: {
    birthday: { season: 'summer', day: 3 },
    loved: ['crispy-omelette', 'corn', 'milk'],
    liked: ['egg', 'carrot', 'fodder', 'honey', 'wild-fruit'],
    disliked: ['jewelry', 'ore', 'fish'],
    hated: ['trash', 'poison-mushroom'],
  },
  maprang: {
    birthday: { season: 'winter', day: 8 },
    loved: ['tomato', 'scale-ore', 'radish'],
    liked: ['herb', 'shell', 'vegetable-juice', 'fertilizer'],
    likedKinds: ['crop'],
    disliked: ['sweets', 'jewelry', 'fried-food'],
    hated: ['trash', 'weed'],
  },
}

/** ชื่อผู้เล่นตั้งต้น (ใช้แทน {player} ในบท) จนกว่าจะมีหน้าตั้งชื่อตอนเริ่มเกม */
export const PLAYER_NAME_DEFAULT = 'ต้นกล้า'
