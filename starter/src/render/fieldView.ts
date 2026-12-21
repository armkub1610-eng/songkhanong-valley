// ตัววาดไร่ตารางของโซน A: แปลง PlotState → สถานะช่องของตัววาด InstancedMesh ฝั่งกราฟิก (assets.farm)
import type * as THREE from 'three'
import * as assets from '../assets/registry'
import { cellIndex, cellOf } from '../sim/field'
import { visualStage, type PlotState } from '../sim/plot'

export interface FieldRender {
  /** ตั้งสถานะของช่อง (วาดใหม่รวบครั้งเดียวในเฟรมถัดไป) */
  sync(p: PlotState): void
  /** เรียกทุกเฟรม: จัด instance ใหม่เมื่อมีช่องเปลี่ยนหรือผู้เล่นเดินไปไกลพอ (พืชใกล้ใช้รุ่นละเอียด) */
  update(x: number, z: number): void
  stats(): assets.FieldStats
  dispose(): void
}

/** ผู้เล่นขยับเกินนี้ (ม.) จึงเลือกรุ่นใกล้/ไกลของพืชใหม่ */
const REFOCUS = 1.5

export function toFieldCell(p: PlotState): assets.FieldCell {
  return {
    ground: p.debris ? 'wild' : p.wet && p.tilled ? 'wet' : p.tilled ? 'tilled' : 'clear',
    debris: p.debris ? (p.debris === 'boulder' ? 'rock' : p.debris) : null,
    crop: p.crop ? { id: p.crop, stage: visualStage(p) as assets.CropStage } : null,
  }
}

export function createFieldRender(parent: THREE.Object3D): FieldRender {
  const view = assets.farm.createFieldView()
  parent.add(view.root)
  let dirty = true
  let fx = Infinity
  let fz = Infinity
  return {
    sync(p) {
      const c = cellOf(p.id)
      if (!c) return
      view.set(cellIndex(c.col, c.row), toFieldCell(p))
      dirty = true
    },
    update(x, z) {
      if (!dirty && Math.hypot(x - fx, z - fz) < REFOCUS) return
      dirty = false
      fx = x
      fz = z
      view.update({ x, z })
    },
    stats: () => view.stats(),
    dispose: () => view.dispose(),
  }
}
