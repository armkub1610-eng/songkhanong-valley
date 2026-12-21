// เวทีประกอบฉากโซนธรรมชาติ (B, C, E): ผืนดินเจาะช่องน้ำ ทางดิน ของชิ้นเดียวรวม mesh ของซ้ำเป็น InstancedMesh ป่าและเนินเขาฉากหลัง
// ใช้ร่วมกันทุกโซนเพื่อให้แต่ละโซนเขียนสั้น ๆ เป็นรายการตำแหน่ง
import * as THREE from 'three'
import { Builder, mergeTree } from './build'
import * as buildings from './models/buildings'
import * as props from './props'
import { Flat, grassLand, hash01, instanced, softHills, triangleCountOf, type Hill, type Placement, type XZ } from './scenekit'
import type { Box, Lot, Rect } from './town/layout'
import { WATER_STYLE, createArtWater, createFalls, createMist, createPool, floatingMaterial, shoreMask, type ArtWater, type FallSpec, type MistSpec, type WaterStyle } from './water'

export type Area = readonly [x0: number, z0: number, x1: number, z1: number]

/** ของชิ้นเดียวในฉาก: ตำแหน่ง + ตัวปั้น + ครึ่งขนาดกล่องชน (ไม่ใส่ = เดินทะลุได้) */
export interface Fixture {
  x: number
  z: number
  y?: number
  rot?: number
  half?: [number, number]
  /** ของลอยน้ำ (ใบบัว): ขยับตามคลื่น */
  float?: boolean
  build: (b: Builder) => void
}
/** ของตกแต่งขนาดอาคาร (ชิ้นงานหมวด buildings ที่เดินเข้าไม่ได้) */
export interface Decor {
  asset: string
  x: number
  z: number
  rot?: number
  half: [number, number]
}

export const DIRT = 0xe2c48e
export const SAND = 0xf1dca6
export const MUD = 0xa9825c

export const rectOfArea = ([x0, z0, x1, z1]: Area): Rect => ({ at: [(x0 + x1) / 2, (z0 + z1) / 2], size: [x1 - x0, z1 - z0] })
export const inArea = (x: number, z: number, [x0, z0, x1, z1]: Area, pad = 0): boolean => x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad

export function doorsOf(lots: Lot[], out = 3.4): Record<string, [number, number]> {
  return Object.fromEntries(lots.map((l) => {
    const r = (l.rot * Math.PI) / 180
    return [l.id, [l.at[0] + Math.sin(r) * out, l.at[1] + Math.cos(r) * out] as [number, number]]
  }))
}

/** กล่องชนจากรายการของในฉาก: ต้นไม้/หิน (รัศมี) ของชิ้นเดียว ของตกแต่งขนาดอาคาร */
export function collidersOf(o: { posts?: readonly (readonly [number, number, number])[]; fixtures?: readonly Fixture[]; decor?: readonly Decor[]; fences?: readonly (readonly [XZ, XZ])[] }): Box[] {
  const out: Box[] = []
  for (const [x, z, r] of o.posts ?? []) out.push({ at: [x, 1.5, z], half: [r, 1.5, r] })
  for (const f of o.fixtures ?? []) if (f.half) out.push({ at: [f.x, 1, f.z], half: [f.half[0], 1, f.half[1]], rot: f.rot ?? 0 })
  for (const d of o.decor ?? []) out.push({ at: [d.x, 1.5, d.z], half: [d.half[0], 1.5, d.half[1]], rot: d.rot ?? 0 })
  for (const [a, b] of o.fences ?? []) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    out.push({ at: [(a[0] + b[0]) / 2, 0.6, (a[1] + b[1]) / 2], half: [len / 2, 0.6, 0.12], rot: (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI })
  }
  return out
}

/** แบ่งรั้วเป็นช่วง ๆ ละราว 2 ม. (ตำแหน่ง + มุมของแผงรั้วแต่ละช่วง) */
export function fencePanels(runs: readonly (readonly [XZ, XZ])[]): Placement[] {
  const out: Placement[] = []
  for (const [a, b] of runs) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.max(1, Math.round(len / 2))
    const rot = (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n
      out.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, rot, stretch: len / n / 2 })
    }
  }
  return out
}

/** วงรั้ว (หลายเหลี่ยม) เว้นช่องประตูที่มุม gateDeg กว้าง gate องศา */
export function fenceRing(cx: number, cz: number, rx: number, rz: number, segments = 16, gateDeg = 90, gate = 0): [XZ, XZ][] {
  const out: [XZ, XZ][] = []
  const p = (i: number): XZ => [cx + rx * Math.cos((i / segments) * Math.PI * 2), cz + rz * Math.sin((i / segments) * Math.PI * 2)]
  for (let i = 0; i < segments; i++) {
    const mid = ((i + 0.5) / segments) * 360
    if (gate && Math.abs(((mid - gateDeg + 540) % 360) - 180) < gate / 2) continue
    out.push([p(i), p(i + 1)])
  }
  return out
}

export class Stage {
  readonly fixed = new THREE.Group()
  readonly b = new Builder(this.fixed)
  readonly ground = new Flat()
  readonly lambert = new THREE.MeshLambertMaterial({ vertexColors: true })
  private disposables: { dispose(): void }[] = [this.lambert]
  private water: ArtWater | null = null
  private waterAreas: readonly Area[] = []
  private extent = 140
  private foamAt: [number, number, number][] = []
  private readonly floating = new THREE.Group()
  private fallSpecs: FallSpec[] = []
  private mistSpecs: MistSpec[] = []
  private pools: [number, number, number, number, WaterStyle][] = []
  private ring: [number, number, number] | null = null
  /** ชิ้นที่ฝั่งระบบต้องขยับเอง (เช่น ประตูรั้วบ่อ) คืนผ่าน finish().parts */
  readonly parts: Record<string, THREE.Object3D> = {}
  /** ชุดสีและทิศไหลของผืนน้ำหลักของโซน */
  waterStyle: WaterStyle = WATER_STYLE.canal

  constructor(readonly root: THREE.Group) {}

  /** ผืนหญ้าทั้งโซน เจาะช่องตามเขตน้ำ (สี่เหลี่ยมแกนตรง) แล้ววางผิวน้ำ */
  land(water: readonly Area[], extent = 140): void {
    const cut = (i: 0 | 1) => [...new Set([-extent, extent, ...water.flatMap((w) => [w[i], w[i + 2]])])].sort((a, b) => a - b)
    const xs = cut(0)
    const zs = cut(1)
    const rects: [number, number, number, number][] = []
    for (let i = 0; i < xs.length - 1; i++)
      for (let j = 0; j < zs.length - 1; j++) {
        const cx = (xs[i] + xs[i + 1]) / 2
        const cz = (zs[j] + zs[j + 1]) / 2
        if (!water.some((w) => inArea(cx, cz, w))) rects.push([xs[i], zs[j], xs[i + 1], zs[j + 1]])
      }
    const land = grassLand(rects)
    this.root.add(land)
    this.disposables.push(land.geometry, land.material as THREE.Material, (land.material as THREE.MeshLambertMaterial).map!)
    this.waterAreas = water
    this.extent = extent
  }

  /** ให้มีฟองขาวล้อมสิ่งที่ตั้งอยู่ในน้ำ (หิน เสา เรือ) */
  foam(x: number, z: number, radius: number): void {
    this.foamAt.push([x, z, radius])
  }
  /** สายน้ำตก (รวมทุกสายเป็น 1 draw call) */
  falls(...specs: FallSpec[]): void {
    this.fallSpecs.push(...specs)
  }
  /** ไอน้ำ/ละอองน้ำ (รวมทั้งโซนเป็น 1 draw call ไม่เกิน 300 อนุภาค) */
  mist(...specs: MistSpec[]): void {
    this.mistSpecs.push(...specs)
  }
  /** บ่อกลมระดับคงที่ (บ่อน้ำอุ่น) */
  pool(x: number, y: number, z: number, radius: number, style: WaterStyle): void {
    this.pools.push([x, y, z, radius, style])
  }
  /** ชิ้นแยกที่ฝั่งระบบขยับเอง: จุดหมุนอยู่ที่ (x, z) รวมเป็น mesh เดียวใต้ Group ชื่อ name */
  part(name: string, x: number, z: number, build: (b: Builder) => void, userData: Record<string, unknown> = {}): THREE.Group {
    const pivot = new THREE.Group()
    pivot.name = name
    pivot.position.set(x, 0, z)
    pivot.userData = userData
    const tree = new THREE.Group()
    build(new Builder(tree))
    const mesh = new THREE.Mesh(mergeTree(tree), this.lambert)
    mesh.castShadow = true
    pivot.add(mesh)
    this.disposables.push(mesh.geometry)
    this.parts[name] = pivot
    return pivot
  }
  /** วงกระเพื่อมบนผืนน้ำหลัก (ใต้น้ำตก) */
  ripple(x: number, z: number, radius: number): void {
    this.ring = [x, z, radius]
  }

  /** ทางเดินตามจุดต่อเนื่อง (มุมมนด้วยแผ่นกลมที่ข้อต่อ) */
  path(points: readonly XZ[], width = 2.2, color = DIRT, y = 0.02): void {
    points.forEach((p, i) => {
      if (i) this.ground.strip(points[i - 1], p, width, y, color)
      this.patch(p[0], p[1], width / 2, width / 2, color, y, 10)
    })
  }

  /** แผ่นพื้นวงรี (ลานดิน หาดทราย ลานหิน) */
  patch(x: number, z: number, rx: number, rz: number, color: number, y = 0.016, segments = 20): void {
    this.ground.band(() => [x, z], (d) => [x + rx * Math.cos((d * Math.PI) / 180), z + rz * Math.sin((d * Math.PI) / 180)], y, () => color, segments)
  }

  place(f: Fixture): void {
    const g = new THREE.Group()
    g.position.set(f.x, f.y ?? 0, f.z)
    g.rotation.y = ((f.rot ?? 0) * Math.PI) / 180
    ;(f.float ? this.floating : this.fixed).add(g)
    f.build(new Builder(g))
  }

  decor(d: Decor): void {
    const obj = buildings.make(d.asset)
    obj.position.set(d.x, 0, d.z)
    obj.rotation.y = ((d.rot ?? 0) * Math.PI) / 180
    this.root.add(obj)
    this.disposables.push({ dispose: () => buildings.dispose(obj) })
  }

  many(name: string, build: (b: Builder) => void, places: readonly Placement[], shadow = true): void {
    if (!places.length) return
    const mesh = instanced(name, build, places, this.lambert, shadow)
    this.root.add(mesh)
    this.disposables.push(mesh.geometry, mesh)
  }

  /** สะพานไม้แกนตรง (พื้น + ราวสองข้าง) */
  bridge([x0, z0, x1, z1]: Area, alongX: boolean): void {
    const b = this.b
    const cx = (x0 + x1) / 2
    const cz = (z0 + z1) / 2
    b.box(0xc98a4c, cx, -0.3, cz, x1 - x0 + (alongX ? 1 : 0), 0.315, z1 - z0 + (alongX ? 0 : 1))
    for (const s of [-1, 1]) {
      if (alongX) {
        const z = s > 0 ? z1 : z0
        b.box(0xb5743c, cx, 0.6, z, x1 - x0, 0.1, 0.12)
        for (const x of [x0, cx, x1]) b.box(0xb5743c, x, -0.8, z, 0.24, 1.8, 0.24)
      } else {
        const x = s > 0 ? x1 : x0
        b.box(0xb5743c, x, 0.6, cz, 0.12, 0.1, z1 - z0)
        for (const z of [z0, cz, z1]) b.box(0xb5743c, x, -0.8, z, 0.24, 1.8, 0.24)
      }
    }
  }

  /** ป่า ปาล์ม และเนินเขาฉากหลังรอบเขตเดิน size (เว้นจุดที่ skip คืน true เช่น ทะเล) */
  backdrop(size: readonly [number, number], skip: (x: number, z: number) => boolean = () => false, hillSides: ('n' | 's' | 'e' | 'w')[] = ['n', 'e', 'w']): void {
    const hw = size[0] / 2
    const hd = size[1] / 2
    const forest: Placement[] = []
    const palms: Placement[] = []
    let n = 0
    const tree = (x: number, z: number) => {
      const i = n++
      if (skip(x, z)) return
      if (i % 5 === 4) palms.push({ x, z, rot: i * 47, scale: 1.1 + hash01(i) * 0.4 })
      else forest.push({ x, z, y: -0.1, rot: i * 61, scale: 1.5 + hash01(i * 3) * 0.9, tint: [0xffffff, 0xd9f0c8, 0xeaffd0, 0xc8e6b4][i % 4] })
    }
    for (let x = -hw - 12; x <= hw + 12; x += 4.1) {
      for (const s of [-1, 1]) {
        tree(x + hash01(n) * 1.5, s * (hd + 3.5 + (n % 3) * 2.6))
        tree(x + 2 + hash01(n) * 1.5, s * (hd + 10 + (n % 2) * 3))
      }
    }
    for (let z = -hd; z <= hd; z += 4.3) {
      for (const s of [-1, 1]) {
        tree(s * (hw + 3.5 + (n % 3) * 2.6), z + hash01(n) * 1.5)
        tree(s * (hw + 10 + (n % 2) * 3), z + 2 + hash01(n) * 1.5)
      }
    }
    this.many('forest', (t) => props.streetTree(t, false, null), forest, false)
    this.many('palms', props.palm, palms, false)
    const hills: Hill[] = []
    if (hillSides.includes('n')) for (const [x, w, h, c] of [[-70, 60, 26, 0x4f9f58], [-22, 70, 30, 0x5fae8a], [30, 64, 24, 0x4f9f58], [82, 58, 28, 0x5fae8a]]) hills.push([x, -hd - 60, w, h, c])
    if (hillSides.includes('s')) for (const [x, w, h, c] of [[-60, 60, 22, 0x4f9f58], [10, 70, 26, 0x5fae8a], [70, 58, 22, 0x4f9f58]]) hills.push([x, hd + 62, w, h, c])
    if (hillSides.includes('w')) for (const [z, w, h] of [[-30, 50, 22], [34, 48, 18]]) hills.push([-hw - 62, z, w, h, 0x5aa860])
    if (hillSides.includes('e')) for (const [z, w, h] of [[-24, 52, 22], [40, 50, 18]]) hills.push([hw + 62, z, w, h, 0x5aa860])
    if (hills.length) {
      const mesh = softHills(hills)
      this.root.add(mesh)
      this.disposables.push(mesh.geometry, mesh.material as THREE.Material)
    }
  }

  finish(): { update(time: number, tide: number): void; waterTime(): number; waterLevel(): number; dispose(): void; triangles(): number; parts: Record<string, THREE.Object3D> } {
    // ผืนน้ำหลัก + แผนที่ตลิ่ง (ฟองตามขอบน้ำ สะพาน และของที่ตั้งในน้ำ)
    const areas = this.waterAreas
    const mask = shoreMask((x, z) => !areas.some((w) => inArea(x, z, w)), [-64, -64, 64, 64], 384, this.foamAt)
    this.water = createArtWater(this.root, 2 * this.extent - 60, this.waterStyle, mask)
    this.disposables.push(this.water)
    if (this.ring) this.water.setRing(...this.ring)
    const uTime = this.water.uTime
    for (const [x, y, z, r, style] of this.pools) this.disposables.push(createPool(this.root, x, y, z, r, style, uTime))
    if (this.fallSpecs.length) {
      const falls = createFalls(this.fallSpecs, uTime)
      this.root.add(falls)
      this.disposables.push(falls.geometry, falls.material as THREE.Material)
    }
    if (this.mistSpecs.length) {
      const mist = createMist(this.mistSpecs, uTime)
      this.root.add(mist)
      this.disposables.push(mist.geometry, mist.material as THREE.Material)
    }
    if (this.floating.children.length) {
      const material = floatingMaterial(uTime)
      const floating = new THREE.Mesh(mergeTree(this.floating), material)
      floating.name = 'floating'
      this.root.add(floating)
      this.disposables.push(floating.geometry, material)
    }
    const ground = this.ground.build(this.lambert, 'ground')
    const fixed = new THREE.Mesh(mergeTree(this.fixed), this.lambert)
    fixed.castShadow = fixed.receiveShadow = true
    fixed.name = 'zone-props'
    this.root.add(ground, fixed)
    this.disposables.push(ground.geometry, fixed.geometry)
    const count = triangleCountOf(this.root)
    const water = this.water
    const root = this.root
    const disposables = this.disposables
    const parts = this.parts
    for (const o of Object.values(parts)) root.add(o)
    return {
      parts,
      update: (t, tide) => water?.update(t, tide),
      waterTime: () => water?.time() ?? 0,
      waterLevel: () => water?.mesh.position.y ?? 0,
      triangles: () => count,
      dispose() {
        for (const d of disposables) d.dispose()
        root.clear()
      },
    }
  }
}
