// sys-music ข้อ 2 และ 4: เล่นจบแล้วเงียบ 40–90 วิ · เปลี่ยนโซน/เข้าบ้านไม่เริ่มเพลงใหม่ · ร้านแล้วกลับมาเล่นต่อ · ติ๊ดตัวอักษรไม่ถี่
import { describe, expect, it } from 'vitest'
import { PLAY, gapSeconds, inGap, newPlan, stepPlan, type Cmd, type Plan } from '../../src/audio/plan'
import type { MusicId } from '../../src/audio'
import { SOUND } from '../../src/data/sound'
import { ambienceFor, blipDue, type Scene } from '../../src/ui/sound'

const LEN = 80
const ready = () => LEN
const half = () => 0.5

/** เดินแผนทีละ dt วินาที เก็บคำสั่งที่ออกมาพร้อมเวลา */
function run(plan: Plan, from: number, to: number, want: (t: number) => MusicId | null, lengthOf: (id: MusicId) => number | undefined = ready, dt = 0.5) {
  const cmds: { t: number; cmd: Cmd }[] = []
  for (let t = from; t <= to; t += dt) {
    const s = stepPlan(plan, t, want(t), lengthOf, half)
    plan = s.plan
    if (s.cmd) cmds.push({ t, cmd: s.cmd })
  }
  return { plan, cmds }
}

describe('ลำดับเล่นเพลง', () => {
  it('เปิดเกม: รอแป๊บเดียวแล้วเล่น เล่นจนจบ แล้วเงียบ 40–90 วิ ค่อยเล่นใหม่', () => {
    const { cmds } = run(newPlan(0), 0, 300, () => 'spring')
    expect(cmds[0]).toEqual({ t: PLAY.startDelay, cmd: { type: 'play', id: 'spring', offset: 0 } })
    expect(cmds[1]).toEqual({ t: PLAY.startDelay + LEN, cmd: { type: 'stop' } })
    expect(cmds[2].t - cmds[1].t).toBeCloseTo(gapSeconds(0.5), 0)
    expect(gapSeconds(0)).toBe(40)
    expect(gapSeconds(0.9999)).toBeLessThanOrEqual(90)
    expect(cmds.filter((c) => c.cmd.type === 'play')).toHaveLength(3) // 300 วิ: เล่น–เงียบ–เล่น–เงียบ–เล่น
  })

  it('เปลี่ยนโซนหรือเข้าออกบ้าน (เพลงที่ต้องการเหมือนเดิม) ไม่มีคำสั่งใหม่ระหว่างเพลง', () => {
    const { plan } = run(newPlan(0), 0, 10, () => 'spring')
    const { cmds } = run(plan, 10.5, 60, () => 'spring')
    expect(cmds).toEqual([])
  })

  it('เปลี่ยนฤดูหรือถึงกลางคืนกลางเพลง: เพลงเดิมเล่นจนจบ เพลงถัดไปค่อยเป็นเพลงใหม่', () => {
    const { cmds } = run(newPlan(0), 0, 200, (t) => (t < 30 ? 'spring' : 'night'))
    expect(cmds[0].cmd).toEqual({ type: 'play', id: 'spring', offset: 0 })
    expect(cmds[1]).toEqual({ t: PLAY.startDelay + LEN, cmd: { type: 'stop' } })
    expect(cmds[2].cmd).toEqual({ type: 'play', id: 'night', offset: 0 })
  })

  it('เข้าร้านแล้วออก: เปลี่ยนเป็นเพลงร้าน ออกมาเพลงเดิมเล่นต่อจากตรงที่ค้าง', () => {
    const { plan, cmds } = run(newPlan(0), 0, 34, (t) => (t < 24 ? 'summer' : 'shop'))
    expect(cmds.map((c) => c.cmd)).toEqual([{ type: 'play', id: 'summer', offset: 0 }, { type: 'play', id: 'shop', offset: 0 }])
    const out = stepPlan(plan, 40, 'summer', ready, half)
    expect(out.cmd).toEqual({ type: 'play', id: 'summer', offset: 24 - PLAY.startDelay })
  })

  it('เข้าร้านตอนกำลังเงียบ: ออกมาเงียบต่อเท่าเวลาที่เหลือ ไม่เริ่มเพลงทันที', () => {
    let p = run(newPlan(0), 0, 100, () => 'spring').plan // เพลงจบที่ 84 เงียบถึง 84 + 65 = 149
    p = stepPlan(p, 100, 'shop', ready, half).plan
    const out = stepPlan(p, 110, 'spring', ready, half)
    expect(out.cmd).toEqual({ type: 'stop' })
    expect(inGap(out.plan)).toBe(true)
    expect(out.plan.slot).toEqual({ kind: 'gap', until: 110 + (PLAY.startDelay + LEN + gapSeconds(0.5) - 100) })
  })

  it('เพลงยังเรนเดอร์ไม่เสร็จ: เงียบรอไปก่อน ไม่สั่งเล่น', () => {
    const { cmds } = run(newPlan(0), 0, 20, () => 'autumn', () => undefined)
    expect(cmds).toEqual([])
  })

  it('ปิดเพลง: หยุด · เปิดกลับ: รอแป๊บเดียวแล้วเล่น', () => {
    const { cmds } = run(newPlan(0), 0, 40, (t) => (t >= 10 && t < 20 ? null : 'winter'))
    expect(cmds.map((c) => [c.t, c.cmd.type])).toEqual([[4, 'play'], [10, 'stop'], [20 + PLAY.startDelay, 'play']])
  })
})

describe('เสียงธรรมชาติและเสียงตัวอักษร', () => {
  const scene: Scene = { season: 'spring', hour: 9, weather: 'sun', indoor: false, shop: false, festival: false }
  it('ธรรมชาติตามฉาก', () => {
    expect(ambienceFor(scene)).toBe('day')
    expect(ambienceFor({ ...scene, hour: 21 })).toBe('night')
    expect(ambienceFor({ ...scene, weather: 'rain' })).toBe('rain')
    expect(ambienceFor({ ...scene, indoor: true })).toBe('none')
  })
  it('ติ๊ดตัวอักษรห่างกันอย่างน้อย blipGap และเบาลง', () => {
    expect(blipDue(1, 1.05)).toBe(false)
    expect(blipDue(1, 1 + SOUND.blipGap)).toBe(true)
    expect(SOUND.voiceVolume).toBeLessThanOrEqual(0.05)
    expect(SOUND.stepVolume).toBeLessThan(0.35)
    expect(SOUND.stride).toBeGreaterThan(0.85)
  })
})
