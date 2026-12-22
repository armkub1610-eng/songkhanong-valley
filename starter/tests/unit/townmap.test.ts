// แผนที่: ข้อความเวลาเปิดกับสถานะ "เข้าได้/ปิด" ต้องไม่ขัดกัน
import { describe, expect, it } from 'vitest'
import { BUILDING } from '../../src/data/town'
import { mapZones } from '../../src/sim/townMap'
import { canEnter } from '../../src/sim/schedule'

describe('สถานะอาคารบนแผนที่', () => {
  it('อาคารที่ป้ายบอกว่าเปิดตลอด เข้าได้ทุกชั่วโมง ทุกวัน ทุกอากาศ', () => {
    for (const weather of ['sun', 'rain', 'storm'] as const)
      for (let day = 0; day < 7; day++)
        for (let h = 0; h < 26; h++)
          for (const b of mapZones(null, day, h * 60, weather).flatMap((z) => z.buildings))
            if (b.sign.includes('เปิดตลอด')) expect(b.open, `${b.name} วัน ${day} ${h}:00`).toBe(true)
  })
  it('กระท่อมประตูน้ำเปิดตลอดและเข้าได้ตอนดึก; บ้านคนอื่นบอกเวลาเยี่ยมจริง', () => {
    const at = (h: number) => mapZones(null, 0, h * 60, 'sun').flatMap((z) => z.buildings)
    expect(at(23).find((b) => b.id === 'gatehut')).toMatchObject({ open: true, sign: 'กระท่อมประตูระบายน้ำ · เปิดตลอด' })
    expect(canEnter(BUILDING.gatehut, 0, 5 * 60, 'sun')).toEqual({ ok: true })
    const chief = at(23).find((b) => b.id === 'chief')!
    expect(chief.open).toBe(false)
    expect(chief.sign).toContain('เยี่ยมได้ 08:00–20:00')
  })
})
