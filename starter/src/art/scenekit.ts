// ชุดประกอบฉากโซน: พื้นแบน (ทางเท้า ถนน ลาน) ผืนหญ้า และตัวช่วย InstancedMesh สำหรับของที่ซ้ำ
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Builder, mergeTree } from './build'
import { grassTexture } from './grass'

export type XZ = readonly [x: number, z: number]

/** พื้นแบนหลายแผ่นรวมเป็น mesh เดียว (สีต่อจุด, UV = พิกัดโลก ÷ 2 ม.) */
export class Flat {
  private pos: number[] = []
  private col: number[] = []
  private uv: number[] = []
  private idx: number[] = []
  private c = new THREE.Color()

  quad(a: XZ, b: XZ, c: XZ, d: XZ, y: number, color: number): void {
    const base = this.pos.length / 3
    this.c.setHex(color)
    for (const p of [a, b, c, d]) {
      this.pos.push(p[0], y, p[1])
      this.col.push(this.c.r, this.c.g, this.c.b)
      this.uv.push(p[0] / 2, p[1] / 2)
    }
    const s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    if (s < 0) this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
    else this.idx.push(base, base + 2, base + 1, base, base + 3, base + 2)
  }

  rect(x0: number, z0: number, x1: number, z1: number, y: number, color: number): void {
    this.quad([x0, z0], [x0, z1], [x1, z1], [x1, z0], y, color)
  }

  /** แถบระหว่างเส้นโค้งสองเส้น (ฟังก์ชันคืนจุดตามมุมองศา) */
  band(inner: (deg: number) => XZ, outer: (deg: number) => XZ, y: number, color: (i: number) => number | null, segments = 72, from = 0, to = 360): void {
    for (let i = 0; i < segments; i++) {
      const c = color(i)
      if (c === null) continue
      const t0 = from + ((to - from) * i) / segments
      const t1 = from + ((to - from) * (i + 1)) / segments
      this.quad(inner(t0), outer(t0), outer(t1), inner(t1), y, c)
    }
  }

  /** ถนน/ทางตรงจากจุดหนึ่งไปอีกจุด กว้าง w */
  strip(a: XZ, b: XZ, w: number, y: number, color: number): void {
    const dx = b[0] - a[0]
    const dz = b[1] - a[1]
    const len = Math.hypot(dx, dz) || 1
    const nx = (-dz / len) * (w / 2)
    const nz = (dx / len) * (w / 2)
    this.quad([a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz], y, color)
  }

  /** เส้นประกลางถนน */
  dashes(a: XZ, b: XZ, w: number, y: number, color: number, dash = 1.1, gap = 1.3): void {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    const at = (t: number): XZ => [a[0] + ((b[0] - a[0]) * t) / len, a[1] + ((b[1] - a[1]) * t) / len]
    for (let t = gap; t + dash < len; t += dash + gap) this.strip(at(t), at(t + dash), w, y, color)
  }

  get triangles(): number {
    return this.idx.length / 3
  }

  build(material: THREE.Material, name: string): THREE.Mesh {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    const normals = new Float32Array(this.pos.length)
    for (let i = 1; i < normals.length; i += 3) normals[i] = 1
    g.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
    g.setIndex(this.idx)
    const mesh = new THREE.Mesh(g, material)
    mesh.receiveShadow = true
    mesh.name = name
    return mesh
  }
}

/** ลายแผ่นปูทางเท้า: เส้นร่องจาง ๆ แบบก่ออิฐสลับ (1 รอบ = 2×2 ม. → แผ่นละ 1×1 ม.) */
export function tileTexture(): THREE.CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = 'rgba(255,244,230,0.6)'
  ctx.fillRect(4, 4, 56, 56)
  ctx.fillRect(100, 68, 28, 56)
  ctx.fillRect(0, 68, 28, 56)
  ctx.strokeStyle = 'rgba(150,120,95,0.42)'
  ctx.lineWidth = 3
  ctx.beginPath()
  for (const y of [0, 64, 128]) {
    ctx.moveTo(0, y)
    ctx.lineTo(size, y)
  }
  for (const x of [0, 64, 128]) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x, 64)
  }
  for (const x of [32, 96]) {
    ctx.moveTo(x, 64)
    ctx.lineTo(x, 128)
  }
  ctx.stroke()
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.anisotropy = 4
  return texture
}

/** ผืนดินหญ้าเป็นกล่องหนา (ด้านบนที่ y=0) หลายผืนรวมเป็น mesh เดียว ลายหญ้าต่อเนื่องตามพิกัดโลก */
export function grassLand(rects: readonly (readonly [x0: number, z0: number, x1: number, z1: number])[], thickness = 1.3): THREE.Mesh {
  const parts = rects.map(([x0, z0, x1, z1]) => {
    const g = new THREE.BoxGeometry(x1 - x0, thickness, z1 - z0)
    g.translate((x0 + x1) / 2, -thickness / 2, (z0 + z1) / 2)
    const pos = g.attributes.position
    const uv = g.attributes.uv
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 9 + pos.getY(i) * 0.2, pos.getZ(i) / 9 + pos.getY(i) * 0.2)
    return g
  })
  const texture = grassTexture()
  texture.repeat.set(1, 1)
  const mesh = new THREE.Mesh(mergeGeometries(parts)!, new THREE.MeshLambertMaterial({ map: texture }))
  parts.forEach((g) => g.dispose())
  mesh.receiveShadow = true
  mesh.name = 'land'
  return mesh
}

export interface Placement {
  x: number
  z: number
  y?: number
  /** องศารอบแกน Y */
  rot?: number
  scale?: number
  /** ยืดเฉพาะแกน x (กระบะยาว) */
  stretch?: number
  /** สีย้อมต่อชิ้น (คูณกับสีของ geometry) */
  tint?: number
}

/** ของที่ซ้ำกันหลายชิ้น → InstancedMesh เดียว (1 draw call) จากตัวสร้างชิ้นส่วน */
export function instanced(name: string, build: (b: Builder) => void, places: readonly Placement[], material: THREE.Material, castShadow = true): THREE.InstancedMesh {
  const temp = new THREE.Group()
  build(new Builder(temp))
  const geometry = mergeTree(temp)
  const mesh = new THREE.InstancedMesh(geometry, material, places.length)
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const up = new THREE.Vector3(0, 1, 0)
  const color = new THREE.Color()
  places.forEach((p, i) => {
    const s = p.scale ?? 1
    q.setFromAxisAngle(up, ((p.rot ?? 0) * Math.PI) / 180)
    m.compose(new THREE.Vector3(p.x, p.y ?? 0, p.z), q, new THREE.Vector3(s * (p.stretch ?? 1), s, s))
    mesh.setMatrixAt(i, m)
    if (places.some((x) => x.tint !== undefined)) mesh.setColorAt(i, color.setHex(p.tint ?? 0xffffff))
  })
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  mesh.castShadow = castShadow
  mesh.receiveShadow = true
  mesh.name = name
  mesh.computeBoundingSphere()
  return mesh
}

/** สร้างกลุ่มย่อยที่ย้าย/หมุนได้ แล้วปั้นชิ้นส่วนในพิกัดของกลุ่มนั้น (ใช้กับของประกอบที่วางเฉียง) */
export function placed(parent: THREE.Object3D, x: number, z: number, rotDeg: number, build: (b: Builder) => void, y = 0): THREE.Group {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.rotation.y = (rotDeg * Math.PI) / 180
  parent.add(g)
  build(new Builder(g))
  return g
}

/** เลขสุ่มคงที่จากลำดับ (0..1) */
export const hash01 = (n: number): number => ((Math.imul(n + 1, 2654435761) >>> 0) % 100000) / 100000

export function triangleCountOf(o: THREE.Object3D): number {
  let n = 0
  o.traverse((c) => {
    const mesh = c as THREE.InstancedMesh
    if (!mesh.isMesh) return
    const g = mesh.geometry
    n += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (mesh.isInstancedMesh ? mesh.count : 1)
  })
  return n
}

/** เนินฉากหลัง 1 ลูก: [x, z, กว้าง, สูง, สี] */
export type Hill = readonly [x: number, z: number, width: number, height: number, color: number]

/**
 * เนินเขาฉากหลังแบบมน: แต่ละลูกเป็นโดมครึ่งทรงกลมละเอียด 3 ก้อนซ้อนเหลื่อมกัน (ยอดหลัก + ไหล่ซ้ายขวา)
 * ใช้ normal แบบเรียบของทรงกลม (ไม่มีหน้าตัดเหลี่ยม) ไล่สีจากตีนเนินเข้มไปยอดอ่อน รวมเป็น mesh เดียว (1 draw call ไม่ทอด/รับเงา)
 */
export function softHills(hills: readonly Hill[]): THREE.Mesh {
  const dome = new THREE.SphereGeometry(0.5, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2)
  const parts: THREE.BufferGeometry[] = []
  const m = new THREE.Matrix4()
  const base = new THREE.Color()
  const top = new THREE.Color()
  const c = new THREE.Color()
  hills.forEach(([x, z, w, h, color], i) => {
    const lobes: [number, number, number, number][] = [
      [0, 0, 1, 1],
      [-0.36, 0.12, 0.72, 0.62 + hash01(i * 7) * 0.14],
      [0.38, -0.08, 0.66, 0.5 + hash01(i * 7 + 3) * 0.18],
    ]
    for (const [dx, dz, sw, sh] of lobes) {
      const g = dome.clone()
      // สูง = h (โดมรัศมี 0.5 จึงคูณ 2) · ลึก 0.8 ของกว้างให้ดูเป็นเนินยาว
      m.makeScale(w * sw, h * sh * 2, w * sw * 0.8).setPosition(x + dx * w, -0.5, z + dz * w)
      g.applyMatrix4(m)
      // scale ไม่เท่ากันทุกแกน: คำนวณ normal ใหม่ให้เรียบตามผิวจริง
      g.computeVertexNormals()
      const pos = g.attributes.position
      const colors = new Float32Array(pos.count * 3)
      base.setHex(color).multiplyScalar(0.86)
      top.setHex(color).lerp(c.setHex(0xe8f6c8), 0.34)
      for (let v = 0; v < pos.count; v++) {
        const k = Math.min(1, Math.max(0, pos.getY(v) / (h * sh)))
        c.copy(base).lerp(top, k * k).toArray(colors, v * 3)
      }
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
      g.deleteAttribute('uv')
      parts.push(g)
    }
  })
  dome.dispose()
  const merged = mergeGeometries(parts)
  parts.forEach((g) => g.dispose())
  const mesh = new THREE.Mesh(merged, new THREE.MeshLambertMaterial({ vertexColors: true }))
  mesh.name = 'hills'
  return mesh
}
