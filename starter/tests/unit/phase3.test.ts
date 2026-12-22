import { describe, expect, it } from 'vitest'
import { BAG_SIZES, BASKET, CROPS, ITEMS, SEEDS_PER_POUCH, seedId } from '../../src/data/items'
import { SHOPS } from '../../src/data/shops'
import { dayIndexOf } from '../../src/sim/clock'
import {
  addToBag, basketCount, type Inventory, consumeHand, countOf, createInventory, cycleItem, cycleTool, emptyBasket, hasTool, holdItem,
  nextBag, pickUp, selectTool, stowHand, takeHand, upgradeBag,
} from '../../src/sim/inventory'
import { boxValue, canShip, createShipping, pickupIfDue, putInBox } from '../../src/sim/shipping'
import { buy, isOpen, shopOffers, shopSign } from '../../src/sim/shop'

describe('กระเป๋า (5.1)', () => {
  it('เริ่มเกม: กระเป๋าเล็ก 2+2 ช่อง เครื่องมือ 3 ชิ้น และเมล็ดซองแรกในมือ', () => {
    const inv = createInventory()
    expect(inv.size).toBe('small')
    expect(inv.tools).toHaveLength(2)
    expect(inv.items).toHaveLength(2)
    expect([inv.handTool, ...inv.tools].sort()).toEqual(['can', 'hoe', 'sickle'])
    expect(inv.handItem).toEqual({ id: 'seed:radish', count: 9 })
    expect(hasTool(inv, 'hoe')).toBe(true)
    expect(hasTool(inv, 'axe')).toBe(false)
  })
  it('สลับเครื่องมือวนครบทุกชิ้น และเลือกตรงได้', () => {
    let inv = createInventory()
    const seen = [inv.handTool]
    for (let i = 0; i < 3; i++) {
      inv = cycleTool(inv)
      seen.push(inv.handTool)
    }
    expect(new Set(seen.slice(0, 3)).size).toBe(3)
    expect(seen[3]).toBe(seen[0])
    expect(selectTool(inv, 'sickle').handTool).toBe('sickle')
    expect([selectTool(inv, 'sickle').handTool, ...selectTool(inv, 'sickle').tools].sort()).toEqual(['can', 'hoe', 'sickle'])
  })
  it('เก็บผล: ขึ้นมือก่อน ซ้อนชนิดเดียวกัน มือถือของอื่น → ลงกระเป๋า เต็มหมด → รับไม่ได้', () => {
    let inv: Inventory = { ...createInventory(), handItem: null }
    let r = pickUp(inv, 'chili')
    expect(r.where).toBe('hand')
    r = pickUp(r.inv, 'chili')
    expect(r.inv.handItem).toEqual({ id: 'chili', count: 2 })
    r = pickUp(r.inv, 'eggplant') // มือถือพริกอยู่ → มะเขือลงกระเป๋า
    expect(r.where).toBe('bag')
    r = pickUp(r.inv, 'lemongrass')
    expect(r.inv.items.map((s) => s?.id)).toEqual(['eggplant', 'lemongrass'])
    r = pickUp(r.inv, 'radish') // มือและกระเป๋า 2 ช่องเต็มด้วยของต่างชนิด
    expect(r.left).toBe(1)
    expect(r.where).toBe('none')
    inv = r.inv
    expect(countOf(inv, 'chili')).toBe(2)
  })
  it('ซ้อนได้ 99 ต่อช่อง', () => {
    let inv: Inventory = { ...createInventory(), handItem: null }
    inv = addToBag(inv, 'chili', 150).inv
    expect(inv.items).toEqual([{ id: 'chili', count: 99 }, { id: 'chili', count: 51 }])
    expect(addToBag(inv, 'chili', 60).inv.handItem).toEqual({ id: 'chili', count: 12 }) // ล้นช่อง → ขึ้นมือ
  })
  it('ซื้อของชนิดเดียวกับที่ถืออยู่: เติมกองในมือก่อน', () => {
    const r = addToBag(createInventory(), 'seed:radish', 18)
    expect(r.inv.handItem).toEqual({ id: 'seed:radish', count: 27 })
    expect(r.inv.items).toEqual([null, null])
    expect(r.left).toBe(0)
  })
  it('ปุ่มเก็บ/สลับของ/ใช้ของในมือ', () => {
    let inv = createInventory()
    let s = stowHand(inv)
    expect(s.ok).toBe(true)
    expect(s.inv.handItem).toBeNull()
    expect(s.inv.items[0]).toEqual({ id: 'seed:radish', count: 9 })
    inv = cycleItem(s.inv)
    expect(inv.handItem).toEqual({ id: 'seed:radish', count: 9 })
    inv = consumeHand(inv)
    expect(inv.handItem!.count).toBe(8)
    inv = { ...inv, handItem: { id: 'chili', count: 1 } }
    expect(consumeHand(inv).handItem).toBeNull()
    const full = { ...createInventory(), items: [{ id: 'chili', count: 99 }, { id: 'eggplant', count: 3 }] }
    s = stowHand(full) // กระเป๋าเต็ม ของยังอยู่ในมือ
    expect(s.ok).toBe(false)
    expect(s.inv.handItem).toEqual({ id: 'seed:radish', count: 9 })
    expect(holdItem(full, 1).handItem).toEqual({ id: 'eggplant', count: 3 })
    expect(takeHand(full).stack).toEqual({ id: 'seed:radish', count: 9 })
  })
  it('ซื้อกระเป๋า: เล็ก → กลาง → ใหญ่ ตามลำดับเท่านั้น', () => {
    let inv = createInventory()
    expect(nextBag(inv)).toBe('medium')
    expect(upgradeBag(inv, 'large')).toBe(inv) // ข้ามขั้นไม่ได้
    inv = upgradeBag(inv, 'medium')
    expect([inv.tools.length, inv.items.length]).toEqual([4, 4])
    inv = upgradeBag(inv, 'large')
    expect([inv.tools.length, inv.items.length]).toEqual([8, 8])
    expect(nextBag(inv)).toBeNull()
    expect(BAG_SIZES.medium.price).toBe(2500)
    expect(BAG_SIZES.large.price).toBe(6000)
  })
  it('ตะกร้า: ถือตะกร้าแล้วเก็บผลลงตะกร้าได้ 30 ชิ้น เทออกทีเดียว', () => {
    const inv: Inventory = { ...createInventory(), handItem: { id: BASKET.id, count: 1 } }
    let r = pickUp(inv, 'chili', 20)
    expect(r.where).toBe('basket')
    r = pickUp(r.inv, 'eggplant', 15)
    expect(basketCount(r.inv)).toBe(30)
    expect(r.left).toBe(5)
    const out = emptyBasket(r.inv)
    expect(out.stacks).toEqual([{ id: 'chili', count: 20 }, { id: 'eggplant', count: 10 }])
    expect(basketCount(out.inv)).toBe(0)
    expect(out.inv.handItem).toEqual({ id: BASKET.id, count: 1 })
  })
})

describe('กล่องส่งของ (5.5)', () => {
  const day = dayIndexOf(1, 0, 3) // ใบไม้ผลิ 3 (ไม่ใช่เทศกาล)
  it('ใส่ได้เฉพาะของที่รับซื้อ รวมกองชนิดเดียวกัน', () => {
    expect(canShip('chili')).toBe(true)
    expect(canShip('seed:chili')).toBe(false)
    let s = putInBox(createShipping(), [{ id: 'chili', count: 3 }, { id: 'seed:chili', count: 9 }])
    s = putInBox(s, [{ id: 'chili', count: 2 }, { id: 'eggplant', count: 1 }])
    expect(s.box).toEqual([{ id: 'chili', count: 5 }, { id: 'eggplant', count: 1 }])
    expect(boxValue(s)).toBe(5 * 50 + 85)
  })
  it('ชิดมาเก็บตอนเวลาข้าม 17:00 จ่ายเงินทันที และจดสมุดของที่เคยส่ง', () => {
    const s = putInBox(createShipping(), [{ id: 'chili', count: 5 }])
    expect(pickupIfDue(s, day, 16 * 60, 16 * 60 + 59).paid).toBe(0)
    const p = pickupIfDue(s, day, 16 * 60 + 59, 17 * 60 + 1)
    expect(p.paid).toBe(250)
    expect(p.shipping.box).toEqual([])
    expect(p.shipping.shipped).toEqual({ chili: 5 })
    // ของที่ใส่หลัง 17:00 นับเป็นวันถัดไป
    const late = putInBox(p.shipping, [{ id: 'eggplant', count: 2 }])
    expect(pickupIfDue(late, day, 17 * 60 + 5, 20 * 60).paid).toBe(0)
    const tomorrow = pickupIfDue(late, day + 1, 16 * 60, 17 * 60)
    expect(tomorrow.paid).toBe(170)
    expect(tomorrow.shipping.shipped).toEqual({ chili: 5, eggplant: 2 })
  })
  it('วันเทศกาลไม่มาเก็บ ของค้างไว้รอบถัดไป', () => {
    const fest = dayIndexOf(1, 0, 7)
    const s = putInBox(createShipping(), [{ id: 'chili', count: 1 }])
    expect(pickupIfDue(s, fest, 16 * 60, 18 * 60).paid).toBe(0)
    expect(pickupIfDue(s, fest + 1, 16 * 60, 18 * 60).paid).toBe(50)
  })
})

describe('ร้านของชำ (8.3 / CAST_AND_TOWN)', () => {
  const shop = SHOPS.grocery
  it('เปิด 08–18 หยุดอังคารและอาทิตย์ วันเทศกาลปิด', () => {
    const mon = dayIndexOf(1, 0, 1 + 7) // จันทร์สัปดาห์ที่สอง (ใบไม้ผลิ 8)
    expect(isOpen(shop, mon, 8 * 60)).toBe(true)
    expect(isOpen(shop, mon, 7 * 60 + 59)).toBe(false)
    expect(isOpen(shop, mon, 18 * 60)).toBe(false)
    expect(isOpen(shop, mon + 1, 12 * 60)).toBe(false) // อังคาร
    expect(isOpen(shop, mon + 6, 12 * 60)).toBe(false) // อาทิตย์
    expect(isOpen(shop, dayIndexOf(1, 0, 9), 12 * 60)).toBe(false) // เทศกาลดอกไม้
    expect(isOpen(shop, 0, 12 * 60)).toBe(true) // วันแรกของเกม: ซื้อเมล็ดได้เลย
    expect(isOpen(shop, dayIndexOf(2, 0, 1), 12 * 60)).toBe(false) // ปีใหม่ปีถัดไปปิด
    expect(shopSign(shop)).toBe('ร้านของชำ เปิด 08:00–18:00 · หยุด อ, อา')
  })
  it('สต็อกเมล็ดตามฤดู + กระเป๋าใบถัดไป + ตะกร้า', () => {
    const inv = createInventory()
    const PANTRY_IDS = ['flour', 'oil', 'paste', 'giftwrap'] // เครื่องปรุงของครัว (เฟส 7)
    const spring = shopOffers('grocery', 'spring', inv)
    expect(spring.map((o) => o.id)).toEqual(['seed:radish', 'seed:morningglory', 'seed:cucumber', 'bag:medium', 'basket', ...PANTRY_IDS])
    expect(spring[0]).toMatchObject({ price: 100, give: { item: 'seed:radish', count: 9 } })
    expect(shopOffers('grocery', 'autumn', inv).slice(0, 3).map((o) => o.price)).toEqual([140, 150, 280])
    expect(shopOffers('grocery', 'winter', inv).map((o) => o.id)).toEqual(['bag:medium', 'basket', ...PANTRY_IDS]) // หน้าหนาวไม่มีเมล็ดกลางแจ้ง
    const withAll = { ...upgradeBag(upgradeBag(inv, 'medium'), 'large'), items: [{ id: BASKET.id, count: 1 }, ...Array(7).fill(null)] }
    expect(shopOffers('grocery', 'spring', withAll).map((o) => o.id)).toEqual(['seed:radish', 'seed:morningglory', 'seed:cucumber', ...PANTRY_IDS])
  })
  it('ซื้อ: หักเงิน ได้ของ เงินไม่พอ/กระเป๋าเต็มซื้อไม่ได้', () => {
    const inv: Inventory = { ...createInventory(), handItem: null }
    const [radish, , cucumber, bag] = shopOffers('grocery', 'spring', inv)
    let r = buy(radish, 2, inv, 500)
    expect(r).toMatchObject({ ok: true, money: 300 })
    expect(countOf(r.inv, 'seed:radish')).toBe(2 * SEEDS_PER_POUCH)
    expect(buy(cucumber, 3, inv, 500)).toMatchObject({ ok: false, error: 'money', money: 500 })
    expect(buy(bag, 1, inv, 2499).ok).toBe(false)
    r = buy(bag, 5, inv, 3000) // ซื้อได้ใบเดียว
    expect(r.money).toBe(500)
    expect(r.inv.size).toBe('medium')
    const full = { ...inv, handItem: { id: 'chili', count: 1 }, items: [{ id: 'eggplant', count: 1 }, { id: 'lemongrass', count: 1 }] }
    expect(buy(radish, 1, full, 500)).toMatchObject({ ok: false, error: 'full', money: 500 })
  })
  it('ทุกพืชในตารางมีทั้งผลผลิตและเมล็ดในบัญชีของ', () => {
    for (const c of CROPS) {
      expect(ITEMS[seedId(c.id)]).toMatchObject({ kind: 'seed', crop: c.id })
      if (c.kind === 'fodder') expect(ITEMS[c.id]).toBeUndefined() // หญ้าเข้าไซโล ไม่เป็นของในกระเป๋า
      else expect(ITEMS[c.id]).toMatchObject({ kind: c.kind === 'flower' ? 'flower' : 'crop', sell: c.sell })
    }
  })
})
