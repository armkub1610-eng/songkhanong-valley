// ตัวละคร/สัตว์แบบ sprite หันเข้ากล้อง (ART_DIRECTION_V2 3.5): ใช้เมื่อฝั่งกราฟิกมีแผ่นภาพใน registry
// ไม่มีแผ่นภาพ หรืออยู่ในโซนที่ยังเป็นหน้าตาเดิม → ใช้โมเดล 3D เดิม
//
// สัญญากับฝั่งกราฟิก: export function sprite(category, id, options) ใน assets/registry.ts คืน SpriteSheet หรือ undefined
import * as THREE from 'three'
import * as assets from '../assets/registry'
import { LOOK_V3 } from '../data/look'
import { contactShadowMaterial } from './textures'

export interface SpriteClip {
  /** ลำดับเฟรมแรกของท่า (นับซ้าย→ขวา บน→ล่าง) เฟรมของทิศ d = from + d × frames */
  from: number
  frames: number
  fps: number
}
export interface SpriteSheet {
  url: string
  cols: number
  rows: number
  /** ความสูง/กว้างของ 1 เฟรมในหน่วยโลก (ก่อนยืดชดเชยมุมก้ม) */
  height: number
  width: number
  /** ส่วนของเฟรมที่อยู่ใต้เท้า 0–1 */
  foot?: number
  /** 8 = มีครบทุกทิศ, 1 = ภาพเดียวทุกทิศ (พืช เศษซาก) · ทิศ 0 = หันเข้ากล้อง 2 = หันขวาจอ 4 = หันหลัง 6 = หันซ้ายจอ */
  dirs: 1 | 8
  /** ต้องมี idle; ท่าที่ไม่มีใช้ idle */
  clips: Record<string, SpriteClip>
}
export type SpriteSource = (category: string, id: string, options?: assets.AssetOptions) => SpriteSheet | undefined

let source: SpriteSource | undefined = (assets as unknown as { sprite?: SpriteSource }).sprite
/** เปลี่ยนแหล่งแผ่นภาพ (เทสต์/ดีบัก) — ใช้กับตัวที่สร้างหลังจากนี้ */
export const setSpriteSource = (s: SpriteSource | undefined): void => void (source = s)
export const spriteOf: SpriteSource = (c, id, o) => source?.(c, id, o)

const TAU = Math.PI * 2
/** ทิศในแผ่นภาพจากทิศที่หันในโลกและมุมกล้อง */
export const directionOf = (heading: number, yaw: number): number => ((Math.round(((heading - yaw) / TAU) * 8) % 8) + 8) % 8
/** เฟรมที่ต้องแสดง */
export function frameOf(s: SpriteSheet, clip: string, t: number, dir: number): number {
  const c = s.clips[clip] ?? s.clips.idle
  return c.from + (s.dirs === 8 ? dir * c.frames : 0) + (Math.floor(Math.max(0, t) * c.fps) % c.frames)
}
/** แผ่นตั้งตรงถูกมุมก้มบีบให้เตี้ย: ยืดชดเชยให้เห็นสัดส่วนเดิม */
export const stretchFor = (pitch: number): number => 1 / Math.max(0.35, Math.cos(pitch))
/** ช่อง UV [u0, v0, u1, v1] ของเฟรม */
export function frameUv(s: SpriteSheet, frame: number): [number, number, number, number] {
  const col = frame % s.cols
  const row = Math.floor(frame / s.cols)
  return [col / s.cols, 1 - (row + 1) / s.rows, (col + 1) / s.cols, 1 - row / s.rows]
}

const materials = new Map<string, THREE.MeshLambertMaterial>()
export function spriteMaterial(url: string): THREE.MeshLambertMaterial {
  let m = materials.get(url)
  if (!m) {
    const map = new THREE.TextureLoader().load(url)
    map.colorSpace = THREE.SRGBColorSpace
    map.magFilter = map.minFilter = THREE.NearestFilter
    map.generateMipmaps = false
    materials.set(url, (m = new THREE.MeshLambertMaterial({ map, alphaTest: LOOK_V3.sprite.alphaTest, side: THREE.DoubleSide })))
    // วาดแผ่นขนานจอจากจุดเท้า (ไม่เอียงตามเปอร์สเปกทีฟ) แต่ใช้ความลึกของแผ่นที่ตั้งตรง จะได้ไม่จมเข้าผนังข้างหลัง
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace(
        '#include <project_vertex>',
        `vec4 upright = vec4( transformed, 1.0 );
        vec4 foot = vec4( 0.0, 0.0, 0.0, 1.0 );
        #ifdef USE_INSTANCING
          upright = instanceMatrix * upright;
          foot = instanceMatrix * foot;
        #endif
        vec4 mvPosition = modelViewMatrix * foot + vec4( transformed.xy, 0.0, 0.0 );
        gl_Position = projectionMatrix * mvPosition;
        vec4 deep = projectionMatrix * modelViewMatrix * upright;
        gl_Position.z = deep.z / deep.w * gl_Position.w;`,
      )
    }
  }
  return m
}
/** แผ่นภาพ 1 เฟรม จุดหมุนที่เท้า รับแสงเหมือนพื้น (ภาพลงแสงมาแล้ว) */
export function spriteQuad(s: SpriteSheet): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(s.width, s.height).translate(0, s.height * (0.5 - (s.foot ?? 0)), 0)
  const n = g.attributes.normal
  for (let i = 0; i < 4; i++) n.setXYZ(i, 0, 1, 0)
  return g
}
export function setQuadFrame(g: THREE.BufferGeometry, s: SpriteSheet, frame: number): void {
  const [u0, v0, u1, v1] = frameUv(s, frame)
  const uv = g.attributes.uv
  uv.setXY(0, u0, v1)
  uv.setXY(1, u1, v1)
  uv.setXY(2, u0, v0)
  uv.setXY(3, u1, v0)
  uv.needsUpdate = true
}

interface Skin {
  sheet: SpriteSheet
  mesh: THREE.Mesh<THREE.PlaneGeometry>
  shadow: THREE.Mesh
  model: THREE.Object3D[]
  clip: string
  t: number
  frame: number
}
const skins = new Map<THREE.Object3D, Skin>()
let active = false
let shadowMat: THREE.Material | null = null
const shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)

/** ใส่ sprite ให้ตัวละครที่เพิ่งสร้าง (ถ้ามีแผ่นภาพ) — โมเดลเดิมยังอยู่ ใช้ในโซนหน้าตาเดิม */
export function skin(obj: THREE.Object3D, category: string, id: string, options?: assets.AssetOptions): void {
  const sheet = spriteOf(category, id, options)
  if (!sheet) return
  const model = [...obj.children]
  const mesh = new THREE.Mesh(spriteQuad(sheet), spriteMaterial(sheet.url))
  const shadow = new THREE.Mesh(shadowGeo, (shadowMat ??= contactShadowMaterial()))
  shadow.scale.set(sheet.width * 0.5 * LOOK_V3.sprite.shadow, 1, sheet.width * 0.34 * LOOK_V3.sprite.shadow)
  shadow.position.y = 0.02
  shadow.renderOrder = 1
  mesh.visible = shadow.visible = false
  obj.add(mesh, shadow)
  skins.set(obj, { sheet, mesh, shadow, model, clip: 'idle', t: 0, frame: -1 })
}
/** ตัวนี้กำลังแสดงเป็น sprite อยู่ไหม */
export const isSprite = (obj: THREE.Object3D): boolean => active && skins.has(obj)

/** เล่นท่า: sprite เลือกเฟรม / โมเดล 3D ขยับกระดูก */
export function animate(obj: THREE.Object3D, clip: string, t: number): void {
  const s = active ? skins.get(obj) : undefined
  if (!s) return assets.animate(obj, clip, t)
  s.clip = clip
  s.t = t
}

/** เรียกทุกเฟรมหลังขยับกล้อง: หันแผ่นเข้ากล้อง เลือกทิศและเฟรม */
export function updateActors(on: boolean, yaw: number, pitch: number): void {
  active = on
  for (const [obj, s] of skins) {
    if (!obj.parent) {
      s.mesh.geometry.dispose()
      skins.delete(obj)
      continue
    }
    if (s.mesh.visible !== on) {
      s.mesh.visible = s.shadow.visible = on
      for (const m of s.model) m.visible = !on
    }
    if (!on) continue
    obj.rotation.x = obj.rotation.z = 0
    s.mesh.rotation.y = yaw - obj.rotation.y
    s.mesh.scale.y = stretchFor(pitch)
    s.shadow.rotation.y = yaw - obj.rotation.y
    const frame = frameOf(s.sheet, s.clip, s.t, directionOf(obj.rotation.y, yaw))
    if (frame !== s.frame) setQuadFrame(s.mesh.geometry, s.sheet, (s.frame = frame))
  }
}
