// ตารางพืชและดอกไม้ (HARVEST_PLAN 6.3) — ค่าตั้งต้น ปรับด้วย balance-sim ภายหลัง
// id ตรงกับ docs/ASSETS.md (หมวด flowers = ต้นในแปลง, harvest = ผลผลิต)
import type { Season } from './calendar'

export type CropSource = 'grocery' | 'boat' | 'unlock' | 'ranch' | 'florist'

export interface CropDef {
  id: string
  name: string
  /** ฤดูที่ปลูกกลางแจ้งได้ (นอกฤดู = เหี่ยว) */
  seasons: Season[]
  /** ราคาซองเมล็ด (1 ซอง = 9 เมล็ด) */
  seedPrice: number
  /** จำนวนวันที่ต้องรดจนสุก */
  growDays: number
  /** เก็บซ้ำได้ทุกกี่วัน (ไม่มี = เก็บครั้งเดียว) */
  regrowDays?: number
  /** ราคาขายต่อชิ้น (ไม่มี = ไม่รับซื้อ เช่น ดอกไม้ หญ้า) */
  sell?: number
  source: CropSource
  /** ทนความเค็มของน้ำที่รดได้สูงสุด (‰) */
  saltLimit: number
  kind: 'crop' | 'flower' | 'fodder'
  color: string
  /** ปลูกได้เฉพาะในเรือนกระจก */
  greenhouseOnly?: boolean
}

const SALT = { sensitive: 12, normal: 20, hardy: 30 } as const
const c = (
  id: string,
  name: string,
  seasons: Season[],
  seedPrice: number,
  growDays: number,
  regrowDays: number | undefined,
  sell: number | undefined,
  source: CropSource,
  color: string,
  extra: Partial<CropDef> = {},
): CropDef => ({ id, name, seasons, seedPrice, growDays, regrowDays, sell, source, saltLimit: SALT.normal, kind: 'crop', color, ...extra })

export const CROPS: CropDef[] = [
  c('radish', 'หัวไชเท้า', ['spring'], 100, 4, undefined, 55, 'grocery', '#f3efe6'),
  c('morningglory', 'ผักบุ้ง', ['spring'], 160, 6, 2, 35, 'grocery', '#4fae5a', { saltLimit: SALT.hardy }),
  c('cucumber', 'แตงกวา', ['spring'], 220, 9, 4, 65, 'grocery', '#7cc36a'),
  c('cabbage', 'กะหล่ำปลี', ['spring'], 480, 14, undefined, 260, 'boat', '#a8d08d', { saltLimit: SALT.sensitive }),
  c('strawberry', 'สตรอว์เบอร์รี', ['spring'], 320, 8, 3, 90, 'unlock', '#e23b4a', { saltLimit: SALT.sensitive }),
  c('chili', 'พริก', ['summer'], 180, 7, 3, 50, 'grocery', '#e2452f'),
  c('tomato', 'มะเขือเทศ', ['summer'], 220, 9, 3, 65, 'grocery', '#e8553a'),
  c('corn', 'ข้าวโพด', ['summer'], 300, 13, 4, 110, 'grocery', '#f2c94c'),
  c('watermelon', 'แตงโม', ['summer'], 900, 18, 6, 480, 'boat', '#3f9b4b', { saltLimit: SALT.sensitive }),
  c('pumpkin', 'ฟักทอง', ['summer'], 480, 14, undefined, 270, 'unlock', '#e58a2b'),
  c('eggplant', 'มะเขือม่วง', ['autumn'], 140, 9, 4, 85, 'grocery', '#7a3fb0'),
  c('lemongrass', 'ตะไคร้', ['autumn'], 150, 5, 3, 40, 'grocery', '#7fb24a', { saltLimit: SALT.hardy }),
  c('carrot', 'แครอท', ['autumn'], 280, 7, undefined, 125, 'grocery', '#f2994a'),
  c('yam', 'มันเทศ', ['autumn'], 300, 6, 3, 115, 'boat', '#b5651d', { saltLimit: SALT.hardy }),
  c('spinach', 'ผักโขม', ['autumn'], 200, 5, undefined, 85, 'unlock', '#2e8b57'),
  c('fodder', 'หญ้าเลี้ยงสัตว์', ['spring', 'summer', 'autumn'], 450, 10, 7, undefined, 'ranch', '#86c64a', { kind: 'fodder', saltLimit: SALT.hardy }),
  c('kumquat', 'ส้มจี๊ด', ['spring', 'summer', 'autumn', 'winter'], 1000, 9, 2, 70, 'boat', '#f5a623', { greenhouseOnly: true }),
  // ดอกไม้: ไม่รับซื้อ ใช้เป็นของขวัญ/เงื่อนไขเมล็ดคูนทอง ซื้อเมล็ดที่เรือนดอกไม้
  c('marigold', 'ดาวเรือง', ['spring'], 120, 5, undefined, undefined, 'florist', '#f5b301', { kind: 'flower' }),
  c('zinnia', 'บานชื่น', ['spring'], 120, 6, undefined, undefined, 'florist', '#e85d9a', { kind: 'flower' }),
  c('jasmine', 'มะลิ', ['spring', 'summer'], 200, 8, 3, undefined, 'florist', '#ffffff', { kind: 'flower' }),
  c('sunflower', 'ทานตะวัน', ['summer'], 150, 8, undefined, undefined, 'florist', '#f7c531', { kind: 'flower' }),
  c('butterflypea', 'อัญชัน', ['autumn'], 140, 6, 2, undefined, 'florist', '#4a58c9', { kind: 'flower' }),
  c('ixora', 'เข็มแดง', ['autumn'], 140, 7, undefined, undefined, 'florist', '#d6312b', { kind: 'flower' }),
]

export const CROP: Record<string, CropDef> = Object.fromEntries(CROPS.map((d) => [d.id, d]))

/** พืชที่ปลดล็อกในร้านของชำเมื่อส่งพืชอีก 4 ชนิดของฤดูนั้นครบชนิดละ UNLOCK_SHIPPED ชิ้น */
export const UNLOCK_SHIPPED = 60

export const FARM_RULES = {
  /** เค็มเกินเกณฑ์ติดกันกี่วันแล้วพืชเฉา */
  saltWiltDays: 3,
  /** ผลผลิตต่อการเก็บ 1 ครั้ง */
  yield: 1,
  /** หญ้าแห้งที่ได้จากการตัดหญ้าเลี้ยงสัตว์ 1 ช่อง */
  hayPerCut: 1,
} as const
