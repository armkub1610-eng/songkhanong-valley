// ตัววาดฟาร์ม 2D (PixiJS) — remodel-2d-farm เฟส 1–7
// รับสถานะจากเกมทางเดียว (FarmFrame) แล้ววาด: ไม่มีกติกาเกมในไฟล์นี้ และไม่แก้สถานะเกม
// พื้น/น้ำ (terrain.ts) → ของแบนบนพื้น → ดินพรวน → เงา → ทุกอย่างที่มีความสูงเรียงตามเท้า (y-sort ร่วมกันทุกหมวด) → อนุภาค → แสง → อากาศ
import { Application, Container, Graphics, Sprite, TextureSource, TilingSprite, type Texture } from 'pixi.js'
import type * as THREE from 'three'
import { CROPS } from '../../data/crops'
import { COLOR, DAYLIGHT, LIT, LOOK2D, NIGHT_WASH, WEATHER_LOOK } from '../../data/look2d'
import { FIELD } from '../../data/farm'
import type { Doorway } from '../../render/doorway'
import { cellOf } from '../../sim/field'
import { visualStage, type PlotState } from '../../sim/plot'
import { BOUNDS, BRIDGES, FENCES_H, FENCES_V, FIELD_BOX, footOf, islandDistance, KOON, landDepth, OUTER, pathDistance, PROPS, type Prop } from '../layout'
import { burst, createLife, createParticles, createWanderer, rand, type Burst } from './life'
import { cellTexture, clipTexture, frame, fromCanvas, hasFrame, hasSheet, itemTexture, loadArt, sheet } from './sheets'
import { CHUNK, paintSoil, paintWater } from './terrain'

const PX = LOOK2D.px
const TAU = Math.PI * 2

export interface Actor { key: string; asset: string; x: number; z: number; heading: number; clip: string; t: number }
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
  items: { key: string; url: () => string; x: number; z: number }[]
  target: { x: number; z: number; kind: string; size: number; lift: number } | null
  bubble: { name: string; x: number; z: number; t: number } | null
  talking: boolean
}

export interface Farm2d {
  canvas: HTMLCanvasElement
  setActive(on: boolean): void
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
  stats(): { scale: number; width: number; height: number; sprites: number; particles: number; chunks: number; chunksAll: number; frameMs: number }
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
  { dx: 0, door: [-61, 46, -126, -51], panes: [[-116, -96, -118, -84], [78, 98, -118, -84]] },
  { dx: 26, door: [-85, 19, -97, -42], panes: [[-76, 33, -157, -124], [78, 142, -92, -51]] },
  { dx: -6, door: [-55, 67, -106, -47], panes: [[-55, 67, -163, -120]] },
]

const seeded = (seed: number) => () => {
  seed = (Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9) | 0
  return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296
}

const CUT_CROPS: Record<string, string> = { cabbage: 'crop-cabbage', eggplant: 'crop-eggplant', corn: 'crop-corn', tomato: 'crop-tomato' }
const STAGE_COL = ['seedling', 'young', 'growing', 'ripe', 'regrowth', 'spent']
const DEBRIS_COL = ['weed', 'stone', 'twig', 'stump', 'boulder']

interface Solid { root: Container; x0: number; y0: number; x1: number; y1: number; sort: number; fade: boolean; tops: Sprite[]; sway: number; bob: number; skew: Sprite[]; phase: number; baseY: number; shadow?: Container }

export async function createFarm2d(host: HTMLElement, before: Element | null): Promise<Farm2d> {
  TextureSource.defaultOptions.scaleMode = 'nearest'
  const app = new Application()
  await Promise.all([
    app.init({ width: 640, height: 360, antialias: false, roundPixels: true, backgroundColor: COLOR.foliage, preference: 'webgl', autoStart: false, sharedTicker: false, resolution: 1, powerPreference: 'high-performance' }),
    loadArt(),
  ])
  const canvas = app.canvas
  canvas.id = 'farm2d'
  canvas.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;image-rendering:pixelated;display:none'
  host.insertBefore(canvas, before)

  // ---------- ชั้นภาพ ----------
  const waterBase = new TilingSprite({ texture: fromCanvas(paintWater(0)), width: 640, height: 360 })
  const waterGlint = new TilingSprite({ texture: fromCanvas(paintWater(1)), width: 640, height: 360 })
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
  const cx0 = Math.floor((BOUNDS.x0 * PX) / CHUNK)
  const cx1 = Math.floor((BOUNDS.x1 * PX - 1) / CHUNK)
  const cy0 = Math.floor((BOUNDS.z0 * PX) / CHUNK)
  const cy1 = Math.floor((BOUNDS.z1 * PX - 1) / CHUNK)
  const chunks = new Map<string, Sprite>()
  const worker = new Worker(new URL('./terrain.worker.ts', import.meta.url), { type: 'module' })
  let groundSeason = -1
  let waiting = 0
  const asked = new Map<string, number>()
  worker.onmessage = (e: MessageEvent<{ cx: number; cy: number; season: number; data: Uint8ClampedArray<ArrayBuffer> }>) => {
    waiting--
    const { cx, cy, season, data } = e.data
    if (season !== groundSeason) return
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
  }
  /** ขอก้อนที่ยังไม่ได้วาด ใกล้จุดกลางจอก่อน ครั้งละไม่เกิน 6 ก้อน */
  const askChunks = (season: number) => {
    if (season !== groundSeason) {
      groundSeason = season
      asked.clear()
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
      worker.postMessage({ cx, cy, season })
    }
  }

  // ---------- ของในฉาก ----------
  const solids: Solid[] = []
  const homes = new Map<Sprite, number>()
  /** ฤดูของชุดภาพที่วางอยู่: ชิ้นชื่อ <ช่อง>@0..3 เลือกตามฤดู (มีน้อยกว่า 4 แบบ = ใช้แบบ 0) */
  let decor = 0
  const look = (name: string): string => (hasFrame(`${name}@${decor}`) || hasFrame(`${name}@${decor}.top`) ? `${name}@${decor}` : hasFrame(`${name}@0`) ? `${name}@0` : name)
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
      const g = new Graphics()
      const [x0, x1, z0, z1] = [b.x0 * PX, b.x1 * PX, b.z0 * PX, b.z1 * PX]
      g.poly([x0 + 6, z1, x1, z1, x1, z0 + 10, x1 + 38, z0 + 34, x1 + 38, z1 + 16, x0 + 30, z1 + 16]).fill({ color: LOOK2D.shadow.color, alpha: LOOK2D.shadow.alpha })
      shadows.addChild(g)
      return g
    }
    const f = p.foot ?? [0.5, 0.4]
    const big = kind === 'tree'
    const s = new Sprite(frame(big ? 'shadow-xl' : 'shadow-l').texture)
    s.anchor.set(0.5)
    const wide = big ? (frame(hasFrame(`${p.sprite}.top`) ? `${p.sprite}.top` : p.sprite).texture.width * 0.78) / 128 : (f[0] * 2 * PX + 14) / 64
    s.scale.set(wide, big ? wide * 0.85 : Math.max(0.7, wide * 0.9))
    s.position.set(Math.round(x + (big ? 20 * wide : 5)), Math.round(y - f[1] * PX * 0.4 + (big ? 6 : 1)))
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
    p = { ...p, sprite: look(p.sprite) }
    const tops: Sprite[] = []
    const skew: Sprite[] = []
    if (p.sprite === 'house') {
      HOUSES.forEach((h, i) => {
        const s = place(`house-${i + 1}`, h.dx, 0)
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
    solids.push({ root, x0: x + b.x, y0: y + b.y, x1: x + b.x + b.width, y1: y + b.y + b.height, sort, fade: !!p.fade, tops, sway: p.sway ?? 0, bob: p.bob ?? 0, skew, phase: (Math.abs(x * 7 + y * 3) % 100) / 10, baseY: y, shadow: castShadow(p, x, y) })
  }
  for (const b of BRIDGES) {
    const [x, y] = [Math.round(b.at[0] * PX), Math.round(b.at[1] * PX)]
    flat.addChild(place(look(b.sprite), x, y))
  }
  for (const b of FIELD.bridges) {
    const x = (FIELD.origin.x + (b.cols[0] + b.cols[1] + 1) / 2) * PX
    const y = (FIELD.origin.z + (b.rows[0] + b.rows[1] + 1) / 2) * PX
    flat.addChild(place(b.cols[0] === FIELD.moatCols[0] ? 'plank-h' : 'plank-v', x, y))
  }
  for (const p of PROPS) addProp(p)
  // รั้ว: แนวนอนใช้ท่อนรั้วจริงต่อกันให้เสาซ้อนพอดี แนวตั้งเป็นเสากับราว (ยังไม่มีภาพรั้วแนวตั้ง)
  for (const [x0, x1, z] of FENCES_H) {
    const w = frame('fence@0').texture.width
    const n = Math.max(1, Math.round(((x1 - x0) * PX) / (w - 10)))
    for (let i = 0; i < n; i++) {
      const y = Math.round(z * PX)
      const s = place(`fence@${i % 5 === 1 ? 2 : i % 5 === 3 ? 3 : 0}`, Math.round((x0 + ((x1 - x0) * (i + 0.5)) / n) * PX), y)
      s.zIndex = y
      things.addChild(s)
    }
  }
  for (const [z0, z1, x] of FENCES_V) {
    const n = Math.max(1, Math.round((z1 - z0) / 1.3))
    for (let i = 0; i <= n; i++) {
      const y = Math.round((z0 + ((z1 - z0) * i) / n) * PX)
      const post = place('fence-post', Math.round(x * PX), y)
      post.zIndex = y
      things.addChild(post)
      if (i === n) continue
      const side = place('fence-side', Math.round(x * PX), y + Math.round(((z1 - z0) / n) * PX))
      side.zIndex = y + 1
      things.addChild(side)
    }
  }
  // แนวต้นไม้ฝั่งนอก + พุ่มไม้และกอหญ้าโปรยบนเกาะ (seed คงที่: หน้าตาเดิมทุกครั้ง)
  const rng = seeded(20261221)
  const forest = ['coconut', 'mango', 'bamboo', 'mango', 'nipa', 'bush-green', 'mango', 'bush-flower', 'coconut', 'bamboo', 'rock-b']
  for (let z = BOUNDS.z0 + 1; z < BOUNDS.z1 + 1.5; z += 2.1)
    for (let x = BOUNDS.x0; x < BOUNDS.x1 + 1; x += 2.6) {
      const [px, pz] = [x + rng() * 1.7 - 0.8, z + rng() * 1.3 - 0.6]
      const d = islandDistance(px, pz)
      const pick = Math.floor(rng() * forest.length)
      if (d < OUTER.forest + 0.35) {
        // ริมทางฝั่งนอก: ดอกไม้เตี้ยเป็นระยะ
        if (d > OUTER.path[1] + 0.15 && rng() < 0.6) addProp({ sprite: rng() < 0.5 ? 'bush-flower' : 'wild', at: [px, pz], sway: 0.6, shadow: 'round' })
        continue
      }
      addProp({ sprite: forest[pick], at: [px, pz], sway: 1, shadow: forest[pick].startsWith('bush') || forest[pick].startsWith('rock') ? 'round' : 'tree', foot: [0.5, 0.4] })
    }
  const blocked = PROPS.map(footOf).filter((b) => !!b)
  const flowerSpots: [number, number][] = []
  for (let i = 0; i < 900; i++) {
    const x = BOUNDS.x0 + 6 + rng() * (BOUNDS.x1 - BOUNDS.x0 - 12)
    const z = BOUNDS.z0 + 6 + rng() * (BOUNDS.z1 - BOUNDS.z0 - 12)
    const pd = pathDistance(x, z)
    const depth = landDepth(x, z)
    const F = FIELD_BOX
    if (depth < 0.45 || (pd < 0.12 && (pd < -2.4 || rng() > 0.16)) || (x > F.x0 - 0.5 && x < F.x1 + 0.5 && z > F.z0 - 0.5 && z < F.z1 + 0.5) || islandDistance(x, z) > 5.6) continue
    if (blocked.some((b) => x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3)) continue
    const flowery = Math.sin(x * 0.7) + Math.cos(z * 0.9) > 0.5 || pd < 0.5
    const name = depth < 0.7 ? 'reed' : pd < 0.12 ? `tuft-${'abcde'[Math.floor(rng() * 5)]}` : flowery && rng() < 0.5 ? `flower-${['w', 'p', 'y', 'o'][Math.floor(rng() * 4)]}` : `tuft-${'abcdef'[Math.floor(rng() * 6)]}`
    addProp({ sprite: name, at: [x, z], sway: 1.4, shadow: 'none' })
    if (name.startsWith('flower') && rng() < 0.12) flowerSpots.push([x, z])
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
  const HOUSE = PROPS.find((p) => p.sprite === 'house')!
  const BARN = PROPS.find((p) => p.sprite === 'barn')!
  const HUT = PROPS.find((p) => p.sprite === 'gatehut')!
  const [hx, hy] = [HOUSE.at[0] * PX, HOUSE.at[1] * PX]
  const lamps = [
    lamp(hx - 8, hy - 86, 120, 0xffa63d, 0.55),
    lamp(hx - 8, hy + 14, 140, 0xff9a3a, 0.5),
    lamp(BARN.at[0] * PX, BARN.at[1] * PX - 80, 110, 0xffb04a, 0.45),
    lamp(HUT.at[0] * PX - 30, HUT.at[1] * PX - 92, 60, 0xffb04a, 0.8),
    lamp(HUT.at[0] * PX - 30, HUT.at[1] * PX + 4, 64, 0xff9a3a, 0.3),
  ]
  const panes = new Graphics()
  let level = 1
  const paintPanes = () => {
    const h = HOUSES[level - 1]
    panes.clear()
    for (const [x0, x1, y0, y1] of [h.door, ...h.panes]) panes.rect(hx + h.dx + x0, hy + y0, x1 - x0, y1 - y0)
    panes.fill({ color: 0xffa94a, alpha: 0.4 })
  }
  paintPanes()
  panes.blendMode = 'add'
  lights.addChildAt(panes, 0)

  const life = createLife({ under, over, glowing: lights, particles, flowers: [...PROPS.filter((p) => p.sprite.startsWith('bush')).map((p): [number, number] => p.at), ...flowerSpots].slice(0, 34), koon: KOON, chimney: [HOUSE.at[0] + 4.8, HOUSE.at[1] - 5.6] })
  const wanderers = [
    createWanderer('hen', [-17.4, -0.4, -13, 1.6], 0.7, 0.65),
    createWanderer('hen', [-17, -0.2, -12.4, 1.4], 0.9, 0.6),
    createWanderer('hen', [-17.4, 0, -13.2, 1.8], 0.8, 0.7),
    createWanderer('hen', [-16.6, -0.4, -12.8, 1.2], 1, 0.55),
    createWanderer('chick', [-16.6, 0, -13, 1.4], 1.1, 0.5),
    createWanderer('chick', [-16.6, 0, -13, 1.4], 1.2, 0.5),
    createWanderer('cow', [-37.4, -3.6, -32, -1], 0.35, 0.7),
  ]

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
    b.s.position.set(x, y)
    b.s.zIndex = y
    b.shadow.texture = frame(sh.height > 34 ? 'shadow-m' : 'shadow-s').texture
    b.shadow.scale.set(a.asset === 'cow' || a.asset === 'horse' ? 1.9 : 1, 1)
    b.shadow.position.set(x + 2, y)
  }

  const heldSprite = new Sprite()
  heldSprite.anchor.set(0.5, 1)
  things.addChild(heldSprite)
  const bubble = new Sprite()
  bubble.anchor.set(0.5, 1)
  over.addChild(bubble)
  const itemSprites = new Map<string, { s: Sprite; shadow: Sprite }>()
  const target = new Sprite(frame('target').texture)
  target.anchor.set(0.5)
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
  const soilTexture = (mask: number, wet: boolean) => {
    const k = `${mask},${wet}`
    let t = soilTextures.get(k)
    if (!t) soilTextures.set(k, (t = fromCanvas(paintSoil(mask, wet))))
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
    const crops = sheet('crops')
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
        const want = `${p.tilled ? mask : '-'}${p.wet}${p.crop}${p.crop ? visualStage(p) : ''}${p.debris}`
        const old = cells.get(id)
        if (old?.key === want) continue
        dropCell(id)
        const made: { soil?: Sprite; plant?: Sprite; key: string } = { key: want }
        const x = (FIELD.origin.x + col) * PX
        const y = (FIELD.origin.z + row) * PX
        if (p.tilled) {
          made.soil = new Sprite(soilTexture(mask, p.wet))
          made.soil.position.set(x, y)
          soil.addChild(made.soil)
        }
        if (crops && (p.debris || p.crop)) {
          const jx = p.debris ? ((col * 7 + row * 13) % 9) - 4 : 0
          const stage = p.crop ? visualStage(p) : ''
          const cut = p.crop && stage === 'ripe' ? CUT_CROPS[p.crop] : undefined
          const plant = new Sprite()
          const junk = p.debris && look(`debris-${p.debris}`)
          if (junk && hasFrame(junk)) {
            const f = frame(`debris-${p.debris}@${(col * 5 + row * 11) % 4}`)
            plant.texture = f.texture
            plant.pivot.set(f.ax, f.ay)
          } else if (cut) {
            const f = frame(cut)
            plant.texture = f.texture
            plant.pivot.set(f.texture.width / 2, f.texture.height - 2)
          } else {
            plant.texture = cellTexture(crops, p.debris ? DEBRIS_COL.indexOf(p.debris) : STAGE_COL.indexOf(stage), p.debris ? CROPS.length : CROPS.findIndex((d) => d.id === p.crop))
            plant.pivot.set(crops.cell / 2, Math.round(crops.cell * (1 - crops.feet)))
          }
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
  const bounds = { x0: BOUNDS.x0 * PX, y0: BOUNDS.z0 * PX, x1: BOUNDS.x1 * PX, y1: BOUNDS.z1 * PX }
  const clampAxis = (v: number, size: number, a: number, b: number) => (size >= b - a ? Math.round((a + b - size) / 2) : Math.min(b - size, Math.max(a, v)))

  const resize = (width: number, height: number) => {
    css = [width, height]
    const dpr = window.devicePixelRatio || 1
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
      const [dw, dh] = [width * dpr, height * dpr]
      const long = Math.max(dw, dh)
      const short = Math.min(dw, dh)
      // ตัวคูณเต็มจำนวน: 1 พิกเซลภาพ = scale × scale พิกเซลจอ ทุกเม็ดเท่ากัน
      scale = Math.max(1, Math.round(Math.min(long / LOOK2D.view[0], short / LOOK2D.view[1]) - 0.1))
      view.w = Math.ceil(dw / scale)
      view.h = Math.ceil(dh / scale)
      canvas.style.width = `${(view.w * scale) / dpr}px`
      canvas.style.height = `${(view.h * scale) / dpr}px`
      canvas.style.left = '0'
      canvas.style.imageRendering = 'pixelated'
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
    view.x = clampAxis(Math.round(px) + Math.round(focus.x - px) - (view.w >> 1), view.w, bounds.x0, bounds.x1)
    view.y = clampAxis(Math.round(py) + Math.round(focus.y - py) - (view.h >> 1), view.h, bounds.y0, bounds.y1)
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
        const mx = Math.min(26, (o.x1 - o.x0) * 0.15)
        const hides = py < o.sort && px > o.x0 + mx && px < o.x1 - mx && py > o.y0 + 14 && py - 50 < o.y1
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
  doorHole.zIndex = HOUSE.sort! * PX + 1
  doorHole.visible = false
  things.addChild(doorHole)

  const farm: Farm2d = {
    canvas,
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
    burst: (kind, x, z) => active && burst(particles, kind, x, z),
    door(name) {
      if (name !== 'home') return { set() {}, rattle() {}, dispose() {} }
      const draw = (open: number, shake = 0) => {
        // บานกระจกคู่กลางเลื่อนออกสองข้าง เห็นห้องอุ่น ๆ ด้านใน
        const h = HOUSES[level - 1]
        const [x0, x1, y0, y1] = [hx + h.dx + h.door[0], hx + h.dx + h.door[1], hy + h.door[2], hy + h.door[3]]
        const mid = Math.round((x0 + x1) / 2)
        const w = Math.round(((x1 - x0) / 4) * open)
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
      const [w, h] = whole ? [view.w, view.h] : [(css[0] * dpr) / scale, (css[1] * dpr) / scale]
      camera.matrixWorldInverse.identity()
      camera.matrixWorld.identity()
      camera.projectionMatrix.set(
        (2 * PX) / w, 0, 0, (-2 * view.x) / w - 1,
        0, (2 * LOOK2D.lift) / h, (-2 * PX) / h, (2 * view.y) / h + 1,
        0, 0, 0, 0,
        0, 0, 0, 1,
      )
      camera.projectionMatrixInverse.identity()
      camera.position.set((view.x + view.w / 2) / PX, 0, (view.y + view.h / 2) / PX)
    },
    ground(x, y) {
      const dpr = window.devicePixelRatio || 1
      return { x: ((x * dpr) / scale + view.x) / PX, z: ((y * dpr) / scale + view.y) / PX }
    },
    resize,
    overview(on) {
      whole = on
      resize(...css)
    },
    stats: () => ({ scale, width: view.w, height: view.h, sprites: things.children.length + solids.length, particles: particles.count(), chunks: chunks.size, chunksAll: (cx1 - cx0 + 1) * (cy1 - cy0 + 1), frameMs }),
    update(f) {
      if (!active) return
      const t0 = performance.now()
      tick++
      moveCamera(f)
      askChunks(f.season)
      world.position.set(-view.x, -view.y)
      lights.position.set(-view.x, -view.y)
      waterBase.tilePosition.set(-view.x, -view.y)
      waterGlint.tilePosition.set(-view.x + Math.round(Math.sin(f.time * 0.35) * 5), -view.y + Math.round(f.time * 4) % 128)
      cull(f.time, f.dt, f.player)
      refreshCells()
      for (const c of cells.values()) if (c.plant && c.key.at(-1) === 'l') c.plant.skew.x = 0.04 * Math.sin(f.time * 1.6 + c.plant.x * 0.05)

      const day = daylight(f.hour)
      const w = WEATHER_LOOK[f.weather]
      const rainy = !!w?.rain
      for (const a of wanderers) a.update(f.dt, f.player.x, f.player.z, day.dark > 0.8)
      if (f.season !== decor) {
        // เปลี่ยนฤดู: วางของชุดเดิมใหม่ด้วยภาพของฤดูนั้น
        decor = f.season
        for (const o of solids) { o.root.destroy({ children: true }); o.shadow?.destroy() }
        solids.length = houses.length = 0
        homes.clear()
        for (const p of placed.splice(0)) addProp(p)
        houses.forEach((s, i) => { s.visible = i === level - 1 })
      }
      if (f.house !== level) {
        level = f.house
        houses.forEach((s, i) => { s.visible = i === level - 1 })
        paintPanes()
      }
      drawActor(f.player)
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
        const t = itemTexture(i.key.split('|')[0], i.url, 20)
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
        s.s.position.set(Math.round(i.x * PX), y - Math.round(1.5 + 1.5 * Math.sin(f.time * 2.6 + n)))
        s.s.zIndex = y
        s.shadow.position.set(Math.round(i.x * PX), y)
      })
      // เป้าหมายตรงหน้า
      const tg = f.target
      target.visible = !!tg && tg.kind === 'plot'
      arrow.visible = !!tg && tg.kind !== 'plot'
      if (tg) {
        target.scale.set(Math.max(1, tg.size))
        target.position.set(Math.round(tg.x * PX), Math.round(tg.z * PX))
        target.alpha = 0.75 + 0.25 * Math.sin(f.time * 5)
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
      if (f.player.clip === 'can' && f.player.t > 0.2 && f.player.t < 0.5) {
        const [sx, sz] = [Math.sin(f.player.heading), Math.cos(f.player.heading)]
        for (let i = 0; i < 2; i++) particles.add(frame('dot').texture, (f.player.x + sx * 0.62) * PX + rand(-3, 3), (f.player.z + sz * 0.45) * PX - 18, { vx: sx * 34 + rand(-9, 9), vy: sz * 20, g: 210, life: 0.42, floor: (f.player.z + sz * 0.85) * PX + 8, tint: i ? 0x9be8f6 : 0x54bfe0, h: 3 })
      }

      life.update(f.dt, f.time, view, f.player, day.dark, rainy)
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
      waterBase.tint = waterGlint.tint = dusk.tint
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
