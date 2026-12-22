// คนแช่บ่อต้องมองเห็น: วาดหลังภาพบ่อ และอยู่ในกรอบภาพบ่อ (แผนที่ v5 เคยย้ายบ่อแล้วคนหายไปหลังภาพ)
import { expect, it } from 'vitest'
import { sceneOf } from '../../src/farm2d/scenes'
import { getZone } from '../../src/world/zones'

it('แช่น้ำพุร้อนแล้วเห็นตัวละคร', () => {
  const zone = getZone('z05-nipa-forest')
  const pool = sceneOf(zone.id)!.props.find((p) => p.sprite === 'b-hotspring')!
  const door = zone.markers!.find((m) => m.action === 'soak')!
  expect(door.at[1], 'จุดเรียงภาพของคนแช่ต้องอยู่หน้าภาพบ่อ').toBeGreaterThan(pool.sort ?? pool.at[1])
  const [x, z] = zone.soakAt!
  expect(Math.abs(x - pool.at[0])).toBeLessThan(2)
  expect(pool.at[1] - z).toBeGreaterThan(2)
  expect(pool.at[1] - z).toBeLessThan(5)
})
