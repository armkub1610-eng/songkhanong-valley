// บัญชีของในเกม (HARVEST_PLAN 5, 6.3) — ราคา/ชื่อ/ชนิดอยู่ที่นี่ที่เดียว
// id ผลผลิตและเมล็ดตรงกับ docs/ASSETS.md (ผลผลิต = หมวด harvest, เมล็ด = "seed:<พืช>")
import type { Season } from './calendar'

export type ItemKind = 'crop' | 'seed' | 'basket'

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

interface CropRow {
  id: string
  name: string
  season: Season
  /** ราคาซองเมล็ด 1 ซอง (หว่านได้ 9 ช่อง) */
  seedPrice: number
  sell: number
  color: string
}

/** พืชที่ร้านของชำขายเมล็ดตามฤดู (ตาราง 6.3 ส่วน "ร้านของชำ") — วันโต/เก็บซ้ำจะใช้ในเฟส 4 */
export const CROPS: CropRow[] = [
  { id: 'radish', name: 'หัวไชเท้า', season: 'spring', seedPrice: 100, sell: 55, color: '#f3efe6' },
  { id: 'morningglory', name: 'ผักบุ้ง', season: 'spring', seedPrice: 160, sell: 35, color: '#4fae5a' },
  { id: 'cucumber', name: 'แตงกวา', season: 'spring', seedPrice: 220, sell: 65, color: '#7cc36a' },
  { id: 'chili', name: 'พริก', season: 'summer', seedPrice: 180, sell: 50, color: '#e2452f' },
  { id: 'tomato', name: 'มะเขือเทศ', season: 'summer', seedPrice: 220, sell: 65, color: '#e8553a' },
  { id: 'corn', name: 'ข้าวโพด', season: 'summer', seedPrice: 300, sell: 110, color: '#f2c94c' },
  { id: 'eggplant', name: 'มะเขือม่วง', season: 'autumn', seedPrice: 140, sell: 85, color: '#7a3fb0' },
  { id: 'lemongrass', name: 'ตะไคร้', season: 'autumn', seedPrice: 150, sell: 40, color: '#7fb24a' },
  { id: 'carrot', name: 'แครอท', season: 'autumn', seedPrice: 280, sell: 125, color: '#f2994a' },
]

export const SEEDS_PER_POUCH = 9
export const STACK_MAX = 99
export const BASKET = { id: 'basket', name: 'ตะกร้า', price: 4000, capacity: 30 } as const

export const seedId = (crop: string) => `seed:${crop}`

export const ITEMS: Record<string, ItemDef> = Object.fromEntries([
  ...CROPS.map((c): [string, ItemDef] => [c.id, { id: c.id, name: c.name, kind: 'crop', sell: c.sell, color: c.color }]),
  ...CROPS.map((c): [string, ItemDef] => [
    seedId(c.id),
    { id: seedId(c.id), name: `เมล็ด${c.name}`, kind: 'seed', crop: c.id, color: c.color },
  ]),
  [BASKET.id, { id: BASKET.id, name: BASKET.name, kind: 'basket', color: '#c49a5a' } satisfies ItemDef],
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
export const START_KIT = { tools: ['can', 'hoe', 'sickle'], seedCrop: 'radish', seeds: SEEDS_PER_POUCH } as const
