// ความทนทานของเซฟและความเร็วของคืน (เฟส 13 ฝั่งตรรกะ)
import { describe, expect, it } from 'vitest'
import { CROPS } from '../../src/data/crops'
import { BUILDS } from '../../src/data/home'
import { VILLAGERS } from '../../src/data/town'
import { createNewGame, type GameState } from '../../src/sim/state'
import { nextMorning } from '../../src/sim/overnight'
import { createRng } from '../../src/sim/rng'
import { loadAnySave, SaveError, toSave, validateSave } from '../../src/sim/save'
import { buyAnimal } from '../../src/sim/animals'

/** ฟาร์มใหญ่เต็มระบบ: พืช 400 ช่อง สัตว์ 16 ตัว แต่งงานมีลูก ภูตมาช่วย */
function bigFarm(): GameState {
  const crops = CROPS.filter((c) => c.kind === 'crop')
  const plots = Array.from({ length: 400 }, (_, i) => ({ id: `p${i + 1}`, tilled: true, wet: i % 2 === 0, crop: crops[i % crops.length].id, stage: 1, growth: 2 }))
  const g = createNewGame(plots, 'z01-farm', 0, 6, 11)
  g.clock = { dayIndex: 250, minute: 1300 }
  g.money = 5000
  g.hay = 200
  g.home.built = BUILDS.map((b) => b.id)
  g.home.wood = 100
  g.ranch.level = { coop: 2, barn: 2 }
  for (let i = 0; i < 16; i++) {
    const r = buyAnimal(g.ranch, i % 2 ? 'hen' : 'cow', 99999)
    if (!r.ok) throw new Error(r.error)
    g.ranch = r.ranch
  }
  g.hearts = Object.fromEntries(VILLAGERS.map((v, i) => [v.id, 40 + i]))
  g.hearts.ing = 700
  g.talk = { ing: { day: 250, line: 'x' } }
  g.gifted = { ing: 250 }
  g.giftLog = {}
  g.shipping.box = [{ id: 'radish', count: 9 }]
  g.shipping.shipped = { radish: 300 }
  g.inventory.items[0] = { id: 'tomato', count: 5 }
  g.life.romance = { ...g.life.romance, seen: { ing: 4 } }
  g.life.family = { ...g.life.family, spouse: 'ing', since: 60, child: { news: 90, born: 150, name: 'ฟ้า', heart: 2, played: 249 } }
  g.life.story = { ...g.life.story, promise: 1, clues: 5, book: 3 }
  g.gate = { repaired: 4 }
  return g
}
const WAKE = (g: GameState) => ({ vitals: g.vitals, wakeMinute: 360, fee: 0 })

type Path = (string | number)[]
function leaves(v: unknown, at: Path = []): Path[] {
  if (typeof v !== 'object' || v === null) return [at]
  return [at, ...Object.entries(v).flatMap(([k, x]) => leaves(x, [...at, k]))]
}
const set = (root: unknown, path: Path, value: unknown) => {
  const last = path[path.length - 1]
  const host = path.slice(0, -1).reduce((o, k) => (o as Record<string, unknown>)[k], root) as Record<string, unknown>
  if (value === undefined) delete host[last]
  else host[last] = value
}
/** ค่าที่ต้องเป็นตัวเลขจริงเสมอหลังโหลดและนอนหนึ่งคืน */
const nanAt = (g: unknown): string | undefined => leaves(g).find((p) => {
  const v = p.reduce((o: unknown, k) => (o as Record<string, unknown>)?.[k], g)
  return typeof v === 'number' && !Number.isFinite(v)
})?.join('.')

describe('เซฟทนทาน', () => {
  it('บันทึก-โหลดฟาร์มใหญ่แล้วเหมือนเดิมทุกค่า และเล่นต่อได้ผลเดียวกัน', () => {
    const g = bigFarm()
    const back = validateSave(JSON.parse(JSON.stringify(toSave(g)))).state
    expect(back).toEqual(JSON.parse(JSON.stringify(g)))
    expect(nextMorning(back, WAKE(back))).toEqual(nextMorning(g, WAKE(g)))
  })
  it('ค่าใดค่าหนึ่งเสีย: โหลดไม่ได้พร้อมเหตุผล หรือโหลดได้แล้วนอนต่อได้ไม่พัง ไม่มี NaN', () => {
    const g = bigFarm()
    g.plots = g.plots.slice(0, 6)
    g.ranch.animals = g.ranch.animals.slice(0, 3)
    g.hearts = { ing: 700, kheng: 50 }
    const text = JSON.stringify(toSave(g))
    const bad: string[] = []
    for (const path of leaves(JSON.parse(text).state).slice(1))
      for (const value of [undefined, null, 'zz', -5, {}, []]) {
        const raw = JSON.parse(text)
        set(raw.state, path, value)
        const label = `${path.join('.')} = ${JSON.stringify(value)}`
        try {
          const s = loadAnySave(JSON.stringify(raw)).save.state
          const n = nextMorning(nextMorning(s, WAKE(s)).state, WAKE(s)).state
          const nan = nanAt(n)
          if (nan) bad.push(`${label} → NaN ${nan}`)
        } catch (err) {
          if (!(err instanceof SaveError)) bad.push(`${label} → ${(err as Error).message}`)
        }
      }
    expect(bad).toEqual([])
  })
  it('ไฟล์มั่ว ๆ ไม่ทำให้พัง: ได้ SaveError หรือ SyntaxError เท่านั้น', () => {
    const text = JSON.stringify(toSave(bigFarm()))
    const r = createRng(5)
    for (let i = 0; i < 60; i++) {
      const cut = text.slice(0, r.int(text.length))
      expect(() => loadAnySave(cut)).toThrow()
    }
    for (const x of [null, 5, 'null', '[]', {}, { version: 9 }, { version: 3 }, { version: 2 }]) expect(() => loadAnySave(x)).toThrow(SaveError)
  })
})

describe('ความเร็ว', () => {
  it('คืนของฟาร์มใหญ่ใช้เวลาน้อยกว่า 1 เฟรม และเซฟไม่เกิน 200 KB', () => {
    let g = bigFarm()
    nextMorning(g, WAKE(g))
    const t = performance.now()
    for (let i = 0; i < 30; i++) g = nextMorning(g, WAKE(g)).state
    const each = (performance.now() - t) / 30
    console.log(`ข้ามคืนฟาร์มใหญ่ ${each.toFixed(2)} ms, เซฟ ${(JSON.stringify(toSave(g)).length / 1024).toFixed(0)} KB`)
    expect(each).toBeLessThan(16)
    expect(JSON.stringify(toSave(g)).length).toBeLessThan(200 * 1024)
  })
})
