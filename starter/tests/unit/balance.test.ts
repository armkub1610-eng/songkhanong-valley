// สมดุลเงิน (เฟส 14): เล่น 3 ปีด้วยกติกาจริง แล้วเทียบเป้าใน HARVEST_PLAN 13.6
import { describe, expect, it } from 'vitest'
import { GOALS, PLAYERS, simulate, summarize } from '../../scripts/balance/sim'
import { toSave, validateSave } from '../../src/sim/save'

describe('สมดุล 3 ปี', () => {
  const all = PLAYERS.map((p) => summarize(p, [1, 2, 3]))
  it('ผู้เล่นชิลและปกติได้ของแต่ละอย่างในช่วงเป้า', () => {
    for (const s of all.filter((x) => x.player.id !== 'diligent'))
      for (const g of GOALS) {
        expect(s.day[g.id], `${s.player.name} ${g.name}`).toBeGreaterThanOrEqual(g.from)
        expect(s.day[g.id], `${s.player.name} ${g.name}`).toBeLessThanOrEqual(g.to)
      }
  })
  it('ขยันกว่าได้เงินมากกว่า และเร็วกว่าเป้าไม่เกิน 3 สัปดาห์', () => {
    const sum = all.map((s) => s.income.reduce((a, b) => a + b, 0))
    expect(sum[0]).toBeLessThan(sum[1])
    expect(sum[1]).toBeLessThan(sum[2])
    for (const g of GOALS) expect(all[2].day[g.id], g.name).toBeGreaterThanOrEqual(g.from - 21)
  })
  it('จบ 3 ปีแล้วเซฟและโหลดได้ ถูกประเมินครั้งเดียว ผลซ้ำได้จาก seed เดิม', () => {
    const r = simulate(PLAYERS[1], 4)
    expect(r.end.life.story.verdict).not.toBeNull()
    expect(validateSave(JSON.parse(JSON.stringify(toSave(r.end)))).state.money).toBe(r.end.money)
    expect(simulate(PLAYERS[1], 4).income).toEqual(r.income)
  })
})
