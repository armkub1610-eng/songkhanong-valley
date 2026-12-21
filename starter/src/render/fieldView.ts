// ตัววาดไร่ตารางของโซน A: แปลง PlotState → สถานะช่องของตัววาด InstancedMesh ฝั่งกราฟิก (assets.farm)
import * as THREE from 'three'
import * as assets from '../assets/registry'
import { LOOK_V3 } from '../data/look'
import { cellCenter, cellIndex, cellOf } from '../sim/field'
import { visualStage, type PlotState } from '../sim/plot'
import { frameOf, setQuadFrame, spriteMaterial, spriteOf, spriteQuad, stretchFor, type SpriteSheet } from './actor'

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

/** พืช/เศษซากแบบ sprite: แผ่นภาพชนิดเดียวกันรวมเป็น InstancedMesh เดียว (กล้องล็อก แผ่นจึงไม่ต้องหมุนตาม) */
function createFieldSprites(parent: THREE.Object3D) {
  const cells = new Map<number, { key: string; x: number; z: number }>()
  const sheets = new Map<string, SpriteSheet>()
  const meshes: THREE.InstancedMesh[] = []
  const clear = () => {
    for (const m of meshes.splice(0)) {
      m.removeFromParent()
      m.geometry.dispose()
      m.dispose()
    }
  }
  const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), LOOK_V3.camera.yaw)
  const scale = new THREE.Vector3(1, stretchFor(LOOK_V3.camera.pitch), 1)
  return {
    /** คืน true = วาดช่องนี้เป็น sprite แล้ว ตัววาดเดิมไม่ต้องวาดของบนดิน */
    set(index: number, col: number, row: number, c: assets.FieldCell): boolean {
      cells.delete(index)
      const sheet = c.crop ? spriteOf('crops', c.crop.id, { stage: c.crop.stage }) : c.debris ? spriteOf('debris', c.debris) : undefined
      if (!sheet) return false
      const key = c.crop ? `${c.crop.id}:${c.crop.stage}` : String(c.debris)
      sheets.set(key, sheet)
      const [x, z] = cellCenter(col, row)
      cells.set(index, { key, x, z })
      return true
    },
    build() {
      clear()
      const groups = new Map<string, { x: number; z: number }[]>()
      for (const c of cells.values()) groups.set(c.key, [...(groups.get(c.key) ?? []), c])
      const m4 = new THREE.Matrix4()
      for (const [key, list] of groups) {
        const s = sheets.get(key)!
        const g = spriteQuad(s)
        setQuadFrame(g, s, frameOf(s, 'idle', 0, 0))
        const mesh = new THREE.InstancedMesh(g, spriteMaterial(s.url), list.length)
        list.forEach((c, i) => mesh.setMatrixAt(i, m4.compose(new THREE.Vector3(c.x, 0.06, c.z), turn, scale)))
        meshes.push(mesh)
        parent.add(mesh)
      }
    },
    clear,
  }
}

export function createFieldRender(parent: THREE.Object3D): FieldRender {
  const view = assets.farm.createFieldView()
  parent.add(view.root)
  const sprites = createFieldSprites(parent)
  let dirty = true
  let spriteDirty = true
  let fx = Infinity
  let fz = Infinity
  return {
    sync(p) {
      const c = cellOf(p.id)
      if (!c) return
      const cell = toFieldCell(p)
      const index = cellIndex(c.col, c.row)
      view.set(index, sprites.set(index, c.col, c.row, cell) ? { ...cell, crop: null, debris: null } : cell)
      spriteDirty = true
      dirty = true
    },
    update(x, z) {
      if (spriteDirty) {
        spriteDirty = false
        sprites.build()
      }
      if (!dirty && Math.hypot(x - fx, z - fz) < REFOCUS) return
      dirty = false
      fx = x
      fz = z
      view.update({ x, z })
    },
    stats: () => view.stats(),
    dispose() {
      sprites.clear()
      view.dispose()
    },
  }
}
