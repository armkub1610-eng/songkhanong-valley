import { describe, expect, it } from 'vitest'
import { FARM_AIM, TOOL_USE } from '../../src/data/controls'
import { FIELD } from '../../src/data/farm'
import { FIXED_DT, PLAYER } from '../../src/data/player'
import { approach, centerPull, createPress, fieldPace, dirHeading, snapDir, stepAim, type Aim } from '../../src/sim/aim'
import { cellCenter } from '../../src/sim/field'

const deg = (d: number) => (d * Math.PI) / 180
const [X, Z] = cellCenter(5, 5)

describe('เป้าในไร่นิ่ง', () => {
  it('ปัดเป็น 4 ทิศ และไม่สลับไปมาเมื่อโยกใกล้แนวทแยง', () => {
    let d = snapDir(null, deg(10))
    expect(d).toBe(0)
    for (const a of [40, 50, 44, 56, 47]) expect((d = snapDir(d, deg(a)))).toBe(0)
    expect((d = snapDir(d, deg(60)))).toBe(1)
    for (const a of [50, 40, 34]) expect((d = snapDir(d, deg(a)))).toBe(1)
    expect(snapDir(d, deg(30))).toBe(0)
    for (const [a, want] of [[0, 0], [90, 1], [180, 2], [-180, 2], [-90, 3], [270, 3]]) expect(snapDir(null, deg(a))).toBe(want)
  })

  it('จอยสั่น ±20° และตัวขยับเล็กน้อย เป้ายังเป็นช่องเดิม', () => {
    let aim: Aim | null = null
    const seen = new Set<string>()
    for (let i = 0; i < 400; i++) {
      aim = stepAim(aim, X + Math.sin(i * 1.7) * 0.08, Z + Math.cos(i * 2.3) * 0.08, deg(90 + Math.sin(i) * 20))
      seen.add(`${aim.cell!.col},${aim.cell!.row}`)
    }
    expect([...seen]).toEqual(['6,5'])
  })

  it('เปลี่ยนช่องเมื่อจุดเล็งเข้าไปลึกเกิน cellSlack เท่านั้น ทั้งขาไปและขากลับ', () => {
    const edge = X + 1.5 - FARM_AIM.reach // จุดเล็งแตะเส้นแบ่งช่อง 6|7
    let aim = stepAim(null, X, Z, deg(90))
    expect(aim.cell).toEqual({ col: 6, row: 5 })
    aim = stepAim(aim, edge + FARM_AIM.cellSlack - 0.01, Z, deg(90))
    expect(aim.cell!.col).toBe(6)
    aim = stepAim(aim, edge + FARM_AIM.cellSlack + 0.01, Z, deg(90))
    expect(aim.cell!.col).toBe(7)
    aim = stepAim(aim, edge - FARM_AIM.cellSlack + 0.01, Z, deg(90))
    expect(aim.cell!.col).toBe(7)
    aim = stepAim(aim, edge - FARM_AIM.cellSlack - 0.01, Z, deg(90))
    expect(aim.cell!.col).toBe(6)
  })

  it('เดินตรงผ่านไร่: เป้าไล่ทีละช่อง ไม่ข้าม ไม่ย้อน', () => {
    let aim: Aim | null = null
    const cols: number[] = []
    for (let x = X; x < X + 6; x += FARM_AIM.maxSpeed * FIXED_DT) {
      aim = stepAim(aim, x, Z + 0.45, deg(97))
      expect(aim.cell!.row).toBe(5)
      if (cols.at(-1) !== aim.cell!.col) cols.push(aim.cell!.col)
    }
    expect(cols).toEqual(cols.map((_, i) => cols[0] + i))
    expect(cols.length).toBeGreaterThanOrEqual(6)
  })

  it('หันออกนอกไร่ = ช่องที่ยืนอยู่ · ย้ายตัวไปไกลแล้วเล็งใหม่ · นอกไร่ไม่มีเป้า', () => {
    const [x, z] = cellCenter(4, 0)
    const aim = stepAim(null, x, z, dirHeading(2))
    expect(aim.cell).toEqual({ col: 4, row: 0 })
    expect(stepAim(aim, X, Z, deg(0)).cell).toEqual({ col: 5, row: 6 })
    expect(stepAim(aim, FIELD.origin.x + 5, FIELD.origin.z - 3, dirHeading(2)).cell).toBeNull()
  })
})

describe('ล็อกเป้าตอนกด', () => {
  it('ระหว่างเหวี่ยงเป้าไม่ตามจอย จบท่าแล้วเล็งใหม่', () => {
    const p = createPress<string>()
    let live = 'ก'
    const now = () => p.target(() => live)
    expect(now()).toBe('ก')
    p.lock('ก')
    live = 'ข'
    expect(now()).toBe('ก')
    p.release()
    expect(now()).toBe('ข')
  })
  it('กดล่วงหน้าจำได้หนึ่งครั้ง รอจนถึงช่องที่ทำได้ และหมดอายุ', () => {
    const p = createPress<string>()
    p.buffer(2)
    p.buffer(2)
    expect(p.take(1, () => false)).toBe(false)
    expect(p.take(1.5, () => true)).toBe(true)
    expect(p.take(1.6, () => true)).toBe(false)
    p.buffer(2)
    expect(p.take(2.1, () => true)).toBe(false)
    expect(p.take(1, () => true)).toBe(false)
  })
})

describe('กลับกลางแถวระหว่างเหวี่ยง', () => {
  it('จอยเฉียง 6° ตลอด 12 ช่อง ยังอยู่แถวเดิม และไม่ขยับไปข้างหน้า', () => {
    let [x, z] = [X, Z]
    let aim = stepAim(null, x, z, deg(84))
    for (let i = 0; i < 12; i++) {
      expect(aim.cell!.row).toBe(5)
      const [tx, tz] = cellCenter(aim.cell!.col, aim.cell!.row)
      for (let t = 0; t < TOOL_USE.duration; t += FIXED_DT) {
        const [vx, vz] = centerPull(aim.dir, { x: tx, z: tz }, x, z, FIXED_DT)
        expect(vx).toBe(0)
        z += vz * FIXED_DT
      }
      x += 1
      z += Math.tan(deg(6))
      aim = stepAim(aim, x, z, deg(84))
    }
    expect(Math.abs(z - Z)).toBeLessThan(0.2)
  })
})

describe('ระยะไถลหลังปล่อยจอย', () => {
  const glide = (v: number, time: number) => {
    let d = 0
    while (v > 0.003) d += (v = approach(v, 0, FIXED_DT, time)) * FIXED_DT
    return d
  }
  it('ในไร่ไถลไม่ถึง 0.08 ช่อง นอกไร่นุ่มเหมือนเดิม', () => {
    expect(glide(FARM_AIM.maxSpeed, FARM_AIM.stopTime)).toBeLessThan(0.08)
    expect(glide(PLAYER.walkSpeed, PLAYER.accelTime)).toBeGreaterThan(0.25)
    expect(FARM_AIM.maxSpeed).toBeLessThan(PLAYER.walkSpeed)
  })
})

describe('ความเร็วเดินข้ามไร่', () => {
  it('3 ช่องแรกไม่เกิน 2.2 แล้วไล่ขึ้นเรื่อย ๆ จนเท่าความเร็วปกติ', () => {
    for (const d of [0, 1, 2, FARM_AIM.slowCells]) expect(fieldPace(d, 3.6, FARM_AIM)).toBeCloseTo(2.2, 5)
    let last = 2.2
    for (let d = 3; d <= 5; d += 0.1) {
      const v = fieldPace(d, 3.6, FARM_AIM)
      expect(v).toBeGreaterThanOrEqual(last - 1e-9)
      last = v
    }
    expect(fieldPace(FARM_AIM.slowCells + FARM_AIM.easeCells, 3.6, FARM_AIM)).toBeCloseTo(3.6, 5)
  })
  it('โยกเบา ๆ ยังช้าตามจอย', () => expect(fieldPace(9, 1.4, FARM_AIM)).toBe(1.4))
})
