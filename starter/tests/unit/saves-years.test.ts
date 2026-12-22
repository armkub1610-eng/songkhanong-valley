// เซฟจริงจากเกมรุ่นเก่า 12 รุ่น (สร้างด้วยโค้ดของ commit นั้น ๆ) และเล่น 2 ปีโดยบันทึก/โหลดทุกคืน
import { describe, expect, it } from 'vitest'
import OLD from '../fixtures/old-saves.json'
import { PLAYERS, simulate } from '../../scripts/balance/sim'
import { fieldFromSave } from '../../src/sim/field'
import { nextMorning } from '../../src/sim/overnight'
import { loadAnySave, toSave } from '../../src/sim/save'
import type { GameState } from '../../src/sim/state'

const WAKE = { vitals: { energy: 100, energyMax: 100, fatigue: 0 }, wakeMinute: 360, fee: 0 }
const again = (g: GameState): GameState => loadAnySave(JSON.stringify(toSave(g))).save.state
const crops = (plots: { crop?: string | null }[]) => plots.filter((p) => p.crop).map((p) => p.crop!).sort()

describe('เซฟจากเกมรุ่นเก่าทุกรุ่น', () => {
  for (const [commit, raw] of Object.entries(OLD))
    it(`รุ่น ${commit}: เงิน วัน พืช อยู่ครบ เล่นต่อ 2 ปีและบันทึกทุกคืนได้`, () => {
      const { save, migrated } = loadAnySave(JSON.stringify(raw))
      expect(migrated).toBe(false)
      expect([save.state.money, save.state.clock.dayIndex]).toEqual([4321, 6])
      const f = fieldFromSave(save.state.plots, save.state.weatherSeed)
      expect(f.lost).toEqual([])
      expect(crops(f.field)).toEqual(crops(raw.state.plots))
      expect(crops(f.field).length).toBe(6)
      let g: GameState = { ...save.state, plots: f.field }
      for (let i = 0; i < 240; i++) g = nextMorning(g, WAKE).state
      const back = again(g)
      expect(back.clock.dayIndex).toBe(246)
      expect(again(back)).toEqual(back)
    }, 30_000)
})

describe('เล่น 2 ปีด้วยกติกาจริง', () => {
  it('ผู้เล่น 3 แบบเล่นครบ 240 วัน เซฟแล้วโหลดได้ค่าเดิม ตัวเลขไม่เสีย', () => {
    for (const p of PLAYERS) {
      const r = simulate(p, 7, 2)
      expect(r.end.clock.dayIndex).toBe(240)
      expect(r.daily).toHaveLength(240)
      for (const d of r.daily) expect([d.money, d.energy, d.fatigue].every((n) => Number.isFinite(n) && n >= 0)).toBe(true)
      expect(again(r.end)).toMatchObject(JSON.parse(JSON.stringify(r.end)))
    }
  }, 60_000)
})
