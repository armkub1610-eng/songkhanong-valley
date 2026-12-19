// กระเป๋า เครื่องมือ และของในมือ (HARVEST_PLAN 5.1) — ฟังก์ชันล้วน คืนค่าใหม่ทุกครั้ง
import { BAG_ORDER, BAG_SIZES, BASKET, ITEMS, START_KIT, STACK_MAX, seedId, type BagSize } from '../data/items'

export interface Stack {
  id: string
  count: number
}

export interface Inventory {
  size: BagSize
  /** เครื่องมือที่ถืออยู่ + ช่องเครื่องมือในกระเป๋า */
  handTool: string | null
  tools: (string | null)[]
  /** ของที่ถือ/ยกอยู่ + ช่องของในกระเป๋า */
  handItem: Stack | null
  items: (Stack | null)[]
  /** ของในตะกร้า (ถ้ามีตะกร้า) — รวมไม่เกิน BASKET.capacity ชิ้น */
  basket: Stack[]
}

export function createInventory(): Inventory {
  const [hand, ...rest] = START_KIT.tools
  const tools: (string | null)[] = Array(BAG_SIZES.small.tools).fill(null)
  rest.forEach((t, i) => (tools[i] = t))
  return {
    size: 'small',
    handTool: hand,
    tools,
    handItem: { id: seedId(START_KIT.seedCrop), count: START_KIT.seeds },
    items: Array(BAG_SIZES.small.items).fill(null),
    basket: [],
  }
}

const clone = (inv: Inventory): Inventory => ({
  ...inv,
  tools: [...inv.tools],
  items: inv.items.map((s) => (s ? { ...s } : null)),
  handItem: inv.handItem ? { ...inv.handItem } : null,
  basket: inv.basket.map((s) => ({ ...s })),
})

export const countOf = (inv: Inventory, id: string): number =>
  (inv.handItem?.id === id ? inv.handItem.count : 0) +
  inv.items.reduce((n, s) => n + (s?.id === id ? s.count : 0), 0) +
  inv.basket.reduce((n, s) => n + (s.id === id ? s.count : 0), 0)

export const hasTool = (inv: Inventory, tool: string) => inv.handTool === tool || inv.tools.includes(tool)
export const hasBasket = (inv: Inventory) => countOf(inv, BASKET.id) > 0
export const basketCount = (inv: Inventory) => inv.basket.reduce((n, s) => n + s.count, 0)

/** ใส่ของเข้าช่องกระเป๋า (ซ้อนชนิดเดียวกันได้ถึง 99) — คืนจำนวนที่ใส่ไม่ลง */
function intoSlots(items: (Stack | null)[], id: string, count: number): number {
  let left = count
  for (const s of items)
    if (left > 0 && s?.id === id && s.count < STACK_MAX) {
      const n = Math.min(left, STACK_MAX - s.count)
      s.count += n
      left -= n
    }
  for (let i = 0; i < items.length && left > 0; i++)
    if (!items[i]) {
      const n = Math.min(left, STACK_MAX)
      items[i] = { id, count: n }
      left -= n
    }
  return left
}

export interface AddResult {
  inv: Inventory
  /** จำนวนที่รับไม่ได้ (มือและกระเป๋าเต็ม) */
  left: number
  /** ของไปอยู่ที่ไหน: มือ (ชูเหนือหัว) / กระเป๋า / ตะกร้า */
  where: 'hand' | 'bag' | 'basket' | 'none'
}

/**
 * ได้ของมา (เก็บผล/หยิบจากพื้น): ถือตะกร้าอยู่ → ลงตะกร้า; ไม่งั้นขึ้นมือ (ซ้อนกับของชนิดเดียวกันในมือ)
 * มือถือของอื่นอยู่ → ลงกระเป๋า; เต็มหมด → รับไม่ได้
 */
export function pickUp(inv: Inventory, id: string, count = 1): AddResult {
  const next = clone(inv)
  if (next.handItem?.id === BASKET.id && ITEMS[id]?.kind === 'crop') {
    const room = BASKET.capacity - basketCount(next)
    const n = Math.min(room, count)
    if (n > 0) {
      const s = next.basket.find((b) => b.id === id)
      if (s) s.count += n
      else next.basket.push({ id, count: n })
    }
    return { inv: next, left: count - n, where: n > 0 ? 'basket' : 'none' }
  }
  if (!next.handItem) {
    const n = Math.min(count, STACK_MAX)
    next.handItem = { id, count: n }
    return { inv: next, left: count - n, where: 'hand' }
  }
  if (next.handItem.id === id && next.handItem.count < STACK_MAX) {
    const n = Math.min(count, STACK_MAX - next.handItem.count)
    next.handItem.count += n
    return { inv: next, left: count - n, where: 'hand' }
  }
  const left = intoSlots(next.items, id, count)
  return { inv: next, left, where: left < count ? 'bag' : 'none' }
}

/** ได้ของเข้ากระเป๋า (ซื้อของ): เติมกองชนิดเดียวกันในมือก่อน → ลงช่อง → ถ้าเต็มและมือว่างจึงขึ้นมือ */
export function addToBag(inv: Inventory, id: string, count: number): AddResult {
  const next = clone(inv)
  let left = count
  if (next.handItem?.id === id) {
    const n = Math.min(left, STACK_MAX - next.handItem.count)
    next.handItem.count += n
    left -= n
  }
  left = intoSlots(next.items, id, left)
  if (left > 0 && (!next.handItem || next.handItem.id === id)) {
    const have = next.handItem?.count ?? 0
    const n = Math.min(left, STACK_MAX - have)
    if (n > 0) {
      next.handItem = { id, count: have + n }
      left -= n
    }
  }
  return { inv: next, left, where: left < count ? 'bag' : 'none' }
}

/** รับของจำนวนนี้ได้หมดไหม (ใช้ตรวจก่อนซื้อ) */
export const canFit = (inv: Inventory, id: string, count: number) => addToBag(inv, id, count).left === 0

/** ปุ่มเก็บ: ย้ายของในมือเข้ากระเป๋า — คืน ok=false ถ้ากระเป๋าเต็ม (ของยังอยู่ในมือ) */
export function stowHand(inv: Inventory): { inv: Inventory; ok: boolean } {
  if (!inv.handItem) return { inv, ok: false }
  const next = clone(inv)
  const { id, count } = next.handItem!
  const left = intoSlots(next.items, id, count)
  next.handItem = left > 0 ? { id, count: left } : null
  return { inv: next, ok: left === 0 }
}

/** หยิบของจากช่องขึ้นมือ (สลับกับของในมือเดิม) */
export function holdItem(inv: Inventory, slot: number): Inventory {
  if (slot < 0 || slot >= inv.items.length) return inv
  const next = clone(inv)
  const hand = next.handItem
  next.handItem = next.items[slot]
  next.items[slot] = hand
  return next
}

/** ปุ่มสลับของ: วนของในกระเป๋าขึ้นมือทีละช่อง (ของในมือเดิมลงช่องนั้น) */
export function cycleItem(inv: Inventory): Inventory {
  const slots = inv.items.map((s, i) => (s ? i : -1)).filter((i) => i >= 0)
  if (!slots.length) return inv.handItem ? stowHand(inv).inv : inv
  return holdItem(inv, slots[0])
}

export function holdTool(inv: Inventory, slot: number): Inventory {
  if (slot < 0 || slot >= inv.tools.length) return inv
  const next = clone(inv)
  const hand = next.handTool
  next.handTool = next.tools[slot]
  next.tools[slot] = hand
  return next
}

/** ปุ่มสลับเครื่องมือ: วนเครื่องมือชิ้นถัดไปขึ้นมือ */
export function cycleTool(inv: Inventory): Inventory {
  const i = inv.tools.findIndex((t) => t !== null)
  if (i < 0) return inv
  // หมุนคิว: มือ → ท้ายคิว, หัวคิว → มือ (วนครบทุกชิ้น)
  const next = clone(inv)
  const queue = next.tools.filter((t): t is string => t !== null)
  const first = queue.shift()!
  if (next.handTool) queue.push(next.handTool)
  next.handTool = first
  next.tools = next.tools.map((_, k) => queue[k] ?? null)
  return next
}

export function selectTool(inv: Inventory, tool: string): Inventory {
  if (inv.handTool === tool) return inv
  const i = inv.tools.indexOf(tool)
  return i < 0 ? inv : holdTool(inv, i)
}

/** รับเครื่องมือเข้าตัว (จากหีบ/ร้าน): ขึ้นมือถ้ามือว่าง ไม่งั้นลงช่องว่าง — ok=false ถ้าช่องเครื่องมือเต็ม */
export function addTool(inv: Inventory, tool: string): { inv: Inventory; ok: boolean } {
  const next = clone(inv)
  if (!next.handTool) next.handTool = tool
  else {
    const i = next.tools.indexOf(null)
    if (i < 0) return { inv, ok: false }
    next.tools[i] = tool
  }
  return { inv: next, ok: true }
}

/** เอาเครื่องมือออกจากตัว (เก็บใส่หีบ) */
export function removeTool(inv: Inventory, tool: string): { inv: Inventory; ok: boolean } {
  const next = clone(inv)
  if (next.handTool === tool) next.handTool = null
  else {
    const i = next.tools.indexOf(tool)
    if (i < 0) return { inv, ok: false }
    next.tools[i] = null
  }
  return { inv: next, ok: true }
}

/** ใช้ของในมือ 1 ชิ้น (หว่านเมล็ด/ยื่นของ) */
export function consumeHand(inv: Inventory, count = 1): Inventory {
  if (!inv.handItem || inv.handItem.count < count) return inv
  const next = clone(inv)
  next.handItem!.count -= count
  if (next.handItem!.count === 0) next.handItem = null
  return next
}

/** เอาของในมือออกทั้งกอง (วางลงพื้น/ใส่กล่อง/ทิ้ง) */
export function takeHand(inv: Inventory): { inv: Inventory; stack: Stack | null } {
  if (!inv.handItem) return { inv, stack: null }
  const next = clone(inv)
  const stack = next.handItem
  next.handItem = null
  return { inv: next, stack }
}

/** เทของในตะกร้าออกทั้งหมด (ลงกล่องส่งของ) */
export function emptyBasket(inv: Inventory): { inv: Inventory; stacks: Stack[] } {
  const next = clone(inv)
  const stacks = next.basket
  next.basket = []
  return { inv: next, stacks }
}

export function discardSlot(inv: Inventory, slot: number): Inventory {
  const next = clone(inv)
  next.items[slot] = null
  return next
}

/** กระเป๋าใบถัดไปที่ซื้อได้ (ใหญ่ขายหลังซื้อกลาง) */
export function nextBag(inv: Inventory): BagSize | null {
  return BAG_ORDER[BAG_ORDER.indexOf(inv.size) + 1] ?? null
}

export function upgradeBag(inv: Inventory, size: BagSize): Inventory {
  if (BAG_ORDER.indexOf(size) !== BAG_ORDER.indexOf(inv.size) + 1) return inv
  const next = clone(inv)
  next.size = size
  while (next.tools.length < BAG_SIZES[size].tools) next.tools.push(null)
  while (next.items.length < BAG_SIZES[size].items) next.items.push(null)
  return next
}
