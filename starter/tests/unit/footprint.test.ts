// ตัวชนตรงกับภาพ (ตาราง FOOT วัดด้วย tools/audit.mjs) และตรอกในเมืองเดินได้ตรงๆ ไม่มีของขวาง
import { expect, it } from 'vitest'
import { ZONES } from '../../src/data/town'
import { FOOT, footOf } from '../../src/farm2d/layout'
import atlas from '../../src/farm2d/assets/atlas.json'
import { LOOK2D } from '../../src/data/look2d'
import { isWalkable } from '../../src/world/geometry'
import { getZone } from '../../src/world/zones'

it('ฐานชนอยู่ในขอบภาพทุกชนิด', () => {
  const frames = atlas.frames as Record<string, { w: number; ax: number }>
  for (const [id, [x0, x1]] of Object.entries(FOOT)) {
    const f = frames[id] ?? frames[`${id}@0`] ?? frames[`${id}@0.base`]
    if (!f) continue // ภาพเฉพาะโซน
    expect(x0, id).toBeGreaterThanOrEqual(-f.ax / LOOK2D.px - 0.05)
    expect(x1, id).toBeLessThanOrEqual((f.w - f.ax) / LOOK2D.px + 0.05)
  }
})
it('เสาโคมไม้ชนที่ตัวเสา ไม่ใช่ใต้โคม', () => {
  const b = footOf({ sprite: 'lamp-wood', at: [10, 5], foot: [0.25, 0.4] })!
  expect(b.x1).toBeLessThan(10)
})
it('ตรอกในเมืองสองฝั่งเดินทะลุได้', () => {
  const town = getZone(ZONES.D.id)
  for (const x of [-25.3, 22.2]) for (let z = 0; z <= 19; z += z === 6.75 ? 6.25 : 0.25) for (const dx of [-0.35, 0, 0.35]) expect(isWalkable(town, x + dx, z), `${x + dx},${z}`).toBe(true)
})
