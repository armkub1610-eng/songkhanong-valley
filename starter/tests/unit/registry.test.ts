import { describe, expect, it } from 'vitest'
import * as assets from '../../src/assets/registry'
import farm from '../../src/world/zones/z01-farm'

describe('asset registry', () => {
  it('ใช้ตัวละครจาก models/characters และหมวดอื่นจาก starter/src/art เท่านั้น', () => {
    const mods = assets.loadedModules()
    expect(mods).toContain('models/characters')
    expect(mods).toContain('art/flowers')
    // ชิ้นงานสไตล์เก่าต้องไม่ถูกดึงเข้ามา
    for (const old of ['models/flowers', 'models/animals', 'models/buildings', 'crops/crops', 'crops/harvest'])
      expect(mods).not.toContain(old)
  })

  it('ของที่มีแล้วใช้ของจริง พร้อมขนาดและไม่เป็นกล่องชั่วคราว', () => {
    const chili = assets.make('flowers', 'chili', { stage: 'ripe', seed: 2 })
    expect(assets.isPlaceholder(chili)).toBe(false)
    expect(assets.sizeOf(chili).height).toBeGreaterThan(0.5)
    expect(assets.nameOf('flowers', 'eggplant')).toBe('มะเขือม่วง')
    const kheng = assets.make('characters', 'kheng')
    expect(assets.isPlaceholder(kheng)).toBe(false)
    expect(assets.nameOf('characters', 'kheng')).toBe('ลุงเข่ง')
    for (const o of [chili, kheng]) assets.dispose(o)
  })

  it('ต้นพืชย่อขนาดตามระยะโตแบบต้นฉบับ และรวมเหลือไม่เกิน 3 mesh', () => {
    const scales = (['seedling', 'young', 'growing', 'ripe'] as const).map((stage) => {
      const plant = assets.make('flowers', 'eggplant', { stage })
      let meshes = 0
      plant.traverse((o) => {
        if ((o as { isMesh?: boolean }).isMesh) meshes++
      })
      expect(meshes).toBeLessThanOrEqual(3)
      const s = plant.scale.x
      assets.dispose(plant)
      return s
    })
    expect(scales).toEqual([0.22, 0.5, 0.76, 1])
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

  it('ตัวเลือกหรือ id ที่ยังไม่รองรับ → กล่องชั่วคราว ไม่ล้ม', () => {
    const odd = assets.make('flowers', 'chili', { stage: 'frozen' })
    expect(assets.isPlaceholder(odd)).toBe(true)
    expect(assets.missingAssets().some((r) => r.id === 'chili' && r.reason === 'bad-option')).toBe(true)
    const none = assets.make('flowers', 'dragonfruit')
    expect(assets.isPlaceholder(none)).toBe(true)
    expect(assets.missingAssets().some((r) => r.id === 'dragonfruit' && r.reason === 'no-id')).toBe(true)
  })

  it('ทุกชิ้นในโซนสวนกลางเป็นของจริง ไม่มีกล่องชั่วคราว', () => {
    for (const o of farm.objects) {
      const obj = assets.make(o.category, o.id, o.options)
      expect(assets.isPlaceholder(obj), `${o.category}/${o.id}`).toBe(false)
      expect(assets.sizeOf(obj).height).toBeGreaterThan(0)
      assets.dispose(obj)
    }
    for (const p of farm.plots) if (p.crop) expect(assets.has('flowers', p.crop)).toBe(true)
  })
})
