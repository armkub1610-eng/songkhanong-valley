// ชั้นกลางขอชิ้นงานภาพ: make(หมวด, id, options)
// - ถ้ามีของจริงใน models/ หรือ crops/ → ใช้ของจริง
// - ถ้ายังไม่มี → คืนกล่องสีชั่วคราวขนาดตามจริงพร้อมป้ายชื่อ และจดรายการที่ขาด
// โค้ดระบบเกมห้าม import จาก models/ หรือ crops/ ตรง ๆ ให้ผ่านไฟล์นี้เท่านั้น
import * as THREE from 'three'
import {
  ASSET_SOURCE,
  PLACEHOLDER_BY_CATEGORY,
  PLACEHOLDER_BY_ID,
  LEGACY_STANDIN,
  PLACEHOLDER_FALLBACK,
  type PlaceholderSpec,
} from '../data/assets'
import { artModules } from '../art/models'
import { sparseDebris } from '../art/farm/debris'
import { buildFieldLand, createFieldView } from '../art/farm/field'
import * as farmLayout from '../art/farm/layout'
import { setExpression as setArtExpression } from '../art/models/characters'
import { createEmote, disposeEmote, updateEmote, type Emote } from '../art/emotes'
import { renderIcon } from './icons'
import { portraitIds, portraitUrl, VALLEY_MAP, type Expression } from './portraits'
import { animateLegacy, carryLegacy, disposeLegacy, holdLegacy, legacyAvailable, makeLegacy, poseUpperBodyLegacy } from './legacy'

export type AssetOptions = Record<string, string | number | boolean>

interface AssetModule {
  names: Record<string, string>
  list?: () => string[]
  options?: (id: string) => Record<string, unknown[]>
  make?: (id: string, options?: AssetOptions) => THREE.Group
  crop?: (id: string) => THREE.Group
  dispose?: (root: THREE.Object3D) => void
  animate?: (root: THREE.Object3D, clip: string, t: number) => void
  clips?: string[]
}

export interface AssetSize {
  width: number
  depth: number
  height: number
}

export interface MissingAsset {
  category: string
  id: string
  options: string
  reason: 'no-module' | 'no-id' | 'bad-option'
  count: number
}

// glob แบบ eager: ไฟล์ที่ยังไม่มีจะไม่อยู่ในผลลัพธ์ เมื่อไฟล์เข้ามาใน repo ก็ถูกรวมเองตอน build/dev ครั้งถัดไป
const globbed = import.meta.glob<AssetModule>(
  [
    '../../../models/{flowers,animals,buildings,characters,props,nature}.mjs',
    '../../../crops/{crops,harvest}.mjs',
  ],
  { eager: true },
)

const modules = new Map<string, AssetModule>()
for (const [path, mod] of Object.entries(globbed)) {
  const m = /([a-z]+\/[a-z]+)\.mjs$/.exec(path)
  if (m) modules.set(m[1], mod)
}

const missing = new Map<string, MissingAsset>()
const labelCache = new Map<string, THREE.Texture>()

function moduleFor(category: string): AssetModule | undefined {
  const src = ASSET_SOURCE[category]
  return src ? modules.get(src) : undefined
}

export function has(category: string, id: string): boolean {
  const mod = moduleFor(category)
  return hasArt(category, id) || (!!mod && Object.hasOwn(mod.names, id))
}

function hasArt(category: string, id: string): boolean {
  const art = artModules[category]
  return !!art && Object.hasOwn(art.names, id)
}

export function nameOf(category: string, id: string): string | undefined {
  return artModules[category]?.names[id] ?? moduleFor(category)?.names[id]
}

export function list(category: string): string[] {
  const mod = moduleFor(category)
  return [...new Set([...Object.keys(artModules[category]?.names ?? {}), ...(mod ? Object.keys(mod.names) : [])])]
}

export function placeholderSpec(category: string, id: string): PlaceholderSpec {
  return PLACEHOLDER_BY_ID[`${category}/${id}`] ?? PLACEHOLDER_BY_CATEGORY[category] ?? PLACEHOLDER_FALLBACK
}

function noteMissing(category: string, id: string, options: AssetOptions, reason: MissingAsset['reason']) {
  const opt = Object.entries(options)
    .map(([k, v]) => `${k}=${v}`)
    .join(',')
  const key = `${category}/${id}?${opt}`
  const row = missing.get(key)
  if (row) row.count++
  else missing.set(key, { category, id, options: opt, reason, count: 1 })
}

let placeholderLabels = false

/** เปิด/ปิดป้ายชื่อ id บนกล่องชั่วคราว (ค่าตั้งต้นปิด; ฉากตรวจชิ้นงานเปิดเพื่อดูว่าชิ้นไหนยังไม่มีของจริง) */
export function showPlaceholderLabels(on: boolean): void {
  placeholderLabels = on
}

function labelTexture(text: string): THREE.Texture | null {
  if (typeof document === 'undefined') return null
  let tex = labelCache.get(text)
  if (tex) return tex
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = 'rgba(20,30,28,0.82)'
  ctx.beginPath()
  ctx.roundRect(2, 2, 252, 60, 14)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.font = '600 26px "Noto Sans Thai", "Leelawadee UI", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 128, 34, 240)
  tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  labelCache.set(text, tex)
  return tex
}

function makePlaceholder(category: string, id: string, label?: string): THREE.Group {
  const spec = placeholderSpec(category, id)
  const [w, h, d] = spec.size
  const root = new THREE.Group()
  root.name = `placeholder:${category}/${id}`
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ color: spec.color }),
  )
  box.position.y = h / 2
  box.castShadow = box.receiveShadow = true
  root.add(box)
  // ป้ายชื่อ id บนกล่องชั่วคราวแสดงเฉพาะเมื่อเปิดไว้ (ฉากตรวจ/ดีบัก) — ฉากเล่นจริงไม่มีป้าย
  const tex = placeholderLabels ? labelTexture(label ?? `${category}/${id}`) : null
  if (tex) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }))
    const sw = Math.max(0.9, Math.min(2.2, w * 1.1))
    sprite.scale.set(sw, sw / 4, 1)
    sprite.position.y = h + sw / 8 + 0.08
    sprite.renderOrder = 10
    root.add(sprite)
  }
  root.userData = {
    id,
    options: {},
    size: { width: w, depth: d, height: h },
    anchors: {},
    placeholder: true,
  }
  return root
}

const legacySet = new Set(LEGACY_STANDIN)
const wantsLegacy = (category: string, id: string) =>
  legacyAvailable() && (legacySet.has(`${category}/${id}`) || legacySet.has(`${category}/*`))

/** ขอชิ้นงาน — คืน Group ที่จุดกำเนิดอยู่กลางฐาน หัน +Z เสมอ ทั้งของจริงและกล่องชั่วคราว */
export function make(category: string, id: string, options: AssetOptions = {}): THREE.Group {
  const mod = moduleFor(category)
  let out: THREE.Group | null = null
  let reason: MissingAsset['reason'] = 'no-module'
  // ลำดับ: ชิ้นงานสไตล์ต้นฉบับที่ทำเสร็จใน src/art/models → ตัวแทนต้นฉบับ (legacy) → ของเก่าใน models/ crops/ → กล่องชั่วคราว
  const art = artModules[category]
  const inArt = !!art && Object.hasOwn(art.names, id) && typeof document !== 'undefined'
  if (!inArt && wantsLegacy(category, id)) {
    const order = mod ? Object.keys(mod.names).indexOf(id) : -1
    out = makeLegacy(category, id, options, Math.max(0, order))
  }
  if (!out && inArt) {
    try {
      out = art.make(id, options)
      out.userData.art = true
    } catch (err) {
      if (!(err instanceof RangeError)) throw err
      reason = 'bad-option'
    }
  }
  if (!out && mod && !inArt) {
    reason = 'no-id'
    if (Object.hasOwn(mod.names, id)) {
      try {
        out = mod.make ? mod.make(id, options) : mod.crop ? mod.crop(id) : null
        if (out && !out.userData.size) {
          const s = new THREE.Box3().setFromObject(out).getSize(new THREE.Vector3())
          out.userData.size = { width: s.x, depth: s.z, height: s.y }
        }
      } catch (err) {
        if (!(err instanceof RangeError)) throw err
        reason = 'bad-option'
        out = null
      }
    }
  }
  if (!out) {
    noteMissing(category, id, options, reason)
    out = makePlaceholder(category, id, nameOf(category, id))
  }
  out.userData.asset = { category, id }
  return out
}

export function sizeOf(obj: THREE.Object3D): AssetSize {
  return obj.userData.size as AssetSize
}

export function isPlaceholder(obj: THREE.Object3D): boolean {
  return obj.userData.placeholder === true
}

export function anchor(obj: THREE.Object3D, name: string): [number, number, number] | undefined {
  return (obj.userData.anchors as Record<string, [number, number, number]> | undefined)?.[name]
}

/** เล่นท่า (เฉพาะของจริงที่โมดูลรองรับ) — กล่องชั่วคราวไม่ทำอะไร */
export function animate(obj: THREE.Object3D, clip: string, t: number): void {
  if (isPlaceholder(obj)) return
  if (obj.userData.legacy) return animateLegacy(obj, clip, t)
  if (obj.userData.art) return artModules[(obj.userData.asset as { category: string }).category]?.animate?.(obj, clip, t)
  const a = obj.userData.asset as { category: string } | undefined
  if (a) moduleFor(a.category)?.animate?.(obj, clip, t)
}

/** ให้ตัวละครถือของในมือ (ของจริงใช้ anchors.hand, ตัวแทนแบบต้นฉบับใช้ตำแหน่งแขนเดิม) */
export function hold(character: THREE.Object3D, item: THREE.Object3D): void {
  if (holdLegacy(character, item)) return
  const hand = anchor(character, 'hand') ?? [0.3, 0.9, 0.2]
  character.add(item)
  item.position.set(hand[0], hand[1], hand[2])
}

export type { Expression } from './portraits'
export { EXPRESSIONS } from './portraits'

/**
 * รูปหน้า 2D สำหรับกล่องบทสนทนา: portrait('ing', 'shy') → URL ของ WebP 512×512 พื้นโปร่งใส
 * หัวอยู่ตำแหน่งเดียวกันทุกสีหน้า; คืน undefined ถ้ายังไม่มีรูปของคนนั้น (ใช้ icon('characters', id) แทนได้)
 */
export function portrait(id: string, expression: Expression = 'normal'): string | undefined {
  return portraitUrl(id, expression)
}

/**
 * เปลี่ยนสีหน้าบนหน้าโมเดล 3D ของตัวละคร ให้ตรงกับรูปหน้าในกล่องบทพูด (CAST_AND_TOWN 5.1)
 * คืน false ถ้าตัวละครตัวนั้นยังเป็นตัวแทนต้นฉบับที่ไม่มีแผ่นหน้า (ลุงเข่ง นที) — เกมเล่นต่อได้ตามปกติ
 */
export function setExpression(root: THREE.Object3D, expression: Expression): boolean {
  return setArtExpression(root, expression)
}

export { EMOTES, EMOTE_FOR_GIFT, EMOTE_SECONDS, emoteSvg, emoteUrl, type Emote } from '../art/emotes'
export { GIFT_CLIPS, GIFT_POSE_SECONDS } from './legacy'

/**
 * ฟองอารมณ์เหนือหัวตัวละคร (ไอคอน SVG: heart note dots sweat anger exclaim) — burst = หัวใจลอยเพิ่ม 3 ดวง (ระดับชอบมาก)
 * ลำดับใช้งาน: const bubble = emote(ตัวละคร, 'heart', true); ทุกเฟรม if (!updateEmote(bubble, วินาทีนับจากเริ่ม)) disposeEmote(bubble)
 * ท่ารับของขวัญ: animate(ตัวละคร, GIFT_CLIPS.love | like | dislike | hate, วินาทีนับจากเริ่ม) เล่น GIFT_POSE_SECONDS แล้วกลับ 'idle'
 */
export function emote(character: THREE.Object3D, kind: Emote, burst = false): THREE.Group {
  const bubble = createEmote(kind, burst)
  const top = (anchor(character, 'hold') ?? [0, 2.45, 0])[1]
  bubble.position.set(0, top - 0.22, 0) // เหนือหัว/หมวกพอดี (จุด hold อยู่สูงกว่าเพราะเผื่อของที่ชู)
  character.add(bubble)
  return bubble
}
export { updateEmote, disposeEmote }

/** ภาพแผนที่ทั้งเมืองสำหรับหน้าแผนที่ (ปุ่มแผนที่): { url, aspect } — ภาพ 2D ของ GPT ที่ผ่านการตรวจแล้ว */
export function mapImage(): { url: string; aspect: number } {
  return VALLEY_MAP
}

/** id ตัวละครที่มีรูปหน้า 2D แล้ว */
export function portraits(): string[] {
  return portraitIds()
}

export type { CropStage, Debris, FieldCell, FieldStats, FieldView, Ground } from '../art/farm/field'

/**
 * ลานไร่ของโซน A (HARVEST_PLAN 6.1): ผังและตัววาดแบบ InstancedMesh
 *   farm.layout            ข้อมูลผัง: FARM (จุดเริ่ม 36×28 ช่อง คูน้ำ ผืน 6×6 วันแรก), FARM_PLOTS, FARM_BRIDGES, FARM_BOUNDS,
 *                          isTillable(col,row), isWalkable(col,row), cellAt(x,z), cellCenter(col,row), cellIndex(col,row), plotOf, isStarterCell
 *   farm.createFieldView() ตัววาดช่องดิน เศษซาก และพืชทั้งไร่: view.set(index, { ground, debris, crop }) แล้ว view.update({ x, z ของผู้เล่น })
 *                          ใส่ view.root ลงฉากครั้งเดียว; view.stats() คืน draw calls / สามเหลี่ยมของไร่
 *   farm.buildLand()       ผืนดิน สะพาน กก (ฉาก legacy-garden ใส่ให้แล้ว ไม่ต้องเรียกซ้ำ)
 */
/** sparseDebris(index): ผังเศษซากวันแรกแบบโปร่ง ~12% ของช่อง ไม่มีสองชิ้นติดกัน (LOOK_GATE ข้อ 2) */
export const farm = { layout: farmLayout, createFieldView, buildLand: buildFieldLand, sparseDebris }

/**
 * ฉากโซนจริงของฝั่งงานภาพ (CAST_AND_TOWN หัวข้อ 2 และ 2.1) — ตอนนี้มีโซน D เมืองทรงคนอง: zones.D
 *   size, spawn              ขนาดโซนและจุดเกิด
 *   lots, doors              ที่ตั้งอาคาร (id, asset, at, rot องศา) และจุดยืนหน้าประตูของแต่ละอาคาร
 *   water, colliders, ground เขตน้ำ กล่องชนของของประกอบฉาก (กล่องเรียบ ไม่รวมอาคารใน lots) และพื้น
 *   exits, markers, hangouts, plaza  ทางออก จุดกดใช้ จุดยืนของชาวบ้าน
 *   build(root)              สร้างฉาก 3D (พื้น ถนน คลอง สะพาน ของประกอบ) คืน { update, waterTime, waterLevel, dispose } แบบเดียวกับ render/scenery.ts
 */
/**
 * sprite sheet ที่ถ่ายจากโมเดล 3D ของเรา (ART_DIRECTION_V2 ข้อ 3.5) — id: playerb playerb-medium playerb-large (เป้หลังตามขนาดกระเป๋า) kheng dog hen horse field
 *   sprites.sheet(id) → { url, meta }  (meta.clips[ท่า] = { col, frames, fps, loop }, แถว = ทิศ 8 ทิศ)
 *   sprites.createBillboard(id) → แผ่นภาพหันเข้ากล้อง: board.set(ท่า, sprites.directionRow(หันx, หันz, กล้องx − ตัวx, กล้องz − ตัวz), วินาที)
 *   พืช/เศษซากในไร่วาดเป็นแผ่นภาพเองใน farm.createFieldView() แล้ว (ปิดด้วย { sprites: false })
 */
export * as sprites from '../art/sprites'
import logoUrl from './ui/logo.png?url'
import summaryBgUrl from './ui/summary-bg.png?url'
import titleBgUrl from './ui/title-bg.png?url'
/** ภาพ UI ของหน้าเริ่มเกมและหน้าสรุปฟาร์ม (ART_DIRECTION_V2 ข้อ 5.1): ภาพพิกเซลขนาดจริง ขยายด้วย CSS image-rendering: pixelated — โลโก้ 256×120 · ฉากหลังหน้าเริ่ม 563×260 · ลายตารางปูซ้ำ 32×32 */
export const ui = { logo: logoUrl, titleBackground: titleBgUrl, summaryBackground: summaryBgUrl }
/**
 * ภาพพิกเซล 2D ทั้งจอ (ART_DIRECTION_V2 กล่องอัปเดตสุดท้าย)
 *   const pass = pixel.createPixelPass(renderer) → pass.render(scene, camera) แทน renderer.render · pass.resize() เมื่อจอเปลี่ยนขนาด
 *   pixel.lookCamera(perspectiveCamera, จุดเท้าผู้เล่น, กว้าง/สูง, pixel.LOOK_CAMERA.outdoor.view หรือ indoor.view) = ค่ากล้องของ LOOK_GATE ข้อ 1
 *   ต้องปิดหมอก (scene.fog = null): หมอกตามระยะทำให้สีซีดและไล่แสงแบบ 3D
 */
export * as pixel from '../art/pixel'
export { ZONE_SCENES as zones } from '../art/zones'
export type { ZoneScene, ZoneScenery } from '../art/zones'

const iconCache = new Map<string, string>()
/** หมวดที่เป็นของมีด้าม: ไอคอนเอียงทแยงแบบเครื่องมือ */
const HANDLED = new Set(['tools/hoe', 'tools/sickle', 'tools/axe', 'tools/hammer', 'gear/rod'])
/** มุมที่เห็นรูปทรงของแต่ละเครื่องมือชัดที่สุด: ขวาน/เคียว/เบ็ด มองด้านข้าง จอบมองเฉียงให้เห็นใบจอบ ค้อนมองด้านหน้า */
const ICON_YAW: Record<string, number> = { 'tools/hoe': 1.0, 'tools/axe': Math.PI / 2, 'tools/sickle': Math.PI / 2, 'gear/rod': Math.PI / 2, 'tools/hammer': 0, 'tools/can': Math.PI }

/**
 * ภาพไอคอนของชิ้นงาน เรนเดอร์จากโมเดลจริง (สีและสีโลหะตามตัวเลือก เช่น { level: 3 }) มีเงาขอบเข้ม
 * คืน data URL (PNG พื้นโปร่งใส) ใช้เป็น src ของ <img> หรือ background ของปุ่มได้เลย ผลถูกเก็บ cache ตาม หมวด/id/ตัวเลือก/ขนาด
 * คืน '' เมื่อไม่มี DOM (unit test) หรือชิ้นนั้นยังเป็นกล่องชั่วคราว
 */
export function icon(category: string, id: string, options: AssetOptions = {}, pixels = 128): string {
  const key = `${category}/${id}?${JSON.stringify(options)}@${pixels}`
  const cached = iconCache.get(key)
  if (cached !== undefined) return cached
  let url = ''
  if (typeof document !== 'undefined') {
    const obj = make(category, id, options)
    const kind = `${category}/${id}`
    if (!isPlaceholder(obj)) url = renderIcon(obj, pixels, { handled: HANDLED.has(kind), yaw: ICON_YAW[kind] })
    dispose(obj)
  }
  iconCache.set(key, url)
  return url
}
/** ให้ตัวละครชูของเหนือหัว (ใช้คู่กับท่า 'carry') — คืน false ถ้าตัวละครนั้นชูของไม่ได้ */
export function carry(character: THREE.Object3D, item: THREE.Object3D): boolean {
  return carryLegacy(character, item)
}

/**
 * ท่าชูโชว์ (pose: show) และท่าชูค้าง (carry) เฉพาะท่อนบน — เรียกหลัง animate(ตัวละคร, 'walk'|'idle', เวลา) ในเฟรมเดียวกัน
 * ลำดับใช้งาน: const item = make('tools','sickle',{level:2}); carry(player, item); ทุกเฟรม poseUpperBody(player,'show', วินาทีนับจากเริ่ม);
 * จบแล้ว dispose(item) (ตัวละครกลับมือเปล่าเองในเฟรมถัดไป)
 */
export function poseUpperBody(character: THREE.Object3D, clip: 'carry' | 'show', t: number): boolean {
  return poseUpperBodyLegacy(character, clip, t)
}

/** จริงเมื่อชิ้นนี้มาจากโมดูลสไตล์ต้นฉบับใน src/art/models */
export function isArt(obj: THREE.Object3D): boolean {
  return obj.userData.art === true
}

export function isLegacy(obj: THREE.Object3D): boolean {
  return obj.userData.legacy === true
}

export function dispose(obj: THREE.Object3D): void {
  if (obj.userData.legacy) return disposeLegacy(obj)
  if (obj.userData.art) {
    const art = artModules[(obj.userData.asset as { category: string }).category]
    if (art?.dispose) return art.dispose(obj)
  }
  if (isPlaceholder(obj)) {
    obj.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (mesh.isMesh) {
        mesh.geometry.dispose()
        ;(mesh.material as THREE.Material).dispose()
      } else if ((o as THREE.Sprite).isSprite) {
        ;(o as THREE.Sprite).material.dispose() // texture ป้ายใช้ร่วมกัน ไม่ dispose
      }
    })
    obj.removeFromParent()
    return
  }
  const a = obj.userData.asset as { category: string } | undefined
  const mod = a ? moduleFor(a.category) : undefined
  if (mod?.dispose) mod.dispose(obj)
  else obj.removeFromParent()
}

/** รายการชิ้นงานที่ถูกขอแต่ยังไม่มีของจริง (ใช้จดลง docs/PROGRESS.md) */
export function missingAssets(): MissingAsset[] {
  return [...missing.values()].sort((a, b) =>
    `${a.category}/${a.id}`.localeCompare(`${b.category}/${b.id}`),
  )
}

export function loadedModules(): string[] {
  return [...modules.keys()].sort()
}
