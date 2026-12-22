// ร้านค้า: เวลาเปิดปิด วันหยุด สต็อกตามฤดู และการซื้อ (HARVEST_PLAN 8.3, CAST_AND_TOWN หัวข้อ 3)
import { WEEKDAY_NAME, type Season } from '../data/calendar'
import { RANCH_GEAR, RANCH_PRICE, SPECIES, SUPPLIES, type AnimalKind, type RanchGear, type Supply } from '../data/animals'
import { BAG_SIZES, BASKET, ITEMS, SEEDS_PER_POUCH, seedId, type BagSize } from '../data/items'
import { CROPS } from '../data/crops'
import { COOKWARE, WOOD, type Cookware } from '../data/home'
import { SHOP_STOCK, type ShopDef } from '../data/shops'
import { HORSE_NAME, adoptHorse, buyAnimal, type Ranch } from './animals'
import { dateOf, festivalClosed } from './clock'
import { grocerySeeds, inSeason } from './crops'
import type { Vitals } from './energy'
import { canOrder, orderCookware, type Home } from './home'
import { canFit, addToBag, hasBasket, nextBag, upgradeBag, type Inventory } from './inventory'

export function isOpen(shop: ShopDef, dayIndex: number, minute: number): boolean {
  const d = dateOf(dayIndex)
  if (shop.onlySeason && d.season !== shop.onlySeason) return false
  if (shop.closedDays.includes(d.weekday) || festivalClosed(dayIndex)) return false // วันเทศกาลร้านปิด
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
  give: { item: string; count: number } | { bag: BagSize } | { energy: number; fatigue: number } | { animal: AnimalKind } | { supply: Supply; count: number } | { gear: RanchGear } | { wood: number } | { cookware: Cookware }
  /** ซื้อได้ครั้งเดียว/ชิ้นเดียว */
  single?: boolean
}

/** สินค้าของร้านตามรายการใน data/shops.ts: เมล็ดตามฤดู กระเป๋าใบถัดไป ตะกร้า (ถ้ายังไม่มี) ของชิ้น และของกิน */
export function shopOffers(shopId: string, season: Season, inv: Inventory, shipped: Record<string, number> = {}, ranch?: Ranch, home?: Home): Offer[] {
  const offers: Offer[] = []
  for (const st of SHOP_STOCK[shopId] ?? []) {
    if (st.kind === 'seeds') {
      // ร้านของชำใช้กติกาปลดล็อกเดิม; ร้านอื่นขายเมล็ดของแหล่งตัวเองที่ปลูกได้ในฤดูนี้
      const crops = st.sources.includes('grocery')
        ? grocerySeeds(season, shipped)
        : CROPS.filter((c) => st.sources.includes(c.source) && inSeason(c, season))
      for (const c of crops)
        offers.push({ id: seedId(c.id), name: `ซองเมล็ด${c.name} (${SEEDS_PER_POUCH} เมล็ด)`, price: c.seedPrice, give: { item: seedId(c.id), count: SEEDS_PER_POUCH } })
    } else if (st.kind === 'bag') {
      const bag = nextBag(inv)
      if (bag) offers.push({ id: `bag:${bag}`, name: BAG_SIZES[bag].name, price: BAG_SIZES[bag].price, give: { bag }, single: true })
    } else if (st.kind === 'basket') {
      if (!hasBasket(inv)) offers.push({ id: BASKET.id, name: BASKET.name, price: BASKET.price, give: { item: BASKET.id, count: 1 }, single: true })
    } else if (st.kind === 'item') {
      offers.push({ id: st.item, name: ITEMS[st.item]?.name ?? st.item, price: st.price, give: { item: st.item, count: 1 } })
    } else if (st.kind === 'animal') {
      const sp = SPECIES[st.animal]
      if (sp.price !== undefined) offers.push({ id: `animal:${st.animal}`, name: sp.name, price: sp.price, give: { animal: st.animal }, single: true })
      // ลมใต้: บัวผันฝากเลี้ยงต้นปี (ฤดูใบไม้ผลิ) เมื่อยังไม่มีม้า
      else if (ranch && season === 'spring' && !ranch.animals.some((a) => a.kind === st.animal))
        offers.push({ id: `animal:${st.animal}`, name: `รับฝากลูกม้า "${HORSE_NAME}"`, price: 0, give: { animal: st.animal }, single: true })
    } else if (st.kind === 'supply') {
      const s = SUPPLIES[st.supply]
      offers.push({ id: `supply:${st.supply}`, name: s.pack > 1 ? `${s.name} ${s.pack} ที่` : s.name, price: RANCH_PRICE[st.supply] * s.pack, give: { supply: st.supply, count: s.pack } })
    } else if (st.kind === 'wood') {
      offers.push({ id: 'wood', name: `ไม้ ${WOOD.pack} ท่อน`, price: WOOD.price * WOOD.pack, give: { wood: WOOD.pack } })
    } else if (st.kind === 'cookware') {
      for (const id of Object.keys(COOKWARE) as Cookware[])
        if (home && canOrder(home, id)) offers.push({ id: `cookware:${id}`, name: COOKWARE[id].name, price: COOKWARE[id].price, give: { cookware: id }, single: true })
    } else if (st.kind === 'gear') {
      const g = RANCH_GEAR[st.gear]
      if (!ranch?.gear[st.gear]) offers.push({ id: `gear:${st.gear}`, name: g.name, price: g.price, give: { gear: st.gear }, single: true })
    } else {
      offers.push({ id: st.id, name: st.name, price: st.price, give: { energy: st.energy, fatigue: st.fatigue }, single: true })
    }
  }
  return offers
}

/** สินค้าร้านของชำ */
export const groceryOffers = (season: Season, inv: Inventory, shipped: Record<string, number> = {}): Offer[] => shopOffers('grocery', season, inv, shipped)

/** กินของที่ร้าน: ฟื้นพลัง (ไม่เกินพลังสูงสุด) และลดความล้า */
export function eat(v: Vitals, energy: number, fatigue: number): Vitals {
  return { ...v, energy: Math.min(v.energyMax, v.energy + energy), fatigue: Math.max(0, v.fatigue - fatigue) }
}

export type BuyError = 'money' | 'full' | 'closed' | 'house'
export interface BuyResult {
  ok: boolean
  error?: BuyError
  inv: Inventory
  money: number
  /** ของกิน: ผลที่ต้องนำไปใช้กับพลัง/ความล้า */
  eaten?: { energy: number; fatigue: number }
}

export const BUY_ERROR_TEXT: Record<BuyError, string> = {
  money: 'เงินไม่พอ',
  full: 'กระเป๋าเต็ม เก็บของหรือซื้อกระเป๋าใบใหญ่ขึ้นก่อน',
  closed: 'ร้านปิดอยู่',
  house: 'คอกเต็มแล้ว',
}

/** ซื้อสัตว์ อาหาร ยา เครื่องมือดูแลสัตว์: เข้าคอก ตู้ หรือไซโล ไม่ผ่านกระเป๋า — null = รายการนี้ไม่ใช่ของคอก */
export function buyForRanch(offer: Offer, quantity: number, ranch: Ranch, hay: number, money: number): { ok: true; ranch: Ranch; hay: number; money: number } | { ok: false; error: BuyError } | null {
  const give = offer.give
  if ('animal' in give) {
    if (SPECIES[give.animal].price === undefined) return { ok: true, ranch: adoptHorse(ranch), hay, money }
    const r = buyAnimal(ranch, give.animal, money)
    return r.ok ? { ok: true, ranch: r.ranch, hay, money: r.money } : { ok: false, error: r.error === 'money' ? 'money' : 'house' }
  }
  if (!('supply' in give) && !('gear' in give)) return null
  const qty = offer.single ? 1 : Math.max(1, Math.floor(quantity))
  const left = money - offer.price * qty
  if (left < 0) return { ok: false, error: 'money' }
  if ('gear' in give) return { ok: true, ranch: { ...ranch, gear: { ...ranch.gear, [give.gear]: true } }, hay, money: left }
  const n = give.count * qty
  if (give.supply === 'hay') return { ok: true, ranch, hay: hay + n, money: left }
  return { ok: true, ranch: { ...ranch, supplies: { ...ranch.supplies, [give.supply]: ranch.supplies[give.supply] + n } }, hay, money: left }
}

/** ซื้อไม้ (เข้ากองไม้) หรือสั่งอุปกรณ์ครัว (มาส่งใน 3 วัน) — null = รายการนี้ไม่ใช่ของบ้าน */
export function buyForHome(offer: Offer, quantity: number, home: Home, money: number, today: number): { ok: true; home: Home; money: number } | { ok: false; error: BuyError } | null {
  const give = offer.give
  if (!('wood' in give) && !('cookware' in give)) return null
  const qty = offer.single ? 1 : Math.max(1, Math.floor(quantity))
  const left = money - offer.price * qty
  if (left < 0) return { ok: false, error: 'money' }
  return { ok: true, money: left, home: 'wood' in give ? { ...home, wood: home.wood + give.wood * qty } : orderCookware(home, give.cookware, today) }
}

export function buy(offer: Offer, quantity: number, inv: Inventory, money: number): BuyResult {
  const qty = offer.single ? 1 : Math.max(1, Math.floor(quantity))
  const cost = offer.price * qty
  if (money < cost) return { ok: false, error: 'money', inv, money }
  if ('energy' in offer.give) return { ok: true, inv, money: money - cost, eaten: offer.give }
  if ('bag' in offer.give) return { ok: true, inv: upgradeBag(inv, offer.give.bag), money: money - cost }
  if (!('item' in offer.give)) throw new RangeError(`${offer.id}: ต้องซื้อผ่าน buyForRanch หรือ buyForHome`)
  const total = offer.give.count * qty
  if (!ITEMS[offer.give.item] || !canFit(inv, offer.give.item, total)) return { ok: false, error: 'full', inv, money }
  return { ok: true, inv: addToBag(inv, offer.give.item, total).inv, money: money - cost }
}
