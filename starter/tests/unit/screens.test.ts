import { expect, it } from 'vitest'
import { calendarDays } from '../../src/ui/screens'
import { mapDot, MAP_AREA } from '../../src/ui/map'
import { FESTIVALS } from '../../src/data/festivals'
import { SEASONS } from '../../src/data/calendar'
import { createNewGame } from '../../src/sim/state'
import { loadAnySave, toSave } from '../../src/sim/save'

it('ปฏิทินมีครบ 30 วันและเทศกาลครบ 20 งาน', () => {
  const all = SEASONS.flatMap((s) => calendarDays(s))
  expect(all).toHaveLength(120)
  expect(all.filter((d) => d.festival)).toHaveLength(FESTIVALS.length)
  expect(all.some((d) => d.birthdays.length)).toBe(true)
})
it('จุดผู้เล่นบนแผนที่อยู่ในกรอบโซนเสมอ', () => {
  expect(mapDot('A', 0.5, 0.5)).toEqual([(MAP_AREA.A[0] + MAP_AREA.A[2]) / 2, (MAP_AREA.A[1] + MAP_AREA.A[3]) / 2])
  expect(mapDot('E', -3, 9)).toEqual([MAP_AREA.E[0], MAP_AREA.E[3]])
})
it('สมุดของขวัญถูกบันทึกในเซฟ และเซฟเก่าที่ไม่มีได้ค่าว่าง', () => {
  const g = createNewGame([], 'z01-farm', 0, 0, 1)
  expect(loadAnySave(JSON.parse(JSON.stringify(toSave(g)))).save.state.giftLog).toEqual({})
  g.giftLog = { ing: { turnip: 'liked', x: 'ผิด' as never } }
  expect(loadAnySave(JSON.parse(JSON.stringify(toSave(g)))).save.state.giftLog).toEqual({ ing: { turnip: 'liked' } })
})
