import { describe, expect, it } from 'vitest'
import * as assets from '../../src/assets/registry'
import { LEGACY_STANDIN } from '../../src/data/assets'
import ridge from '../../src/world/testZones/demo-ridge'
import farm from '../../src/world/testZones/z01-farm'

describe('asset registry', () => {
  it('โหลดโมดูลจริงจาก models/ และ crops/', () => {
    const mods = assets.loadedModules()
    for (const m of ['models/flowers', 'models/animals', 'models/buildings', 'models/characters', 'crops/crops', 'crops/harvest'])
      expect(mods).toContain(m)
  })

  it('ของที่มีแล้วใช้ของจริง พร้อมขนาดและไม่เป็นกล่องชั่วคราว', () => {
    const house = assets.make('buildings', 'grandpa', { level: 1 })
    expect(assets.isPlaceholder(house)).toBe(false)
    expect(assets.sizeOf(house).height).toBeGreaterThan(1)
    const chili = assets.make('flowers', 'chili', { stage: 'ripe' })
    expect(assets.isPlaceholder(chili)).toBe(false)
    const crop = assets.make('crops', 'pumpkin')
    expect(assets.isPlaceholder(crop)).toBe(false)
    expect(assets.sizeOf(crop).width).toBeGreaterThan(0)
    const fish = assets.make('fish', 'tilapia')
    expect(assets.isPlaceholder(fish)).toBe(false)
    expect(assets.nameOf('characters', 'kheng')).toBe('ลุงเข่ง')
    for (const o of [house, chili, crop, fish]) assets.dispose(o)
  })

  it('ของที่ยังไม่มีคืนกล่องขนาดตามตารางและจดรายการที่ขาด', () => {
    const before = assets.missingAssets().length
    const hoe = assets.make('tools', 'hoe', { level: 1 })
    expect(assets.isPlaceholder(hoe)).toBe(true)
    expect(assets.sizeOf(hoe)).toEqual({ width: 0.15, depth: 0.3, height: 1 })
    const tree = assets.make('nature', 'cassia')
    expect(assets.sizeOf(tree).height).toBe(5.5)
    const again = assets.make('tools', 'hoe', { level: 1 })
    const rows = assets.missingAssets()
    expect(rows.length).toBe(before + 2)
    const row = rows.find((r) => r.category === 'tools' && r.id === 'hoe')!
    expect(row.count).toBe(2)
    expect(row.options).toBe('level=1')
    expect(row.reason).toBe('no-module')
    for (const o of [hoe, tree, again]) assets.dispose(o)
  })

  it('ตัวเลือกที่ของจริงยังไม่รองรับ → กล่องชั่วคราว ไม่ล้ม', () => {
    const odd = assets.make('flowers', 'chili', { stage: 'frozen' })
    expect(assets.isPlaceholder(odd)).toBe(true)
    expect(assets.missingAssets().some((r) => r.id === 'chili' && r.reason === 'bad-option')).toBe(true)
    const none = assets.make('animals', 'dragon')
    expect(assets.isPlaceholder(none)).toBe(true)
    expect(assets.missingAssets().some((r) => r.id === 'dragon' && r.reason === 'no-id')).toBe(true)
  })

  it('ตารางตัวแทนสไตล์ต้นฉบับอ้างถึงหมวดที่รู้จัก และไม่ถูกใช้เมื่อไม่มี DOM', () => {
    for (const key of LEGACY_STANDIN) expect(key).toMatch(/^(characters|animals|flowers|tools)\/([a-z]+|\*)$/)
    const player = assets.make('characters', 'playera')
    expect(assets.isLegacy(player)).toBe(false) // ใน node ไม่มี canvas จึงใช้ของ models/
    expect(assets.isPlaceholder(player)).toBe(false)
    assets.dispose(player)
  })

  it('ทุกชิ้นในโซนทดสอบสร้างได้', () => {
    for (const o of [...farm.objects, ...ridge.objects]) {
      const obj = assets.make(o.category, o.id, o.options)
      expect(assets.sizeOf(obj).height).toBeGreaterThan(0)
      assets.dispose(obj)
    }
    for (const p of [...farm.plots, ...ridge.plots])
      if (p.crop) expect(assets.has('flowers', p.crop)).toBe(true)
  })
})
