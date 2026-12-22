import { describe, expect, it } from 'vitest'
import { WALK } from '../../src/data/routines'
import { VILLAGER, VILLAGERS } from '../../src/data/town'
import { isFestival } from '../../src/sim/clock'
import { dayPlan, planSummary, routineAt } from '../../src/sim/routine'
import { villagersInside, villagersOutside } from '../../src/sim/schedule'
import { inBounds } from '../../src/world/geometry'
import { routePoint, routePoints } from '../../src/world/routes'
import { getZone } from '../../src/world/zones'
import { ZONES } from '../../src/data/town'

// วันในสัปดาห์ที่ไม่ใช่วันเทศกาล (0 = จันทร์)
const dayOf = (weekday: number) => [0, 7, 14, 21].map((d) => d + weekday).find((d) => !isFestival(d))!
const MON = dayOf(0)
const TUE = dayOf(1)
const WED = dayOf(2)
const at = (h: number, m = 0) => h * 60 + m

describe('กิจวัตรชาวบ้าน (CAST_AND_TOWN 3.1)', () => {
  it('แผนของวันต่อกันไม่ทับกัน มี 4–6 จุดแวะขึ้นไปสำหรับคนที่มีจุดแวะเพิ่ม', () => {
    for (const v of VILLAGERS)
      for (let d = 0; d < 7; d++) {
        const plan = dayPlan(v, d, 'sun')
        for (let i = 1; i < plan.length; i++) expect(plan[i].from, `${v.id} วัน ${d}`).toBe(plan[i - 1].to)
        if (plan.length) expect(plan[0].from).toBe(0)
      }
    expect(dayPlan(VILLAGER.pen, MON, 'sun').length).toBeGreaterThanOrEqual(4)
    expect(planSummary(VILLAGER.pen, MON, 'sun').length).toBeGreaterThanOrEqual(3)
  })

  it('ป้าเพ็ญ: เช้าแวะแผงตลาด เข้าครัว บ่ายสามนั่งพักหน้าร้าน ค่ำกลับบ้าน', () => {
    const pen = VILLAGER.pen
    const st = (m: number) => routineAt(pen, TUE, m, 'sun')
    expect(st(at(6, 45))).toMatchObject({ kind: 'stay', seg: { spot: 'door:market', inside: null } })
    expect(st(at(10))).toMatchObject({ kind: 'stay', seg: { inside: 'kitchen' } })
    expect(st(at(15, 15))).toMatchObject({ kind: 'stay', seg: { spot: 'door:kitchen', pose: 'sit' } })
    expect(st(at(17))).toMatchObject({ kind: 'stay', seg: { inside: 'kitchen' } })
    expect(villagersInside('kitchen', TUE, at(15, 15), 'sun').map((v) => v.id)).not.toContain('pen')
    expect(villagersOutside('D', TUE, at(15, 15), 'sun').map((v) => v.id)).toContain('pen')
  })

  it('แสงคนตกปลา: เที่ยงกินข้าวในร้านป้าเพ็ญ บ่ายซ่อมแหหน้าท่าเรือ', () => {
    expect(routineAt(VILLAGER.saeng, MON, at(12), 'sun')).toMatchObject({ kind: 'stay', seg: { inside: 'kitchen', pose: 'eat' } })
    expect(routineAt(VILLAGER.saeng, MON, at(14), 'sun')).toMatchObject({ kind: 'stay', seg: { spot: 'door:pier' } })
  })

  it('นัดเจอ: ช่างโต้งกับบูรณ์ยืนคุยหน้าอู่วันพุธบ่าย ห่างกันพอดี ไม่ซ้อน', () => {
    const m = at(14, 15)
    for (const id of ['tong', 'boon']) expect(routineAt(VILLAGER[id], WED, m, 'sun')).toMatchObject({ kind: 'stay', seg: { spot: 'door:smith', pose: 'chat' } })
    const town = getZone(ZONES.D.id)
    const pts = routePoints(town, ['tong', 'boon'], WED, m, 'sun')
    const [a, b] = [pts.get('tong')!, pts.get('boon')!]
    const d = Math.hypot(a[0] - b[0], a[1] - b[1])
    expect(d).toBeGreaterThanOrEqual(WALK.gap)
    expect(d).toBeLessThan(4)
    // วันอื่นไม่มีนัด
    expect(routineAt(VILLAGER.tong, dayOf(3), m, 'sun')).not.toMatchObject({ seg: { spot: 'door:smith' } })
  })

  it('ฝนตกไม่ออกไปจุดกลางแจ้ง พายุอยู่บ้าน กลางคืนทุกคนอยู่ในบ้าน', () => {
    expect(routineAt(VILLAGER.pen, TUE, at(15, 15), 'rain')).not.toMatchObject({ seg: { spot: 'door:kitchen' } })
    for (const v of VILLAGERS) {
      const night = routineAt(v, MON, at(23), 'sun')
      if (night.kind === 'stay') expect(night.seg.inside, v.id).not.toBeNull()
      const storm = routineAt(v, MON, at(12), 'storm')
      if (storm.kind === 'stay') expect(storm.seg.inside, v.id).not.toBeNull()
    }
  })

  it('เดินจริงระหว่างจุดแวะ: ตำแหน่งเปลี่ยนทีละน้อยทุกนาที ไม่วาร์ป และอยู่ในขอบโซน', () => {
    const town = getZone(ZONES.D.id)
    let walks = 0
    for (const v of VILLAGERS)
      for (let m = at(6); m < at(21); m++) {
        const st = routineAt(v, MON, m, 'sun')
        if (st.kind !== 'walk' || st.zone !== 'D' || st.from.zone !== st.to.zone) continue
        const p = routePoint(town, v.id, st)
        const q = routePoint(town, v.id, routineAt(v, MON, m + 1, 'sun'))
        if (!p) continue
        walks++
        expect(inBounds(town, p[0], p[1]), `${v.id} ${m}`).toBe(true)
        if (q) expect(Math.hypot(p[0] - q[0], p[1] - q[1]), `${v.id} นาที ${m}`).toBeLessThan(8)
      }
    expect(walks).toBeGreaterThan(20)
  })

  it('ความหนาแน่น: ทุกชั่วโมงของ 7 วัน จุดแวะเดียวกันไม่เกิน 3 คน', () => {
    for (let d = 0; d < 7; d++)
      for (let h = 0; h < 24; h++) {
        const count = new Map<string, number>()
        for (const v of VILLAGERS) {
          const st = routineAt(v, d, at(h), 'sun')
          if (st.kind !== 'stay' || st.seg.inside) continue
          count.set(st.seg.spot, (count.get(st.seg.spot) ?? 0) + 1)
        }
        for (const [spot, n] of count) expect(n, `วัน ${d} ${h}:00 ${spot}`).toBeLessThanOrEqual(WALK.perSpot)
      }
  })
})
