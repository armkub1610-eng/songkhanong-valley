// โหลดเซฟเก่าทุกรุ่นตามทางเดียวกับเกม: ข้อความ JSON → loadAnySave → fieldFromSave (แปลงเดิม p1–p18 → ช่องตาราง)
// → เล่นต่อหลายวัน → บันทึก → โหลดกลับได้ค่าเดิม (งาน 22 ธ.ค. ข้อ 4)
import { describe, expect, it } from 'vitest'
import { LEGACY_PLOTS } from '../../src/data/farm'
import { cellOf, fieldFromSave } from '../../src/sim/field'
import { nextMorning } from '../../src/sim/overnight'
import { createPlot, type PlotState } from '../../src/sim/plot'
import { loadAnySave, toSave, validateSave } from '../../src/sim/save'
import { createNewGame, type GameState } from '../../src/sim/state'

const WAKE = { vitals: { energy: 100, energyMax: 100, fatigue: 0 }, wakeMinute: 360, fee: 0 }

/** เซฟรุ่น 1/2 ของเกมต้นฉบับ (โครงตาม readable/game.mjs 34225) */
const legacySave = (version: 1 | 2) => ({
  version,
  name: 'ต้น',
  area: version === 1 ? 0 : undefined,
  x: -3.5,
  z: 2.25,
  day: 12,
  time: 600,
  energy: 70,
  cash: 900,
  extra: 2,
  bag: [4, 1, 2],
  love: [20, 0, 0, 0, 50],
  legacy: { chapter: 1, sold: 12 },
  plots: [
    { tilled: true, crop: 0, wet: true, growth: 30 },
    { tilled: true, crop: 1, wet: false, growth: 10 },
    { tilled: true, crop: 2, wet: true, growth: 20 },
    ...Array.from({ length: 9 }, (_, i) => ({ tilled: i % 2 === 0, crop: -1, wet: false, growth: 0 })),
  ],
})

/** เซฟรุ่น 3 ช่วงแรก: ยังใช้แปลง p1–p18, กระเป๋าแบบนับจำนวน, ยังไม่มีระบบบ้าน/คอก/ชีวิต */
function earlyV3(): unknown {
  const plots = LEGACY_PLOTS.map((l, i) => createPlot(l.id, i % 3 === 0 ? 'chili' : null, i % 3 === 0 ? 1 : 0, true, i % 2 === 0))
  const save = JSON.parse(JSON.stringify(toSave(createNewGame(plots, 'z01-farm', -1, 2, 77), undefined, '2026-12-01T00:00:00.000Z')))
  const s = save.state
  for (const k of ['inventory', 'shipping', 'ranch', 'home', 'gather', 'life', 'chest', 'hay', 'hearts']) delete s[k]
  Object.assign(s, { bag: { chili: 3, eggplant: 1 }, tool: 'hoe', seed: 'chili', gate: { repaired: 1, open: true, flushed: 2 } })
  return save
}

/** เล่นตามที่เกมทำตอนโหลด: แปลงไร่ แล้วนอนต่อกัน n คืน */
function playOn(g: GameState, nights: number): GameState {
  const { field } = fieldFromSave(g.plots, g.weatherSeed)
  let s: GameState = { ...g, plots: [...field, ...g.plots.filter((p) => p.id.startsWith('gh'))] }
  for (let i = 0; i < nights; i++) s = nextMorning(s, WAKE).state
  return s
}

const crops = (plots: PlotState[]) => plots.filter((p) => p.crop).map((p) => p.crop!).sort()

describe('โหลดเซฟเก่า (ทางเดียวกับเกม)', () => {
  for (const version of [1, 2] as const)
    it(`เซฟรุ่น ${version} ของเกมต้นฉบับ: ย้ายเป็นรุ่น 3 แปลงเดิมเข้าไร่ตาราง เล่นต่อและบันทึกซ้ำได้`, () => {
      const { save, migrated } = loadAnySave(JSON.stringify(legacySave(version)))
      expect(migrated).toBe(true)
      expect(save.state.clock.dayIndex).toBe(11)
      const r = fieldFromSave(save.state.plots, save.state.weatherSeed)
      expect(r.lost).toEqual([])
      expect(Object.keys(r.moved)).toHaveLength(12)
      // พืช 3 ช่องเดิมย้ายมาครบ ไม่หาย ไม่ซ้ำ
      expect(crops(r.field)).toEqual(crops(save.state.plots))
      expect(new Set(Object.values(r.moved)).size).toBe(12)
      const later = playOn(save.state, 3)
      const again = loadAnySave(JSON.stringify(toSave(later)))
      expect(again.migrated).toBe(false)
      expect(again.save.state).toEqual(validateSave(JSON.parse(JSON.stringify(toSave(later)))).state)
      expect(again.save.state.clock.dayIndex).toBe(14)
    })

  it('เซฟรุ่น 3 ช่วงแรก (แปลง p1–p18 กระเป๋านับจำนวน ไม่มีบ้าน/คอก/ชีวิต) โหลดได้ ได้ค่าเริ่มต้น พืชย้ายเข้าไร่ครบ', () => {
    const { save, migrated } = loadAnySave(JSON.stringify(earlyV3()))
    expect(migrated).toBe(false)
    const s = save.state
    expect(s.inventory).toBeDefined()
    expect(s.home.built).toEqual([])
    expect(s.ranch.animals).toBeDefined()
    expect(s.life).toBeDefined()
    expect(s.gate.repaired).toBe(1)
    const r = fieldFromSave(s.plots, s.weatherSeed)
    expect(r.lost).toEqual([])
    expect(crops(r.field)).toEqual(crops(s.plots))
    expect(r.field.every((p) => cellOf(p.id))).toBe(true)
    const later = playOn(s, 2)
    expect(loadAnySave(JSON.stringify(toSave(later))).save.state.clock.dayIndex).toBe(s.clock.dayIndex + 2)
  })

  it('เซฟรุ่น 3 ก่อนมีระบบล่าสุด (ไม่มีเรือนกระจกพัง/กิจวัตร/ช่องใหม่ใน life) โหลดได้และเล่นต่อได้', () => {
    const base = createNewGame([], 'z01-farm', 0, 0, 5)
    const raw = JSON.parse(JSON.stringify(toSave(base)))
    delete raw.state.home.greenhouseBroken
    for (const k of Object.keys(raw.state.life)) if (k !== 'story') delete raw.state.life[k]
    const { save } = loadAnySave(raw)
    expect(save.state.home.greenhouseBroken).toBeUndefined()
    expect(Object.keys(save.state.life).sort()).toEqual(Object.keys(base.life).sort())
    expect(() => playOn(save.state, 2)).not.toThrow()
  })
})
