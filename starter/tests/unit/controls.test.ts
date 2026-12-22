import { describe, expect, it } from 'vitest'
import { CONTROLS } from '../../src/data/controls'
import { PLAYER } from '../../src/data/player'
import { VILLAGERS, villagerByName } from '../../src/data/villagers'
import { GestureRecognizer, type GestureEvents } from '../../src/input/gestures'
import { needHint, plotNeed, sowPlot, useToolOnPlot } from '../../src/sim/farm'
import { speedForStrength } from '../../src/sim/movement'
import { createPlot } from '../../src/sim/plot'

const W = 844
function rig() {
  const log: string[] = []
  const stick = { x: 0, y: 0, active: false }
  const ev: GestureEvents = {
    stick(x, y, active) {
      Object.assign(stick, { x, y, active })
      log.push(active ? 'stick' : 'stick-end')
    },
    tap: (x, y) => log.push(`tap ${x},${y}`),
    orbit: (dx, dy) => log.push(`orbit ${dx},${dy}`),
    pinch: (f) => log.push(`pinch ${f.toFixed(2)}`),
    pinchEnd: () => log.push('pinch-end'),
    doubleTap: () => log.push('double'),
  }
  return { g: new GestureRecognizer(ev, () => W), log, stick }
}

describe('ท่าทาง touch (HARVEST_PLAN 3.0)', () => {
  it('บีบนิ้วคร่อมกลางจอ: ลงแทบพร้อมกัน = ซูมไม่เดิน (นิ้วไหนลงก่อนก็ได้); กำลังเดินหรือลงห่างกัน = จอยเดิม', () => {
    for (const [first, second] of [[300, 540], [540, 300]]) {
      const { g, log, stick } = rig()
      g.down(1, first, 200, 0)
      g.down(2, second, 200, 40)
      expect(stick.active).toBe(false)
      g.move(2, second + (second > first ? 240 : -240), 200)
      expect(log.at(-1)).toBe('pinch 0.50')
      g.up(1, first, 200, 100)
      g.up(2, second, 200, 110)
      expect(log.filter((l) => l === 'pinch-end')).toHaveLength(1)
      expect(log.some((l) => l.startsWith('tap') || l === 'double')).toBe(false)
    }
    const walk = rig()
    walk.g.down(1, 300, 200, 0)
    walk.g.move(1, 300, 140)
    walk.g.down(2, 540, 200, 40)
    expect(walk.stick.active).toBe(true)
    const late = rig()
    late.g.down(1, 300, 200, 0)
    late.g.down(2, 540, 200, CONTROLS.pinchTogetherMs + 50)
    expect(late.stick.active).toBe(true)
  })
  it('ฝั่งซ้าย: จอยลอย เกิดตรงจุดที่แตะ คำนวณแบบ radial พร้อม deadzone', () => {
    const { g, stick, log } = rig()
    g.down(1, 200, 300, 0)
    expect(stick).toEqual({ x: 0, y: 0, active: true }) // จอยย้ายมาใต้นิ้วทันที ยังไม่เดิน
    g.move(1, 200 + 4, 300) // ใน deadzone
    expect(Math.hypot(stick.x, stick.y)).toBe(0)
    g.move(1, 200 + 9, 300) // พ้น deadzone = ตอบสนองเลย ไม่รอระยะลาก
    expect(stick.x).toBeGreaterThan(0)
    g.move(1, 200, 300 - CONTROLS.stick.radius) // ลากขึ้นสุด = เดินหน้าเต็มแรง
    expect(stick.active).toBe(true)
    expect(stick.x).toBeCloseTo(0, 6)
    expect(stick.y).toBeCloseTo(1, 6)
    g.move(1, 200 + 300, 300 + 300) // ลากเกินรัศมี → ขนาดไม่เกิน 1 และเป็นแนวทแยง
    expect(Math.hypot(stick.x, stick.y)).toBeCloseTo(1, 6)
    expect(stick.x).toBeCloseTo(Math.SQRT1_2, 6)
    expect(stick.y).toBeCloseTo(-Math.SQRT1_2, 6)
    g.move(1, 200 + CONTROLS.stick.radius * 0.5, 300) // ครึ่งรัศมี → ยืดช่วงหลัง deadzone
    expect(stick.x).toBeCloseTo((0.5 - 0.12) / (1 - 0.12), 6)
    g.up(1, 0, 0, 500)
    expect(stick.active).toBe(false)
    expect(log.at(-1)).toBe('stick-end')
    expect(log.some((l) => l.startsWith('tap'))).toBe(false) // ลากแล้วปล่อยไม่ใช่แตะ
    g.down(2, 100, 200, 1000)
    g.up(2, 101, 200, 1080) // แตะสั้นฝั่งจอยยังชี้ของในฉากได้
    expect(log.at(-1)).toBe('tap 101,200')
  })

  it('ฝั่งขวา: ลาก = หมุนกล้อง, แตะสั้น = ชี้ของในฉาก, แตะสองครั้ง = กล้องกลับหลัง', () => {
    const { g, log } = rig()
    g.down(1, 600, 200, 0)
    g.move(1, 630, 210)
    g.move(1, 640, 215)
    g.up(1, 640, 215, 200)
    expect(log).toEqual(['orbit 30,10', 'orbit 10,5'])
    log.length = 0
    g.down(2, 600, 200, 1000)
    g.up(2, 602, 201, 1080)
    expect(log).toEqual(['tap 602,201'])
    g.down(3, 604, 203, 1200)
    g.up(3, 604, 203, 1260)
    expect(log).toEqual(['tap 602,201', 'double'])
    log.length = 0
    g.down(4, 600, 200, 5000)
    g.up(4, 600, 200, 5000 + CONTROLS.tap.maxMs + 50) // กดนานเกิน ไม่นับเป็นแตะ
    expect(log).toEqual([])
  })

  it('เดินด้วยนิ้วซ้ายพร้อมหมุนกล้อง/ซูมด้วยนิ้วขวา ไม่กวนกัน', () => {
    const { g, log, stick } = rig()
    g.down(1, 100, 300, 0)
    g.move(1, 100, 240)
    g.down(2, 600, 200, 10)
    g.move(2, 650, 200)
    expect(stick.active).toBe(true)
    expect(log.filter((l) => l.startsWith('orbit'))).toEqual(['orbit 50,0'])
    g.down(3, 700, 200, 20) // นิ้วที่สองฝั่งขวา → ซูม
    g.move(3, 750, 200) // ระยะ 50 → 100 = ถ่างออก
    expect(log.at(-1)).toBe('pinch 0.50')
    g.up(3, 750, 200, 300)
    expect(log.at(-1)).toBe('pinch-end') // ยกนิ้วแรก = จบการบีบครั้งเดียว
    g.up(2, 650, 200, 310)
    expect(log.filter((l) => l === 'pinch-end')).toHaveLength(1)
    expect(log.some((l) => l.startsWith('tap'))).toBe(false)
    expect(stick.active).toBe(true) // จอยยังทำงานตลอด
    g.releaseAll()
    expect(stick.active).toBe(false)
    expect(g.activeTouches).toBe(0)
  })

  it('สลับมือ: จอยไปอยู่ฝั่งขวา', () => {
    const { g, stick, log } = rig()
    g.mirrored = true
    g.down(1, 700, 300, 0)
    g.move(1, 700, 250)
    expect(stick.active).toBe(true)
    g.down(2, 100, 200, 0)
    g.move(2, 140, 200)
    expect(log).toContain('orbit 40,0')
  })
})

describe('ความเร็วตามแรงโยก (3.2)', () => {
  it('หยุด → เดิน → ไล่ขึ้นถึงวิ่งแบบต่อเนื่อง', () => {
    expect(speedForStrength(0.02)).toBe(0)
    expect(speedForStrength(0.2)).toBeCloseTo(PLAYER.walkSpeed / 2, 6) // โยกเบาเดินช้า
    expect(speedForStrength(CONTROLS.walkFull)).toBe(PLAYER.walkSpeed)
    expect(speedForStrength(0.6)).toBe(PLAYER.walkSpeed)
    expect(speedForStrength(0.8)).toBeCloseTo((PLAYER.walkSpeed + PLAYER.runSpeed) / 2, 6)
    expect(speedForStrength(1)).toBe(PLAYER.runSpeed)
    let last = 0
    for (let s = 0; s <= 1; s += 0.02) {
      const v = speedForStrength(s)
      expect(v).toBeGreaterThanOrEqual(last)
      expect(v - last).toBeLessThan(0.4) // ไม่กระโดดเป็นขั้น
      last = v
    }
  })
})

describe('เครื่องมือกับช่องดิน', () => {
  it('วงจร พรวน → หว่าน (เมล็ดเป็นของในมือ) → รด → (สุก) → เก็บ', () => {
    let p = createPlot('a')
    expect(plotNeed(p)).toBe('hoe')
    expect(useToolOnPlot(p, 'can')).toMatchObject({ ok: false, message: 'ลองใช้จอบ' })
    expect(sowPlot(p, 'radish', 'spring').ok).toBe(false) // ยังไม่พรวน หว่านไม่ได้
    p = useToolOnPlot(p, 'hoe').plot
    expect(p.tilled).toBe(true)
    expect(plotNeed(p)).toBe('sow')
    expect(useToolOnPlot(p, 'can').message).toBe(needHint('sow'))
    const sown = sowPlot(p, 'radish', 'spring')
    expect(sown.message).toBe('ปลูกหัวไชเท้าแล้ว')
    p = sown.plot
    expect(p).toMatchObject({ crop: 'radish', stage: 0, growth: 0, wet: false })
    expect(sowPlot(p, 'chili', 'spring').ok).toBe(false) // มีพืชอยู่แล้ว
    p = useToolOnPlot(p, 'can').plot
    expect(p).toMatchObject({ wet: true })
    expect(plotNeed(p)).toBeNull() // รดแล้วยังไม่สุก = รอโต
    expect(useToolOnPlot(p, 'sickle').ok).toBe(false)
    const r = useToolOnPlot({ ...p, stage: 3, growth: 4 }, 'sickle')
    expect(r.item).toBe('radish')
    expect(r.message).toBe('เก็บหัวไชเท้าแล้ว')
    expect(r.plot).toEqual({ id: 'a', tilled: false, wet: false, crop: null, stage: 0 }) // พืชเก็บครั้งเดียว → ดินโล่ง
  })
  it('เศษซากต้องเก็บก่อนไถ ด้วยเครื่องมือที่ถูกชนิด', () => {
    const weed = { ...createPlot('w'), debris: 'weed' as const }
    expect(plotNeed(weed)).toBe('sickle')
    expect(useToolOnPlot(weed, 'hoe')).toMatchObject({ ok: false, message: 'ลองใช้เคียว' })
    expect(useToolOnPlot(weed, 'sickle')).toMatchObject({ ok: true, message: 'เก็บวัชพืชแล้ว', plot: { debris: null } })
    expect(plotNeed({ ...createPlot('s'), debris: 'stone' })).toBe('hammer')
    const twig = useToolOnPlot({ ...createPlot('t'), debris: 'twig' }, 'axe')
    expect(twig).toMatchObject({ ok: true, item: 'wood' }) // กิ่งไม้ → ได้ไม้
    expect(plotNeed(twig.plot)).toBe('hoe')
  })
})

describe('ข้อมูลชาวบ้านที่ย้ายจากเกมต้นฉบับ', () => {
  it('ครบ 48 คน ไม่มีบทพูดว่าง และ id ไม่ซ้ำ', () => {
    expect(VILLAGERS).toHaveLength(48)
    expect(new Set(VILLAGERS.map((v) => v.id)).size).toBe(48)
    for (const v of VILLAGERS) {
      expect(v.name.length).toBeGreaterThan(0)
      expect(v.role.length).toBeGreaterThan(0)
      expect(v.line.trim().length).toBeGreaterThan(5)
    }
  })
  it('คนในสวนกลางมีบทเดิม', () => {
    expect(villagerByName('ลุงเข่ง')).toMatchObject({ role: 'คนเฝ้าน้ำ', line: 'กุญแจดอกนี้เคยหนักกว่าทั้งพวงเสียอีก' })
    expect(villagerByName('มะปราง')?.line).toBe('รอยแตกที่ขอบดินคือดินขาดน้ำ ลองรดน้ำดูสิ')
    expect(villagerByName('นที')?.role).toBe('ครูพายเรือ')
  })
})
