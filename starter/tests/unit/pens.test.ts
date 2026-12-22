import { describe, expect, it } from 'vitest'
import { PEN } from '../../src/data/pens'
import { ZONES } from '../../src/data/town'
import { PEN_BOX, PEN_GATE } from '../../src/farm2d/layout'
import { allScenes, sceneOf } from '../../src/farm2d/scenes'
import { closedGateRects, confine, fenceGates, onFlatPath, penGatesOf, stepGates } from '../../src/world/pens'
import { getZone } from '../../src/world/zones'

describe('ประตูคอกเปิดเอง (CAST_AND_TOWN 2.1)', () => {
  it('ทุกฉากที่มีรั้วคอก มีประตูอย่างน้อยหนึ่งบาน และตรงกับช่องรั้วจริง', () => {
    for (const s of allScenes()) if (s.fencesH.length + s.fencesV.length) expect(fenceGates(s).length, s.id).toBeGreaterThan(0)
    const farm = fenceGates(sceneOf(ZONES.A.id)!)
    expect(farm).toHaveLength(1)
    expect(farm[0]).toMatchObject({ axis: 'h', from: [PEN_GATE.x0, PEN_BOX.z1], to: [PEN_GATE.x1, PEN_BOX.z1] })
    const ranch = fenceGates(sceneOf(ZONES.C.id)!)
    expect(ranch.map((g) => [g.from, g.to])).toContainEqual([[-0.6, 5], [2, 5]])
    expect(penGatesOf(getZone(ZONES.C.id)).length).toBe(ranch.length)
  })

  it('เปิดเมื่อเข้าใกล้ ยังเปิดตอนเดินผ่าน ปิดเองเมื่อพ้นไปแล้ว (ไม่กระพือที่ขอบระยะ)', () => {
    const gates = fenceGates(sceneOf(ZONES.A.id)!)
    const g = gates[0]
    const cx = (g.from[0] + g.to[0]) / 2
    let open = new Set<string>()
    const walk: number[] = []
    // เดินจากนอกคอก (ใต้ประตู) ทะลุเข้าไปในคอก
    for (let z = PEN_BOX.z1 + 5; z >= PEN_BOX.z1 - 4; z -= 0.1) {
      open = stepGates(gates, open, cx, z)
      walk.push(open.has(g.key) ? 1 : 0)
      if (Math.abs(z - PEN_BOX.z1) < 0.3) expect(open.has(g.key), 'กลางประตูต้องเปิด').toBe(true)
    }
    // เปิดครั้งเดียว ปิดครั้งเดียว
    const flips = walk.slice(1).filter((v, i) => v !== walk[i]).length
    expect(flips).toBe(2)
    expect(walk[walk.length - 1]).toBe(0)
    // ยืนเฉียดขอบระยะเปิดไปมา: ประตูไม่กระพือ
    open = stepGates(gates, new Set(), cx, PEN_BOX.z1 + PEN.openNear - 0.05)
    for (const d of [PEN.openNear + 0.1, PEN.openNear - 0.1, PEN.openNear + 0.2]) {
      open = stepGates(gates, open, cx, PEN_BOX.z1 + d)
      expect(open.has(g.key)).toBe(true)
    }
    expect(closedGateRects(gates, new Set())).toHaveLength(1)
    expect(closedGateRects(gates, new Set([g.key]))).toHaveLength(0)
  })

  it('สัตว์ไม่หลุดคอกแม้ประตูเปิด', () => {
    for (let i = 0; i < 200; i++) {
      const [x, z] = confine(PEN_BOX, -50 + (i * 7.3) % 40, -10 + (i * 3.1) % 15)
      expect(x).toBeGreaterThan(PEN_BOX.x0)
      expect(x).toBeLessThan(PEN_BOX.x1)
      expect(z).toBeGreaterThan(PEN_BOX.z0)
      expect(z).toBeLessThan(PEN_BOX.z1)
    }
  })
})

describe('เดินบนทางเร็วขึ้น 10% ในฉาก 2D', () => {
  it('ถนนในเมือง ทางในเนินเมเปิล นับเป็นทาง ส่วนหญ้ากลางป่าไม่นับ', () => {
    expect(onFlatPath(getZone(ZONES.B.id), 22, 3.5)).toBe(true)
    expect(onFlatPath(getZone(ZONES.C.id), 0, 2)).toBe(true)
    expect(onFlatPath(getZone(ZONES.C.id), -20, 10)).toBe(false)
  })
})
