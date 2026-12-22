// ไล่ตรวจเวลาเปิดปิดทุกอาคาร ทุกวัน ทุกครึ่งชั่วโมง 2 ปี (เจ้าของสั่ง 22 ธ.ค. 2026 14:47): ป้ายกับการเข้าได้จริงต้องตรงกัน
import { describe, expect, it } from 'vitest'
import { BUILDINGS } from '../../src/data/town'
import { SHOPS } from '../../src/data/shops'
import { dateOf, isFestival } from '../../src/sim/clock'
import { buildingSign, canEnter, villagersInside } from '../../src/sim/schedule'
import { isOpen } from '../../src/sim/shop'

const timed = BUILDINGS.filter((b) => b.open !== undefined && b.close !== undefined && !b.always && b.kind !== 'home')
const DAYS = Array.from({ length: 240 }, (_, d) => d)

describe('เวลาเปิดปิดตรงกับป้าย', () => {
  it('วันธรรมดาในเวลาเปิด เข้าได้ทุกอาคาร · นอกเวลาหรือวันหยุด เข้าไม่ได้', () => {
    const bad: string[] = []
    for (const b of timed) for (const day of DAYS) for (let m = 360; m < 1440; m += 30) {
      const d = dateOf(day)
      const should = m >= b.open! * 60 && m < b.close! * 60 && !b.closedDays.includes(d.weekday) && (!b.onlySeason || d.season === b.onlySeason) && !(b.kind === 'shop' && day > 0 && isFestival(day))
      if (canEnter(b, day, m, 'sun').ok !== should) bad.push(`${b.id} วัน ${day} นาที ${m}`)
    }
    expect(bad).toEqual([])
  })
  it('ประตูเปิด = เคาน์เตอร์ขายของได้ ไม่ขัดกัน', () => {
    const bad: string[] = []
    for (const b of timed) if (SHOPS[b.id]) for (const day of DAYS) for (let m = 360; m < 1440; m += 30) if (isOpen(SHOPS[b.id], day, m) !== canEnter(b, day, m, 'sun').ok) bad.push(`${b.id} ${day} ${m}`)
    expect(bad).toEqual([])
  })
  it('ปิดในช่วงเวลาที่ป้ายบอกว่าเปิด ต้องบอกเหตุผล ไม่ใช่โชว์แค่ป้ายเวลา', () => {
    const bad: string[] = []
    for (const b of timed) for (const day of DAYS) {
      const r = canEnter(b, day, (b.open! + b.close!) * 30, 'sun')
      if (!r.ok && !b.onlySeason && (r.reason === buildingSign(b) || !r.reason.includes('วันนี้ปิด') || !r.reason.includes('เปิด'))) bad.push(`${b.id} ${day}: ${r.reason}`)
    }
    expect(bad).toEqual([])
  })
  it('ร้านที่ขายของ เปิดอยู่ต้องมีเจ้าของร้านอยู่ข้างใน (วันแดด · เล้าไบรอันพักเดินเล่น 14:30 ซื้อที่เคาน์เตอร์ได้ตามปกติ)', () => {
    const bad = new Set<string>()
    for (const b of timed) if (SHOPS[b.id] && b.id !== 'coop') for (const day of DAYS) for (let m = b.open! * 60; m < b.close! * 60; m += 30)
      if (canEnter(b, day, m, 'sun').ok && !villagersInside(b.id, day, m, 'sun').length) bad.add(`${b.id} ${dateOf(day).weekday} ${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`)
    expect([...bad]).toEqual([])
  }, 60_000)
})
