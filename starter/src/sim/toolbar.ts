// แถบเครื่องมือ 5 ช่อง (2d-v4/README.md): จอบ · บัว · ขวาน · เมล็ด · ของในมือ — ฟังก์ชันล้วน
// มือมีสองอย่างพร้อมกันตามกติกาเดิม: เครื่องมือ 1 ชิ้น และของ 1 กอง (เมล็ดก็คือของในมือ)
import { ITEMS } from '../data/items'
import { hasTool, holdItem, type Inventory, type Stack } from './inventory'

export const SLOT_COUNT = 5
/** ช่องที่ 1–2 คงที่ ช่องที่ 3 ปกติเป็นขวาน แต่เปลี่ยนเป็นชิ้นที่หยิบจากกระเป๋า (เคียว ค้อน เบ็ด) */
const FIXED = ['hoe', 'can']
const THIRD = 'axe'

export const isSeed = (st: Stack | null): boolean => !!st && ITEMS[st.id]?.kind === 'seed'

/** ชิ้นที่ผู้เล่นเลือกไว้ช่องที่ 3: เปลี่ยนเมื่อหยิบชิ้นอื่นนอกจากจอบกับบัวขึ้นมือ */
export const thirdChoice = (inv: Inventory, before: string = THIRD): string => (inv.handTool && !FIXED.includes(inv.handTool) ? inv.handTool : before)
/** เครื่องมือ 3 ช่องแรก · ชิ้นที่เลือกไว้ไม่ได้พก → ขวาน → ชิ้นอื่นที่พกอยู่ (ต้นเกมยังไม่มีขวาน ได้เคียวแทน) → ขวานจาง ๆ */
export function toolSlots(inv: Inventory, choice: string): string[] {
  const third = [choice, THIRD, ...inv.tools].find((t) => t && !FIXED.includes(t) && hasTool(inv, t)) ?? THIRD
  return [...FIXED, third]
}

export type ItemSlot = 'seed' | 'item'
const fits = (kind: ItemSlot, st: Stack | null) => !!st && isSeed(st) === (kind === 'seed')

/** กองที่แสดงในช่องเมล็ด/ช่องของ: กองในมือก่อน แล้วกองแรกในกระเป๋า */
export function slotStack(inv: Inventory, kind: ItemSlot): { stack: Stack | null; held: boolean } {
  if (fits(kind, inv.handItem)) return { stack: inv.handItem, held: true }
  return { stack: inv.items.find((s) => fits(kind, s)) ?? null, held: false }
}

/** แตะช่อง: ยังไม่ถือ = หยิบกองที่แสดงอยู่; ถืออยู่แล้ว = ชนิดถัดไปในกระเป๋า (วนครบทุกกอง) */
export function pickSlot(inv: Inventory, kind: ItemSlot): Inventory {
  const at = inv.items.map((s, i) => (fits(kind, s) ? i : -1)).filter((i) => i >= 0)
  if (!at.length) return inv
  if (!fits(kind, inv.handItem)) return holdItem(inv, at[0])
  const queue = [...at.map((i) => inv.items[i]), inv.handItem]
  const items = [...inv.items]
  at.forEach((i, k) => (items[i] = queue[k + 1]))
  return { ...inv, handItem: queue[0], items }
}
