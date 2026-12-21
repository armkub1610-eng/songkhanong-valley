// หัวใจสีแสดงเฉพาะคู่จีบ (CAST_AND_TOWN อัปเดต 21 ธ.ค. 17:38)
import { describe, expect, it } from 'vitest'
import { FRIENDSHIP } from '../../src/data/gifts'
import { VILLAGERS } from '../../src/data/town'
import { CANDIDATES } from '../../src/sim/content'
import { closeness, giveGift, heartOf, maxPoints, talkBonus } from '../../src/sim/friendship'

describe('หัวใจเฉพาะคู่จีบ', () => {
  it('คู่จีบมี 6 คนตามเอกสาร', () => expect([...CANDIDATES].sort()).toEqual(['bua', 'ing', 'june', 'maprang', 'ploy', 'rin']))
  it('ทุกระดับแต้ม: คู่จีบมีสีหัวใจ คนอื่นไม่มีเลย', () => {
    for (const v of VILLAGERS)
      for (const k of [0, 0.01, 0.5, 1]) {
        const heart = heartOf({ [v.id]: Math.round(maxPoints(v.id) * k) }, v.id)
        if (CANDIDATES.includes(v.id)) expect(heart, v.id).toMatch(/^(black|purple|blue|green|yellow|orange|red)$/)
        else expect(heart, v.id).toBeUndefined()
      }
    expect(heartOf({ ploy: FRIENDSHIP.maxCandidate }, 'ploy')).toBe('red')
    expect(heartOf({}, 'ใครก็ไม่รู้')).toBeUndefined()
  })
  it('คนที่ไม่ใช่คู่จีบยังเก็บแต้มมิตรภาพตามเดิม และแถบอยู่ในช่วง 0–1', () => {
    for (const v of VILLAGERS.filter((x) => !CANDIDATES.includes(x.id))) {
      const talked = talkBonus({ points: {}, gifted: {} }, v.id, true)
      expect(talked.points[v.id], v.id).toBe(FRIENDSHIP.talk)
      const after = giveGift(talked, v.id, 'carrot', 3).friendship.points
      expect(closeness(after, v.id)).toBeGreaterThanOrEqual(0)
      expect(closeness({ [v.id]: maxPoints(v.id) }, v.id)).toBe(1)
    }
  })
})
