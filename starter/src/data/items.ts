// บัญชีของในเกม (HARVEST_PLAN 5, 6.3) — ราคา/ชื่อ/ชนิดอยู่ที่นี่ที่เดียว
// id ผลผลิตและเมล็ดตรงกับ docs/ASSETS.md (ผลผลิต = หมวด harvest, เมล็ด = "seed:<พืช>")
import { PRODUCT_PRICE, type Grade, type Product } from './animals'
import { CROPS } from './crops'

export { CROPS }

export type ItemKind = 'crop' | 'flower' | 'seed' | 'basket' | 'material' | 'product'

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

const PRODUCT_NAME: Record<Product, string> = { egg: 'ไข่', milk: 'นม', wool: 'ขนแกะ' }
const PRODUCT_COLOR: Record<Product, string> = { egg: '#f3e3c3', milk: '#fdfdf6', wool: '#efe9dc' }
const GRADE_NAME: Record<Grade, string> = { normal: '', good: ' (ดี)', excellent: ' (เยี่ยม)', gold: ' (ทอง)' }
/** ผลผลิตสัตว์: เกรดธรรมดา = "milk" เกรดอื่น = "milk-good"; ไข่มีแค่ธรรมดากับทอง */
const PRODUCT_ITEMS = (Object.keys(PRODUCT_PRICE) as Product[]).flatMap((p) =>
  (Object.keys(GRADE_NAME) as Grade[])
    .filter((g) => p !== 'egg' || g === 'normal' || g === 'gold')
    .map((g): ItemDef => ({ id: g === 'normal' ? p : `${p}-${g}`, name: PRODUCT_NAME[p] + GRADE_NAME[g], kind: 'product', sell: PRODUCT_PRICE[p][g], color: PRODUCT_COLOR[p] })),
)
/** ชนิดของผลผลิตไม่รวมเกรด ("milk-good" → "milk") */
export const baseItem = (id: string) => (ITEMS[id]?.kind === 'product' ? id.split('-')[0] : id)

export const SEEDS_PER_POUCH = 9
export const STACK_MAX = 99
export const BASKET = { id: 'basket', name: 'ตะกร้า', price: 4000, capacity: 30 } as const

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
  ...PRODUCT_ITEMS.map((p): [string, ItemDef] => [p.id, p]),
  [BASKET.id, { id: BASKET.id, name: BASKET.name, kind: 'basket', color: '#c49a5a' } satisfies ItemDef],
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
