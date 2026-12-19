// สีหน้า 6 แบบบนหน้าโมเดล 3D (CAST_AND_TOWN 5.1): ตา คิ้ว ปาก แก้มแดง วาดเป็นลายบนแผ่นหน้าโค้งแผ่นเดียว
// เปลี่ยนสีหน้า = สลับลาย ไม่เพิ่มรูปทรง (แผ่นหน้า 48 สามเหลี่ยม แทนชิ้นตา/คิ้ว/แก้ม/ปากเดิม 9 ชิ้น 324 สามเหลี่ยม)
// ตำแหน่งและสัดส่วนของตา คิ้ว แก้ม ปากในสีหน้า normal ตรงกับชิ้นส่วนเดิมของตัวละครเกมแรก
import * as THREE from 'three'

export const EXPRESSIONS = ['normal', 'smile', 'shy', 'sad', 'angry', 'surprised'] as const
export type Expression = (typeof EXPRESSIONS)[number]

/** กรอบของแผ่นหน้าในพิกัดตัวละคร (เมตร): x ซ้าย–ขวา, y ล่าง–บน */
const FRAME = { x0: -0.33, x1: 0.33, y0: 1.19, y1: 1.63 }
/** ทรงรีของหัว (ชิ้น SKIN ใน characters.ts: กลาง y 1.43 ขนาด 0.91×0.84×0.82) ขยาย 1.2% ให้ลายลอยเหนือผิว */
const HEAD = { y: 1.43, rx: 0.455 * 1.012, ry: 0.42 * 1.012, rz: 0.41 * 1.012 }
const PIXELS = { w: 264, h: 176 } // 400 พิกเซลต่อเมตร

const EYE = '#41232b'
const CHEEK = '#f08766'
const MOUTH = '#542e29'
const SPARK = '#fff7e8'

let plate: THREE.BufferGeometry | undefined

/** แผ่นหน้าโค้งตามทรงรีของหัว 6×4 ช่อง; headPivot = ความสูงจุดหมุนของหัว (แผ่นเป็นลูกของกลุ่มหัว) */
function plateGeometry(headPivot: number): THREE.BufferGeometry {
  if (plate) return plate
  const cols = 6
  const rows = 4
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  for (let r = 0; r <= rows; r++)
    for (let c = 0; c <= cols; c++) {
      const u = c / cols
      const v = r / rows
      const x = FRAME.x0 + (FRAME.x1 - FRAME.x0) * u
      const y = FRAME.y0 + (FRAME.y1 - FRAME.y0) * v
      const inside = 1 - (x / HEAD.rx) ** 2 - ((y - HEAD.y) / HEAD.ry) ** 2
      positions.push(x, y - headPivot, HEAD.rz * Math.sqrt(Math.max(inside, 0.02)))
      uvs.push(u, v)
    }
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c
      const b = a + cols + 1
      indices.push(a, a + 1, b, a + 1, b + 1, b)
    }
  plate = new THREE.BufferGeometry()
  plate.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  plate.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  plate.setIndex(indices)
  plate.computeVertexNormals()
  return plate
}

// ---------- วาดลายหน้า ----------

type Ctx = CanvasRenderingContext2D
const px = (x: number) => ((x - FRAME.x0) / (FRAME.x1 - FRAME.x0)) * PIXELS.w
const py = (y: number) => (1 - (y - FRAME.y0) / (FRAME.y1 - FRAME.y0)) * PIXELS.h
const len = (m: number) => m * 400

function ellipse(g: Ctx, x: number, y: number, w: number, h: number, color: string, rotation = 0) {
  g.fillStyle = color
  g.beginPath()
  g.ellipse(px(x), py(y), len(w) / 2, len(h) / 2, rotation, 0, Math.PI * 2)
  g.fill()
}
function stroke(g: Ctx, points: [number, number][], width: number, color: string) {
  g.strokeStyle = color
  g.lineWidth = len(width)
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.beginPath()
  g.moveTo(px(points[0][0]), py(points[0][1]))
  if (points.length === 3) g.quadraticCurveTo(px(points[1][0]), py(points[1][1]), px(points[2][0]), py(points[2][1]))
  else for (const p of points.slice(1)) g.lineTo(px(p[0]), py(p[1]))
  g.stroke()
}

function draw(g: Ctx, expression: Expression, brow: string) {
  g.clearRect(0, 0, PIXELS.w, PIXELS.h)
  for (const side of [-1, 1]) {
    const ex = side * 0.16
    const ey = 1.437
    // คิ้ว: tilt = ปลายด้านในยกขึ้น (+) หรือกดลง (−)
    const browAt = (lift: number, tilt: number, thick = 0.034) =>
      stroke(g, [[side * 0.115, 1.569 + lift + tilt], [side * 0.245, 1.569 + lift - tilt]], thick, brow)
    const eye = (w = 0.128, h = 0.177) => {
      ellipse(g, ex, ey, w, h, EYE)
      ellipse(g, side * 0.149 + (side < 0 ? 0 : -0.022), ey + 0.036, 0.043, 0.048, SPARK)
    }
    const cheek = (w = 0.1, h = 0.055, alpha = 1) => {
      g.globalAlpha = alpha
      ellipse(g, side * 0.25, 1.32, w, h, CHEEK)
      g.globalAlpha = 1
    }
    switch (expression) {
      case 'normal':
        eye()
        browAt(0, -0.008)
        cheek()
        break
      case 'smile':
        // ตายิ้มโค้งขึ้น คิ้วผ่อน แก้มชัดขึ้น
        stroke(g, [[ex - 0.07, ey - 0.03], [ex, ey + 0.085], [ex + 0.07, ey - 0.03]], 0.04, EYE)
        browAt(0.012, -0.004)
        cheek(0.12, 0.066)
        break
      case 'shy':
        // ตาเป็นประกายสองจุด คิ้วด้านในยกนิด แก้มแดงใหญ่มีเส้นขีด
        ellipse(g, ex, ey - 0.008, 0.128, 0.158, EYE)
        ellipse(g, side * 0.149 + (side < 0 ? 0 : -0.022), ey + 0.026, 0.05, 0.054, SPARK)
        ellipse(g, ex + 0.03, ey - 0.04, 0.026, 0.028, SPARK)
        browAt(0.01, 0.02)
        cheek(0.17, 0.1)
        for (const k of [-1, 0, 1]) stroke(g, [[side * 0.25 + k * 0.04 - 0.012, 1.3], [side * 0.25 + k * 0.04 + 0.012, 1.34]], 0.012, '#d9534a')
        break
      case 'sad':
        // คิ้วด้านในยก ตาเล็กลง ไม่มีแก้มแดง
        ellipse(g, ex, ey - 0.012, 0.118, 0.15, EYE)
        ellipse(g, side * 0.149 + (side < 0 ? 0 : -0.022), ey + 0.02, 0.04, 0.044, SPARK)
        browAt(0.008, 0.03)
        break
      case 'angry':
        // คิ้วด้านในกดลงหนา ตาถูกคิ้วตัดด้านบน
        ellipse(g, ex, ey - 0.008, 0.128, 0.16, EYE)
        ellipse(g, side * 0.149 + (side < 0 ? 0 : -0.022), ey + 0.018, 0.036, 0.04, SPARK)
        g.globalCompositeOperation = 'destination-out'
        g.beginPath()
        g.moveTo(px(side * 0.06), py(1.5))
        g.lineTo(px(side * 0.28), py(1.56))
        g.lineTo(px(side * 0.28), py(1.63))
        g.lineTo(px(side * 0.06), py(1.63))
        g.fill()
        g.globalCompositeOperation = 'source-over'
        stroke(g, [[side * 0.095, 1.5], [side * 0.25, 1.572]], 0.044, brow)
        cheek(0.1, 0.05, 0.75)
        break
      case 'surprised':
        // ตากลมโต คิ้วยกสูง
        ellipse(g, ex, ey, 0.15, 0.2, EYE)
        ellipse(g, side * 0.149 + (side < 0 ? 0 : -0.022), ey + 0.045, 0.05, 0.055, SPARK)
        browAt(0.03, -0.004)
        cheek(0.09, 0.05, 0.8)
        break
    }
  }
  // ปาก
  switch (expression) {
    case 'normal':
      ellipse(g, 0, 1.25, 0.11, 0.035, MOUTH)
      break
    case 'smile':
      g.fillStyle = MOUTH
      g.beginPath()
      g.moveTo(px(-0.075), py(1.268))
      g.quadraticCurveTo(px(0), py(1.19), px(0.075), py(1.268))
      g.closePath()
      g.fill()
      break
    case 'shy':
      stroke(g, [[-0.045, 1.25], [-0.015, 1.262], [0.015, 1.246], [0.045, 1.256]], 0.022, MOUTH)
      break
    case 'sad':
      stroke(g, [[-0.055, 1.236], [0, 1.268], [0.055, 1.236]], 0.028, MOUTH)
      break
    case 'angry':
      stroke(g, [[-0.06, 1.232], [0, 1.262], [0.06, 1.232]], 0.034, MOUTH)
      break
    case 'surprised':
      ellipse(g, 0, 1.243, 0.075, 0.085, MOUTH)
      break
  }
}

const materials = new Map<string, THREE.MeshLambertMaterial>()

function faceMaterial(expression: Expression, brow: number): THREE.MeshLambertMaterial {
  const key = `${expression}:${brow}`
  let material = materials.get(key)
  if (!material) {
    const canvas = document.createElement('canvas')
    canvas.width = PIXELS.w
    canvas.height = PIXELS.h
    draw(canvas.getContext('2d')!, expression, `#${brow.toString(16).padStart(6, '0')}`)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    material = new THREE.MeshLambertMaterial({ map: texture, transparent: true, alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    materials.set(key, material)
  }
  return material
}

/** ใช้ลายหน้าได้ไหม (ต้องมี DOM สำหรับ canvas) — ไม่มีก็ให้ตัวละครใช้ชิ้นส่วนหน้าแบบเดิม */
export const FACE_DECAL = typeof document !== 'undefined'

/** ใส่แผ่นหน้าให้กลุ่มหัวของตัวละคร; brow = สีคิ้ว (สีผม) */
export function addFace(head: THREE.Object3D, headPivot: number, brow: number): THREE.Mesh {
  const mesh = new THREE.Mesh(plateGeometry(headPivot), faceMaterial('normal', brow))
  mesh.name = 'face'
  mesh.userData = { brow, expression: 'normal' satisfies Expression, shared: true }
  head.add(mesh)
  return mesh
}

/** เปลี่ยนสีหน้าของแผ่นหน้า */
export function setFace(mesh: THREE.Mesh, expression: Expression): void {
  mesh.material = faceMaterial(expression, mesh.userData.brow as number)
  mesh.userData.expression = expression
}
