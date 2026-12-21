import { describe, expect, it } from 'vitest'
import { phaseAt } from '../../src/render/atmosphere'
import { musicFor, type Scene } from '../../src/ui/sound'
import { graphemes } from '../../src/ui/overlays'
import { VILLAGERS } from '../../src/data/town'
import { voiceOf } from '../../src/data/voices'

describe('ท้องฟ้าและเสียง', () => {
  it('ช่วงวันไล่ เช้า → เที่ยง → เย็น → กลางคืน ไม่มีช่องว่าง', () => {
    expect(phaseAt(12)).toMatchObject({ from: 'noon', to: 'noon' })
    expect(phaseAt(17)).toMatchObject({ from: 'noon', to: 'dusk', k: 0.5 })
    expect(phaseAt(2)).toMatchObject({ from: 'night', to: 'night' })
    for (let h = 0; h < 24; h += 0.1) {
      const { k } = phaseAt(h)
      expect(k).toBeGreaterThanOrEqual(0)
      expect(k).toBeLessThan(1)
    }
  })
  it('เพลงตามสถานการณ์: พายุไม่มีเพลง ค่ำเป็นเพลงกลางคืน ร้านมีเพลงร้าน', () => {
    const s: Scene = { season: 'spring', hour: 10, weather: 'sun', indoor: false, shop: false, festival: false }
    expect(musicFor(s)).toBe('spring')
    expect(musicFor({ ...s, hour: 19 })).toBe('night')
    expect(musicFor({ ...s, weather: 'storm' })).toBeNull()
    expect(musicFor({ ...s, festival: true })).toBe('festival')
    expect(musicFor({ ...s, indoor: true, shop: true })).toBe('shop')
  })
  it('ตัดข้อความไทยทีละกลุ่มตัวอักษร สระและวรรณยุกต์ไม่ลอย', () => {
    const g = graphemes('น้ำขึ้นที่นี่')
    expect(g.join('')).toBe('น้ำขึ้นที่นี่')
    for (const c of g) expect(/^[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/.test(c)).toBe(false)
  })
  it('ชาวบ้านทุกคนมีเสียงพูดในช่วงที่ฟังสบาย', () => {
    for (const v of VILLAGERS) {
      const p = voiceOf(v.id)
      expect(p.pitch).toBeGreaterThan(120)
      expect(p.pitch).toBeLessThan(700)
    }
  })
})
