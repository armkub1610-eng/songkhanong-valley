// ร้านค้า (CAST_AND_TOWN หัวข้อ 3, HARVEST_PLAN 8.3) — เวลาเปิดปิดมาจากตารางอาคารใน data/town.ts ที่เดียว
import type { AnimalKind, RanchGear, Supply } from './animals'
import type { CropSource } from './crops'
import { GIFT_WRAP } from './gifts'
import { PANTRY } from './items'
import { BUILDINGS, VILLAGER } from './town'

export interface ShopDef {
  id: string
  name: string
  owner: string
  /** เปิด–ปิด (ชั่วโมง) */
  open: number
  close: number
  /** วันหยุด: 0 = จันทร์ … 6 = อาทิตย์ */
  closedDays: number[]
  onlySeason?: 'summer'
}

export const SHOPS: Record<string, ShopDef> = Object.fromEntries(
  BUILDINGS.filter((b) => b.kind === 'shop' && b.open !== undefined && b.close !== undefined).map((b) => [
    b.id,
    { id: b.id, name: b.name, owner: VILLAGER[b.residents[0]].name, open: b.open!, close: b.close!, closedDays: b.closedDays, onlySeason: b.onlySeason },
  ]),
)

/** รายการขายของแต่ละร้าน */
export type StockDef =
  /** ซองเมล็ดตามฤดูจากแหล่งที่กำหนด ('unlock' = ปลดล็อกเมื่อส่งพืชของฤดูครบ) */
  | { kind: 'seeds'; sources: CropSource[] }
  | { kind: 'bag' }
  | { kind: 'basket' }
  | { kind: 'item'; item: string; price: number }
  | { kind: 'animal'; animal: AnimalKind }
  | { kind: 'supply'; supply: Supply }
  | { kind: 'gear'; gear: RanchGear }
  | { kind: 'wood' }
  /** อุปกรณ์ครัวที่ยังไม่มี (หลังต่อเติมบ้าน 1) สั่งแล้วส่งใน 3 วัน */
  | { kind: 'cookware' }
  /** ของกินที่ร้าน: กินทันที ฟื้นพลัง ลดความล้า */
  | { kind: 'meal'; id: string; name: string; price: number; energy: number; fatigue: number }

export const SHOP_STOCK: Record<string, StockDef[]> = {
  grocery: [{ kind: 'seeds', sources: ['grocery', 'unlock'] }, { kind: 'bag' }, { kind: 'basket' }, { kind: 'item', item: 'flour', price: PANTRY.flour.price }, { kind: 'item', item: 'oil', price: PANTRY.oil.price }, { kind: 'item', item: 'paste', price: PANTRY.paste.price }, { kind: 'item', item: GIFT_WRAP.id, price: GIFT_WRAP.price }, { kind: 'cookware' }],
  florist: [{ kind: 'seeds', sources: ['florist'] }],
  boat: [{ kind: 'seeds', sources: ['boat'] }],
  ranch: [
    { kind: 'animal', animal: 'horse' },
    { kind: 'animal', animal: 'cow' },
    { kind: 'animal', animal: 'sheep' },
    { kind: 'supply', supply: 'hay' },
    { kind: 'supply', supply: 'medicine' },
    { kind: 'supply', supply: 'breeding' },
    { kind: 'seeds', sources: ['ranch'] },
  ],
  coop: [{ kind: 'animal', animal: 'hen' }, { kind: 'supply', supply: 'chickenfeed' }, { kind: 'supply', supply: 'medicine' }],
  smith: [{ kind: 'gear', gear: 'brush' }, { kind: 'gear', gear: 'pail' }, { kind: 'gear', gear: 'shears' }],
  carpenter: [{ kind: 'wood' }],
  kitchen: [
    { kind: 'meal', id: 'meal:curry-rice', name: 'ข้าวราดแกง', price: 80, energy: 40, fatigue: 10 },
    { kind: 'meal', id: 'meal:boat-noodle', name: 'ก๋วยเตี๋ยวเรือ', price: 60, energy: 28, fatigue: 6 },
    { kind: 'meal', id: 'meal:lemongrass', name: 'ชาโรสแมรี่', price: 30, energy: 12, fatigue: 4 },
  ],
  market: [{ kind: 'meal', id: 'meal:khanom-jak', name: 'ขนมปังเมเปิล', price: 10, energy: 4, fatigue: 0 }],
  clinic: [{ kind: 'meal', id: 'meal:tonic', name: 'ยาบำรุง', price: 200, energy: 60, fatigue: 30 }],
  beach: [
    { kind: 'meal', id: 'meal:shaved-ice', name: 'น้ำแข็งไส', price: 40, energy: 15, fatigue: 5 },
    { kind: 'meal', id: 'meal:coconut', name: 'น้ำเลมอนเย็น', price: 35, energy: 12, fatigue: 6 },
  ],
}

/** รูปของกินที่ร้าน (id ไอคอนอาหารที่ใกล้เคียงที่สุด) */
export const MEAL_ICON: Record<string, string> = {
  'meal:curry-rice': 'curry',
  'meal:boat-noodle': 'noodles',
  'meal:lemongrass': 'tea',
  'meal:khanom-jak': 'nipa',
  'meal:tonic': 'warmmilk',
  'meal:shaved-ice': 'icecream',
  'meal:coconut': 'smoothie',
}

/** กล่องส่งของ (5.5): ชิดมาเก็บ 17:00 ทุกวัน เว้นวันเทศกาล */
export const SHIPPING = { pickupMinute: 17 * 60, collector: 'แจ็ค' } as const

/** ของบนชั้นวางในร้าน เรียงตามช่อง (ซ้าย→ขวา บน→ล่าง ชั้นซ้ายแล้วชั้นขวา) — เมล็ดครบทุกฤดู นอกฤดูวางโชว์จาง ๆ */
export const SHOP_DISPLAY: Record<string, string[]> = {
  grocery: [
    'seed:radish', 'seed:morningglory', 'seed:cucumber', 'seed:strawberry', 'seed:chili', 'seed:tomato', 'seed:corn', 'seed:pumpkin', 'paste', 'giftwrap',
    'bag', 'basket', 'seed:eggplant', 'seed:lemongrass', 'seed:carrot', 'seed:spinach', 'flour', 'oil', 'seed:grape',
  ],
  florist: ['seed:marigold', 'seed:zinnia', 'seed:jasmine', 'seed:sunflower', 'seed:butterflypea', 'seed:ixora'],
}
