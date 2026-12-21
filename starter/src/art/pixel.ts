// ภาพพิกเซล 2D ทั้งจอ (ART_DIRECTION_V2 กล่องอัปเดตสุดท้าย 21 ธ.ค. 14:35)
//   - PX_PER_METRE: ความหนาแน่นพิกเซลของ sprite และของจอความละเอียดต่ำ (1 พิกเซล sprite = 1 พิกเซลจอ เมื่อใช้กล้องจาก pixelCamera)
//   - nearestColor / quantizePixels: ปัดสีเข้าพาเลตของเกม (art/palette.ts) — ใช้ตอนถ่าย sprite และวาดลายพื้น
//   - createPixelPass: เรนเดอร์ฉากที่ความละเอียดต่ำ (~240–300 px สูง) ปัดสีเข้าพาเลต + dither เบา ๆ แล้วขยายแบบ nearest
// ฝั่งระบบเรียกผ่าน assets.pixel
import * as THREE from 'three'
import { PALETTE } from './palette'

/** พิกเซลต่อเมตรของโลก: ตัวละครสูง ~1.6 ม. = ~36 px */
export const PX_PER_METRE = 22
/** สีเส้นขอบ 1 พิกเซลของ sprite */
export const OUTLINE = PALETTE[0]

const P = PALETTE.map((c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const)

/** เลขสีในพาเลตที่ใกล้ (r, g, b) ที่สุด — ถ่วงน้ำหนักตามที่ตาเห็น */
export function nearestColor(r: number, g: number, b: number): number {
  let best = 0
  let bestD = Infinity
  for (let i = 0; i < P.length; i++) {
    const dr = r - P[i][0]
    const dg = g - P[i][1]
    const db = b - P[i][2]
    const d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11
    if (d < bestD) {
      bestD = d
      best = i
    }
  }
  return best
}

/** ปัดสีทุกจุดของ ImageData เข้าพาเลต และทำ alpha เป็น 0/255 (ไม่มี anti-alias) */
export function quantizePixels(data: Uint8ClampedArray): void {
  const cache = new Map<number, number>()
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) {
      data[i] = data[i + 1] = data[i + 2] = data[i + 3] = 0
      continue
    }
    const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
    let index = cache.get(key)
    if (index === undefined) {
      index = nearestColor(data[i], data[i + 1], data[i + 2])
      cache.set(key, index)
    }
    data[i] = P[index][0]
    data[i + 1] = P[index][1]
    data[i + 2] = P[index][2]
    data[i + 3] = 255
  }
}

const LUT = 32
let lut: THREE.DataTexture | null = null
/** ตารางปัดสี 32³ (ภาพ 1024×32: x = น้ำเงิน×32 + แดง, y = เขียว) ค่าในตารางเป็น sRGB ของสีพาเลต */
export function paletteLut(): THREE.DataTexture {
  if (lut) return lut
  const data = new Uint8Array(LUT * LUT * LUT * 4)
  const step = 255 / (LUT - 1)
  for (let b = 0; b < LUT; b++)
    for (let g = 0; g < LUT; g++)
      for (let r = 0; r < LUT; r++) {
        const c = P[nearestColor(r * step, g * step, b * step)]
        const i = (g * LUT * LUT + b * LUT + r) * 4
        data[i] = c[0]
        data[i + 1] = c[1]
        data[i + 2] = c[2]
        data[i + 3] = 255
      }
  lut = new THREE.DataTexture(data, LUT * LUT, LUT, THREE.RGBAFormat)
  lut.minFilter = lut.magFilter = THREE.NearestFilter
  lut.needsUpdate = true
  return lut
}

/** ความสูงของภาพความละเอียดต่ำสำหรับจอสูง deviceHeight พิกเซลจริง: หารลงตัวถ้าได้ช่วง 200–320 ไม่งั้นใช้ 270 */
export function lowHeight(deviceHeight: number): number {
  const k = Math.max(1, Math.round(deviceHeight / 270))
  const h = Math.round(deviceHeight / k)
  return h >= 200 && h <= 320 ? h : 270
}

/**
 * กล้องออร์โธล็อกมุมเฉียงจากบน ที่ 1 พิกเซลของภาพความละเอียดต่ำ = 1/PX_PER_METRE เมตร (sprite คมพอดีพิกเซล)
 * pitch = มุมก้มจากแนวนอน (องศา) · yaw = มุมหัน (องศา) · zoom = ตัวคูณ (2 = ใกล้ขึ้นสองเท่า)
 */
export function pixelCamera(camera: THREE.OrthographicCamera, focus: THREE.Vector3, aspect: number, low: number, pitch = 55, yaw = 0, zoom = 1): void {
  const halfH = low / PX_PER_METRE / 2 / zoom
  camera.left = -halfH * aspect
  camera.right = halfH * aspect
  camera.top = halfH
  camera.bottom = -halfH
  camera.near = 0.1
  camera.far = 400
  const p = THREE.MathUtils.degToRad(pitch)
  const y = THREE.MathUtils.degToRad(yaw)
  camera.position.set(focus.x + Math.sin(y) * Math.cos(p) * 120, focus.y + Math.sin(p) * 120, focus.z + Math.cos(y) * Math.cos(p) * 120)
  camera.lookAt(focus)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

export interface PixelPass {
  /** ความสูง/กว้างของภาพความละเอียดต่ำ (px) */
  readonly height: number
  readonly width: number
  /** เรียกเมื่อขนาดจอเปลี่ยน (หลัง renderer.setSize) */
  resize(): void
  /** เรนเดอร์ฉากลงภาพเล็ก แล้วขยายขึ้นจอพร้อมปัดสี */
  render(scene: THREE.Scene, camera: THREE.Camera): void
  /** 0 = ไม่ dither · 1 = เต็ม (ค่าตั้งต้น 0.3) */
  dither: number
  dispose(): void
}

export function createPixelPass(renderer: THREE.WebGLRenderer): PixelPass {
  const target = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true })
  const material = new THREE.ShaderMaterial({
    uniforms: { uScene: { value: target.texture }, uLut: { value: paletteLut() }, uSize: { value: new THREE.Vector2(4, 4) }, uDither: { value: 0.3 } },
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uScene; uniform sampler2D uLut; uniform vec2 uSize; uniform float uDither; varying vec2 vUv;
      const mat4 BAYER = mat4(0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
      float bayer(vec2 p) { ivec2 i = ivec2(mod(p, 4.0)); return BAYER[i.x][i.y] / 16.0; }
      void main() {
        vec2 cell = floor(vUv * uSize);
        vec3 c = sRGBTransferOETF(texture2D(uScene, (cell + 0.5) / uSize)).rgb;
        c = clamp(c + (bayer(cell) - 0.47) * 0.11 * uDither, 0.0, 1.0);
        vec3 q = floor(c * 31.0 + 0.5);
        gl_FragColor = vec4(texture2D(uLut, vec2((q.b * 32.0 + q.r + 0.5) / 1024.0, (q.g + 0.5) / 32.0)).rgb, 1.0);
      }`,
  })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
  const scene = new THREE.Scene()
  scene.add(quad)
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const size = new THREE.Vector2()
  const pass: PixelPass = {
    height: 4,
    width: 4,
    dither: 0.3,
    resize() {
      renderer.getDrawingBufferSize(size)
      const h = lowHeight(size.y)
      const w = Math.max(1, Math.round((size.x / size.y) * h))
      ;(pass as { height: number }).height = h
      ;(pass as { width: number }).width = w
      target.setSize(w, h)
      material.uniforms.uSize.value.set(w, h)
    },
    render(world, view) {
      material.uniforms.uDither.value = pass.dither
      renderer.setRenderTarget(target)
      renderer.render(world, view)
      renderer.setRenderTarget(null)
      renderer.render(scene, camera)
    },
    dispose() {
      target.dispose()
      material.dispose()
      quad.geometry.dispose()
    },
  }
  pass.resize()
  return pass
}
