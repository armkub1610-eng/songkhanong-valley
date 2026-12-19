// ร้านค้า: เวลาเปิดปิด วันหยุด สต็อกตามฤดู และการซื้อ (HARVEST_PLAN 8.3, CAST_AND_TOWN หัวข้อ 3)
import { WEEKDAY_NAME, type Season } from '../data/calendar'
import { BAG_SIZES, BASKET, ITEMS, SEEDS_PER_POUCH, seedId, type BagSize } from '../data/items'
import type { ShopDef } from '../data/shops'
import { dateOf, isFestival } from './clock'
import { grocerySeeds } from './crops'
import { canFit, addToBag, hasBasket, nextBag, upgradeBag, type Inventory } from './inventory'

export function isOpen(shop: ShopDef, dayIndex: number, minute: number): boolean {
  const d = dateOf(dayIndex)
  if (shop.closedDays.includes(d.weekday) || isFestival(dayIndex)) return false // วันเทศกาลร้านปิด
  return minute >= shop.open * 60 && minute < shop.close * 60
}

/** ข้อความป้ายหน้าร้าน: เวลาเปิดและวันหยุด */
export function shopSign(shop: ShopDef): string {
  const pad = (h: number) => `${String(h).padStart(2, '0')}:00`
  const closed = shop.closedDays.length ? ` · หยุด ${shop.closedDays.map((d) => WEEKDAY_NAME[d]).join(', ')}` : ''
  return `${shop.name} เปิด ${pad(shop.open)}–${pad(shop.close)}${closed}`
}

export interface Offer {
  /** รหัสรายการขาย */
  id: string
  name: string
  price: number
  /** ของที่ได้: item + จำนวนต่อ 1 หน่วยที่ซื้อ หรือการอัปเกรดกระเป๋า */
  give: { item: string; count: number } | { bag: BagSize }
  /** ซื้อได้ครั้งเดียว/ชิ้นเดียว */
  single?: boolean
}

/** สินค้าร้านของชำ: เมล็ดตามฤดู (รวมพืชที่ปลดล็อกจากสมุดของที่เคยส่ง) + กระเป๋าใบถัดไป + ตะกร้า (ถ้ายังไม่มี) */
export function groceryOffers(season: Season, inv: Inventory, shipped: Record<string, number> = {}): Offer[] {
  const offers: Offer[] = grocerySeeds(season, shipped).map((c) => ({
    id: seedId(c.id),
    name: `ซองเมล็ด${c.name} (${SEEDS_PER_POUCH} เมล็ด)`,
    price: c.seedPrice,
    give: { item: seedId(c.id), count: SEEDS_PER_POUCH },
  }))
  const bag = nextBag(inv)
  if (bag) offers.push({ id: `bag:${bag}`, name: BAG_SIZES[bag].name, price: BAG_SIZES[bag].price, give: { bag }, single: true })
  if (!hasBasket(inv)) offers.push({ id: BASKET.id, name: BASKET.name, price: BASKET.price, give: { item: BASKET.id, count: 1 }, single: true })
  return offers
}

export type BuyError = 'money' | 'full' | 'closed'
export interface BuyResult {
  ok: boolean
  error?: BuyError
  inv: Inventory
  money: number
}

export const BUY_ERROR_TEXT: Record<BuyError, string> = {
  money: 'เงินไม่พอ',
  full: 'กระเป๋าเต็ม เก็บของหรือซื้อกระเป๋าใบใหญ่ขึ้นก่อน',
  closed: 'ร้านปิดอยู่',
}

export function buy(offer: Offer, quantity: number, inv: Inventory, money: number): BuyResult {
  const qty = offer.single ? 1 : Math.max(1, Math.floor(quantity))
  const cost = offer.price * qty
  if (money < cost) return { ok: false, error: 'money', inv, money }
  if ('bag' in offer.give) return { ok: true, inv: upgradeBag(inv, offer.give.bag), money: money - cost }
  const total = offer.give.count * qty
  if (!ITEMS[offer.give.item] || !canFit(inv, offer.give.item, total)) return { ok: false, error: 'full', inv, money }
  return { ok: true, inv: addToBag(inv, offer.give.item, total).inv, money: money - cost }
}
