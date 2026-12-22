import { describe, expect, it } from 'vitest'
import { CONTENT } from '../../src/data/content'
import { BUILDS } from '../../src/data/home'
import { ITEMS } from '../../src/data/items'
import { CLUE_PLAN, GATE_PLAN, MARRIAGE, SPOUSE_HELP, STORY } from '../../src/data/story'
import { VILLAGER, VILLAGERS, ZONES } from '../../src/data/town'
import { CANDIDATES } from '../../src/sim/content'
import { dateOf } from '../../src/sim/clock'
import { letterDue } from '../../src/sim/daily'
import { canPropose, childStage, nameChild, pairKeyOffers, playWithChild, propose, spouseLine, spouseMood } from '../../src/sim/family'
import { attend } from '../../src/sim/festival'
import { FESTIVAL_RULE } from '../../src/data/festivalRules'
import { createInventory } from '../../src/sim/inventory'
import { nextMorning } from '../../src/sim/overnight'
import { festivalOn } from '../../src/sim/romance'
import { migrateV2, toSave, validateSave } from '../../src/sim/save'
import { createNewGame, type GameState } from '../../src/sim/state'
import { bookReady, currentGate, epilogue, EVALUATION_DAY, gateOpensOn, inspectGate, makePromise, nextClue, readBook, repairGate, takeClue, talkGate, totalScore, verdictScene } from '../../src/sim/story'

const WAKE = (g: GameState, minute = 360) => ({ vitals: g.vitals, wakeMinute: minute, fee: 0 })
const game = (day = 1): GameState => ({ ...createNewGame([], 'z01-farm', 0, 6, 7), clock: { dayIndex: day, minute: 400 }, talk: {}, gifted: {} })
const reload = (g: GameState) => validateSave(JSON.parse(JSON.stringify(toSave(g)))).state
/** พร้อมขอแต่งทุกข้อ */
const ready = (id: string, day = 1): GameState => {
  const g = game(day)
  g.hearts = { [id]: 700, kheng: 60, pen: 10 }
  g.life.romance = { ...g.life.romance, seen: { [id]: 4 } }
  g.home.built = ['coop', 'house1', 'barn', 'house2']
  g.inventory = { ...createInventory(), handItem: { id: 'pairkey', count: 1 } }
  return g
}
const talked = (g: GameState, id: string): GameState => ({ ...g, talk: { ...g.talk, [id]: { day: g.clock.dayIndex, line: '-' } } })
/** ทำประตูบานปัจจุบันจนเสร็จ */
const fixGate = (g: GameState): GameState => {
  const at = currentGate(g)!
  const a = talkGate(g, at.who)!
  const b = inspectGate(a.state)!
  const r = repairGate(b.state, at.story.answer ?? 0)!
  if (!r.done) throw new Error('ซ่อมไม่สำเร็จ')
  return r.state
}

describe('บทเดิมที่ย้ายมา', () => {
  it('ครบทุกชิ้น ไม่มีเรื่องน้ำเค็ม คนและโซนมีจริง', () => {
    expect([STORY.intro.length, STORY.clues.length, STORY.book.length, STORY.gates.length, STORY.epilogues.length]).toEqual([4, 7, 3, 5, 3])
    expect(JSON.stringify(STORY)).not.toMatch(/เค็ม|เกลือ|undefined|NaN|<\w/)
    for (const g of STORY.gates.slice(1)) for (const t of [g.before, g.note, g.spot, g.inspect, ...g.choices!, g.after]) expect(t).toBeTruthy()
    for (const g of GATE_PLAN) {
      expect(VILLAGER[g.who]).toBeTruthy()
      expect(Object.values(ZONES).some((z) => z.id === g.zone)).toBe(true)
    }
    for (const c of CLUE_PLAN) if (c.who) expect(VILLAGER[c.who]).toBeTruthy()
    for (const b of MARRIAGE.breakfasts) expect(ITEMS[b], b).toBeTruthy()
    expect(Object.keys(SPOUSE_HELP).sort()).toEqual([...CANDIDATES].sort())
  })
})

describe('เนื้อเรื่องหลัก', () => {
  it('ประตู 5 บานกระจายตลอด 3 ปี ทำก่อนเวลาไม่ได้ เลือกผิดลองใหม่ได้', () => {
    let g = game(3)
    g.home.wood = 50
    expect(currentGate(g)).toBeNull()
    for (let i = 0; i < 5; i++) {
      g = { ...g, clock: { dayIndex: gateOpensOn(i), minute: 400 } }
      const at = currentGate(g)!
      expect(at.index).toBe(i)
      expect(talkGate(g, 'chan')).toBeNull()
      expect(inspectGate(g)).toBeNull()
      const a = talkGate(g, at.who)!.state
      expect(repairGate(a)).toBeNull()
      const b = inspectGate(a)!
      if (at.story.choices) expect(repairGate(b.state, (1 - at.story.answer!) as 0 | 1)).toMatchObject({ done: false, state: { gate: { repaired: i } } })
      g = fixGate(g)
      expect(g.gate.repaired).toBe(i + 1)
    }
    expect(g.home.wood).toBe(30)
    expect(currentGate({ ...g, clock: { dayIndex: 999, minute: 400 } })).toBeNull()
    expect([0, 1, 2, 3, 4].map((i) => dateOf(gateOpensOn(i)).year)).toEqual([1, 1, 1, 2, 3])
    const poor = game(gateOpensOn(0))
    expect(repairGate(inspectGate(talkGate(poor, 'kheng')!.state)!.state)?.done).toBe(false)
  })
  it('เบาะแส 7 ชิ้นตามคนและเวลา; สมุดแดง 3 ตอนตามเงื่อนไข ใช้คำสัญญาที่เลือก', () => {
    let g = makePromise(game(0), 1)
    expect(makePromise(g, 2).life.story.promise).toBe(1)
    expect(nextClue(g)).toBeUndefined()
    for (const c of CLUE_PLAN) {
      g = { ...g, clock: { dayIndex: c.fromDay, minute: 400 } }
      expect(takeClue(g, 'chan')).toBeNull()
      g = takeClue(g, c.who)!.state
    }
    expect(nextClue({ ...g, clock: { dayIndex: 999, minute: 0 } })).toBeUndefined()

    g = readBook(g)!.state
    expect(bookReady(g)).toBe(false)
    g.shipping.shipped = { radish: 1 }
    g = readBook(g)!.state
    expect(g.hearts.ploy).toBe(140)
    expect(readBook(g)).toBeNull()
    g = { ...g, gate: { repaired: 1 }, hearts: { ploy: 210 } }
    const last = readBook(g)!
    expect(last.text).toContain(STORY.promises[0])
    expect(readBook(last.state)).toBeNull()
    expect(reload(last.state).life.story).toEqual(last.state.life.story)
  })
  it('เซฟเกมต้นฉบับ: คำสัญญาและตอนของสมุดตามมาด้วย', () => {
    const old = { version: 2, x: 0, z: 0, area: 0, day: 5, time: 400, energy: 50, cash: 10, bag: [0, 0, 0], plots: Array.from({ length: 12 }, () => ({ crop: -1 })), love: [0, 0, 0, 0, 40], extra: 2, legacy: { promise: 2, chapter: 1 } }
    const s = validateSave(migrateV2(old)).state
    expect(s.life.story).toMatchObject({ promise: 2, book: 1 })
    expect(s.gate.repaired).toBe(2)
  })
})

describe('ขอแต่งงานและชีวิตคู่', () => {
  it('กุญแจคู่ขายเมื่อมีคนถึงหัวใจส้ม และไม่ขายเมื่อมีคู่แล้ว', () => {
    const f = game().life.family
    expect(pairKeyOffers('grocery', { ing: 559 }, f)).toEqual([])
    expect(pairKeyOffers('grocery', { ing: 560 }, f)).toMatchObject([{ price: 1000, give: { item: 'pairkey', count: 1 } }])
    expect(pairKeyOffers('florist', { ing: 700 }, f)).toEqual([])
    expect(pairKeyOffers('grocery', { ing: 700 }, { ...f, spouse: 'ing' })).toEqual([])
  })
  it('เงื่อนไขขาดข้อใดข้อหนึ่งขอไม่ได้', () => {
    const g = ready('rin')
    expect(canPropose(g, 'rin')).toBeNull()
    expect(canPropose(g, 'chan')).toBe('taken')
    expect(canPropose({ ...g, hearts: { rin: 699 } }, 'rin')).toBe('heart')
    expect(canPropose({ ...g, life: { ...g.life, romance: { ...g.life.romance, seen: { rin: 3 } } } }, 'rin')).toBe('scenes')
    expect(canPropose({ ...g, home: { ...g.home, built: ['house1'] } }, 'rin')).toBe('house')
    expect(canPropose({ ...g, inventory: createInventory() }, 'rin')).toBe('key')
  })
  it('แต่งได้ครบทั้ง 6 คน: งานอีก 7 วัน ไม่ตรงเทศกาล แขกตามมิตรภาพ คู่มาช่วยงานและพูดบทจริง', () => {
    for (const id of CANDIDATES) {
      const p = propose(ready(id), id)
      if (!p.ok) throw new Error(p.error)
      let g = p.state
      expect(p.day).toBeGreaterThanOrEqual(8)
      expect(festivalOn(p.day)).toBeNull()
      expect(g.inventory.handItem).toBeNull()
      expect(canPropose({ ...g, inventory: ready(id).inventory }, id)).toBe('taken')
      while (g.clock.dayIndex < p.day - 1) {
        const m = nextMorning(g, WAKE(g))
        expect(m.report.family.wedding).toBeNull()
        g = reload(m.state)
      }
      const w = nextMorning(g, WAKE(g))
      expect(w.report.family.wedding).toMatchObject({ id, guests: ['kheng'], text: expect.stringContaining(VILLAGER[id].name) })
      expect(w.state.life.family.spouse).toBe(id)
      expect(CONTENT.romance[id].married).toContain(spouseLine(CONTENT, w.state))
      expect(reload(w.state).life.family).toEqual(w.state.life.family)
    }
  })
  const wed = (id = 'ploy', day = 1) => {
    const p = propose(ready(id, day), id)
    if (!p.ok) throw new Error(p.error)
    return nextMorning({ ...p.state, clock: { dayIndex: p.day - 1, minute: 1000 } }, WAKE(p.state)).state
  }
  it('ละเลยนาน: หัวใจลดแล้วงอน ไม่ทำกับข้าว; กลับมาคุยแล้วหาย', () => {
    let g = wed()
    let sulked = 0
    for (let i = 0; i < 10; i++) {
      const m = nextMorning({ ...g, clock: { ...g.clock, minute: i < 2 ? 1500 : 1200 } }, WAKE(g))
      g = m.state
      if (m.report.family.sulking) sulked++
      if (spouseMood(g.life.family) === 'sulk') expect(m.report.family.breakfast).toBeNull()
    }
    expect(sulked).toBe(1)
    expect(g.hearts.ploy).toBeLessThan(700)
    for (let i = 0; i < 6; i++) g = nextMorning(talked(g, 'ploy'), WAKE(g)).state
    expect(spouseMood(g.life.family)).toBe('happy')
  })
  it('ดูแลกันดี: กับข้าวบางวัน ช่วยรดน้ำ ครบรอบปี ลูกเกิดและโตตามเวลา', () => {
    let g = wed('maprang')
    const start = g.clock.dayIndex
    const log: Record<string, number> = {}
    let meals = 0
    for (let i = 1; i <= 230; i++) {
      const m = nextMorning(talked(g, 'maprang'), WAKE(g))
      g = m.state
      const f = m.report.family
      if (f.breakfast) meals++
      if (f.child) log[f.child] = g.clock.dayIndex - start
      if (f.anniversary) log.anniversary = g.clock.dayIndex - start
      if (f.child === 'born') g = nameChild(g, ' น้ำใส ')
      expect(f.sulking).toBe(false)
    }
    expect(log).toEqual({ news: 30, born: 90, anniversary: 120, crawl: 150, walk: 210 })
    expect(meals).toBeGreaterThan(40)
    const c = g.life.family.child!
    expect(c.name).toBe('น้ำใส')
    expect(childStage(c, g.clock.dayIndex)).toBe('walk')
    const played = playWithChild(g)!
    expect(played.life.family.child!.heart).toBeCloseTo(0.2)
    expect(playWithChild(played)).toBeNull()
    expect(letterDue(g, { id: 'x', from: 'x', trigger: { married: true }, text: '-' })).toBe(true)
  })
})

describe('เร่งเวลา 3 ปีจนจบ', () => {
  /** เล่น 360 คืน: good = ทำทุกอย่าง, ไม่งั้น = นอนอย่างเดียว */
  const run = (good: boolean) => {
    let g = makePromise(ready('ploy', 0), 2)
    g.home = { ...g.home, built: good ? BUILDS.map((b) => b.id) : [], wood: 99 }
    if (!good) g.hearts = {}
    else for (const v of VILLAGERS.slice(0, 14)) if (v.id !== 'ploy') g.hearts[v.id] = 60 * (v.candidate ? 7 : 1)
    let verdicts = 0
    for (let i = 0; i < EVALUATION_DAY; i++) {
      if (good) {
        const f = festivalOn(g.clock.dayIndex)
        if (f) g = attend({ ...g, clock: { ...g.clock, minute: FESTIVAL_RULE[f.id].hours[0] * 60 } })!.state
        if (currentGate(g)) g = fixGate(g)
        const who = nextClue(g)
        if (who !== undefined) g = takeClue(g, who)!.state
        if (i === 60) {
          const p = propose({ ...g, inventory: { ...g.inventory, handItem: { id: 'pairkey', count: 1 } } }, 'ploy')
          if (!p.ok) throw new Error(p.error)
          g = p.state
        }
        g = talked({ ...g, shipping: { ...g.shipping, box: [{ id: 'radish', count: 5 }] } }, 'ploy')
      }
      const m = nextMorning(g, WAKE(g))
      if (m.report.verdict) verdicts++
      else expect(m.state.clock.dayIndex).toBeLessThan(EVALUATION_DAY)
      g = i % 60 ? m.state : reload(m.state)
    }
    expect(verdicts).toBe(1)
    return reload(g)
  }
  it('ผ่าน: อยู่ต่อได้ ชาวบ้าน 35 คนพูด บทส่งท้ายแบบมีคู่ แล้วเล่นต่อได้ไม่ประเมินซ้ำ', () => {
    const g = run(true)
    const v = g.life.story.verdict!
    expect(dateOf(g.clock.dayIndex)).toMatchObject({ year: 4, season: 'spring', day: 1 })
    expect(v.pass).toBe(true)
    expect(v.scores.water).toBe(25)
    expect(v.scores.family).toBe(25)
    const scene = verdictScene(CONTENT, g)!
    expect(scene.title).toBe('กุญแจของคุณ')
    expect(scene.voices).toHaveLength(35)
    expect(scene.voices[0]).toEqual({ id: 'ploy', text: CONTENT.endings!.evaluation.ploy.pass })
    const end = epilogue(CONTENT, g)!
    expect(end.index).toBe(2)
    expect(end.text).toContain(CONTENT.endings!.spouse.ploy)
    const after = nextMorning(end.state, WAKE(g))
    expect(after.report.verdict).toBeNull()
    expect(after.state.life.story.finished).toBe(true)
  })
  it('ไม่ผ่าน: จบแบบรถเที่ยวสุดท้าย ไม่มีบทส่งท้าย', () => {
    const g = run(false)
    expect(g.life.story.verdict).toMatchObject({ pass: false })
    expect(totalScore(g.life.story.verdict!)).toBeLessThan(50)
    const scene = verdictScene(CONTENT, g)!
    expect(scene.title).toBe('รถเที่ยวสุดท้าย')
    expect(scene.voices.some((x) => x.text === CONTENT.endings!.evaluation.kheng.fail)).toBe(true)
    expect(epilogue(CONTENT, g)).toBeNull()
  })
  it('บทส่งท้าย 3 แบบตามความสัมพันธ์', () => {
    const base = game(400)
    base.gate = { repaired: 5 }
    base.life.story = { ...base.life.story, verdict: { day: 360, pass: true, scores: { farm: 25, community: 0, water: 25, family: 5 } } }
    expect(epilogue(CONTENT, base)?.title).toBe('แสงที่ท่าน้ำ')
    expect(epilogue(CONTENT, { ...base, hearts: { kheng: 40, pen: 40 } })?.title).toBe('โต๊ะยาวริมลำธาร')
    expect(epilogue(CONTENT, { ...base, life: { ...base.life, family: { ...base.life.family, spouse: 'bua', since: 300 } } })?.title).toBe('บ้านของเรา')
    expect(epilogue(CONTENT, { ...base, gate: { repaired: 4 } })).toBeNull()
  })
})
