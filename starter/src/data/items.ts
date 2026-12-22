// บัญชีของในเกม (HARVEST_PLAN 5, 6.3) — ราคา/ชื่อ/ชนิดอยู่ที่นี่ที่เดียว
// id ผลผลิตและเมล็ดตรงกับ docs/ASSETS.md (ผลผลิต = หมวด harvest, เมล็ด = "seed:<พืช>")
import { PRODUCT_PRICE, type Grade, type Product } from './animals'
import { CROPS } from './crops'
import { GIFT_WRAP, JEWELRY } from './gifts'
import { PAIR_KEY } from './story'
import { FISH, FISH_SIZE, ORES } from './gather'
import { WINE_GRADES } from './wine'
import { BURNT, RECIPES } from './home'

export { CROPS }

export type ItemKind = 'crop' | 'flower' | 'seed' | 'basket' | 'material' | 'product' | 'food' | 'pantry' | 'forage' | 'fish' | 'ore' | 'gift' | 'wine'

export interface ItemDef {
  id: string
  name: string
  kind: ItemKind
  /** ราคาขายต่อชิ้นผ่านกล่องส่งของ (ไม่มี = ไม่รับซื้อ) */
  sell?: number
  /** เมล็ด: พืชที่ปลูกได้ */
  crop?: string
  color: string
}

const PRODUCT_NAME: Record<Product, string> = { egg: 'ไข่', milk: 'นม', wool: 'ขนแกะ', mayo: 'มายองเนส', cheese: 'ชีส', yarn: 'ไหมพรม' }
const PRODUCT_COLOR: Record<Product, string> = { egg: '#f3e3c3', milk: '#fdfdf6', wool: '#efe9dc', mayo: '#f7edc0', cheese: '#ffcf4a', yarn: '#f0a8c0' }
const GRADE_NAME: Record<Grade, string> = { normal: '', good: ' (ดี)', excellent: ' (เยี่ยม)', gold: ' (ทอง)' }
/** ผลผลิตสัตว์: เกรดธรรมดา = "milk" เกรดอื่น = "milk-good"; ไข่มีแค่ธรรมดากับทอง */
const PRODUCT_ITEMS = (Object.keys(PRODUCT_PRICE) as Product[]).flatMap((p) =>
  (Object.keys(GRADE_NAME) as Grade[])
    .filter((g) => p !== 'egg' || g === 'normal' || g === 'gold')
    .map((g): ItemDef => ({ id: g === 'normal' ? p : `${p}-${g}`, name: PRODUCT_NAME[p] + GRADE_NAME[g], kind: 'product', sell: PRODUCT_PRICE[p][g], color: PRODUCT_COLOR[p] })),
)
/** ชนิดของผลผลิตไม่รวมเกรด ("milk-good" → "milk") */
export const baseItem = (id: string) => (ITEMS[id]?.kind === 'product' || ITEMS[id]?.kind === 'wine' ? id.split('-')[0] : id)

/** เครื่องปรุงจากร้านของชำ (ราคาตั้งเอง) */
export const PANTRY = { flour: { name: 'แป้ง', price: 50 }, oil: { name: 'น้ำมัน', price: 50 }, paste: { name: 'เครื่องแกง', price: 80 } } as const
/** ของป่า (HARVEST_PLAN 9.5, ราคาตั้งเอง) */
const FORAGE: [id: string, name: string, sell: number, color: string][] = [
  ['shoot', 'แอสพารากัสป่า', 50, '#c9b56a'],
  ['mushroom', 'เห็ด', 60, '#d9a066'],
  ['berries', 'ผลไม้ป่า', 40, '#b03a6a'],
  ['redherb', 'สมุนไพรแดง', 35, '#d6452b'],
  ['blueherb', 'สมุนไพรฟ้า', 45, '#4a8ac9'],
  ['greenherb', 'สมุนไพรเขียว', 30, '#5cb536'],
  ['honey', 'น้ำผึ้ง', 90, '#f0a020'],
  ['nipafruit', 'ยางเมเปิล', 45, '#7a5a3a'],
  ['seashell', 'เปลือกหอย', 30, '#f3d9c9'],
]

export const SEEDS_PER_POUCH = 9
export const STACK_MAX = 99
export const BASKET = { id: 'basket', name: 'ตะกร้า', price: 4000, capacity: 30 } as const

export const foodId = (recipe: string) => `food:${recipe}`
export const seedId = (crop: string) => `seed:${crop}`

export const ITEMS: Record<string, ItemDef> = Object.fromEntries([
  // ผลผลิต/ดอกไม้ที่เก็บได้ (หญ้าเลี้ยงสัตว์เข้าไซโลเป็นหญ้าแห้ง ไม่เป็นของในกระเป๋า)
  ...CROPS.filter((c) => c.kind !== 'fodder').map((c): [string, ItemDef] => [
    c.id,
    { id: c.id, name: c.name, kind: c.kind === 'flower' ? 'flower' : 'crop', sell: c.sell, color: c.color },
  ]),
  ...CROPS.map((c): [string, ItemDef] => [
    seedId(c.id),
    { id: seedId(c.id), name: `เมล็ด${c.name}`, kind: 'seed', crop: c.id, color: c.color },
  ]),
  ...FORAGE.map(([id, name, sell, color]): [string, ItemDef] => [id, { id, name, kind: 'forage', sell, color }]),
  ...ORES.map((o): [string, ItemDef] => [o.id, { id: o.id, name: o.name, kind: 'ore', sell: o.sell, color: o.color }]),
  // ปลา: "fish:tilapia" (เล็ก) "-m" (กลาง) "-l" (ใหญ่)
  ...FISH.flatMap((f) =>
    FISH_SIZE.map((s): [string, ItemDef] => [`fish:${f.id}${s.key}`, { id: `fish:${f.id}${s.key}`, name: `${f.name} (${s.name})`, kind: 'fish', sell: Math.round(f.sell * s.price), color: '#7fa8b8' }]),
  ),
  ...Object.entries(PANTRY).map(([id, p]): [string, ItemDef] => [id, { id, name: p.name, kind: 'pantry', color: '#e9d9b0' }]),
  // อาหาร: id ขึ้นต้น food: เพราะบางชื่อซ้ำกับพืช (chili)
  ...[...RECIPES, { ...BURNT, sell: undefined }].map((r): [string, ItemDef] => [foodId(r.id), { id: foodId(r.id), name: r.name, kind: 'food', sell: r.sell, color: '#e0a050' }]),
  ...PRODUCT_ITEMS.map((p): [string, ItemDef] => [p.id, p]),
  ...WINE_GRADES.map((w): [string, ItemDef] => [w.id, { id: w.id, name: w.name, kind: 'wine', sell: w.sell, color: '#7a1f3d' }]),
  [BASKET.id, { id: BASKET.id, name: BASKET.name, kind: 'basket', color: '#c49a5a' } satisfies ItemDef],
  [GIFT_WRAP.id, { id: GIFT_WRAP.id, name: GIFT_WRAP.name, kind: 'material', color: '#f0a8b8' } satisfies ItemDef],
  [JEWELRY.id, { id: JEWELRY.id, name: JEWELRY.name, kind: 'gift', sell: 1200, color: '#c9a8f0' } satisfies ItemDef],
  [PAIR_KEY.id, { id: PAIR_KEY.id, name: PAIR_KEY.name, kind: 'material', color: '#e9b84a' } satisfies ItemDef],
  ['wood', { id: 'wood', name: 'ไม้', kind: 'material', color: '#a9825a' } satisfies ItemDef],
])

export const itemName = (id: string) => ITEMS[id]?.name ?? id

/** ขนาดกระเป๋า (5.1): ช่องเครื่องมือ/ช่องของ ไม่รวม "ในมือ" อย่างละ 1 ช่อง */
export const BAG_SIZES = {
  small: { name: 'กระเป๋าเล็ก', tools: 2, items: 2, price: 0 },
  medium: { name: 'กระเป๋ากลาง', tools: 4, items: 4, price: 2500 },
  large: { name: 'กระเป๋าใหญ่', tools: 8, items: 8, price: 6000 },
} as const
export type BagSize = keyof typeof BAG_SIZES
export const BAG_ORDER: BagSize[] = ['small', 'medium', 'large']

/** ของติดตัวตอนเริ่มเกม: เครื่องมือ 3 ชิ้น + เมล็ดซองแรกที่ลุงเข่งให้ (4.5) */
export const START_KIT = { tools: ['can', 'hoe', 'sickle'], chest: ['axe', 'hammer'], seedCrop: 'radish', seeds: SEEDS_PER_POUCH } as const
