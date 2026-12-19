import { describe, expect, it } from 'vitest'
import { EXTRA_LINES } from '../../src/data/dialogue/lines'
import { ARCHIVED_NAMES, BUILDING, BUILDINGS, VILLAGER, VILLAGERS, ZONES } from '../../src/data/town'
import { ARCHIVED_VILLAGERS } from '../../src/data/villagers-archive'
import { VILLAGERS as ORIGINAL } from '../../src/data/villagers'
import { dayIndexOf } from '../../src/sim/clock'
import { firstLine, lineCount, pickLine } from '../../src/sim/dialogue'
import { buildingOpen, buildingSign, canEnter, villagersInside, villagersOutside, whereIs } from '../../src/sim/schedule'

const MON = dayIndexOf(1, 0, 8) // จันทร์ ใบไม้ผลิ 8 (ไม่ใช่เทศกาล)

describe('เมืองทรงคนอง (CAST_AND_TOWN 2–3)', () => {
  it('5 โซน อาคาร 22 แห่ง ชาวบ้าน 35 คน + คลัง 17 คน ไม่มีใครหาย', () => {
    expect(Object.keys(ZONES)).toEqual(['A', 'B', 'C', 'D', 'E'])
    expect(BUILDINGS).toHaveLength(22)
    expect(BUILDINGS.filter((b) => b.zone === 'D')).toHaveLength(14)
    expect(VILLAGERS).toHaveLength(35)
    expect(new Set(VILLAGERS.map((v) => v.id)).size).toBe(35)
    expect(ARCHIVED_VILLAGERS).toHaveLength(17)
    // ชาวบ้านเดิม 48 คน = อยู่ในเมือง 31 + คลัง 17
    const kept = VILLAGERS.filter((v) => v.legacyName).map((v) => v.legacyName!)
    expect(kept).toHaveLength(31)
    expect([...kept, ...ARCHIVED_NAMES].sort()).toEqual(ORIGINAL.map((v) => v.name).sort())
    expect(VILLAGERS.filter((v) => v.candidate).map((v) => v.name).sort()).toEqual(['จูน', 'บัวผัน', 'พลอย', 'มะปราง', 'หมอริน', 'อิง'].sort())
  })
  it('ทุกคนมีบ้าน/ที่ทำงานในตารางอาคาร และทุกอาคารมีผู้อยู่ตรงกัน', () => {
    for (const v of VILLAGERS) {
      expect(BUILDING[v.home], v.name).toBeDefined()
      expect(BUILDING[v.home].residents, v.name).toContain(v.id)
    }
    for (const b of BUILDINGS) for (const id of b.residents) expect(VILLAGER[id]?.home, `${b.name}/${id}`).toBe(b.id)
    expect(BUILDING.grocery).toMatchObject({ open: 9, close: 17, closedDays: [2, 6], zone: 'D' })
    expect(BUILDING.kitchen).toMatchObject({ open: 8, close: 21, closedDays: [] })
    expect(BUILDING.carpenter).toMatchObject({ open: 11, close: 17, closedDays: [5, 6], zone: 'B' })
    expect(BUILDING.beach.onlySeason).toBe('summer')
  })
})

describe('ตารางประจำวันและการเข้าอาคาร', () => {
  it('วันทำงาน: เช้าอยู่บ้าน → เวลางานอยู่ที่ทำงาน → เลิกงานไปที่ประจำ → ค่ำกลับบ้าน', () => {
    const chan = VILLAGER.chan
    expect(whereIs(chan, MON, 7 * 60, 'sun')).toMatchObject({ activity: 'home', inside: 'grocery' })
    expect(whereIs(chan, MON, 10 * 60, 'sun')).toMatchObject({ activity: 'work', inside: 'grocery', zone: 'D' })
    expect(whereIs(chan, MON, 18 * 60, 'sun')).toMatchObject({ activity: 'leisure', inside: null, place: 'ลานกลางเมือง' })
    expect(whereIs(chan, MON, 21 * 60, 'sun')).toMatchObject({ activity: 'home', inside: 'grocery' })
    expect(whereIs(chan, MON, 25 * 60, 'sun').activity).toBe('home') // หลังเที่ยงคืน
  })
  it('วันหยุดร้านออกไปที่ประจำ วันฝนอยู่ในอาคาร พายุอยู่บ้านทั้งวัน', () => {
    const chan = VILLAGER.chan
    expect(whereIs(chan, MON + 2, 11 * 60, 'sun')).toMatchObject({ activity: 'leisure', inside: null }) // พุธ ร้านหยุด
    expect(whereIs(chan, MON + 2, 11 * 60, 'rain')).toMatchObject({ activity: 'home', inside: 'grocery' })
    expect(whereIs(chan, MON, 11 * 60, 'storm').activity).toBe('home')
    expect(whereIs(VILLAGER.ing, MON, 17 * 60, 'sun')).toMatchObject({ zone: 'B', place: 'บ่อน้ำอุ่น' }) // เลิกงานไปคนละโซนได้
  })
  it('ครามมาเฉพาะฤดูร้อน', () => {
    expect(whereIs(VILLAGER.khram, MON, 12 * 60, 'sun').activity).toBe('away')
    const summer = dayIndexOf(1, 1, 5)
    expect(whereIs(VILLAGER.khram, summer, 12 * 60, 'sun')).toMatchObject({ activity: 'work', inside: 'beach' })
    expect(buildingOpen(BUILDING.beach, MON, 12 * 60)).toBe(false)
    expect(buildingOpen(BUILDING.beach, summer, 12 * 60)).toBe(true)
  })
  it('ทุกคนมีที่อยู่ทุกชั่วโมงของสัปดาห์ และรวมกันครบ 35 คน', () => {
    for (let d = 0; d < 7; d++)
      for (let h = 6; h < 24; h++) {
        const minute = h * 60
        let total = 0
        for (const zone of ['A', 'B', 'C', 'D', 'E'] as const) total += villagersOutside(zone, MON + d, minute, 'sun').length
        for (const b of BUILDINGS) total += villagersInside(b.id, MON + d, minute, 'sun').length
        expect(total + VILLAGERS.filter((v) => whereIs(v, MON + d, minute, 'sun').activity === 'away').length).toBe(35)
      }
    expect(villagersInside('grocery', MON, 10 * 60, 'sun').map((v) => v.id).sort()).toEqual(['chan', 'nueng'])
    expect(villagersOutside('A', MON, 17 * 60, 'sun').map((v) => v.id)).toContain('maprang') // มะปรางมาที่แปลงสวนกลางหลังเลิกงาน
  })
  it('กติกาเข้าอาคาร: ร้านตามเวลาเปิด ป้ายบอกเวลา บ้านคน 08–20 ถ้าเจ้าของอยู่', () => {
    expect(canEnter(BUILDING.grocery, MON, 10 * 60, 'sun')).toEqual({ ok: true })
    expect(canEnter(BUILDING.grocery, MON, 8 * 60, 'sun')).toEqual({ ok: false, reason: 'ร้านของชำ เปิด 09:00–17:00 · หยุด พ, อา' })
    expect(canEnter(BUILDING.grocery, dayIndexOf(1, 0, 9), 10 * 60, 'sun').ok).toBe(false) // วันเทศกาลร้านปิด
    expect(buildingSign(BUILDING.beach)).toBe('ร้านริมหาด เปิด 11:00–19:00 · เฉพาะฤดูร้อน')
    expect(buildingSign(BUILDING.lotus)).toBe('ศาลาบัว · เปิดตลอด')
    expect(canEnter(BUILDING.chief, MON, 7 * 60, 'sun')).toEqual({ ok: false, reason: 'บ้านผู้ใหญ่สมบัติ · มาเยี่ยมได้ 08:00–20:00' })
    expect(canEnter(BUILDING.chief, MON, 10 * 60, 'sun')).toEqual({ ok: true })
    expect(canEnter(BUILDING.chief, MON, 18 * 60, 'sun')).toEqual({ ok: false, reason: 'ผู้ใหญ่สมบัติไม่อยู่บ้าน' }) // ออกไปลานกลางเมือง
    expect(canEnter(BUILDING.lotus, MON, 23 * 60, 'sun')).toEqual({ ok: true }) // ที่สาธารณะเปิดตลอด
  })
})

describe('ระบบสนทนา (CAST_AND_TOWN 5)', () => {
  const ctx = { dayIndex: MON, weather: 'sun' as const, activity: 'leisure' as const, met: true, seed: 7 }
  it('ทุกคนมีบทบรรทัดแรก (ของเดิมหรือของตัวละครใหม่) และบทเพิ่มครบทุกชุด ไม่มีข้อความว่าง', () => {
    for (const v of VILLAGERS) {
      expect(firstLine(v).trim().length, v.name).toBeGreaterThan(5)
      const e = EXTRA_LINES[v.id]
      expect(e, v.name).toBeDefined()
      for (const pool of [e.general, e.rain, e.work]) {
        expect(pool.length, v.name).toBeGreaterThan(0)
        for (const l of pool) expect(l.trim().length, v.name).toBeGreaterThan(5)
      }
      expect(e.general.length).toBeGreaterThanOrEqual(2) // พอให้ไม่ซ้ำสองวันติดกัน
      expect(lineCount(v.id)).toBeGreaterThanOrEqual(5)
    }
    expect(Object.keys(EXTRA_LINES).sort()).toEqual(VILLAGERS.map((v) => v.id).sort())
    expect(firstLine(VILLAGER.kheng)).toBe('กุญแจดอกนี้เคยหนักกว่าทั้งพวงเสียอีก') // บทเดิมของเกมต้นฉบับ
  })
  it('คุยครั้งแรกได้บทเดิมเสมอ; วันฝนพูดเรื่องฝน; อยู่ที่ทำงานพูดเรื่องงาน', () => {
    expect(pickLine('maprang', { ...ctx, met: false })).toBe('รอยขาวที่ขอบดินคือเกลือ ลองเปิดน้ำจืดเข้าร่องสิ')
    expect(EXTRA_LINES.kheng.rain).toContain(pickLine('kheng', { ...ctx, weather: 'rain' }))
    expect(EXTRA_LINES.chan.work).toContain(pickLine('chan', { ...ctx, activity: 'work' }))
    expect([firstLine(VILLAGER.chan), ...EXTRA_LINES.chan.general]).toContain(pickLine('chan', ctx))
  })
  it('บทของวันเดียวกันคงที่ และไม่ซ้ำกับบรรทัดของเมื่อวาน', () => {
    for (const v of VILLAGERS) {
      let last: string | undefined
      for (let d = 0; d < 14; d++) {
        const line = pickLine(v.id, { ...ctx, dayIndex: MON + d, lastLine: last })
        expect(line).toBe(pickLine(v.id, { ...ctx, dayIndex: MON + d, lastLine: last }))
        expect(line, `${v.name} วันที่ ${d}`).not.toBe(last)
        last = line
      }
    }
  })
})
