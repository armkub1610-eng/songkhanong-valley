// วิทยุ ช้อปทางวิทยุ ตู้จดหมาย และเหตุการณ์สุ่ม (HARVEST_PLAN 12.3–12.4) — เงื่อนไข/ผลอย่างเดียว บทพูดมาจาก docs/content (ยังไม่มี = เงียบ)
import type { Season } from './calendar'

export type Channel = 'forecast' | 'news' | 'lesson' | 'drama'
export const CHANNEL_NAME: Record<Channel, string> = { forecast: 'พยากรณ์อากาศ', news: 'ข่าวชุมชน', lesson: 'สอนทำสวนและครัว', drama: 'ละครวิทยุและเพลง' }
/** วันเสาร์ (0 = จันทร์) */
export const RADIO_SHOP_WEEKDAY = 5
/** รายการสอนสูตรอาหาร: วันที่หารด้วย 14 ลงตัวของฤดู */
export const RADIO_RECIPE_EVERY = 14
export const DRAMA_EPISODES = 12
/** ของที่หมุนขายวันเสาร์ (สัปดาห์ละ 2 อย่าง) ส่งถึงหน้าประตูเช้าวันถัดไป — ราคาตั้งเอง */
export const RADIO_GOODS = [
  { id: 'giftwrap', count: 5, price: 250 },
  { id: 'honey', count: 3, price: 330 },
  { id: 'paste', count: 5, price: 350 },
  { id: 'flour', count: 10, price: 420 },
  { id: 'jewelry', count: 1, price: 2600 },
  { id: 'copper', count: 5, price: 400 },
] as const

/** ผลของเหตุการณ์ */
export interface Effect {
  money?: number
  item?: { id: string; count: number }
  /** มิตรภาพกับคนในเหตุการณ์ (คู่จีบคูณ candidateScale) */
  points?: number
  wood?: number
  hay?: number
  /** หัวใจสัตว์ทุกตัว */
  animals?: number
  energy?: number
}
export interface EventDef {
  id: string
  /** ชื่อเรื่อง (ป้ายหัวกล่อง ไม่ใช่บทพูด) */
  title: string
  who?: string
  seasons?: Season[]
  /** ตั้งแต่วันที่เท่าไรของเกม */
  fromDay?: number
  needs?: 'animals' | 'flower' | 'crop' | 'dog'
  /** ask = เลือกรับ/ไม่รับ, request = ขอของ (จ่ายราคาพิเศษ), now = เกิดเลย */
  kind: 'ask' | 'request' | 'now'
  /** ask: สิ่งที่ต้องจ่ายเมื่อตอบรับ (item = id หรือหมวดของ) */
  cost?: { money?: number; item?: string; energy?: number }
  yes?: Effect
  no?: Effect
}
export const EVENT_RULES = { chance: 0.28, repeatAfter: 28, requestDays: 3, requestPay: 1.6, requestCount: [3, 8] as [number, number], requestPoints: 6, candidateScale: 4 } as const

const ev = (id: string, title: string, kind: EventDef['kind'], who: string | undefined, rest: Partial<EventDef> = {}): EventDef => ({ id, title, kind, who, ...rest })
export const EVENTS: EventDef[] = [
  ev('boat-visit', 'เรือสินค้ามาเยือนสวน', 'ask', 'sampao', { fromDay: 3, cost: { money: 200 }, yes: { item: { id: 'seed:cabbage', count: 9 }, points: 2 } }),
  ev('req-pen', 'มาร์ธาขอผักเข้าครัว', 'request', 'pen', { fromDay: 10 }),
  ev('req-chan', 'ร้านของชำของขาด', 'request', 'chan', { fromDay: 12 }),
  ev('req-lamiet', 'แผงตลาดสั่งของ', 'request', 'lamiet', { fromDay: 12 }),
  ev('req-khram', 'ร้านริมหาดของหมด', 'request', 'khram', { seasons: ['summer'] }),
  ev('req-rin', 'คลินิกขอของบำรุงคนไข้', 'request', 'rin', { fromDay: 15 }),
  ev('req-sombat', 'หัวหน้าหมู่บ้านขอของเลี้ยงแขก', 'request', 'sombat', { fromDay: 20 }),
  ev('req-dao', 'ห้องทดลองขอตัวอย่างพืช', 'request', 'dao', { fromDay: 8 }),
  ev('stray-dog', 'หมาจรจัดกวนสัตว์', 'ask', undefined, { needs: 'animals', cost: { energy: 15 }, yes: { animals: 0.2 }, no: { animals: -0.3 } }),
  ev('kids-play', 'เด็ก ๆ มาเล่นในสวน', 'ask', 'nueng', { yes: { points: 4, energy: -8 }, no: { points: -1 } }),
  ev('pick-flowers', 'ฟลอร่าขอเก็บดอกไม้', 'ask', 'busaba', { cost: { item: 'flower' }, yes: { points: 5, money: 80 } }),
  ev('lost-pouch', 'ถุงเงินตกอยู่หน้าสวน', 'ask', 'chit', { yes: { points: 6 }, no: { money: 150, points: -4 } }),
  ev('lost-tool', 'ทอมมี่หาคีมไม่เจอ', 'ask', 'it', { cost: { energy: 12 }, yes: { points: 5, item: { id: 'copper', count: 1 } } }),
  ev('driftwood', 'ไม้ลอยน้ำมาติดท่า', 'now', undefined, { seasons: ['summer'], yes: { wood: 12 } }),
  ev('hay-extra', 'เดซี่แบ่งหญ้าแห้ง', 'now', 'bua', { needs: 'animals', yes: { hay: 10 } }),
  ev('photo', 'พอลลี่ขอถ่ายรูปสวน', 'ask', 'pan', { needs: 'crop', yes: { points: 5 } }),
  ev('soil-test', 'โคลอี้ขอเก็บตัวอย่างดิน', 'ask', 'maprang', { fromDay: 5, yes: { points: 3 } }),
  ev('song-request', 'โรซี่ชวนขอเพลง', 'ask', 'june', { fromDay: 5, yes: { points: 3 } }),
  ev('book-delivery', 'เอมมี่ฝากส่งหนังสือ', 'ask', 'ploy', { fromDay: 7, cost: { energy: 10 }, yes: { points: 4 } }),
  ev('medicine-run', 'ลิลี่ฝากส่งยา', 'ask', 'ing', { fromDay: 9, cost: { energy: 10 }, yes: { points: 4 } }),
  ev('fish-share', 'เฟลิกซ์แบ่งปลา', 'now', 'saeng', { yes: { item: { id: 'fish:tilapia-m', count: 1 } } }),
  ev('bamboo-share', 'ไอวี่แบ่งแอสพารากัสป่า', 'now', 'ladda', { seasons: ['spring'], yes: { item: { id: 'shoot', count: 2 } } }),
  ev('mushroom-share', 'ไอวี่แบ่งเห็ด', 'now', 'ladda', { seasons: ['autumn'], yes: { item: { id: 'mushroom', count: 2 } } }),
  ev('seed-swap', 'ยายโรสแลกเมล็ด', 'ask', 'niam', { seasons: ['spring', 'summer'], cost: { item: 'crop' }, yes: { item: { id: 'seed:jasmine', count: 9 }, points: 2 } }),
  ev('egg-loan', 'ไบรอันขอยืมไข่', 'ask', 'phanadet', { cost: { item: 'egg' }, yes: { points: 6, money: 60 } }),
  ev('temple-clean', 'ชวนกวาดลานโบสถ์', 'ask', 'waew', { cost: { energy: 20 }, yes: { points: 6 } }),
  ev('rope-help', 'ลุงวอลเตอร์ขอแรงดึงเชือก', 'ask', 'kheng', { cost: { energy: 15 }, yes: { points: 5 } }),
  ev('roof-help', 'ช่างกัสขอคนส่งไม้', 'ask', 'tong', { fromDay: 14, cost: { energy: 20 }, yes: { points: 4, wood: 10 } }),
  ev('donation', 'เรี่ยไรซ่อมสะพาน', 'ask', 'arunee', { fromDay: 25, cost: { money: 300 }, yes: { points: 8 } }),
  ev('dog-find', 'หมาคาบของกลับมา', 'now', undefined, { needs: 'dog', yes: { item: { id: 'seashell', count: 1 } } }),
  ev('taste-test', 'ไมลส์ขอให้ชิมเมนูใหม่', 'ask', 'natee', { fromDay: 6, yes: { energy: 20, points: 2 } }),
  ev('cold-night', 'ตาเฟร็ดขอผ้าห่มคอกม้า', 'ask', 'taphan', { seasons: ['winter'], cost: { item: 'wool' }, yes: { points: 9 } }),
  ev('honey-wild', 'ผึ้งมาทำรังใต้ชายคา', 'now', undefined, { seasons: ['spring', 'autumn'], yes: { item: { id: 'honey', count: 1 } } }),
  ev('ore-tip', 'ร็อคฝากแร่ให้ดู', 'now', 'hin', { fromDay: 20, yes: { item: { id: 'silver', count: 1 } } }),
]
