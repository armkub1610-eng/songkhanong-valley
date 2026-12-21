// ภาพพิกเซล 2D/2.5D ทั้งจอ (ART_DIRECTION_V2 กล่องอัปเดตสุดท้าย + docs/LOOK_GATE.md)
//   - LOOK_CAMERA / lookCamera: กล้องที่ผ่านเกณฑ์ LOOK_GATE ข้อ 1 (ก้ม 45° หัน 45° FOV 26 มีมุมมองลึกเล็กน้อย)
//   - tone: หม่นและอุ่นสีลง (ข้อ 3) · nearestColor / quantizePixels: ปัดสีเข้าพาเลตของเกม (art/palette.ts)
//   - createPixelPass: เรนเดอร์ฉากที่ความละเอียดต่ำ ~260 px → เส้นขอบเข้ม 1 พิกเซลรอบโมเดลฉาก → หม่นสี → ปัดเข้าพาเลต → ขยาย nearest
//     sprite เขียน alpha = 0.5 เป็นป้ายบอกว่าสีถูกปรับแล้วตอนถ่าย: ไม่หม่นซ้ำ ไม่เติมเส้นขอบซ้ำ
// ฝั่งระบบเรียกผ่าน assets.pixel
import * as THREE from 'three'
import { PALETTE } from './palette'

/** พิกเซลต่อเมตรของโลกกลางแจ้ง (จอเล็ก 260 px = 6.5 ม.): 1 ช่องไร่ = 40 px */
export const PX_PER_METRE = 40
/** พิกเซลต่อเมตรของโมเดลตัวละครตอนถ่าย: ผู้เล่นสูงราว 44 px = 17% ของจอ (ตัวในโลกจึงเล็กกว่าโมเดลครึ่งหนึ่ง) */
export const ACTOR_DENSITY = 18.5
/** สีเส้นขอบ 1 พิกเซลของ sprite */
export const OUTLINE = PALETTE[0]

/**
 * ค่ากล้องตาม LOOK_GATE ข้อ 1 — view = ด้านสั้นของจอเห็นกี่เมตร (ที่ระยะของผู้เล่น)
 *   ระยะกล้อง = ความสูงที่เห็น / (2·tan(fov/2)): กลางแจ้งแนวนอน 14.1 ม. ในบ้าน 26 ม.
 */
export const LOOK_CAMERA = {
  pitch: 45,
  yaw: 45,
  fov: 26,
  outdoor: { view: 6.5, actorScale: 1 },
  /** ในบ้านเห็นกว้างขึ้นให้ครบห้อง และขยาย sprite ให้สูงบนจอเท่าเดิม */
  indoor: { view: 12, actorScale: 12 / 6.5 },
  /** จุดที่มองอยู่หลังผู้เล่น (ห่างจากกล้องออกไป) เท่านี้ เมตร: ผู้เล่นจึงอยู่กลางจอค่อนล่าง */
  lead: 1.1,
} as const

/** วางกล้องตาม LOOK_CAMERA มองที่ player (จุดเท้า) คืนระยะกล้อง */
export function lookCamera(camera: THREE.PerspectiveCamera, player: THREE.Vector3, aspect: number, view: number = LOOK_CAMERA.outdoor.view, lead: number = LOOK_CAMERA.lead, yawDegrees: number = LOOK_CAMERA.yaw): number {
  const p = THREE.MathUtils.degToRad(LOOK_CAMERA.pitch)
  const y = THREE.MathUtils.degToRad(yawDegrees)
  const height = aspect >= 1 ? view : view / aspect
  const distance = height / (2 * Math.tan(THREE.MathUtils.degToRad(LOOK_CAMERA.fov / 2)))
  const x = player.x - Math.sin(y) * lead
  const z = player.z - Math.cos(y) * lead
  camera.fov = LOOK_CAMERA.fov
  camera.aspect = aspect
  camera.near = 1
  camera.far = 200
  camera.position.set(x + Math.sin(y) * Math.cos(p) * distance, player.y + Math.sin(p) * distance, z + Math.cos(y) * Math.cos(p) * distance)
  camera.lookAt(x, player.y, z)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  return distance
}

const P = PALETTE.map((c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const)

/** หม่นสี (บีบเฉพาะสีที่จัด) ลดคอนทราสต์เล็กน้อย และเอียงไปทางอุ่น — สูตรเดียวกับ tools/extract-palette.mjs */
export function tone(r: number, g: number, b: number): [number, number, number] {
  const l = r * 0.3 + g * 0.59 + b * 0.11
  const x = (Math.max(r, g, b) - Math.min(r, g, b)) / 255
  const k = x <= 0.22 ? 1 : (0.22 + (x - 0.22) * 0.5) / x
  const f = (v: number, warm: number) => Math.min(255, Math.max(0, 128 + (l + (v - l) * k - 128) * 0.92 + 4 + warm))
  return [f(r, 3), f(g, 0), f(b, -4)]
}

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

/** ปัดสีทุกจุดของ ImageData เข้าพาเลต (หม่นสีก่อนถ้า toned) และทำ alpha เป็น 0/255 (ไม่มี anti-alias) */
export function quantizePixels(data: Uint8ClampedArray, toned = true): void {
  const cache = new Map<number, number>()
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) {
      data[i] = data[i + 1] = data[i + 2] = data[i + 3] = 0
      continue
    }
    const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
    let index = cache.get(key)
    if (index === undefined) {
      index = toned ? nearestColor(...tone(data[i], data[i + 1], data[i + 2])) : nearestColor(data[i], data[i + 1], data[i + 2])
      cache.set(key, index)
    }
    data[i] = P[index][0]
    data[i + 1] = P[index][1]
    data[i + 2] = P[index][2]
    data[i + 3] = 255
  }
}

const LUT = 32
const luts = new Map<boolean, THREE.DataTexture>()
/** ตารางปัดสี 32³ (ภาพ 1024×32: x = น้ำเงิน×32 + แดง, y = เขียว) ค่าในตารางเป็น sRGB ของสีพาเลต · toned = หม่นสีก่อนปัด */
export function paletteLut(toned: boolean): THREE.DataTexture {
  let lut = luts.get(toned)
  if (lut) return lut
  const data = new Uint8Array(LUT * LUT * LUT * 4)
  const step = 255 / (LUT - 1)
  for (let b = 0; b < LUT; b++)
    for (let g = 0; g < LUT; g++)
      for (let r = 0; r < LUT; r++) {
        const c = P[toned ? nearestColor(...tone(r * step, g * step, b * step)) : nearestColor(r * step, g * step, b * step)]
        const i = (g * LUT * LUT + b * LUT + r) * 4
        data[i] = c[0]
        data[i + 1] = c[1]
        data[i + 2] = c[2]
        data[i + 3] = 255
      }
  lut = new THREE.DataTexture(data, LUT * LUT, LUT, THREE.RGBAFormat)
  lut.minFilter = lut.magFilter = THREE.NearestFilter
  lut.needsUpdate = true
  luts.set(toned, lut)
  return lut
}

/** จำนวนพิกเซลจอจริงต่อ 1 เม็ดพิกเซล (จำนวนเต็ม): ด้านสั้นของภาพเล็กได้ราว 260 px */
export function pixelBlock(width: number, height: number): number {
  return Math.max(1, Math.round(Math.min(width, height) / 262))
}

export interface PixelPass {
  /** ความสูง/กว้างของภาพความละเอียดต่ำ (px) */
  readonly height: number
  readonly width: number
  /** เรียกเมื่อขนาดจอเปลี่ยน (หลัง renderer.setSize) */
  resize(): void
  /** เรนเดอร์ฉากลงภาพเล็ก แล้วขยายขึ้นจอพร้อมเส้นขอบและปัดสี */
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void
  dispose(): void
}

export function createPixelPass(renderer: THREE.WebGLRenderer): PixelPass {
  const target = new THREE.WebGLRenderTarget(4, 4, {
    type: THREE.HalfFloatType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthTexture: new THREE.DepthTexture(4, 4),
  })
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uScene: { value: target.texture },
      uDepth: { value: target.depthTexture },
      uLut: { value: paletteLut(true) },
      uLutPlain: { value: paletteLut(false) },
      uSize: { value: new THREE.Vector2(4, 4) },
      uNearFar: { value: new THREE.Vector2(1, 200) },
    },
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uScene, uDepth, uLut, uLutPlain; uniform vec2 uSize, uNearFar; varying vec2 vUv;
      float metres(vec2 cell) {
        float z = texture2D(uDepth, (clamp(cell, vec2(0.0), uSize - 1.0) + 0.5) / uSize).r;
        return uNearFar.x * uNearFar.y / (uNearFar.y - z * (uNearFar.y - uNearFar.x));
      }
      void main() {
        vec2 cell = floor(vUv * uSize);
        vec4 texel = texture2D(uScene, (cell + 0.5) / uSize);
        vec3 c = clamp(sRGBTransferOETF(vec4(clamp(texel.rgb, 0.0, 1.0), 1.0)).rgb, 0.0, 1.0);
        bool isSprite = texel.a > 0.4 && texel.a < 0.6;
        if (!isSprite) {
          // เส้นขอบ 1 พิกเซลตรงที่ฉากหลังอยู่ลึกกว่าทันที
          float d = metres(cell);
          float far = max(max(metres(cell + vec2(1.0, 0.0)), metres(cell - vec2(1.0, 0.0))), max(metres(cell + vec2(0.0, 1.0)), metres(cell - vec2(0.0, 1.0))));
          if (far - d > 0.42) c *= 0.42;
        }
        vec3 q = floor(c * 31.0 + 0.5);
        vec2 at = vec2((q.b * 32.0 + q.r + 0.5) / 1024.0, (q.g + 0.5) / 32.0);
        gl_FragColor = vec4(isSprite ? texture2D(uLutPlain, at).rgb : texture2D(uLut, at).rgb, 1.0);
      }`,
  })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
  const scene = new THREE.Scene()
  scene.add(quad)
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const size = new THREE.Vector2()
  const pass = {
    height: 4,
    width: 4,
    resize() {
      renderer.getDrawingBufferSize(size)
      const block = pixelBlock(size.x, size.y)
      pass.width = Math.max(1, Math.round(size.x / block))
      pass.height = Math.max(1, Math.round(size.y / block))
      target.setSize(pass.width, pass.height)
      material.uniforms.uSize.value.set(pass.width, pass.height)
    },
    render(world: THREE.Scene, view: THREE.PerspectiveCamera) {
      material.uniforms.uNearFar.value.set(view.near, view.far)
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
