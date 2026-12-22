import { describe, expect, it } from 'vitest'
import { countOf, createInventory, holdTool, type Inventory } from '../../src/sim/inventory'
import { ENERGY } from '../../src/data/energy'
import { addFatigue, createVitals, fatigueLevel } from '../../src/sim/energy'
import { pickSlot, slotStack, thirdChoice, toolSlots } from '../../src/sim/toolbar'

const bag = (hand: string | null, ...items: (string | null)[]): Inventory => ({ ...createInventory(), handItem: hand ? { id: hand, count: 3 } : null, items: items.map((id) => (id ? { id, count: 2 } : null)) })

describe('แถบเครื่องมือ 5 ช่อง', () => {
  it('ลำดับตามแบบ: จอบ บัว ขวาน; เครื่องมืออื่นที่หยิบจากกระเป๋าขึ้นช่องที่ 3 และอยู่ต่อเมื่อสลับไปจอบ', () => {
    let inv: Inventory = { ...createInventory(), handTool: 'hoe', tools: ['can', 'axe', 'sickle'] }
    let third = thirdChoice(inv)
    expect(toolSlots(inv, third)).toEqual(['hoe', 'can', 'axe'])
    inv = holdTool(inv, 2) // เคียวจากกระเป๋า
    third = thirdChoice(inv, third)
    expect(third).toBe('sickle')
    inv = holdTool(inv, 2) // กลับไปจอบ
    third = thirdChoice(inv, third)
    expect([inv.handTool, third]).toEqual(['hoe', 'sickle'])
    expect(toolSlots(inv, third)[2]).toBe('sickle')
    // เคียวถูกเก็บใส่หีบ: ช่องกลับเป็นขวาน
    expect(toolSlots({ ...inv, tools: ['can', 'axe', null] }, third)[2]).toBe('axe')
  })
  it('ต้นเกมยังไม่มีขวาน: ช่องที่ 3 เป็นชิ้นที่พกอยู่ พอได้ขวานแล้วเป็นขวาน; ไม่มีอะไรเลย = ขวานจาง', () => {
    const inv: Inventory = { ...createInventory(), handTool: 'hoe', tools: ['can', 'sickle', null] }
    expect(toolSlots(inv, 'axe')[2]).toBe('sickle')
    expect(toolSlots({ ...inv, tools: ['can', 'sickle', 'axe'] }, 'axe')[2]).toBe('axe')
    expect(toolSlots({ ...inv, tools: ['can', null, null] }, 'axe')[2]).toBe('axe')
  })
  it('ช่องเมล็ดกับช่องของแยกกัน: กองในมือก่อน แล้วกองแรกในกระเป๋า', () => {
    const inv = bag('seed:radish', 'eggplant', 'seed:chili')
    expect(slotStack(inv, 'seed')).toEqual({ stack: { id: 'seed:radish', count: 3 }, held: true })
    expect(slotStack(inv, 'item')).toEqual({ stack: { id: 'eggplant', count: 2 }, held: false })
    expect(slotStack(bag(null, null), 'seed').stack).toBeNull()
  })
  it('แตะช่องที่ยังไม่ถือ = หยิบขึ้นมือ ของเดิมลงกระเป๋า; แตะซ้ำ = วนครบทุกชนิด ของไม่หาย', () => {
    let inv = bag('eggplant', 'seed:radish', null, 'seed:chili', 'seed:corn')
    inv = pickSlot(inv, 'seed')
    expect(inv.handItem?.id).toBe('seed:radish')
    expect(inv.items[0]?.id).toBe('eggplant')
    const seen = [inv.handItem!.id]
    for (let i = 0; i < 3; i++) { inv = pickSlot(inv, 'seed'); seen.push(inv.handItem!.id) }
    expect(seen).toEqual(['seed:radish', 'seed:chili', 'seed:corn', 'seed:radish'])
    expect(['seed:radish', 'seed:chili', 'seed:corn', 'eggplant'].map((id) => countOf(inv, id))).toEqual([2, 2, 2, 3])
    expect(pickSlot(bag('eggplant'), 'seed')).toEqual(bag('eggplant')) // ไม่มีเมล็ด = ไม่เปลี่ยน
  })
})

describe('ไอคอนเตือนความล้า', () => {
  it('ไม่ล้า = ไม่แสดง แล้วไล่ 3 ระดับตามเกณฑ์ ก่อนถึงจุดหมดสติ', () => {
    const at = (fatigue: number) => fatigueLevel({ ...createVitals(), fatigue })
    expect([0, 1, 39, 40, 74, 75, 100].map(at)).toEqual([0, 1, 1, 2, 2, 3, 3])
    expect(Math.max(...ENERGY.fatigueWarn)).toBeLessThan(ENERGY.fatigueMax)
  })
  it('ความล้าก้อนแรกที่เกมให้ ขึ้นไอคอนทันที', () => {
    expect(fatigueLevel(addFatigue(createVitals(), ENERGY.lateHourFatigue).vitals)).toBeGreaterThan(0)
  })
})
