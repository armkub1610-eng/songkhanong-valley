// ของตกแต่งในโซน: ไม่ขวางทางเดิน ประตู จุดใช้งาน ของป่า และจุดยืนชาวบ้าน ไม่จมน้ำ ไม่ซ้อนกัน
import { describe, expect, it } from 'vitest'
import { footOf, type Prop } from '../../src/farm2d/layout'
import { allScenes } from '../../src/farm2d/scenes'
import { Land } from '../../src/farm2d/scene'
import { VILLAGERS } from '../../src/data/town'
import { standPoints } from '../../src/world/travel'
import { getZone } from '../../src/world/zones'

const DECOR = ['sacks', 'grain-sacks', 'barrel-sun', 'crate-apple', 'picnic', 'flower-cart', 'surfboard', 'scarecrow', 'hives', 'chop-block', 'log-pile', 'hay-stack', 'milk-can', 'lamp-wood', 'wheel', 'blossom']
for (const scene of allScenes().filter((s) => s.props.some((p) => DECOR.includes(p.sprite))))
  describe(`ของตกแต่ง ${scene.id}`, () => {
    const zone = getZone(scene.id)
    const list = scene.props.filter((p) => DECOR.includes(p.sprite))
    const name = (p: Prop) => `${p.sprite} ${p.at.join(',')}`
    const feet = scene.props.map((p) => ({ p, b: footOf(p) })).filter((x) => x.b)
    it('ไม่ขวางทางเดิน (ลานอิฐเว้นช่องเดินอย่างน้อย 1.6 ม.)', () => {
      expect(list.filter((p) => { const b = footOf(p)!; return scene.land(...p.at) !== Land.paving && [b.x0, b.x1].some((x) => [b.z0, b.z1].some((z) => scene.path(x, z) < 0)) }).map(name).join(" | ").replace(/^(?=.)/, "พบ: ")).toBe("")
    })
    it('ไม่อยู่ในน้ำหรือแนวป่า', () => {
      expect(list.filter((p) => scene.depth(...p.at) < 0.3 || scene.woods(...p.at) > 0.4).map(name).join(" | ").replace(/^(?=.)/, "พบ: ")).toBe("")
    })
    it('ไม่ชิดประตู ป้าย ของป่า และจุดยืนชาวบ้าน', () => {
      const spots = [...(zone.markers ?? []).map((m) => m.at), ...(zone.forage ?? []), ...standPoints(zone, VILLAGERS.map((v) => v.id)).values()] as [number, number][]
      expect(list.flatMap((p) => { const b = footOf(p)!; return spots.filter(([x, z]) => x > b.x0 - 0.7 && x < b.x1 + 0.7 && z > b.z0 - 0.7 && z < b.z1 + 0.7).map((s) => `${name(p)} ใกล้ ${s}`) }).join(" | ").replace(/^(?=.)/, "พบ: ")).toBe("")
    })
    it('ไม่ซ้อนของอื่น', () => {
      expect(list.flatMap((p) => { const b = footOf(p)!; return feet.filter(({ p: q, b: c }) => q !== p && b.x0 < c!.x1 && b.x1 > c!.x0 && b.z0 < c!.z1 && b.z1 > c!.z0).map(({ p: q }) => `${name(p)} ทับ ${name(q)}`) }).join(" | ").replace(/^(?=.)/, "พบ: ")).toBe("")
    })
  })
