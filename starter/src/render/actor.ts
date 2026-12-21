// ตัวละคร/สัตว์แบบ sprite หันเข้ากล้อง (ART_DIRECTION_V2 3.5) จาก assets.sprites ของฝั่งกราฟิก (art/sprites)
// ไม่มีแผ่นภาพ หรืออยู่ในโซนหน้าตาเดิม → ใช้โมเดล 3D เดิม (ในโหมดพิกเซลก็ออกมาเป็นพิกเซลเหมือนกัน)
// พืช/เศษซากในไร่: assets.farm.createFieldView() ของฝั่งกราฟิกวาดเป็น sprite เอง
import * as THREE from 'three'
import * as assets from '../assets/registry'
import { LOOK_V3 } from '../data/look'
import { contactShadowMaterial } from './textures'

export interface SpriteClip {
  col: number
  frames: number
  fps: number
  loop: boolean
  /** แถวตายตัว (ท่าที่มีทิศเดียว) */
  row?: number
}
export interface SpriteMeta {
  cols: number
  /** แถว = ทิศ: 0 หันเข้ากล้อง · 2 ซ้ายจอ · 4 หันหลัง · 6 ขวาจอ */
  rows: number
  /** ด้านของช่องในหน่วยโลก และสัดส่วนที่อยู่ใต้เท้า */
  span: number
  feet: number
  clips: Record<string, SpriteClip>
}
interface SpriteLib {
  sheet(id: string): { url: string; meta: SpriteMeta } | undefined
  spriteLight?: { value: THREE.Color }
}
const lib = (assets as unknown as { sprites?: SpriteLib }).sprites

/** ท่าของเกม → ชื่อท่าในแผ่นภาพ เมื่อไม่มีชื่อตรงกัน */
const ALIAS: Record<string, string> = { hold: 'carry', show: 'carry', sow: 'can' }
const TAU = Math.PI * 2
/** แถวทิศจากทิศที่หันในโลกและมุมกล้อง */
export const directionOf = (heading: number, yaw: number, rows = 8): number => ((Math.round(((yaw - heading) / TAU) * rows) % rows) + rows) % rows
/** ช่อง [คอลัมน์, แถว] ที่ต้องแสดง */
export function cellOfClip(m: SpriteMeta, clip: string, t: number, dir: number): [number, number] {
  const c = m.clips[clip] ?? m.clips[ALIAS[clip]] ?? m.clips.idle
  const f = Math.max(0, Math.floor(t * c.fps))
  return [c.col + (c.loop ? f % c.frames : Math.min(c.frames - 1, f)), c.row ?? dir % m.rows]
}

/** แผ่นตั้งตรงถูกมุมก้มบีบให้เตี้ย: ยืดชดเชย (ใช้คิดความลึก) */
const STRETCH = 1 / Math.cos(LOOK_V3.camera.pitch)
const materials = new Map<string, THREE.MeshBasicMaterial>()
function spriteMaterial(url: string): THREE.MeshBasicMaterial {
  let m = materials.get(url)
  if (!m) {
    const map = new THREE.TextureLoader().load(url)
    map.colorSpace = THREE.SRGBColorSpace
    map.magFilter = map.minFilter = THREE.NearestFilter
    map.generateMipmaps = false
    materials.set(url, (m = new THREE.MeshBasicMaterial({ map, alphaTest: LOOK_V3.sprite.alphaTest, side: THREE.DoubleSide })))
    // วาดแผ่นขนานจอจากจุดเท้า แต่ใช้ความลึกของแผ่นที่ตั้งตรง จะได้ไม่จมเข้าผนังข้างหลัง
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace(
        '#include <project_vertex>',
        `vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) + vec4( transformed.xy, 0.0, 0.0 );
        gl_Position = projectionMatrix * mvPosition;
        vec4 deep = projectionMatrix * modelViewMatrix * vec4( transformed, 1.0 );
        gl_Position.z = deep.z / deep.w * gl_Position.w;`,
      )
    }
  }
  return m
}
function setCell(g: THREE.BufferGeometry, m: SpriteMeta, col: number, row: number): void {
  const [u0, u1, v0, v1] = [col / m.cols, (col + 1) / m.cols, 1 - (row + 1) / m.rows, 1 - row / m.rows]
  const uv = g.attributes.uv
  uv.setXY(0, u0, v1)
  uv.setXY(1, u1, v1)
  uv.setXY(2, u0, v0)
  uv.setXY(3, u1, v0)
  uv.needsUpdate = true
}

interface Skin {
  meta: SpriteMeta
  mesh: THREE.Mesh<THREE.PlaneGeometry>
  shadow: THREE.Mesh
  model: THREE.Object3D[]
  clip: string
  t: number
  cell: number
}
const skins = new Map<THREE.Object3D, Skin>()
let active = false
let shadowMat: THREE.Material | null = null
const shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)

/** ใส่ sprite ให้ตัวละครที่เพิ่งสร้าง (ถ้ามีแผ่นภาพ) — โมเดลเดิมยังอยู่ ใช้ในโซนหน้าตาเดิม */
export function skin(obj: THREE.Object3D, id: string): void {
  const sheet = lib?.sheet(id)
  if (!sheet || skins.has(obj)) return
  const m = sheet.meta
  const model = [...obj.children]
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(m.span, m.span).translate(0, m.span * (0.5 - m.feet), 0), spriteMaterial(sheet.url))
  mesh.scale.y = STRETCH
  const shadow = new THREE.Mesh(shadowGeo, (shadowMat ??= contactShadowMaterial()))
  const r = m.span * 0.36 * LOOK_V3.sprite.shadow
  shadow.scale.set(r, 1, r * 0.8)
  shadow.position.y = 0.02
  shadow.renderOrder = 1
  mesh.visible = shadow.visible = false
  obj.add(mesh, shadow)
  skins.set(obj, { meta: m, mesh, shadow, model, clip: 'idle', t: 0, cell: -1 })
}
/** ตัวนี้กำลังแสดงเป็น sprite อยู่ไหม */
export const isSprite = (obj: THREE.Object3D): boolean => active && skins.has(obj)

/** เล่นท่า: sprite เลือกเฟรม / โมเดล 3D ขยับกระดูก */
export function animate(obj: THREE.Object3D, clip: string, t: number): void {
  // ตัววาด 2D อ่านท่าปัจจุบันจากตรงนี้
  obj.userData.clip = clip
  obj.userData.clipT = t
  const s = active ? skins.get(obj) : undefined
  if (!s) return assets.animate(obj, clip, t)
  s.clip = clip
  s.t = t
}

const light = new THREE.Color()
/** เรียกทุกเฟรมหลังขยับกล้อง: หันแผ่นเข้ากล้อง เลือกทิศและเฟรม ปรับความสว่างตามเวลา (tint = สีแสงรวม 0–1) */
export function updateActors(on: boolean, yaw: number, tint: THREE.Color): void {
  active = on
  light.copy(tint)
  for (const m of materials.values()) m.color.copy(light)
  if (lib?.spriteLight) lib.spriteLight.value.copy(on ? light : light.setHex(0xffffff))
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
    s.mesh.rotation.y = s.shadow.rotation.y = yaw - obj.rotation.y
    const [col, row] = cellOfClip(s.meta, s.clip, s.t, directionOf(obj.rotation.y, yaw, s.meta.rows))
    const cell = row * s.meta.cols + col
    if (cell !== s.cell) {
      s.cell = cell
      setCell(s.mesh.geometry, s.meta, col, row)
    }
  }
}
