// ลูกไม่สบาย (HARVEST_PLAN 10.5 ต่อยอด): เกิดครั้งเดียวเมื่อลูกโตพอ ดูแลเองหรือตามหมอ จบดีเสมอ
import { describe, expect, it } from 'vitest'
import { CHILD_ILL, CHILD_ILL_TEXT } from '../../src/data/story'
import { callDoctor, canCare, careForChild, childIll, doctorFee, illText, readFamily } from '../../src/sim/family'
import { nextMorning } from '../../src/sim/overnight'
import { toSave, validateSave } from '../../src/sim/save'
import { createNewGame, type GameState } from '../../src/sim/state'

const WAKE = (g: GameState) => ({ vitals: g.vitals, wakeMinute: 360, fee: 0 })
/** แต่งกับ spouse แล้ว ลูกอายุ age วัน และคุยกับคู่ทุกวัน (ไม่งอน) */
function family(spouse = 'maprang', age = CHILD_ILL.at - 1): GameState {
  const g: GameState = { ...createNewGame([], 'z01-farm', 0, 6, 7), talk: {}, gifted: {} }
  const day = 400
  g.clock = { ...g.clock, dayIndex: day, minute: 1200 }
  g.money = 1000
  g.hearts = { [spouse]: 600 }
  g.home = { ...g.home, built: [...g.home.built, 'house2'] }
  g.life = { ...g.life, family: { engaged: null, spouse, since: day - 300, neglect: 0, child: { news: day - age - 60, born: day - age, name: 'น้ำใส', heart: 2, played: -1 } } }
  return g
}
const talked = (g: GameState): GameState => ({ ...g, talk: { ...g.talk, [g.life.family.spouse!]: { day: g.clock.dayIndex, line: '-' } } })
const morning = (g: GameState) => nextMorning(talked(g), WAKE(g))

describe('ลูกไม่สบาย', () => {
  it('ไม่สบายครั้งเดียวเมื่อลูกอายุถึงเกณฑ์ ไม่เกิดซ้ำหลังหาย', () => {
    const m = morning(family())
    expect(m.report.family.child).toBe('ill')
    expect(childIll(m.state)).toMatchObject({ care: [], doctor: false })
    let g = m.state
    const seen: string[] = []
    for (let i = 0; i < 40; i++) {
      const n = morning(g)
      g = n.state
      if (n.report.family.child) seen.push(n.report.family.child)
    }
    expect(seen).toEqual(['well']) // หายเองหลังครบวัน แล้วไม่ป่วยอีก
    expect(g.life.family.child).toMatchObject({ ill: null, wasIll: true })
  })
  it('ดูแลเองครบ 2 อย่าง: เช้าถัดไปหาย ลูกและคู่ปลื้ม', () => {
    let g = morning(family()).state
    expect(canCare(g, 'soup')).toBe(true)
    g = careForChild(g, 'soup')!
    expect(careForChild(g, 'soup')).toBeNull() // อย่างละครั้งต่อวัน
    expect(canCare(g, 'soup')).toBe(false)
    g = careForChild(g, 'story')!
    const heart = g.life.family.child!.heart
    const spouse = g.hearts.maprang
    const m = morning(g)
    expect(m.report.family).toMatchObject({ child: 'well', well: 'care' })
    expect(m.state.life.family.child!.heart).toBeCloseTo(heart + CHILD_ILL.heart.care)
    expect(m.state.hearts.maprang).toBeGreaterThan(spouse)
  })
  it('ดูแลอย่างเดียวยังไม่หาย แต่ไม่แย่ลง วันต่อมาดูแลเพิ่มก็หาย', () => {
    let g = careForChild(morning(family()).state, 'cloth')!
    let m = morning(g)
    expect(m.report.family.child).toBeNull()
    expect(childIll(m.state)).not.toBeNull()
    g = careForChild(m.state, 'cloth')! // วันใหม่ทำซ้ำได้ แต่ต้องคนละอย่างจึงนับครบ
    g = careForChild(g, 'soup')!
    m = morning(g)
    expect(m.report.family).toMatchObject({ child: 'well', well: 'care' })
  })
  it('ตามหมอ: จ่ายค่าหมอ หายเช้าถัดไป · เงินไม่พอตามไม่ได้ · คู่เป็นหมอตรวจฟรี', () => {
    const g = morning(family()).state
    const r = callDoctor(g)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.state.money).toBe(g.money - CHILD_ILL.doctorFee)
    expect(callDoctor(r.state)).toEqual({ ok: false, error: 'none' })
    expect(canCare(r.state, 'soup')).toBe(false)
    expect(morning(r.state).report.family).toMatchObject({ child: 'well', well: 'doctor' })
    expect(callDoctor({ ...g, money: 10 })).toEqual({ ok: false, error: 'money' })
    const doc = morning(family('rin')).state
    expect(doctorFee(doc)).toBe(0)
    const free = callDoctor({ ...doc, money: 0 })
    expect(free.ok && free.state.money).toBe(0)
  })
  it('บทใช้ชื่อลูก คู่ และหมอ ไม่มีช่องว่างตกค้าง · บันทึกแล้วโหลดได้สถานะเดิม', () => {
    const g = careForChild(morning(family()).state, 'soup')!
    for (const t of [CHILD_ILL_TEXT.news, CHILD_ILL_TEXT.doctor.reply, ...Object.values(CHILD_ILL_TEXT.well)]) {
      const s = illText(g, t)
      expect(s).not.toMatch(/\{\w+\}/)
      for (const line of s.split('\n')) expect(line.length, line).toBeLessThanOrEqual(60)
    }
    expect(illText(g, CHILD_ILL_TEXT.news)).toContain('น้ำใส')
    const back = validateSave(JSON.parse(JSON.stringify(toSave(g)))).state.life.family
    expect(back.child?.ill).toEqual(g.life.family.child!.ill)
    expect(readFamily({ ...g.life.family, child: { ...g.life.family.child, ill: { day: 'x' } } }).child!.ill ?? null).toBeNull()
  })
})
