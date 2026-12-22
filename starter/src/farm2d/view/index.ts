// ตัววาดฟาร์ม 2D (PixiJS) — remodel-2d-farm เฟส 1–7
// รับสถานะจากเกมทางเดียว (FarmFrame) แล้ววาด: ไม่มีกติกาเกมในไฟล์นี้ และไม่แก้สถานะเกม
// พื้น/น้ำ (terrain.ts) → ของแบนบนพื้น → ดินพรวน → เงา → ทุกอย่างที่มีความสูงเรียงตามเท้า (y-sort ร่วมกันทุกหมวด) → อนุภาค → แสง → อากาศ
import { Application, Container, Graphics, Sprite, Rectangle, Texture, TextureSource, TilingSprite } from 'pixi.js'
import type * as THREE from 'three'
import { COLOR, DAYLIGHT, LIT, LOOK2D, NIGHT_WASH, SEASONAL, WEATHER_LOOK } from '../../data/look2d'
import { FARM_AIM } from '../../data/controls'
import { FIELD } from '../../data/farm'
import type { Doorway } from '../../render/doorway'
import { cellOf } from '../../sim/field'
import { isSeed } from '../../sim/crops'
import { visualStage, type PlotState } from '../../sim/plot'
import { footOf, type Prop } from '../layout'
import { Land, type Scene } from '../scene'
import { clearSpots, forestProps, SCENE_SEASONS } from '../forest'
import { getZone } from '../../world/zones'
import { sceneOf } from '../scenes'
import { burst, createLife, createParticles, createWanderer, rand, type Burst } from './life'
import { clipTexture, frame, fromCanvas, hasFrame, hasSheet, itemTexture, loadArt, roofShadow, sheet, treeShadow, winterArt } from './sheets'
import { WALL } from '../scenes/rooms'
import { paintRoom } from './room'
import { CHUNK, loadTiles, paintChunk, paintSoil, paintWater } from './terrain'
import { ZOOM, clampLevel, nearestLevel, renderScale, zoomScales, type ZoomLevel } from './zoom'

const PX = LOOK2D.px
const TAU = Math.PI * 2
/** แช่บ่อ: ส่วนของความสูงตัวที่อยู่ใต้น้ำ */
const SOAK_HIDE = 0.42

export interface Actor { key: string; asset: string; x: number; z: number; heading: number; clip: string; t: number; /** ตัวสั่นตอนชาร์จ (ระดับ 2 ขึ้นไป) */ shake?: number }
export interface FarmFrame {
  time: number
  dt: number
  hour: number
  season: number
  weather: string
  /** ระดับบ้าน 1–3 (ภาพบ้านเปลี่ยนตามการต่อเติม) */
  house: number
  player: Actor & { /** ของที่ชูอยู่เหนือหัว */ held: { key: string; url: () => string; grow: number } | null }
  others: Actor[]
  items: { key: string; url: () => string; x: number; z: number; /** ของป่า: ใหญ่ขึ้นและมีประกายให้เห็นแต่ไกล */ wild?: boolean; /** วางบนโต๊ะร้าน: ยกสูงจากพื้น (px) */ lift?: number; /** ยังซื้อไม่ได้ (นอกฤดู/ยังไม่ปลดล็อก): จางลง */ dim?: boolean }[]
  target: { x: number; z: number; kind: string; /** กรอบเป็นช่อง [กว้าง, สูง] */ box: [number, number]; lift: number } | null
  bubble: { name: string; x: number; z: number; t: number } | null
  talking: boolean
  /** กำลังแช่บ่อ: จุดผิวน้ำ (เห็นแค่หัวกับไหล่) */
  soak?: { x: number; z: number; front: number } | null
}

export interface Farm2d {
  canvas: HTMLCanvasElement
  setActive(on: boolean): void
  /** เปลี่ยนฉากเป็นโซนนี้ (false = โซนนี้ไม่มีฉาก 2D) */
  setScene(id: string): boolean
  plot(p: PlotState): void
  /** กล้องเริ่มใหม่ตรงผู้เล่น (เปลี่ยนโซน/ย้ายตำแหน่ง) */
  snap(): void
  update(f: FarmFrame): void
  burst(kind: Burst, x: number, z: number): void
  door(name: string): Doorway
  /** ให้กล้อง three ฉายตำแหน่งโลก → จอแบบเดียวกับภาพ 2D (ป้ายชื่อ วงกลมเปลี่ยนฉาก) */
  project(camera: THREE.Camera): void
  /** จุดบนจอ (px ของ CSS) → พิกัดพื้น */
  ground(x: number, y: number): { x: number; z: number }
  resize(width: number, height: number): void
  /** เห็นทั้งฟาร์มในภาพเดียว (ถ่ายภาพตรวจเท่านั้น) */
  overview(on: boolean): void
  /** ไปยังระดับซูม (เลื่อนนุ่ม ๆ ~150 ms ถ้า animate) คืนระดับที่ใช้ */
  zoomTo(level: ZoomLevel, animate?: boolean): ZoomLevel
  zoomLevel(): ZoomLevel
  /** บีบสองนิ้ว: ตัวคูณระยะ (มากกว่า 1 = นิ้วหุบเข้า = ถอยออก) ภาพขยายตามนิ้วทันที */
  pinch(factor: number): void
  /** ปล่อยนิ้ว: ดีดเข้าระดับที่ใกล้ที่สุด คืนระดับนั้น (null = ไม่ได้บีบอยู่) */
  pinchEnd(): ZoomLevel | null
  stats(): { scale: number; /** ระดับซูม และตัวคูณที่เห็นจริงตอนนี้ (ระหว่างเลื่อนไม่เป็นจำนวนเต็ม) */ zoom: ZoomLevel; shown: number; width: number; height: number; sprites: number; particles: number; chunks: number; chunksAll: number; /** แผ่นพื้นที่ยังไม่มีหรือยังเป็นฤดูเก่า */ stale: number; frameMs: number; /** จำนวนเฟรมที่ออกจอโดยมีพื้นในจอขาด (ต้องเป็น 0) */ bare: number; /** ของที่จางอยู่เพราะบังผู้เล่น */ faded: number }
}

const mixColor = (a: number, b: number, k: number): number => {
  const f = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k)
  return (f(16) << 16) | (f(8) << 8) | f(0)
}
const multiply = (a: number, b: number): number => {
  const f = (s: number) => Math.round((((a >> s) & 255) * ((b >> s) & 255)) / 255)
  return (f(16) << 16) | (f(8) << 8) | f(0)
}
const divide = (a: number, b: number): number => {
  const f = (s: number) => Math.min(255, Math.round((((a >> s) & 255) * 255) / Math.max(1, (b >> s) & 255)))
  return (f(16) << 16) | (f(8) << 8) | f(0)
}
export function daylight(hour: number): { tint: number; dark: number; mist: number } {
  let i = 1
  while (i < DAYLIGHT.length - 1 && DAYLIGHT[i][0] < hour) i++
  const [h0, c0, d0, m0] = DAYLIGHT[i - 1]
  const [h1, c1, d1, m1] = DAYLIGHT[i]
  const k = Math.min(1, Math.max(0, (hour - h0) / (h1 - h0)))
  return { tint: mixColor(c0, c1, k), dark: d0 + (d1 - d0) * k, mist: m0 + (m1 - m0) * k }
}
/** แถวทิศของแผ่นภาพ: 0 หันเข้าจอ · 2 ซ้าย · 4 หันหลัง · 6 ขวา */
export const facingRow = (heading: number): number => ((Math.round((-heading / TAU) * 8) % 8) + 8) % 8

/** บ้านแต่ละระดับ: ระยะเลื่อนให้บันไดตรงประตูเดียวกัน · ช่องประตู [ซ้าย ขวา บน ล่าง] · กระจกอื่นที่ไฟติด (px เทียบจุดยึด) */
const HOUSES: { dx: number; door: [number, number, number, number]; panes: [number, number, number, number][] }[] = [
  { dx: -16, door: [-8, 25, -109, -42], panes: [[-95, -74, -109, -79], [88, 109, -109, -79], [-3, 21, -185, -163]] },
  { dx: 34, door: [-56, -27, -102, -39], panes: [[-133, -115, -102, -72], [10, 29, -102, -72], [84, 124, -95, -68], [-48, -30, -169, -146]] },
  { dx: 9, door: [-31, -2, -88, -31], panes: [[-161, -141, -87, -62], [-98, -75, -87, -62], [57, 81, -87, -62], [132, 189, -77, -50], [-123, -106, -158, -136], [-27, -10, -163, -140], [69, 85, -156, -133]] },
]

const seeded = (seed: number) => () => {
  seed = (Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9) | 0
  return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296
}

/** ระยะของพืช → ช่องในแผ่น 2d-v3/props/crops-* (ช่อง 4 = ตอหลังเก็บ) */
const STAGE_CELL: Record<string, number> = { seedling: 0, young: 1, growing: 2, ripe: 3, regrowth: 4, spent: 4 }

interface Solid { root: Container; x0: number; y0: number; x1: number; y1: number; sort: number; fade: boolean; tops: Sprite[]; sway: number; bob: number; skew: Sprite[]; phase: number; baseY: number; shadow?: Container }

export async function createFarm2d(host: HTMLElement, before: Element | null): Promise<Farm2d> {
  TextureSource.defaultOptions.scaleMode = 'nearest'
  const app = new Application()
  const [tiles] = await Promise.all([
    loadTiles(),
    app.init({ width: 640, height: 360, antialias: false, roundPixels: true, backgroundColor: COLOR.foliage, preference: 'webgl', autoStart: false, sharedTicker: false, resolution: 1, powerPreference: 'high-performance' }),
    loadArt(),
  ])
  const canvas = app.canvas
  canvas.id = 'farm2d'
  canvas.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;image-rendering:pixelated;display:none'
  host.insertBefore(canvas, before)

  // ---------- ชั้นภาพ ----------
  const waterBase = new TilingSprite({ texture: fromCanvas(paintWater(tiles, 0)), width: 640, height: 360 })
  const waterGlint = new TilingSprite({ texture: fromCanvas(paintWater(tiles, 1)), width: 640, height: 360 })
  const world = new Container()
  const under = new Container()
  const ground = new Container()
  const flat = new Container()
  const soil = new Container()
  const shadows = new Container()
  const marks = new Container()
  const dusk = new Sprite(frame('dot').texture)
  dusk.blendMode = 'multiply'
  /** ม่านน้ำเงินบาง ๆ บนพื้นตอนกลางคืน: คูณสีอย่างเดียวทำให้ทรายเป็นน้ำตาล ไม่ใช่ม่วงน้ำเงินแบบฉากคืน v3 */
  const night = new Sprite(frame('dot').texture)
  night.tint = NIGHT_WASH.color
  const things = new Container({ sortableChildren: true })
  const over = new Container()
  world.addChild(under, ground, flat, soil, shadows, dusk, night, marks, things, over)
  const mist = new TilingSprite({ texture: fromCanvas(paintMist()), width: 640, height: 360 })
  const mood = new Sprite(frame('dot').texture)
  mood.blendMode = 'multiply'
  const lights = new Container()
  const sky = new Container()
  app.stage.addChild(waterBase, waterGlint, world, mist, mood, lights, sky)
  const particles = createParticles(over)

  // ---------- พื้น: วาดใน worker เรียงจากใกล้ผู้เล่น ----------
  let scene: Scene = sceneOf('z01-farm')!
  let [cx0, cx1, cy0, cy1] = [0, 0, 0, 0]
  const chunks = new Map<string, Sprite>()
  const worker = new Worker(new URL('./terrain.worker.ts', import.meta.url), { type: 'module' })
  let groundSeason = -1
  let waiting = 0
  const asked = new Map<string, number>()
  /** ฤดูของพื้นที่วางอยู่ และแผ่นฤดูใหม่ที่รอวางพร้อมกันทั้งจอ (ไม่ให้เห็นหญ้าตัดกับหิมะเป็นช่องสี่เหลี่ยม) */
  const painted = new Map<string, number>()
  const freshGround = new Map<string, [number, number, Uint8ClampedArray<ArrayBuffer>]>()
  const install = (cx: number, cy: number, data: Uint8ClampedArray<ArrayBuffer>) => {
    const c = document.createElement('canvas')
    c.width = c.height = CHUNK
    c.getContext('2d')!.putImageData(new ImageData(data, CHUNK, CHUNK), 0, 0)
    const key = `${cx},${cy}`
    let s = chunks.get(key)
    if (!s) {
      s = new Sprite()
      s.position.set(cx * CHUNK, cy * CHUNK)
      ground.addChild(s)
      chunks.set(key, s)
    } else s.texture.destroy(true)
    s.texture = fromCanvas(c)
    painted.set(key, groundSeason)
  }
  const release = () => {
    if (!freshGround.size) return
    for (const [key, s] of chunks) if (s.visible && painted.get(key) !== groundSeason && !freshGround.has(key)) return
    for (const [cx, cy, data] of freshGround.values()) install(cx, cy, data)
    freshGround.clear()
  }
  worker.onmessage = (e: MessageEvent<{ scene: string; cx: number; cy: number; season: number; data: Uint8ClampedArray<ArrayBuffer> }>) => {
    waiting--
    const { cx, cy, season, data } = e.data
    if (season !== groundSeason || e.data.scene !== scene.id) return
    if (chunks.has(`${cx},${cy}`)) freshGround.set(`${cx},${cy}`, [cx, cy, data])
    else install(cx, cy, data)
    release()
  }
  /** ก้อนที่อยู่ในจอแต่ยังไม่มีพื้น: วาดในหน้าหลักทันที ไม่รอ worker — เฟรมแรกของฉากวาดครบทั้งจอ หลังจากนั้นเฟรมละก้อน */
  let primed = false
  let bare = 0
  /** ก้อนในจอที่ยังไม่มีพื้น */
  const missing = () => {
    let n = 0
    for (let cy = Math.max(cy0, Math.floor(view.y / CHUNK)); cy <= Math.min(cy1, Math.floor((view.y + view.h - 1) / CHUNK)); cy++)
      for (let cx = Math.max(cx0, Math.floor(view.x / CHUNK)); cx <= Math.min(cx1, Math.floor((view.x + view.w - 1) / CHUNK)); cx++) if (!chunks.has(`${cx},${cy}`)) n++
    return n
  }
  const fillView = (season: number) => {
    const [vx0, vx1] = [Math.max(cx0, Math.floor(view.x / CHUNK)), Math.min(cx1, Math.floor((view.x + view.w - 1) / CHUNK))]
    const [vy0, vy1] = [Math.max(cy0, Math.floor(view.y / CHUNK)), Math.min(cy1, Math.floor((view.y + view.h - 1) / CHUNK))]
    for (let cy = vy0; cy <= vy1; cy++)
      for (let cx = vx0; cx <= vx1; cx++) {
        if (chunks.has(`${cx},${cy}`)) continue
        install(cx, cy, paintChunk(scene, tiles, cx, cy, season))
        asked.set(`${cx},${cy}`, season)
        if (primed && !whole) return
      }
    primed = true
  }
  /** ขอก้อนที่ยังไม่ได้วาด ใกล้จุดกลางจอก่อน ครั้งละไม่เกิน 6 ก้อน */
  const askChunks = (season: number) => {
    if (season !== groundSeason) {
      groundSeason = season
      asked.clear()
      freshGround.clear()
    }
    if (waiting > 2) return
    const mx = view.x + view.w / 2
    const my = view.y + view.h / 2
    const list: [number, number, number][] = []
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) if (asked.get(`${cx},${cy}`) !== season) list.push([cx, cy, Math.hypot((cx + 0.5) * CHUNK - mx, (cy + 0.5) * CHUNK - my)])
    list.sort((a, b) => a[2] - b[2])
    for (const [cx, cy] of list.slice(0, 6)) {
      asked.set(`${cx},${cy}`, season)
      waiting++
      worker.postMessage({ scene: scene.id, cx, cy, season })
    }
  }

  // ---------- ของในฉาก ----------
  const solids: Solid[] = []
  const homes = new Map<Sprite, number>()
  /** ฤดูของชุดภาพที่วางอยู่: ชิ้นชื่อ <ช่อง>@0..3 เลือกตามฤดู (มีน้อยกว่า 4 แบบ = ใช้แบบ 0) */
  let decor = 0
  const look = (name: string): string => snowy(hasFrame(`${name}@${decor}`) || hasFrame(`${name}@${decor}.top`) ? `${name}@${decor}` : hasFrame(`${name}@0`) ? `${name}@0` : name)
  /** หน้าหนาวใช้ชิ้นที่มีหิมะ (<ชิ้น>@w) ถ้ามี */
  const snowy = (name: string): string => (decor === 3 && hasFrame(`${name}@w`) ? `${name}@w` : name)
  const place = (name: string, x: number, y: number): Sprite => {
    const f = frame(name)
    const s = new Sprite(f.texture)
    s.position.set(x - f.ax, y - f.ay)
    return s
  }
  const castShadow = (p: Prop, x: number, y: number): Container | undefined => {
    const kind = p.shadow ?? 'none'
    if (kind === 'none') return undefined
    if (kind === 'building' && p.solid) {
      // แดดจากซ้ายบน: เงาทอดไปขวาล่าง
      const b = p.solid
      const f = roofShadow(Math.round((b.x1 - b.x0) * PX), Math.round((b.z1 - b.z0) * PX))
      const s = new Sprite(f.texture)
      s.position.set(Math.round(b.x0 * PX) - f.ax, Math.round(b.z0 * PX) - f.ay)
      s.tint = LOOK2D.shadow.color
      s.alpha = LOOK2D.shadow.alpha
      shadows.addChild(s)
      return s
    }
    const f = p.foot ?? [0.5, 0.4]
    const big = kind === 'tree'
    const crown = big ? frame(hasFrame(`${p.sprite}.top`) ? `${p.sprite}.top` : p.sprite).texture.width : 0
    const s = new Sprite(big ? treeShadow(crown * 0.74).texture : frame('shadow-l').texture)
    s.anchor.set(0.5)
    const wide = big ? 1 : (f[0] * 2 * PX + 14) / 64
    s.scale.set(wide, big ? 1 : Math.max(0.7, wide * 0.9))
    s.position.set(Math.round(x + (big ? crown * 0.1 : 5)), Math.round(y - f[1] * PX * 0.4 + (big ? 6 : 1)))
    s.tint = LOOK2D.shadow.color
    s.alpha = LOOK2D.shadow.alpha
    shadows.addChild(s)
    return s
  }
  const houses: Sprite[] = []
  const placed: Prop[] = []
  const addProp = (p: Prop): void => {
    const x = Math.round(p.at[0] * PX)
    const y = Math.round(p.at[1] * PX)
    const root = new Container()
    placed.push(p)
    const now = (SCENE_SEASONS[p.sprite] ?? SEASONAL[p.sprite])?.[decor]
    if (now === null) return
    p = { ...p, sprite: look(now ?? p.sprite) }
    const tops: Sprite[] = []
    const skew: Sprite[] = []
    if (p.sprite === 'house') {
      HOUSES.forEach((h, i) => {
        const s = place(snowy(`house-${i + 1}`), h.dx, 0)
        s.visible = i === 0
        houses.push(s)
        root.addChild(s)
      })
    } else if (hasFrame(`${p.sprite}.top`)) {
      const top = place(`${p.sprite}.top`, 0, 0)
      root.addChild(place(`${p.sprite}.base`, 0, 0), top)
      homes.set(top, top.x)
      tops.push(top)
    } else {
      const f = frame(p.sprite)
      const s = new Sprite(f.texture)
      s.pivot.set(f.ax, f.ay)
      root.addChild(s)
      if (p.sway) skew.push(s)
    }
    root.position.set(x, y)
    const sort = Math.round((p.sort ?? p.at[1]) * PX)
    root.zIndex = sort
    const b = root.getLocalBounds()
    ;(p.flat ? (p.sprite.startsWith('lotus') ? under : flat) : things).addChild(root)
    solids.push({ root, x0: x + b.x, y0: y + b.y, x1: x + b.x + b.width, y1: y + b.y + b.height, sort, fade: !!p.fade || (!p.flat && b.height > LOOK2D.fade.tall), tops, sway: p.sway ?? 0, bob: p.bob ?? 0, skew, phase: (Math.abs(x * 7 + y * 3) % 100) / 10, baseY: y, shadow: castShadow(p, x, y) })
  }
  /** รั้วและของที่วางตรงลงชั้นภาพ (ล้างเมื่อเปลี่ยนฉาก) */
  const extras: Container[] = []
  /** รั้วและสะพานในฉาก: เปลี่ยนภาพเมื่อเปลี่ยนฤดู (ขนาดและจุดยึดเท่าเดิม) */
  const rails: [Sprite, string][] = []
  const railing = (name: string, x: number, y: number): Sprite => {
    const s = place(snowy(name), x, y)
    rails.push([s, name])
    return s
  }
  let flowerSpots: [number, number][] = []
  const populate = () => {
  const BOUNDS = scene.bounds
  for (const b of scene.bridges) {
    const [x, y] = [Math.round(b.at[0] * PX), Math.round(b.at[1] * PX)]
    extras.push(flat.addChild(railing(hasFrame(`${b.sprite}@0`) ? `${b.sprite}@0` : b.sprite, x, y)))
  }
  for (const b of scene.field ? FIELD.bridges : []) {
    const x = (FIELD.origin.x + (b.cols[0] + b.cols[1] + 1) / 2) * PX
    const y = (FIELD.origin.z + (b.rows[0] + b.rows[1] + 1) / 2) * PX
    extras.push(flat.addChild(place(b.cols[0] === FIELD.moatCols[0] ? 'plank-h' : 'plank-v', x, y)))
  }
  for (const p of scene.props) addProp(p)
  // รั้ว: แนวนอนใช้ท่อนรั้วจริงต่อกันให้เสาซ้อนพอดี แนวตั้งเป็นเสากับราว (ยังไม่มีภาพรั้วแนวตั้ง)
  for (const [x0, x1, z] of scene.fencesH) {
    const w = frame('fence@0').texture.width
    const n = Math.max(1, Math.round(((x1 - x0) * PX) / (w - 10)))
    for (let i = 0; i < n; i++) {
      const y = Math.round(z * PX)
      const s = railing(`fence@${i % 5 === 1 ? 2 : i % 5 === 3 ? 3 : 0}`, Math.round((x0 + ((x1 - x0) * (i + 0.5)) / n) * PX), y)
      s.zIndex = y
      extras.push(things.addChild(s))
    }
  }
  for (const [z0, z1, x] of scene.fencesV) {
    const n = Math.max(1, Math.round((z1 - z0) / 1.3))
    for (let i = 0; i <= n; i++) {
      const y = Math.round((z0 + ((z1 - z0) * i) / n) * PX)
      const post = railing('fence-post', Math.round(x * PX), y)
      post.zIndex = y
      extras.push(things.addChild(post))
      if (i === n) continue
      const side = place('fence-side', Math.round(x * PX), y + Math.round(((z1 - z0) / n) * PX))
      side.zIndex = y + 1
      extras.push(things.addChild(side))
    }
  }
  // แนวต้นไม้ฝั่งนอก + พุ่มไม้และกอหญ้าโปรยบนเกาะ (seed คงที่: หน้าตาเดิมทุกครั้ง)
  const rng = seeded(scene.seed)
  for (const p of forestProps(scene, rng, scene.room ? [] : clearSpots(getZone(scene.id)))) addProp(p)
  const blocked = scene.props.map(footOf).filter((b) => !!b)
  flowerSpots = []
  const F = scene.field
  if (!scene.room) for (let i = 0, n = Math.round((BOUNDS.x1 - BOUNDS.x0) * (BOUNDS.z1 - BOUNDS.z0) * 0.24); i < n; i++) {
    const x = BOUNDS.x0 + 6 + rng() * (BOUNDS.x1 - BOUNDS.x0 - 12)
    const z = BOUNDS.z0 + 6 + rng() * (BOUNDS.z1 - BOUNDS.z0 - 12)
    const pd = scene.path(x, z)
    const depth = scene.depth(x, z)
    const kind = scene.land(x, z)
    if (depth < 0.45 || kind === Land.paving || kind === Land.sand || kind === Land.mud || (pd < 0.12 && (pd < -2.4 || rng() > 0.16)) || (F && x > F.x0 - 0.5 && x < F.x1 + 0.5 && z > F.z0 - 0.5 && z < F.z1 + 0.5) || scene.woods(x, z) > 0.3) continue
    if (blocked.some((b) => x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3)) continue
    const flowery = Math.sin(x * 0.7) + Math.cos(z * 0.9) > 0.5 || pd < 0.5
    // ของแต่งพื้นจาก 2d-v3/tiles/decor-ground: 0 กอหญ้า 1 ดอกขาว 2 ดอกชมพู 6 รอยเท้า 10 ก้อนดิน
    const onPath = pd < 0.12
    const name = depth < 0.7 ? 'reed' : onPath ? (rng() < 0.35 ? 'decor@10' : rng() < 0.4 ? 'small@2' : `tuft-${'abcde'[Math.floor(rng() * 5)]}`) : flowery && rng() < 0.4 ? `decor@${rng() < 0.6 ? 1 : 2}` : rng() < 0.45 ? 'decor@0' : `tuft-${'abcdef'[Math.floor(rng() * 6)]}`
    if (SEASONAL[name]?.[decor] === null) continue
    const still = name === 'decor@10' || name === 'small@2'
    addProp({ sprite: name, at: [x, z], sway: still ? 0 : 1.4, flat: still, shadow: 'none' })
    if ((name === 'decor@1' || name === 'decor@2') && rng() < 0.12) flowerSpots.push([x, z])
  }

  }

  // ---------- แสงไฟกลางคืน ----------
  const lamp = (x: number, y: number, r: number, tint: number, base = 0.75) => {
    const s = new Sprite(frame('glow').texture)
    s.anchor.set(0.5)
    s.scale.set(r / 48, (r / 48) * 0.85)
    s.position.set(x, y)
    s.tint = tint
    s.blendMode = 'add'
    lights.addChild(s)
    return { s, base, p: rand(0, 9) }
  }
  let [hx, hy] = [0, 0]
  let lamps: ReturnType<typeof lamp>[] = []
  const panes = new Graphics()
  const panesOut: Sprite[] = []
  let level = 1
  const paintPanes = () => {
    const h = HOUSES[level - 1]
    panes.clear()
    if (!scene.field) return
    for (const [x0, x1, y0, y1] of [h.door, ...h.panes]) panes.rect(hx + h.dx + x0, hy + y0, x1 - x0, y1 - y0)
    panes.fill({ color: 0xffa94a, alpha: 0.4 })
  }
  panes.blendMode = 'add'
  lights.addChildAt(panes, 0)

  let life: ReturnType<typeof createLife> | null = null
  let wanderers: ReturnType<typeof createWanderer>[] = []

  // ---------- ตัวละคร ----------
  interface Body { s: Sprite; shadow: Sprite; seen: number }
  const bodies = new Map<string, Body>()
  let tick = 0
  const drawActor = (a: Actor) => {
    const sh = sheet(hasSheet(a.asset) ? a.asset : 'nuan')
    if (!sh) return
    let b = bodies.get(a.key)
    if (!b) {
      b = { s: new Sprite(), shadow: new Sprite(), seen: 0 }
      b.shadow.anchor.set(0.5)
      b.shadow.tint = LOOK2D.shadow.color
      b.shadow.alpha = LOOK2D.shadow.alpha + 0.08
      things.addChild(b.s)
      shadows.addChild(b.shadow)
      bodies.set(a.key, b)
    }
    b.seen = tick
    const x = Math.round(a.x * PX)
    const y = Math.round(a.z * PX)
    b.s.visible = b.shadow.visible = x > view.x - 90 && x < view.x + view.w + 90 && y > view.y - 20 && y < view.y + view.h + 110
    if (!b.s.visible) return
    b.s.texture = clipTexture(sh, a.clip, a.t, facingRow(a.heading))
    b.s.anchor.set(0.5, 1 - sh.feet)
    b.s.position.set(x + (a.shake ? Math.round(Math.sin(performance.now() / (70 - a.shake * 8)) * (a.shake > 3 ? 1.4 : 0.7)) : 0), y)
    b.s.zIndex = y
    b.shadow.texture = frame(sh.height > 34 ? 'shadow-m' : 'shadow-s').texture
    b.shadow.scale.set(a.asset === 'cow' || a.asset === 'horse' ? 1.9 : 1, 1)
    b.shadow.position.set(x + 2, y)
  }

  // คนแช่บ่อ: ตัดภาพยืนหันหน้าเหลือหัวกับไหล่ มีวงน้ำรอบตัว
  const bather = new Container()
  const batherBody = new Sprite()
  batherBody.anchor.set(0.5, 1)
  const rings = new Graphics()
  bather.addChild(rings, batherBody)
  bather.visible = false
  things.addChild(bather)
  let batherOf: Texture | null = null
  const drawBather = (asset: string, at: { x: number; z: number; front: number }, time: number) => {
    const sh = sheet(hasSheet(asset) ? asset : 'nuan')
    if (!sh) return
    const full = clipTexture(sh, 'idle', 0, facingRow(0))
    if (batherOf !== full) {
      batherOf = full
      const { x, y, width, height } = full.frame
      const feet = height * sh.feet
      batherBody.texture = new Texture({ source: full.source, frame: new Rectangle(x, y, width, Math.round(height - feet - sh.height * SOAK_HIDE)) })
    }
    const bob = Math.round(Math.sin(time * 1.6))
    bather.position.set(Math.round(at.x * PX), Math.round(at.z * PX))
    bather.zIndex = at.front * PX
    batherBody.position.y = bob
    rings.clear()
    rings.ellipse(0, 0, 15, 4).fill({ color: 0x2f86a8, alpha: 0.55 })
    for (let i = 0; i < 2; i++) {
      const k = (time * 0.45 + i / 2) % 1
      rings.ellipse(0, 1, 13 + 13 * k, 3.5 + 4 * k).stroke({ color: 0xe9fbff, alpha: 0.75 * (1 - k), width: 1 })
    }
  }

  const heldSprite = new Sprite()
  heldSprite.anchor.set(0.5, 1)
  things.addChild(heldSprite)
  const bubble = new Sprite()
  bubble.anchor.set(0.5, 1)
  over.addChild(bubble)
  const itemSprites = new Map<string, { s: Sprite; shadow: Sprite }>()
  const target = new Graphics()
  let targetKey = ''
  marks.addChild(target)
  const arrow = place('arrow', 0, 0)
  over.addChild(arrow)

  // ---------- ไร่ ----------
  const plots = new Map<string, { p: PlotState; col: number; row: number }>()
  const cells = new Map<string, { soil?: Sprite; plant?: Sprite; key: string }>()
  const soilTextures = new Map<string, Texture>()
  let plotsDirty = true
  let tileKey = ''
  const tilled = (col: number, row: number) => !!plots.get(`f${col}-${row}`)?.p.tilled
  const soilTexture = (mask: number, wet: boolean, part: number) => {
    const k = `${mask},${wet},${part}`
    let t = soilTextures.get(k)
    if (!t) soilTextures.set(k, (t = fromCanvas(paintSoil(tiles, mask, wet, part))))
    return t
  }
  const dropCell = (id: string) => {
    const c = cells.get(id)
    c?.soil?.destroy()
    c?.plant?.destroy()
    cells.delete(id)
  }
  const refreshCells = () => {
    const c0 = Math.floor(view.x / PX - FIELD.origin.x) - 1
    const c1 = Math.ceil((view.x + view.w) / PX - FIELD.origin.x) + 1
    const r0 = Math.floor(view.y / PX - FIELD.origin.z) - 1
    const r1 = Math.ceil((view.y + view.h) / PX - FIELD.origin.z) + 2
    const key = `${c0},${c1},${r0},${r1}`
    if (key === tileKey && !plotsDirty) return
    tileKey = key
    plotsDirty = false
    for (const id of [...cells.keys()]) {
      const c = plots.get(id)!
      if (c.col < c0 || c.col > c1 || c.row < r0 || c.row > r1) dropCell(id)
    }
    for (let row = Math.max(0, r0); row <= Math.min(FIELD.rows - 1, r1); row++)
      for (let col = Math.max(0, c0); col <= Math.min(FIELD.cols - 1, c1); col++) {
        const id = `f${col}-${row}`
        const c = plots.get(id)
        if (!c || !(c.p.tilled || c.p.crop || c.p.debris)) {
          if (cells.has(id)) dropCell(id)
          continue
        }
        const p = c.p
        const mask = p.tilled ? (tilled(col, row - 1) ? 1 : 0) | (tilled(col + 1, row) ? 2 : 0) | (tilled(col, row + 1) ? 4 : 0) | (tilled(col - 1, row) ? 8 : 0) : 0
        const want = `${p.tilled ? mask : '-'}${p.wet}${p.crop}${p.crop ? (isSeed(p) ? 'seed' : visualStage(p)) : ''}${p.debris}`
        const old = cells.get(id)
        if (old?.key === want) continue
        dropCell(id)
        const made: { soil?: Sprite; plant?: Sprite; key: string } = { key: want }
        const x = (FIELD.origin.x + col) * PX
        const y = (FIELD.origin.z + row) * PX
        if (p.tilled) {
          made.soil = new Sprite(soilTexture(mask, p.wet, (col & 1) | ((row & 1) << 1) | ((((col >> 1) * 7 + (row >> 1) * 5) & 3) << 2)))
          made.soil.position.set(x, y)
          soil.addChild(made.soil)
        }
        if (p.crop && !p.debris && isSeed(p)) {
          // เมล็ดที่เพิ่งหว่าน: แบนไปกับดิน เดินทับได้
          made.plant = new Sprite(frame(`seeds@${(col + row * 2) % 3}`).texture)
          made.plant.position.set(x, y)
          soil.addChild(made.plant)
        } else if (p.debris || p.crop) {
          const jx = p.debris ? ((col * 7 + row * 13) % 9) - 4 : 0
          const stage = p.crop ? visualStage(p) : ''
          const plant = new Sprite()
          const f = frame(p.debris ? `debris-${p.debris}@${(col * 5 + row * 11) % 4}` : `plant-${p.crop}@${STAGE_CELL[stage] ?? 0}`)
          plant.texture = f.texture
          plant.pivot.set(f.ax, f.ay)
          plant.position.set(x + 16 + jx, y + 23)
          plant.zIndex = y + 23
          things.addChild(plant)
          made.plant = plant
        }
        cells.set(id, made)
      }
  }

  // ---------- ฝน ----------
  const drops = Array.from({ length: 220 }, () => {
    const s = new Sprite(frame('dot').texture)
    s.tint = 0xcdeefc
    s.alpha = 0.7
    s.skew.x = -0.2
    sky.addChild(s)
    return { s, x: Math.random(), y: Math.random(), v: rand(420, 620) }
  })
  let ripple = 0

  // ---------- กล้อง ----------
  const view = { x: 0, y: 0, w: 640, h: 360 }
  let scale = 1
  let css: [number, number] = [640, 360]
  const focus = { x: 0, y: 0, fresh: true }
  let whole = false
  let active = false
  let frameMs = 0
  const bounds = { x0: 0, y0: 0, x1: 0, y1: 0 }
  const clampAxis = (v: number, size: number, a: number, b: number) => (size >= b - a ? Math.round((a + b - size) / 2) : Math.min(b - size, Math.max(a, v)))
  // ซูม: วาดด้วยตัวคูณจำนวนเต็มเสมอ ระหว่างเลื่อน/บีบนิ้วขยายผืนภาพด้วย CSS (vis) แล้วจบที่จำนวนเต็มพอดี
  let zoomAt: ZoomLevel = 0
  let scales: [number, number, number] = [1, 1, 1]
  /** ตัวคูณที่เห็นตอนนี้ (พิกเซลจอต่อพิกเซลภาพ) */
  let shown = 1
  let pinching = false
  let tween: { from: number; to: number; t: number; sx: number; sy: number } | null = null
  /** จอ = (x, y) + k × ผืนภาพ (px ของ CSS) */
  const vis = { k: 1, x: 0, y: 0 }
  const player = { x: 0, y: 0 }
  const placeAt = (w: number, h: number): [number, number] => [
    clampAxis(Math.round(player.x) + Math.round(focus.x - player.x) - (w >> 1), w, bounds.x0, bounds.x1),
    clampAxis(Math.round(player.y) + Math.round(focus.y - player.y) - (h >> 1), h, bounds.y0, bounds.y1),
  ]
  const fitCanvas = () => {
    const dpr = window.devicePixelRatio || 1
    view.w = Math.ceil((css[0] * dpr) / scale)
    view.h = Math.ceil((css[1] * dpr) / scale)
    canvas.style.width = `${(view.w * scale) / dpr}px`
    canvas.style.height = `${(view.h * scale) / dpr}px`
    app.renderer.resize(view.w, view.h)
    waterBase.width = waterGlint.width = mist.width = view.w
    waterBase.height = waterGlint.height = mist.height = view.h
    mood.scale.set(view.w, view.h)
  }
  const setVis = (k: number, x: number, y: number) => {
    const still = Math.abs(k - 1) < 1e-4 && Math.abs(x) < 0.05 && Math.abs(y) < 0.05
    ;[vis.k, vis.x, vis.y] = still ? [1, 0, 0] : [k, x, y]
    canvas.style.transform = still ? '' : `translate(${x}px, ${y}px) scale(${k})`
  }
  /** ตำแหน่งผู้เล่นบนจอ (px ของ CSS) ตอนนี้ */
  const playerOnScreen = (): [number, number] => {
    const dpr = window.devicePixelRatio || 1
    return [vis.x + (vis.k * (player.x - view.x) * scale) / dpr, vis.y + (vis.k * (player.y - view.y) * scale) / dpr]
  }
  /** ทุกเฟรม: เลือกตัวคูณที่วาด แล้ววางผืนภาพให้ผู้เล่นอยู่ตรงจุดที่ควรเห็น */
  const zoomFrame = (dt: number) => {
    if (whole || (!tween && !pinching)) return
    const dpr = window.devicePixelRatio || 1
    let sx: number
    let sy: number
    if (tween) {
      tween.t += dt
      const u = Math.min(1, tween.t / ZOOM.settle)
      const ease = 1 - (1 - u) ** 3
      shown = u >= 1 ? tween.to : tween.from * (tween.to / tween.from) ** ease
      // ผู้เล่นเลื่อนจากจุดเดิมบนจอไปยังจุดที่ระดับใหม่วาดไว้ จบแล้วผืนภาพไม่มีการขยายเหลือ
      const [w, h] = [Math.ceil((css[0] * dpr) / tween.to), Math.ceil((css[1] * dpr) / tween.to)]
      const [vx, vy] = placeAt(w, h)
      sx = tween.sx + (((player.x - vx) * tween.to) / dpr - tween.sx) * ease
      sy = tween.sy + (((player.y - vy) * tween.to) / dpr - tween.sy) * ease
      if (u >= 1) tween = null
    } else [sx, sy] = [((player.x - view.x) * scale) / dpr, ((player.y - view.y) * scale) / dpr]
    const s = renderScale(scales, shown)
    if (s !== scale) {
      scale = s
      fitCanvas()
      ;[view.x, view.y] = placeAt(view.w, view.h)
    }
    const k = shown / scale
    setVis(k, sx - (k * (player.x - view.x) * scale) / dpr, sy - (k * (player.y - view.y) * scale) / dpr)
  }

  const resize = (width: number, height: number) => {
    css = [width, height]
    const dpr = window.devicePixelRatio || 1
    tween = null
    pinching = false
    setVis(1, 0, 0)
    if (whole) {
      view.w = bounds.x1 - bounds.x0
      view.h = bounds.y1 - bounds.y0
      const k = Math.min(width / view.w, height / view.h)
      canvas.style.width = `${view.w * k}px`
      canvas.style.height = `${view.h * k}px`
      canvas.style.left = `${(width - view.w * k) / 2}px`
      canvas.style.imageRendering = 'auto'
      scale = k * dpr
    } else {
      // ตัวคูณเต็มจำนวน: 1 พิกเซลภาพ = scale × scale พิกเซลจอ ทุกเม็ดเท่ากัน · ระดับไกลไม่เห็นเลยขอบแผนที่
      scales = zoomScales(width * dpr, height * dpr, bounds.x1 - bounds.x0, bounds.y1 - bounds.y0, LOOK2D.view)
      scale = shown = scales[zoomAt + 1]
      canvas.style.left = '0'
      canvas.style.transformOrigin = '0 0'
      canvas.style.imageRendering = 'pixelated'
      fitCanvas()
      return
    }
    app.renderer.resize(view.w, view.h)
    waterBase.width = waterGlint.width = mist.width = view.w
    waterBase.height = waterGlint.height = mist.height = view.h
    mood.scale.set(view.w, view.h)
  }

  const moveCamera = (f: FarmFrame) => {
    const px = f.player.x * PX
    const py = f.player.z * PX
    const tx = px
    const ty = py - LOOK2D.camera.up + (f.talking ? LOOK2D.camera.talk * PX : 0)
    if (focus.fresh) { focus.x = tx; focus.y = ty; focus.fresh = false } else {
      const k = 1 - Math.exp(-f.dt * LOOK2D.camera.follow)
      focus.x += (tx - focus.x) * k
      focus.y += (ty - focus.y) * k
    }
    // ปัดตำแหน่งผู้เล่นกับระยะเยื้องแยกกัน: ผู้เล่นไม่สั่นเทียบกับจอขณะเดิน
    ;[player.x, player.y] = [px, py]
    ;[view.x, view.y] = placeAt(view.w, view.h)
    zoomFrame(f.dt)
  }

  const cull = (time: number, dt: number, player: Actor) => {
    const px = player.x * PX
    const py = player.z * PX
    for (const o of solids) {
      const seen = o.x1 > view.x - 4 && o.x0 < view.x + view.w + 4 && o.y1 > view.y - 4 && o.y0 < view.y + view.h + 4
      if (o.root.visible !== seen) o.root.visible = seen
      if (o.shadow && o.shadow.visible !== seen) o.shadow.visible = seen
      if (!seen) continue
      if (o.sway) {
        const w = Math.sin(time * 1.15 + o.phase) + 0.45 * Math.sin(time * 2.9 + o.phase * 2.3)
        for (const t of o.tops) {
          t.x = homes.get(t)! + Math.round(w * 0.9 * o.sway)
        }
        for (const s of o.skew) s.skew.x = w * 0.035 * o.sway
      }
      if (o.bob) o.root.y = o.baseY + Math.round(Math.sin(time * 1.3 + o.phase) * o.bob)
      if (o.fade) {
        // ตัวผู้เล่น (กว้าง 28 สูง 60 px) ซ้อนกับภาพ และยืนอยู่ด้านหลัง
        const hides = py < o.sort && px + 14 > o.x0 + 6 && px - 14 < o.x1 - 6 && py > o.y0 + 8 && py - 60 < o.y1
        const want = hides && !whole ? LOOK2D.fade.alpha : 1
        if (o.root.alpha !== want) {
          const d = want - o.root.alpha
          o.root.alpha = Math.abs(d) < 0.02 ? want : o.root.alpha + Math.sign(d) * Math.min(Math.abs(d), dt * LOOK2D.fade.speed)
        }
      }
    }
    for (const [key, s] of chunks) {
      const [cx, cy] = key.split(',').map(Number)
      s.visible = (cx + 1) * CHUNK > view.x && cx * CHUNK < view.x + view.w && (cy + 1) * CHUNK > view.y && cy * CHUNK < view.y + view.h
    }
  }

  // ---------- ประตูบ้าน ----------
  const doorHole = new Graphics()
  doorHole.visible = false
  things.addChild(doorHole)

  /** ล้างของฉากเดิมแล้วสร้างฉากใหม่: พื้น ของวาง แสง ชีวิตในฉาก */
  const build = (next: Scene) => {
    scene = next
    for (const o of solids) { o.root.destroy({ children: true }); o.shadow?.destroy() }
    solids.length = houses.length = placed.length = 0
    homes.clear()
    rails.length = 0
    for (const e of extras.splice(0)) e.destroy()
    for (const s of chunks.values()) { s.texture.destroy(true); s.destroy() }
    chunks.clear()
    asked.clear()
    painted.clear()
    freshGround.clear()
    primed = false
    for (const l of lamps) l.s.destroy()
    life?.destroy()
    particles.clear()
    for (const id of [...cells.keys()]) dropCell(id)
    tileKey = ''
    doorHole.visible = false
    const B = scene.bounds
    Object.assign(bounds, { x0: B.x0 * PX, y0: B.z0 * PX, x1: B.x1 * PX, y1: B.z1 * PX })
    cx0 = Math.floor(bounds.x0 / CHUNK)
    cx1 = Math.floor((bounds.x1 - 1) / CHUNK)
    cy0 = Math.floor(bounds.y0 / CHUNK)
    cy1 = Math.floor((bounds.y1 - 1) / CHUNK)
    if (scene.room) {
      // ห้อง: ฉากหลังผืนเดียว ไม่มีก้อนพื้น
      cx1 = cx0 - 1
      const pad = 320
      const back = new Sprite(fromCanvas(paintRoom(scene.room, 10, 8, WALL, pad)))
      back.position.set(-5 * PX - pad, -4 * PX - Math.round(WALL * PX) - pad)
      extras.push(ground.addChild(back))
    }
    populate()
    const home = scene.props.find((p) => p.sprite === 'house')
    ;[hx, hy] = home ? [home.at[0] * PX, home.at[1] * PX] : [0, 0]
    lamps = scene.lamps.map(([x, z, up, r, tint, base]) => lamp(x * PX, z * PX - up, r, tint, base))
    for (const p of panesOut.splice(0)) p.destroy()
    for (const p of scene.props) {
      if (!p.solid || !(p.sprite === 'house' || p.sprite.startsWith('b-'))) continue
      // แสงลอดหน้าต่างเป็นตารางทอดบนพื้นหน้าอาคาร
      for (const dx of [-0.27, 0.27]) {
        const s = new Sprite(frame('lattice').texture)
        s.anchor.set(0.5, 0)
        s.position.set(Math.round((p.at[0] + dx * (p.solid.x1 - p.solid.x0)) * PX), Math.round(p.at[1] * PX) + 5)
        s.blendMode = 'add'
        s.alpha = 0
        panesOut.push(marks.addChild(s))
      }
    }
    paintPanes()
    houses.forEach((s, i) => { s.visible = i === level - 1 })
    life = scene.room ? null : createLife({ under, over, glowing: lights, particles, flowers: [...scene.props.filter((p) => p.sprite.startsWith('bush')).map((p): [number, number] => p.at), ...flowerSpots].slice(0, 34), scene })
    wanderers = scene.roamers.map(([asset, area, speed, rest]) => createWanderer(asset, area, speed, rest))
    focus.fresh = true
    // ขอบแผนที่ใหม่ = ระดับไกลของโซนนี้อาจต่างจากโซนก่อน
    resize(...css)
  }
  build(scene)

  const farm: Farm2d = {
    canvas,
    setScene(id) {
      const next = sceneOf(id)
      if (next && next !== scene) build(next)
      return !!next
    },
    setActive(on) {
      active = on
      canvas.style.display = on ? 'block' : 'none'
      focus.fresh = true
      if (!on) particles.clear()
    },
    snap() {
      focus.fresh = true
    },
    plot(p) {
      const c = cellOf(p.id)
      if (!c) return
      plots.set(p.id, { p, col: c.col, row: c.row })
      plotsDirty = true
    },
    burst: (kind, x, z) => {
      if (!active) return
      // ช่องที่ตัวละครบังอยู่ (หันหลังให้กล้อง): เศษกระเด็นออกสองข้างตัว
      const behind = player.y - z * PX
      if (behind > 8 && behind < 48 && Math.abs(player.x - x * PX) < 14) for (const side of [-0.55, 0.55]) burst(particles, kind, x + side, z)
      else burst(particles, kind, x, z)
    },
    door(name) {
      const spot = scene.doors.find((d) => d.building === name)
      if (name !== 'home' && !spot) return { set() {}, rattle() {}, dispose() {} }
      const draw = (open: number, shake = 0) => {
        // ช่องประตูเปิดจากกลางออกสองข้าง เห็นห้องอุ่น ๆ ด้านใน
        const h = HOUSES[level - 1]
        const [x0, x1, y0, y1] = spot
          ? [spot.at[0] * PX + spot.hole[0], spot.at[0] * PX + spot.hole[1], spot.at[1] * PX + spot.hole[2], spot.at[1] * PX + spot.hole[3]].map(Math.round)
          : [hx + h.dx + h.door[0], hx + h.dx + h.door[1], hy + h.door[2], hy + h.door[3]]
        const mid = Math.round((x0 + x1) / 2)
        const w = Math.round(((x1 - x0) / 2) * open)
        doorHole.zIndex = (spot ? spot.at[1] - 0.25 : -1) * PX + 1
        doorHole.clear()
        if (w > 0) {
          doorHole.rect(mid - w, y0, w * 2, y1 - y0).fill(0x3a2418)
          doorHole.rect(mid - w, y0, w * 2, (y1 - y0) * 0.27).fill(0x5a3a22)
          doorHole.rect(mid - w, y1 - 12, w * 2, 12).fill(0xc98a4a)
        }
        for (const x of [mid - 2 - w - shake, mid + w + shake]) doorHole.rect(x, y0, 3, y1 - y0).fill(COLOR.ink)
        doorHole.visible = true
      }
      return { set: (k) => draw(k), rattle: (k) => draw(0, Math.round(Math.sin(k * Math.PI * 8))), dispose: () => { doorHole.visible = false } }
    },
    project(camera) {
      // x ขวา = +1, z ลงล่าง, ความสูงยกขึ้น lift px ต่อเมตร — ndc จาก matrix เดียว ไม่มี perspective
      const dpr = window.devicePixelRatio || 1
      // ระหว่างซูม ผืนภาพถูกขยาย/เลื่อนด้วย CSS (vis): ป้ายและวงกลมเปลี่ยนฉากตามไปด้วย
      const [w, h] = whole ? [view.w, view.h] : [(css[0] * dpr) / scale / vis.k, (css[1] * dpr) / scale / vis.k]
      const [ox, oy] = whole ? [0, 0] : [(2 * vis.x) / css[0], (-2 * vis.y) / css[1]]
      camera.matrixWorldInverse.identity()
      camera.matrixWorld.identity()
      camera.projectionMatrix.set(
        (2 * PX) / w, 0, 0, (-2 * view.x) / w - 1 + ox,
        0, (2 * LOOK2D.lift) / h, (-2 * PX) / h, (2 * view.y) / h + 1 + oy,
        0, 0, 0, 0,
        0, 0, 0, 1,
      )
      camera.projectionMatrixInverse.identity()
      camera.position.set((view.x + view.w / 2) / PX, 0, (view.y + view.h / 2) / PX)
    },
    ground(x, y) {
      const dpr = window.devicePixelRatio || 1
      const [cx, cy] = whole ? [x, y] : [(x - vis.x) / vis.k, (y - vis.y) / vis.k]
      return { x: ((cx * dpr) / scale + view.x) / PX, z: ((cy * dpr) / scale + view.y) / PX }
    },
    resize,
    overview(on) {
      whole = on
      resize(...css)
    },
    zoomTo(next, animate = true) {
      zoomAt = clampLevel(next)
      pinching = false
      const to = scales[zoomAt + 1]
      if (whole) return zoomAt
      if (!animate || !active) {
        resize(...css)
        return zoomAt
      }
      if (Math.abs(to - shown) < 1e-6 && !tween) return zoomAt
      const [sx, sy] = playerOnScreen()
      tween = { from: shown, to, t: 0, sx, sy }
      return zoomAt
    },
    zoomLevel: () => zoomAt,
    pinch(factor) {
      if (whole || !active || !(factor > 0)) return
      tween = null
      pinching = true
      shown = Math.min(scales[2] * ZOOM.overshoot, Math.max(scales[0], shown / factor))
    },
    pinchEnd() {
      if (!pinching) return null
      pinching = false
      zoomAt = nearestLevel(scales, shown)
      const [sx, sy] = playerOnScreen()
      tween = { from: shown, to: scales[zoomAt + 1], t: 0, sx, sy }
      return zoomAt
    },
    stats: () => ({ scale, zoom: zoomAt, shown, width: view.w, height: view.h, sprites: things.children.length + solids.length, particles: particles.count(), chunks: chunks.size, chunksAll: (cx1 - cx0 + 1) * (cy1 - cy0 + 1), stale: (cx1 - cx0 + 1) * (cy1 - cy0 + 1) - [...painted.values()].filter((s) => s === groundSeason).length, frameMs, bare, faded: solids.filter((o) => o.root.alpha < 0.45).length }),
    update(f) {
      if (!active) return
      const t0 = performance.now()
      tick++
      moveCamera(f)
      if (f.season !== groundSeason) { groundSeason = f.season; asked.clear(); freshGround.clear() }
      if (!whole) fillView(f.season)
      askChunks(f.season)
      world.position.set(-view.x, -view.y)
      lights.position.set(-view.x, -view.y)
      waterBase.tilePosition.set(-view.x, -view.y)
      waterGlint.tilePosition.set(-view.x + Math.round(Math.sin(f.time * 0.35) * 5), -view.y + Math.round(f.time * 4) % 128)
      cull(f.time, f.dt, f.soak ? { ...f.player, z: 999 } : f.player)
      if (scene.field) refreshCells()
      for (const c of cells.values()) if (c.plant && c.key.at(-1) === 'l') c.plant.skew.x = 0.04 * Math.sin(f.time * 1.6 + c.plant.x * 0.05)

      const out = daylight(f.hour)
      // ในอาคาร: ไฟในห้องเปิดอยู่ สีอุ่นคงที่ มืดลงนิดเดียวตอนกลางคืน ไม่มีฝนและหมอก
      const day = scene.room ? { tint: mixColor(0xffffff, 0xf2c79a, out.dark), dark: out.dark * 0.45, mist: 0 } : out
      const w = scene.room ? undefined : WEATHER_LOOK[f.weather]
      const rainy = !!w?.rain
      for (const a of wanderers) a.update(f.dt, f.player.x, f.player.z, day.dark > 0.8)
      if (f.season >= 2) winterArt()
      if (f.season !== decor && (f.season !== 3 || winterArt())) {
        // เปลี่ยนฤดู: วางของชุดเดิมใหม่ด้วยภาพของฤดูนั้น
        decor = f.season
        for (const o of solids) { o.root.destroy({ children: true }); o.shadow?.destroy() }
        solids.length = houses.length = 0
        homes.clear()
        for (const p of placed.splice(0)) addProp(p)
        for (const [s, name] of rails) s.texture = frame(snowy(name)).texture
        houses.forEach((s, i) => { s.visible = i === level - 1 })
      }
      if (f.house !== level) {
        level = f.house
        houses.forEach((s, i) => { s.visible = i === level - 1 })
        paintPanes()
      }
      bather.visible = !!f.soak
      if (f.soak) drawBather(f.player.asset, f.soak, f.time)
      else drawActor(f.player)
      for (const a of f.others) drawActor(a)
      wanderers.forEach((a, i) => drawActor({ key: `wander${i}`, ...a }))
      for (const [key, b] of bodies)
        if (b.seen !== tick) {
          b.s.destroy()
          b.shadow.destroy()
          bodies.delete(key)
        }

      // ของชูเหนือหัว
      const held = f.player.held
      const ht = held && itemTexture(held.key, held.url, 24)
      heldSprite.visible = !!ht
      if (ht) {
        heldSprite.texture = ht
        heldSprite.scale.set(held.grow)
        heldSprite.position.set(Math.round(f.player.x * PX), Math.round(f.player.z * PX) - 50)
        heldSprite.zIndex = Math.round(f.player.z * PX) + 0.5
      }
      // ของบนพื้น
      const present = new Set(f.items.map((i) => i.key))
      for (const [key, s] of itemSprites) if (!present.has(key)) { s.s.destroy(); s.shadow.destroy(); itemSprites.delete(key) }
      f.items.forEach((i, n) => {
        const t = itemTexture(i.key.split('|')[0] + (i.wild ? ':wild' : ''), i.url, i.wild ? 28 : i.lift ? 19 : 20)
        if (i.wild && Math.random() < f.dt * 0.7) burst(particles, 'sparkle', i.x, i.z)
        if (!t) return
        let s = itemSprites.get(i.key)
        if (!s) {
          s = { s: new Sprite(t), shadow: new Sprite(frame('shadow-s').texture) }
          s.s.anchor.set(0.5, 1)
          s.shadow.anchor.set(0.5)
          s.shadow.tint = LOOK2D.shadow.color
          s.shadow.alpha = LOOK2D.shadow.alpha
          things.addChild(s.s)
          shadows.addChild(s.shadow)
          itemSprites.set(i.key, s)
        }
        const y = Math.round(i.z * PX)
        s.s.position.set(Math.round(i.x * PX), i.lift ? y - i.lift : y - Math.round(1.5 + 1.5 * Math.sin(f.time * 2.6 + n)))
        s.shadow.visible = !i.lift
        s.s.alpha = i.dim ? 0.38 : 1
        s.s.zIndex = i.lift ? y + 1 : y
        s.shadow.position.set(Math.round(i.x * PX), y)
      })
      // เป้าหมายตรงหน้า
      const tg = f.target
      target.visible = !!tg && tg.kind === 'plot'
      arrow.visible = !!tg && tg.kind !== 'plot'
      if (tg) {
        // กรอบสี่เหลี่ยมเต็มช่อง: เส้นสว่างมีขอบเข้มสองด้าน เห็นชัดทั้งบนดินและหญ้า
        const key = tg.box.join('x')
        if (key !== targetKey) {
          targetKey = key
          const { color, edge, alpha, width: w } = FARM_AIM.outline
          const [bw, bh] = [tg.box[0] * PX, tg.box[1] * PX]
          target.clear()
          for (const [inset, tone] of [[0, edge], [1, color], [1 + w, edge]] as const) {
            const t = tone === color ? w : 1
            const [x, y, iw, ih] = [-bw / 2 + inset, -bh / 2 + inset, bw - inset * 2, bh - inset * 2]
            target.rect(x, y, iw, t).rect(x, y + ih - t, iw, t).rect(x, y + t, t, ih - t * 2).rect(x + iw - t, y + t, t, ih - t * 2).fill({ color: tone, alpha })
          }
        }
        target.position.set(Math.round(tg.x * PX), Math.round(tg.z * PX))
        arrow.position.set(Math.round(tg.x * PX) - 4, Math.round(tg.z * PX) - tg.lift + Math.round(Math.sin(f.time * 5) * 1.6))
      }
      const bb = f.bubble
      bubble.visible = !!bb && hasFrame(`b-${bb.name}`)
      if (bb && bubble.visible) {
        bubble.texture = frame(`b-${bb.name}`).texture
        const k = Math.min(1, bb.t / 0.12)
        bubble.scale.set(k)
        bubble.position.set(Math.round(bb.x * PX) + 12, Math.round(bb.z * PX) - 62 - Math.round(Math.abs(Math.sin(f.time * 4)) * 2))
      }
      // หยดน้ำจากบัวระหว่างรด
      if (f.player.clip === 'can' && f.player.t > 0.28 && f.player.t < 0.5) {
        const [sx, sz] = [Math.sin(f.player.heading), Math.cos(f.player.heading)]
        // หันหลัง/หันหน้า: ฝักบัวอยู่ข้างขวาของตัว น้ำโค้งเข้าหาช่องเป้า
        const spout = sz < -0.7 ? 30 : sz > 0.7 ? 15 : 0
        for (let i = 0; i < 2; i++) particles.add(frame('dot').texture, (f.player.x + sx * 0.8) * PX + rand(-3, 3) + spout, (f.player.z + sz * 0.45) * PX - 18, { vx: sx * 30 + rand(-9, 9) - spout * 1.4, vy: sz * 20, g: 210, life: 0.42, floor: (f.player.z + sz * 0.85) * PX + 8, tint: i ? 0x9be8f6 : 0x54bfe0, h: 3 })
      }

      life?.update(f.dt, f.time, view, f.player, day.dark, rainy)
      particles.update(f.dt)

      // แสงและอากาศ
      // พื้นรับสีเต็ม ของที่ตั้งบนพื้นรับบางส่วน (LIT): คืนแล้วยังเห็นคน ผัก และต้นไม้ชัดแบบภาพมาตรฐาน
      const full = w ? multiply(day.tint, w.tint) : day.tint
      const lit = mixColor(0xffffff, full, LIT)
      mood.tint = lit
      dusk.tint = divide(full, lit)
      dusk.position.set(view.x, view.y)
      dusk.scale.set(view.w, view.h)
      night.position.copyFrom(dusk.position)
      night.scale.copyFrom(dusk.scale)
      night.alpha = day.dark * NIGHT_WASH.alpha
      // น้ำกลางคืนยังเป็นน้ำเงินสะท้อนฟ้า ไม่เป็นน้ำตาลตามพื้น
      waterBase.tint = waterGlint.tint = mixColor(dusk.tint, 0x6f8fd8, day.dark * 0.7)
      for (const p of panesOut) p.alpha = day.dark * 0.62
      for (const l of lamps) {
        l.s.alpha = l.base * Math.min(1, Math.max(0, day.dark * 1.35 - 0.1)) * (0.94 + 0.06 * Math.sin(f.time * 7 + l.p))
        l.s.visible = l.s.alpha > 0.01
      }
      panes.alpha = Math.min(1, day.dark * 1.2)
      const fog = Math.max(day.mist, f.weather === 'fog' ? 0.95 : 0)
      mist.visible = fog > 0.02
      mist.alpha = fog * 0.55
      mist.tilePosition.set(-view.x + Math.round(f.time * 5), -view.y)
      const n = Math.round(((w?.rain ?? 0) * view.w * view.h) / (640 * 360))
      drops.forEach((d, i) => {
        d.s.visible = i < n
        if (i >= n) return
        d.y += (d.v * f.dt) / view.h
        d.x -= (d.v * 0.2 * f.dt) / view.w
        if (d.y > 1) { d.y = -0.03; d.x = Math.random() * 1.2 }
        d.s.scale.set(1, 9)
        d.s.position.set(Math.round(d.x * view.w), Math.round(d.y * view.h))
      })
      if (n && (ripple -= f.dt) < 0) {
        ripple = 0.025
        const x = view.x + Math.random() * view.w
        const y = view.y + Math.random() * view.h
        for (const s of [-1, 1]) particles.add(frame('dot').texture, x + s * 2, y, { vx: s * 14, vy: -16, g: 160, life: 0.2, tint: 0xd8f4ff })
      }
      if (!whole && missing()) bare++
      app.render()
      frameMs += (performance.now() - t0 - frameMs) * 0.05
    },
  }
  return farm
}

/** หมอกเช้า: แถบบางโปร่งเป็นชั้น ๆ 256×128 ต่อเนื่องทุกด้าน */
function paintMist(): HTMLCanvasElement {
  const [W, H] = [256, 128]
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  const r = seeded(77)
  g.fillStyle = 'rgba(255,248,232,0.16)'
  g.fillRect(0, 0, W, H)
  for (let i = 0; i < 26; i++) {
    const [x, y, w] = [Math.floor(r() * W), Math.floor(r() * H), 40 + Math.floor(r() * 90)]
    for (let j = -4; j <= 4; j++) {
      const half = Math.round((w / 2) * Math.sqrt(1 - (j / 5) ** 2))
      g.fillStyle = `rgba(255,250,238,${j % 2 ? 0.1 : 0.14})`
      for (const ox of [-W, 0, W]) g.fillRect(x - half + ox, (y + j + H) % H, half * 2, 1)
    }
  }
  return c
}
