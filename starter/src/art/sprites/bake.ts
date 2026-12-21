// เครื่องมือ pre-render: ถ่ายโมเดล 3D ของเราเองเป็น sprite sheet (ART_DIRECTION_V2 ข้อ 3.5)
// แต่ละช่องถ่ายด้วยกล้อง orthographic มุมเงยคงที่ แสงการ์ตูน 3 ระดับ แล้วเติมเส้นขอบเข้มรอบรูปแบบ 2D
// แถว = ทิศ (0 = หันหน้าเข้ากล้อง แล้วหมุนทีละ 45° ตามเข็มนาฬิกาเมื่อมองจากบน) · คอลัมน์ = เฟรมของท่า เรียงต่อกันทุกท่า
// ชุดของนิ่ง (พืช เศษซาก) ใช้ 1 แถวต่อชิ้น คอลัมน์ = ระยะโต/แบบ
import * as THREE from 'three'

export interface SheetClip {
  /** คอลัมน์แรกของท่านี้ */
  col: number
  frames: number
  /** เฟรมต่อวินาทีเมื่อเล่น (0 = ภาพนิ่ง เลือกเฟรมเอง) */
  fps: number
  loop: boolean
  /** ชุดของนิ่ง: แถวของชิ้นนี้ (ชุดตัวละครไม่ใส่ แถว = ทิศ) */
  row?: number
}

export interface SheetMeta {
  id: string
  /** ขนาดช่อง (px) */
  cell: number
  cols: number
  rows: number
  /** 8 = แถวคือทิศ · 1 = ของนิ่ง */
  directions: number
  /** ความสูงของช่องในโลก (ม.) — แผ่นภาพในเกมต้องสูงเท่านี้ */
  span: number
  /** จุดเท้า (จุดกำเนิดโมเดลบนพื้น) อยู่สูงจากขอบล่างของช่องเป็นสัดส่วนเท่านี้ */
  feet: number
  /** มุมเงยกล้องตอนถ่าย (องศา) */
  elevation: number
  clips: Record<string, SheetClip>
}

export interface FrameSpec {
  clip: string
  frames: number
  fps?: number
  loop?: boolean
  /** จัดท่าของเฟรมที่ i (0…frames−1) */
  pose(obj: THREE.Object3D, i: number): void
}

export interface SheetSpec {
  id: string
  cell?: number
  span: number
  elevation?: number
  /** จุดเท้าสูงจากขอบล่างของช่อง (สัดส่วน; ค่าตั้งต้น 0.16) */
  feet?: number
  /** ชุดตัวละคร: โมเดลเดียว หลายท่า 8 ทิศ */
  actor?: { make(): THREE.Object3D; dispose?(obj: THREE.Object3D): void; frames: FrameSpec[]; directions?: number }
  /** ชุดของนิ่ง: หนึ่งแถวต่อรายการ แต่ละแถวมีหลายช่อง (ระยะโต/แบบ) */
  rows?: { clip: string; cells: (() => THREE.Object3D)[]; dispose?(obj: THREE.Object3D): void }[]
}

const SUPER = 3
const OUTLINE = '#3b2a25'

let gradient: THREE.DataTexture | null = null
function toonGradient(): THREE.DataTexture {
  if (!gradient) {
    gradient = new THREE.DataTexture(new Uint8Array([150, 215, 255]), 3, 1, THREE.RedFormat)
    gradient.minFilter = gradient.magFilter = THREE.NearestFilter
    gradient.needsUpdate = true
  }
  return gradient
}

/** เปลี่ยนวัสดุ Lambert/Phong ของโมเดลเป็นแสงการ์ตูน (คืนฟังก์ชันคืนค่าเดิม) */
function toonify(root: THREE.Object3D): () => void {
  const swapped: [THREE.Mesh, THREE.Material | THREE.Material[]][] = []
  const made = new Map<THREE.Material, THREE.Material>()
  const convert = (m: THREE.Material): THREE.Material => {
    const src = m as THREE.MeshLambertMaterial
    if (!(src.isMeshLambertMaterial || (m as THREE.MeshPhongMaterial).isMeshPhongMaterial)) return m
    let toon = made.get(m)
    if (!toon) {
      toon = new THREE.MeshToonMaterial({ color: src.color, map: src.map, vertexColors: src.vertexColors, transparent: src.transparent, opacity: src.opacity, alphaTest: src.alphaTest, side: src.side, gradientMap: toonGradient() })
      made.set(m, toon)
    }
    return toon
  }
  root.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    swapped.push([mesh, mesh.material])
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(convert) : convert(mesh.material)
  })
  return () => {
    for (const [mesh, material] of swapped) mesh.material = material
    for (const t of made.values()) t.dispose()
  }
}

/** ถ่าย sprite sheet ตาม spec — ต้องมี DOM (WebGL) */
export function bakeSheet(spec: SheetSpec): { canvas: HTMLCanvasElement; meta: SheetMeta } {
  const cell = spec.cell ?? 96
  const elevation = spec.elevation ?? 35
  const directions = spec.actor ? (spec.actor.directions ?? 8) : 1
  const clips: Record<string, SheetClip> = {}
  let cols = 0
  if (spec.actor) for (const f of spec.actor.frames) {
    clips[f.clip] = { col: cols, frames: f.frames, fps: f.fps ?? 0, loop: f.loop ?? false }
    cols += f.frames
  }
  const rowSpecs = spec.rows ?? []
  rowSpecs.forEach((r, i) => {
    clips[r.clip] = { col: 0, frames: r.cells.length, fps: 0, loop: false, row: i }
    cols = Math.max(cols, r.cells.length)
  })
  const rows = spec.actor ? directions : rowSpecs.length

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(1)
  renderer.setSize(cell * SUPER, cell * SUPER)
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xfff6e6, 0xcbb894, 1.5))
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.1)
  sun.position.set(-3, 6, 4)
  scene.add(sun)
  const half = spec.span / 2
  const camera = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, 100)
  const el = THREE.MathUtils.degToRad(elevation)
  // จุดเท้าอยู่ต่ำกว่ากลางช่อง: เล็งกล้องไปที่ความสูง lookY เหนือพื้น
  const feet = spec.feet ?? 0.16
  const lookY = (0.5 - feet) * spec.span / Math.cos(el)
  camera.position.set(0, lookY + Math.sin(el) * 20, Math.cos(el) * 20)
  camera.lookAt(0, lookY, 0)

  const canvas = document.createElement('canvas')
  canvas.width = cols * cell
  canvas.height = rows * cell
  const ctx = canvas.getContext('2d')!
  const small = document.createElement('canvas')
  small.width = small.height = cell
  const sctx = small.getContext('2d')!
  const dark = document.createElement('canvas')
  dark.width = dark.height = cell
  const dctx = dark.getContext('2d')!
  const holder = new THREE.Group()
  scene.add(holder)

  const shoot = (col: number, row: number) => {
    renderer.render(scene, camera)
    sctx.clearRect(0, 0, cell, cell)
    sctx.imageSmoothingQuality = 'high'
    sctx.drawImage(renderer.domElement, 0, 0, cell, cell)
    // เงาดำทั้งรูป → วาดเลื่อน 8 ทิศเป็นเส้นขอบ แล้วทับด้วยรูปจริง
    dctx.globalCompositeOperation = 'source-over'
    dctx.clearRect(0, 0, cell, cell)
    dctx.drawImage(small, 0, 0)
    dctx.globalCompositeOperation = 'source-in'
    dctx.fillStyle = OUTLINE
    dctx.fillRect(0, 0, cell, cell)
    const x = col * cell
    const y = row * cell
    ctx.save()
    ctx.beginPath()
    ctx.rect(x, y, cell, cell)
    ctx.clip()
    for (let i = 0; i < 8; i++) ctx.drawImage(dark, x + Math.cos((i * Math.PI) / 4) * 1.4, y + Math.sin((i * Math.PI) / 4) * 1.4)
    ctx.drawImage(small, x, y)
    ctx.restore()
  }

  if (spec.actor) {
    const obj = spec.actor.make()
    const restore = toonify(obj)
    holder.add(obj)
    let col = 0
    for (const f of spec.actor.frames)
      for (let i = 0; i < f.frames; i++, col++)
        for (let d = 0; d < directions; d++) {
          obj.position.set(0, 0, 0)
          obj.rotation.set(0, 0, 0)
          f.pose(obj, i)
          // ท่าอาจตั้ง rotation.x/z (เอนตัว) ไว้แล้ว: หมุนทิศด้วยตัวครอบ
          holder.rotation.y = (-d * Math.PI * 2) / directions
          obj.updateMatrixWorld(true)
          shoot(col, d)
        }
    holder.rotation.y = 0
    holder.remove(obj)
    restore()
    spec.actor.dispose?.(obj)
  }
  rowSpecs.forEach((r, row) => {
    r.cells.forEach((make, col) => {
      const obj = make()
      const restore = toonify(obj)
      holder.add(obj)
      shoot(col, row)
      holder.remove(obj)
      restore()
      r.dispose?.(obj)
    })
  })
  renderer.dispose()
  renderer.forceContextLoss()
  return { canvas, meta: { id: spec.id, cell, cols, rows, directions, span: spec.span, feet, elevation, clips } }
}
