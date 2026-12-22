// มิตรภาพ ของขวัญ สีหน้า ฟองอารมณ์ (CAST_AND_TOWN 4, 5.1; HARVEST_PLAN 10.1, 10.3) — ข้อมูลล้วน
import type { Season } from './calendar'

export type GiftLevel = 'loved' | 'liked' | 'neutral' | 'disliked' | 'hated'
export type Face = 'normal' | 'smile' | 'shy' | 'sad' | 'angry' | 'surprised'
export type Bubble = 'heart' | 'note' | 'dots' | 'sweat' | 'anger' | 'surprise'

export const FRIENDSHIP = {
  /** ชาวบ้านทั่วไป 0–100, คู่จีบ 0–700 (HARVEST_PLAN 10.1) */
  max: 100,
  maxCandidate: 700,
  /** คุยครั้งแรกของวัน: คู่จีบ +4 บนสเกล 0–700 (CAST_AND_TOWN 5.1); คนทั่วไปใช้สเกล 0–100 จึงคงไว้ +1 (HARVEST_PLAN 10.1) */
  talk: 1,
  talkCandidate: 4,
  /** แต้มของขวัญต่อครั้ง (CAST_AND_TOWN 5.1 — เจ้าของเกมตัดสิน 19 ธ.ค. 2026) */
  gift: { loved: 20, liked: 8, neutral: 2, disliked: -6, hated: -16 } as Record<GiftLevel, number>,
  /** วันเกิด: ผลบวกคูณ 2 (CAST_AND_TOWN 5.1) */
  birthdayMultiplier: 2,
  /**
   * แต้มขั้นต่ำของแต่ละสี: "ม่วง→แดง ทุก 140" บนสเกล 0–700 (CAST_AND_TOWN 5.1)
   * ตีความ: ดำ = ยังไม่มีแต้มเลย, ม่วงเริ่มเมื่อมีแต้ม, แล้วขยับทุก 140 จนแดงที่ 700 พอดี
   */
  heartAt: { black: 0, purple: 1, blue: 140, green: 280, yellow: 420, orange: 560, red: 700 },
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

/**
 * ชื่อของในตารางความชอบ → ของจริงในเกม (id ตรงตัว หรือ "หมวด:" = ทั้งหมวด, "*-l" = ลงท้ายด้วย)
 * ชื่อที่ไม่อยู่ที่นี่และไม่มีใน ITEMS คือของที่ยังไม่มีในเกม (มีเทสต์จดรายชื่อไว้)
 */
export const GIFT_ALIAS: Record<string, string[]> = {
  herb: ['redherb', 'greenherb', 'blueherb'],
  'blue-herb': ['blueherb'],
  'bamboo-shoot': ['shoot'],
  'wild-fruit': ['berries', 'nipafruit'],
  shell: ['seashell'],
  'pretty-shell': ['seashell'],
  fish: ['kind:fish'],
  'big-fish': ['*-l'],
  ore: ['kind:ore'],
  'scale-ore': ['flake'],
  'hot-spring-egg': ['food:springegg'],
  'grilled-fish': ['food:grill'],
  'crispy-omelette': ['food:omelet'],
  'meal:khanom-jak': ['food:nipa'],
  sweets: ['food:cake', 'food:pudding', 'food:icecream', 'food:pancake', 'food:jam', 'food:tart', 'food:pie', 'food:muffin'],
  'fried-food': ['food:fritter', 'food:chips'],
  rotten: ['food:burnt'],
}
/** ห่อของขวัญ (HARVEST_PLAN 10.1): ผลบวก ×1.5 ใช้กระดาษ 1 แผ่น — ราคาตั้งเอง */
export const GIFT_WRAP = { id: 'giftwrap', name: 'กระดาษห่อของขวัญ', price: 60, multiplier: 1.5 } as const
/** เครื่องประดับจากแร่ประกายคลอง ทำที่อู่ช่างบูรณ์ (ราคาตั้งเอง) */
export const JEWELRY = { id: 'jewelry', name: 'เครื่องประดับประกายลำธาร', ore: 'shimmer', fee: 1500 } as const

/** สนิทถึงสัดส่วนนี้ของแต้มเต็ม → สอนสูตรอาหาร / ลดราคาในร้านตัวเอง (ตั้งเอง) */
export const FRIEND_PERK = { recipeAt: 0.4, discountAt: 0.7, discount: 0.1 } as const
/** สูตรที่แต่ละคนสอนเมื่อสนิท (ตั้งเอง ตามอาชีพ) */
export const FRIEND_RECIPE: Record<string, string> = {
  pen: 'curry', natee: 'porridge', lamiet: 'nipa', chan: 'stirfry', niam: 'pickles', waew: 'tea', kheng: 'grill', saeng: 'chili', ladda: 'stew', yaibua: 'biscuit',
  phanadet: 'wrap', bua: 'pudding', ing: 'soup', rin: 'salad', ploy: 'cake', june: 'fritter', maprang: 'pasta', taphan: 'roast', busaba: 'lemonade', khram: 'smoothie',
}

/** ชื่อผู้เล่นตั้งต้น (ใช้แทน {player} ในบท) จนกว่าจะมีหน้าตั้งชื่อตอนเริ่มเกม */
export const PLAYER_NAME_DEFAULT = 'ต้นกล้า'
