// เปิดเกมรุ่น V5: บทนำ นายก บทสอน 3 วัน เบาะแสของปู่ สมุดแดง สิ่งที่ต้องทำต่อ บัญชีของฤดู และเวลาร้านตาม docs/map-v5.json
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FESTIVALS } from '../../src/data/festivals'
import { FESTIVAL_RULE } from '../../src/data/festivalRules'
import { GREETER, MAYOR_LINES, PROMISE_PAGE, TUTOR, TUTOR_STEPS } from '../../src/data/opening'
import { CLUE_PLAN, STORY } from '../../src/data/story'
import { BUILDING, VILLAGER, ZONES } from '../../src/data/town'
import { comingFestivals, festivalWhere } from '../../src/sim/festival'
import { createField } from '../../src/sim/field'
import { createLedger, ledgerOn, record } from '../../src/sim/ledger'
import { beginOpening, finishIntro, meetMayor, nextSteps, skipTutor, tutorAdvance, tutorStep, waiting } from '../../src/sim/opening'
import { toSave, validateSave } from '../../src/sim/save'
import { createNewGame, type GameState } from '../../src/sim/state'
import { bookReady, makePromise, nextClue, readBook, takeClue } from '../../src/sim/story'

const game = (): GameState => createNewGame(createField(7), 'z01-farm', 0, 0, 7)
const reload = (g: GameState): GameState => validateSave(JSON.parse(JSON.stringify(toSave(g)))).state
const onDay = (g: GameState, dayIndex: number): GameState => ({ ...g, clock: { ...g.clock, dayIndex } })
/** ขุด/หว่าน/รด n ช่องแรกที่ไม่มีเศษซาก */
const work = (g: GameState, n: number, patch: Partial<GameState['plots'][number]>): GameState => {
  let left = n
  return { ...g, plots: g.plots.map((p) => (!p.debris && left-- > 0 ? { ...p, ...patch } : p)) }
}

describe('เปิดเกม (GAME_V5 ข้อ 3)', () => {
  it('ข้อความนายกและบทสอนมาจาก docs/story-v5.json ครบทุกบรรทัด', () => {
    const doc = JSON.parse(readFileSync('../docs/story-v5.json', 'utf8')) as { tutorial: { steps: { text: string }[] }[]; mayor: string[] }
    expect(TUTOR_STEPS.map((s) => s.text)).toEqual(doc.tutorial.flatMap((d) => d.steps.map((s) => s.text)))
    expect(MAYOR_LINES).toEqual(doc.mayor)
    expect(STORY.intro[PROMISE_PAGE]).toContain('จะกลับมาไหม')
    expect(VILLAGER[GREETER].name).toBe('นายกเฮเลน')
  })
  it('เกมใหม่: บทนำ → นายกรอ → ลุงสอน และเซฟกลางทางโหลดแล้วอยู่ขั้นเดิม', () => {
    let g = beginOpening(game())
    expect(g.life.opening).toMatchObject({ intro: false, mayor: false, step: 0 })
    expect(tutorStep(g)).toBeNull()
    g = reload(finishIntro(makePromise(g, 2)))
    expect(g.life.story.promise).toBe(2)
    expect(waiting(g)).toBe(GREETER)
    expect(nextSteps(g)[0].id).toBe('mayor')
    g = reload(meetMayor(g))
    expect(waiting(g)).toBe(TUTOR)
    expect(tutorStep(g)?.goal).toBe('talk')
  })
  it('บทสอนเดินตามงานจริง: คุย ขุด 9 หว่าน รดครบ · ส่งของวันที่ 2 · แผนที่และจดหมายวันที่ 3', () => {
    let g = meetMayor(finishIntro(beginOpening(game())))
    const go = (event?: Parameters<typeof tutorAdvance>[1]) => {
      const r = tutorAdvance(g, event)
      if (r) g = r.state
      return r
    }
    expect(go('map')).toBeNull()
    expect(go('talk')?.next?.goal).toBe('till')
    g = work(g, 8, { tilled: true })
    expect(go()).toBeNull()
    g = work(g, 9, { tilled: true })
    expect(go()?.next?.goal).toBe('sow')
    g = work(g, 8, { crop: 'radish' })
    expect(go()?.next?.goal).toBe('water')
    g = work(g, 7, { wet: true })
    expect(go()).toBeNull()
    g = work(g, 8, { wet: true })
    expect(go()).toMatchObject({ next: null })
    expect(waiting(g)).toBeNull() // วันที่ 1 จบแล้ว รอวันพรุ่งนี้
    g = onDay(g, 1)
    expect(tutorStep(g)?.goal).toBe('ship')
    g = { ...g, shipping: { ...g.shipping, box: [{ id: 'radish', count: 1 }] } }
    expect(go()).toMatchObject({ next: null })
    g = onDay(g, 2)
    expect(go('map')?.next?.goal).toBe('mail')
    expect(go('mail')).toMatchObject({ next: null })
    expect(g.life.opening.step).toBe(TUTOR_STEPS.length)
  })
  it('ข้ามได้ พ้นวันที่ 3 ลุงไม่ยืนรอแล้ว และเซฟเก่าไม่ถูกบังคับดูย้อนหลัง', () => {
    const g = meetMayor(beginOpening(game()))
    expect(tutorStep(skipTutor(g))).toBeNull()
    expect(waiting(onDay(g, 3))).toBeNull()
    const old = JSON.parse(JSON.stringify(toSave(game())))
    delete old.state.life.opening
    delete old.state.life.ledger
    const back = validateSave(old).state
    expect(back.life.opening).toMatchObject({ intro: true, mayor: true })
    expect(waiting(back)).toBeNull()
    expect(back.life.ledger).toEqual(createLedger())
  })
})

describe('เบาะแสและสมุดแดง', () => {
  it('เก็บครบ 7 ชิ้นตามคนและวันที่ และหน้าสิ่งที่ต้องทำบอกคนถัดไป', () => {
    let g = game()
    expect(nextClue(g)).toBeUndefined()
    CLUE_PLAN.forEach((c, i) => {
      g = onDay(g, c.fromDay)
      const todo = nextSteps(g).find((x) => x.id === 'clue')!.text
      expect(todo).toContain(c.who ? VILLAGER[c.who].name : 'ในบ้าน')
      const r = takeClue(g, c.who)!
      expect(r.text).toBe(STORY.clues[i])
      g = r.state
    })
    expect(g.life.story.clues).toBe(7)
    expect(nextSteps(g).some((x) => x.id === 'clue')).toBe(false)
  })
  it('สมุดแดงเล่าคำสัญญาที่เลือกไว้ในบทนำ', () => {
    let g = makePromise(game(), 1)
    expect(bookReady(g)).toBe(true)
    g = readBook(g)!.state
    expect(bookReady(g)).toBe(false)
    g = readBook({ ...g, shipping: { ...g.shipping, shipped: { radish: 1 } } })!.state
    const last = readBook({ ...g, gate: { repaired: 1 }, hearts: { ploy: 300 } })!
    expect(last.text).toContain(STORY.promises[0])
  })
})

describe('บัญชี ประกาศ และเวลาร้าน (GAME_V5 ข้อ 4)', () => {
  it('รายรับรายจ่ายนับเฉพาะฤดูนี้', () => {
    let l = record(record(createLedger(), 3, 500), 4, -120)
    expect(ledgerOn(l, 29)).toMatchObject({ income: 500, expense: 120 })
    expect(ledgerOn(l, 30)).toMatchObject({ income: 0, expense: 0 })
    l = record(l, 31, -10)
    expect(l).toEqual({ season: 1, income: 0, expense: 10 })
  })
  it('สถานที่และเวลาของทุกงานมาจาก FESTIVAL_RULE', () => {
    for (const f of FESTIVALS) {
      const rule = FESTIVAL_RULE[f.id]
      expect(festivalWhere(f.id)).toContain(ZONES[rule.zone].name)
      expect(festivalWhere(f.id)).toContain(`${String(rule.hours[0]).padStart(2, '0')}:00`)
    }
    const next = comingFestivals(1, 4)
    expect(next).toHaveLength(4)
    expect(next.map((x) => x.dayIndex)).toEqual([...next.map((x) => x.dayIndex)].sort((a, b) => a - b))
  })
  it('เวลาเปิดปิดและวันหยุดตรงกับ docs/map-v5.json', () => {
    const { hours } = JSON.parse(readFileSync('../docs/map-v5.json', 'utf8')) as { hours: Record<string, unknown> }
    const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
    const flat = (v: unknown): (string | number)[] => (Array.isArray(v) ? v.flatMap(flat) : typeof v === 'object' && v ? Object.values(v).flatMap(flat) : [v as string | number])
    for (const [id, v] of Object.entries(hours)) {
      if (!BUILDING[id]) continue
      const all = flat(v)
      expect([BUILDING[id].open, BUILDING[id].close], id).toEqual(all.filter((x) => typeof x === 'number'))
      expect(BUILDING[id].closedDays.map((d) => DAYS[d]), id).toEqual(all.filter((x) => typeof x === 'string'))
    }
  })
})
