// ตัวช่วยปั้นอาคารและฉากเมือง ต่อยอดจาก kit.ts: ทรงกล่องมุมมน หลังคาจั่ว/ปั้นหยา และตัวสร้างแบบ "ระบุฐานล่าง"
// ทุกชิ้นใช้วัสดุ lambert สีพื้นของ kit จึง bake() รวมเป็น mesh เดียวต่ออาคารได้ (vertex colors)
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BOX, lambert, partsFor, type PartFn, type Shape } from './kit'

const UP = new THREE.Vector3(0, 1, 0)
const roundedCache =new Map<string, THREE.BufferGeometry>()

/** กล่องมุมมน (มนเฉพาะมุมแนวตั้ง) ขนาดจริง จุดกำเนิดกลางกล่อง — ราว 60 สามเหลี่ยม */
export function roundedBoxGeometry(w: number, h: number, d: number, r: number): THREE.BufferGeometry {
  const radius = Math.max(0.01, Math.min(r, w / 2 - 0.005, d / 2 - 0.005))
  const key = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${radius.toFixed(3)}`
  let g = roundedCache.get(key)
  if (g) return g
  const x = w / 2
  const y = d / 2
  const s = new THREE.Shape()
  s.moveTo(-x + radius, -y)
  s.lineTo(x - radius, -y)
  s.absarc(x - radius, -y + radius, radius, -Math.PI / 2, 0, false)
  s.lineTo(x, y - radius)
  s.absarc(x - radius, y - radius, radius, 0, Math.PI / 2, false)
  s.lineTo(-x + radius, y)
  s.absarc(-x + radius, y - radius, radius, Math.PI / 2, Math.PI, false)
  s.lineTo(-x, -y + radius)
  s.absarc(-x + radius, -y + radius, radius, Math.PI, Math.PI * 1.5, false)
  g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 3 })
  g.rotateX(-Math.PI / 2)
  g.translate(0, -h / 2, 0)
  g.clearGroups()
  roundedCache.set(key, g)
  return g
}

const hipCache = new Map<string, THREE.BufferGeometry>()

/**
 * หลังคา: ฐานสี่เหลี่ยม w×d ที่ y=0 สันยาว ridge ตามแกน x ที่ y=h
 * ridge = w → หลังคาจั่ว (หน้าจั่วตั้งตรง), ridge < w → ปั้นหยา, ridge = 0 → ทรงพีระมิด — 8 สามเหลี่ยม
 */
export function roofGeometry(w: number, h: number, d: number, ridge: number): THREE.BufferGeometry {
  const key = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${ridge.toFixed(3)}`
  let g = hipCache.get(key)
  if (g) return g
  const A = [-w / 2, 0, d / 2]
  const B = [w / 2, 0, d / 2]
  const C = [w / 2, 0, -d / 2]
  const D = [-w / 2, 0, -d / 2]
  const R1 = [-ridge / 2, h, 0]
  const R2 = [ridge / 2, h, 0]
  const tris = [A, B, R2, A, R2, R1, C, D, R1, C, R1, R2, B, C, R2, D, A, R1, A, D, C, A, C, B]
  g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris.flat()), 3))
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(tris.length * 2), 2))
  g.computeVertexNormals()
  hipCache.set(key, g)
  return g
}

/**
 * รวม mesh ทุกชิ้นใต้ root (ทุกชั้น รวมกลุ่มย่อยที่หมุน/ย้าย) เป็น geometry เดียวแบบ vertex colors ในพิกัดของ root
 * ใช้ทำ geometry ของ InstancedMesh และรวมของประกอบฉากทั้งโซนให้เหลือ draw call เดียว
 */
export function mergeTree(root: THREE.Object3D): THREE.BufferGeometry {
  root.updateMatrixWorld(true)
  const inverse = new THREE.Matrix4().copy(root.matrixWorld).invert()
  const m4 = new THREE.Matrix4()
  const parts: THREE.BufferGeometry[] = []
  root.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    const src = mesh.geometry
    const g = new THREE.BufferGeometry()
    for (const name of ['position', 'normal', 'uv']) g.setAttribute(name, src.attributes[name].clone())
    g.setIndex(src.index ? src.index.clone() : Array.from({ length: src.attributes.position.count }, (_, i) => i))
    g.applyMatrix4(m4.multiplyMatrices(inverse, mesh.matrixWorld))
    const count = g.attributes.position.count
    if (src.attributes.color) g.setAttribute('color', src.attributes.color.clone())
    else {
      const { r, g: green, b } = (mesh.material as THREE.MeshLambertMaterial).color
      const colors = new Float32Array(count * 3)
      for (let i = 0; i < count; i++) colors.set([r, green, b], i * 3)
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    }
    parts.push(g)
  })
  const merged = mergeGeometries(parts)
  parts.forEach((g) => g.dispose())
  if (!merged) throw new Error('mergeTree: ไม่มีชิ้นส่วน')
  return merged
}

/** ตัวสร้างชิ้นส่วนแบบระบุ "ฐานล่าง" (y0) — เขียนอาคารเป็นรายการชิ้นสั้น ๆ */
export class Builder {
  readonly q: PartFn
  constructor(readonly group: THREE.Object3D) {
    this.q = partsFor(group)
  }

  /** ชิ้นทรงพื้นฐานของ kit วางโดยระบุฐานล่าง */
  box(color: number, x: number, y0: number, z: number, w: number, h: number, d: number, shape: Shape = BOX): THREE.Mesh {
    return this.q(color, x, y0 + h / 2, z, w, h, d, shape)
  }

  private add(geometry: THREE.BufferGeometry, color: number, x: number, y: number, z: number): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, lambert(color))
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    this.group.add(mesh)
    return mesh
  }

  /** กล่องมุมมน */
  rb(color: number, x: number, y0: number, z: number, w: number, h: number, d: number, r = 0.22): THREE.Mesh {
    return this.add(roundedBoxGeometry(w, h, d, r), color, x, y0 + h / 2, z)
  }

  /** หลังคา (ดู roofGeometry) — ry หมุนรอบแกน Y (π/2 = สันตามแกน z หน้าจั่วหันหน้าบ้าน) */
  roof(color: number, x: number, y0: number, z: number, w: number, h: number, d: number, ridge = w, ry = 0): THREE.Mesh {
    const mesh = this.add(roofGeometry(w, h, d, ridge), color, x, y0, z)
    mesh.rotation.y = ry
    return mesh
  }

  /** แผ่นแปะบนผนัง: face = ด้านของอาคาร, off = ระยะผนังจากกลาง, u = ตำแหน่งตามแนวผนัง, t = ความหนาที่ยื่นออก */
  panel(color: number, face: Face, off: number, u: number, y0: number, w: number, h: number, t = 0.08, shape: Shape = BOX): THREE.Mesh {
    const o = off + t / 2
    if (face === 'f') return this.box(color, u, y0, o, w, h, t, shape)
    if (face === 'b') return this.box(color, u, y0, -o, w, h, t, shape)
    if (face === 'r') return this.box(color, o, y0, u, t, h, w, shape)
    return this.box(color, -o, y0, u, t, h, w, shape)
  }

  /** หน้าต่าง: กรอบ + กระจก + ซี่แบ่ง */
  window(face: Face, off: number, u: number, y0: number, w: number, h: number, o: { glass?: number; frame?: number; bar?: number; cols?: number; rows?: number } = {}): void {
    const { glass = 0x76cfd8, frame = 0xf5f2ec, bar = frame, cols = 2, rows = 1 } = o
    this.panel(frame, face, off, u, y0 - 0.07, w + 0.14, h + 0.14, 0.05)
    this.panel(glass, face, off, u, y0, w, h, 0.08)
    for (let i = 1; i < cols; i++) this.panel(bar, face, off, u - w / 2 + (w * i) / cols, y0, 0.05, h, 0.11)
    for (let i = 1; i < rows; i++) this.panel(bar, face, off, u, y0 + (h * i) / rows - 0.025, w, 0.05, 0.11)
  }

  /** ท่อน/คานจากจุดหนึ่งไปอีกจุดหนึ่ง (หน้าตัดสี่เหลี่ยม t) */
  beam(color: number, x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, t = 0.08, shape: Shape = BOX): THREE.Mesh {
    const dir = new THREE.Vector3(x2 - x1, y2 - y1, z2 - z1)
    const len = dir.length()
    const mesh = this.q(color, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, t, len, t, shape)
    mesh.quaternion.setFromUnitVectors(UP, dir.divideScalar(len || 1))
    return mesh
  }

  /** บันไดหน้าบ้าน: n ขั้น ลงไปทาง +z จาก z0 */
  steps(color: number, x: number, z0: number, w: number, n: number, rise = 0.12, run = 0.26): void {
    for (let i = 0; i < n; i++) this.box(color, x, 0, z0 + run * (i + 0.5), w, rise * (n - i), run)
  }

  /** กันสาดผ้าใบลายทาง ยื่นจากผนังหน้า z0 ที่ความสูง y ลาดลง drop */
  awning(x: number, y: number, z0: number, w: number, depth: number, drop: number, c1: number, c2: number, n: number): void {
    const len = Math.hypot(depth, drop)
    const angle = Math.atan2(drop, depth)
    for (let i = 0; i < n; i++) {
      const cx = x - w / 2 + (w * (i + 0.5)) / n
      const c = i % 2 ? c2 : c1
      this.q(c, cx, y - drop / 2, z0 + depth / 2, w / n, 0.06, len).rotation.x = angle
      this.q(c, cx, y - drop - 0.08, z0 + depth, w / n, 0.2, 0.05) // ชายผ้า
    }
  }
}

export type Face = 'f' | 'b' | 'l' | 'r'
