// เครื่องมือ pre-render ของฟาร์ม 2D (docs/tasks/remodel-2d-farm.md เฟส 3): ถ่ายโมเดลตัวละคร/สัตว์ทรงมนของเราเองเป็น sprite sheet 8 ทิศ
// ต่อยอดจาก art/sprites/bake.ts ของ feat/art — ไม่ปัดสีเข้าพาเลตหม่น ใช้สีสดตามพาเลตของงานนี้
// แต่ละช่องถ่ายด้วยกล้อง orthographic มุมเงยคงที่ แสงการ์ตูน 3 ระดับ แล้วเติมเส้นขอบเข้มรอบรูปแบบ 2D
// แถว = ทิศ (0 = หันหน้าเข้ากล้อง แล้วหมุนทีละ 45° ตามเข็มนาฬิกาเมื่อมองจากบน) · คอลัมน์ = เฟรมของท่า เรียงต่อกันทุกท่า
// ชุดของนิ่ง (พืช เศษซาก) ใช้ 1 แถวต่อชิ้น คอลัมน์ = ระยะโต/แบบ
import * as THREE from 'three'
/** สีเส้นขอบ 1 พิกเซล (น้ำตาลเข้มอุ่น) และพิกเซลต่อเมตรของโลก 2D (data/look2d) */
const OUTLINE_COLOR = 0x3a2a26
const PX_PER_METRE = 32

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

/** แต้มพิกเซลด้วยมือในช่อง (หลังถ่ายและเติมเส้นขอบแล้ว) — พิกัดเป็นพิกเซลของช่อง */
export interface PixelArt {
  size: number
  set(x: number, y: number, color: number): void
  filled(x: number, y: number): boolean
  clear(): void
}

export interface SheetSpec {
  id: string
  /** ขนาดช่อง (px) — ความสูงในโลก span = cell / PX_PER_METRE เสมอ เพื่อให้ 1 พิกเซล sprite = 1 พิกเซลจอ */
  cell: number
  /** พิกเซลต่อเมตรของโมเดลตอนถ่าย (ค่าตั้งต้น PX_PER_METRE = ขนาดจริงในโลก) */
  density?: number
  elevation?: number
  /** จุดเท้าสูงจากขอบล่างของช่อง (สัดส่วน; ค่าตั้งต้น 0.16) */
  feet?: number
  /** ชุดตัวละคร: โมเดลเดียว หลายท่า 8 ทิศ */
  actor?: { make(): THREE.Object3D; dispose?(obj: THREE.Object3D): void; frames: FrameSpec[]; directions?: number }
  /** ชุดของนิ่ง: หนึ่งแถวต่อรายการ แต่ละแถวมีหลายช่อง (ระยะโต/แบบ) */
  rows?: { clip: string; cells: (() => THREE.Object3D)[]; touch?(col: number, art: PixelArt): void; dispose?(obj: THREE.Object3D): void }[]
}

const SUPER = 4
const OUT = [(OUTLINE_COLOR >> 16) & 255, (OUTLINE_COLOR >> 8) & 255, OUTLINE_COLOR & 255]

let gradient: THREE.DataTexture | null = null
function toonGradient(): THREE.DataTexture {
  if (!gradient) {
    gradient = new THREE.DataTexture(new Uint8Array([188, 255]), 2, 1, THREE.RedFormat)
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
  const cell = spec.cell
  const span = cell / PX_PER_METRE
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

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true })
  renderer.setPixelRatio(1)
  renderer.setSize(cell * SUPER, cell * SUPER)
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xfff6e6, 0xcbb894, 1.5))
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.1)
  sun.position.set(-3, 6, 4)
  scene.add(sun)
  // ขนาดภาพที่ถ่าย (เมตรของโมเดล) อาจต่างจากขนาดในโลก
  const shot = cell / (spec.density ?? PX_PER_METRE)
  const half = shot / 2
  const camera = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, 100)
  const el = THREE.MathUtils.degToRad(elevation)
  // จุดเท้าอยู่ต่ำกว่ากลางช่อง: เล็งกล้องไปที่ความสูง lookY เหนือพื้น
  const feet = spec.feet ?? 0.16
  const lookY = (0.5 - feet) * shot / Math.cos(el)
  camera.position.set(0, lookY + Math.sin(el) * 20, Math.cos(el) * 20)
  camera.lookAt(0, lookY, 0)

  const canvas = document.createElement('canvas')
  canvas.width = cols * cell
  canvas.height = rows * cell
  const ctx = canvas.getContext('2d')!
  const big = document.createElement('canvas')
  big.width = big.height = cell * SUPER
  const bctx = big.getContext('2d', { willReadFrequently: true })!
  const holder = new THREE.Group()
  scene.add(holder)

  // ถ่ายใหญ่ 4 เท่า → ย่อเองทีละพิกเซล (ทึบเมื่อจุดย่อยทึบเกินครึ่ง สี = เฉลี่ยของจุดย่อยที่ทึบ) → ปัดสีเข้าพาเลต → เส้นขอบเข้ม 1 พิกเซล
  const shoot = (col: number, row: number, touch?: (col: number, art: PixelArt) => void) => {
    renderer.render(scene, camera)
    bctx.clearRect(0, 0, big.width, big.height)
    bctx.drawImage(renderer.domElement, 0, 0)
    const src = bctx.getImageData(0, 0, big.width, big.height).data
    const out = ctx.createImageData(cell, cell)
    const px = out.data
    for (let y = 0; y < cell; y++)
      for (let x = 0; x < cell; x++) {
        let r = 0, g = 0, b = 0, n = 0
        for (let sy = 0; sy < SUPER; sy++)
          for (let sx = 0; sx < SUPER; sx++) {
            const i = ((y * SUPER + sy) * big.width + x * SUPER + sx) * 4
            if (src[i + 3] > 127) { r += src[i]; g += src[i + 1]; b += src[i + 2]; n++ }
          }
        if (n * 2 < SUPER * SUPER) continue
        const o = (y * cell + x) * 4
        px[o] = r / n; px[o + 1] = g / n; px[o + 2] = b / n; px[o + 3] = 255
      }
    // ลบจุดเดี่ยวที่สีเพี้ยนจากเพื่อนบ้านนิดเดียว (รอยแสงของโมเดล) ให้เป็นปื้นสีเรียบแบบภาพวาด — จุดที่ต่างชัด เช่น ตา เก็บไว้
    const flat = px.slice()
    for (let y = 1; y < cell - 1; y++)
      for (let x = 1; x < cell - 1; x++) {
        const o = (y * cell + x) * 4
        if (!flat[o + 3]) continue
        const key = (at: number) => (flat[at + 3] ? (flat[at] << 16) | (flat[at + 1] << 8) | flat[at + 2] : -1)
        const around = [o - 4, o + 4, o - cell * 4, o + cell * 4].map(key)
        const own = key(o)
        if (around.includes(own)) continue
        const common = around.find((k) => k >= 0 && around.filter((v) => v === k).length >= 2)
        if (common === undefined) continue
        const lum = (k: number) => ((k >> 16) & 255) * 0.3 + ((k >> 8) & 255) * 0.59 + (k & 255) * 0.11
        if (Math.abs(lum(common) - lum(own)) < 45) { px[o] = (common >> 16) & 255; px[o + 1] = (common >> 8) & 255; px[o + 2] = common & 255 }
      }
    const solid = new Uint8Array(cell * cell)
    for (let p = 0; p < solid.length; p++) solid[p] = px[p * 4 + 3] ? 1 : 0
    for (let y = 0; y < cell; y++)
      for (let x = 0; x < cell; x++) {
        const p = y * cell + x
        if (solid[p]) continue
        if ((x > 0 && solid[p - 1]) || (x < cell - 1 && solid[p + 1]) || (y > 0 && solid[p - cell]) || (y < cell - 1 && solid[p + cell])) {
          px[p * 4] = OUT[0]; px[p * 4 + 1] = OUT[1]; px[p * 4 + 2] = OUT[2]; px[p * 4 + 3] = 255
        }
      }
    touch?.(col, {
      size: cell,
      set(x, y, color) {
        if (x < 0 || y < 0 || x >= cell || y >= cell) return
        const o = (y * cell + x) * 4
        px[o] = (color >> 16) & 255; px[o + 1] = (color >> 8) & 255; px[o + 2] = color & 255; px[o + 3] = 255
      },
      filled: (x, y) => x >= 0 && y >= 0 && x < cell && y < cell && px[(y * cell + x) * 4 + 3] > 0,
      clear: () => { px.fill(0) },
    })
    ctx.putImageData(out, col * cell, row * cell)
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
      shoot(col, row, r.touch)
      holder.remove(obj)
      restore()
      r.dispose?.(obj)
    })
  })
  renderer.dispose()
  renderer.forceContextLoss()
  return { canvas, meta: { id: spec.id, cell, cols, rows, directions, span, feet, elevation, clips } }
}

/** ความสูงส่วนทึบ (px) ของช่องแรกในแต่ละทิศ — ใช้ปรับขนาดให้ตรงสัดส่วนเฟส 3 */
export function opaqueHeight(canvas: HTMLCanvasElement, cell: number, rows: number): number {
  const data = canvas.getContext('2d')!.getImageData(0, 0, cell, rows * cell).data
  let best = 0
  for (let r = 0; r < rows; r++) {
    let top = -1, bottom = -1
    for (let y = 0; y < cell; y++)
      for (let x = 0; x < cell; x++)
        if (data[((r * cell + y) * cell + x) * 4 + 3]) { if (top < 0) top = y; bottom = y }
    if (top >= 0) best = Math.max(best, bottom - top + 1)
  }
  return best
}

/** พิกเซลต่อเมตรที่ทำให้ตัวสูง fit พิกเซล (วัดจากท่าแรก ทุกทิศ) */
export function fitDensity(spec: SheetSpec, fit: number): number {
  const trial = bakeSheet({ ...spec, cell: 128, density: 30, actor: spec.actor && { ...spec.actor, frames: spec.actor.frames.slice(0, 1).map((f) => ({ ...f, frames: 1 })) } })
  return (30 * fit) / Math.max(1, opaqueHeight(trial.canvas, 128, trial.meta.rows))
}

export function bakeFitted(spec: SheetSpec, density: number): { canvas: HTMLCanvasElement; meta: SheetMeta & { height: number } } {
  const out = bakeSheet({ ...spec, density })
  return { canvas: out.canvas, meta: { ...out.meta, height: opaqueHeight(out.canvas, spec.cell, out.meta.rows) } }
}
