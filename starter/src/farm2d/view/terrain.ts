// จิตรกรพื้นของฟาร์ม 2D: วาดพื้นทีละก้อน 8×8 ม. (256 px) ตามผังใน layout.ts ด้วยแผ่นพื้น 2d-v3/tiles
// เนื้อพื้น (64 px สุ่ม 4 แบบ × กลับซ้ายขวา) + autotile ตามมุมช่อง: แต่ละช่อง 32 px ดูพื้นที่มุมทั้งสี่ แล้วเลือกรูปรอยต่อจากแผ่น edge-*
// (ขอบตรง 4 · มุมนอก 4 · มุมใน 4) จุดมุมอยู่กึ่งกลางเมตร รอยต่อจึงตกบนเส้นเมตรพอดีกับตัวชนและช่องปลูก
import { OUTER, FIELD_BOX, islandDistance, landDepth, pathDistance } from '../layout'
import tilesUrl from '../assets/tiles.png?url'
import meta from '../assets/tiles.json'

export const CHUNK = 256
const PX = 32
const T = 64
/** ลำดับเนื้อพื้นใน tiles.png (tools/tiles.mjs) — หญ้า 0–3 = ฤดู */
const GROUND = { path: 4, dry: 5, wet: 6, tilled: 7, water: 8 } as const
/** ลำดับชุดรอยต่อใน tiles.png */
const EDGE = { grassPath: 0, grassSoil: 1, grassWater: 2, pathWater: 3 } as const

const hash = (x: number, y: number, s = 0): number => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  h = Math.imul(h, 2246822519)
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296
}
const smooth = (t: number) => t * t * (3 - 2 * t)
const noise = (x: number, y: number, s: number): number => {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const u = smooth(x - xi)
  const v = smooth(y - yi)
  const a = hash(xi, yi, s)
  const b = hash(xi + 1, yi, s)
  const c = hash(xi, yi + 1, s)
  const d = hash(xi + 1, yi + 1, s)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

export interface Tiles { data: Uint8ClampedArray; width: number }
let loading: Promise<Tiles> | undefined
/** แผ่นพื้น (ใช้ได้ทั้งในหน้าเว็บและใน worker) */
export const loadTiles = (): Promise<Tiles> =>
  (loading ??= (async () => {
    const bitmap = await createImageBitmap(await (await fetch(tilesUrl)).blob())
    const g = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!
    g.drawImage(bitmap, 0, 0)
    return { data: g.getImageData(0, 0, bitmap.width, bitmap.height).data, width: bitmap.width }
  })())

/** ตำแหน่ง (offset RGBA) ของเนื้อพื้นชนิด k ที่พิกเซลโลก X,Y: บล็อก 64 px สุ่มแบบและกลับซ้ายขวา */
const texel = (t: Tiles, k: number, X: number, Y: number): number => {
  const bx = Math.floor(X / T)
  const by = Math.floor(Y / T)
  const r = hash(bx, by, 70 + k)
  const n = k * 4 + Math.floor(r * 4)
  const u = X - bx * T
  return (((n >> 4) * T + Y - by * T) * t.width + (n % 16) * T + (Math.floor(r * 8) & 1 ? T - 1 - u : u)) * 4
}

const TL = 1, TR = 2, BR = 4, BL = 8
/** มุมที่เป็นพื้นชนิดที่สอง → หมายเลขรูปรอยต่อ (มุมทแยงใช้สองรูปรวมกัน) */
const SHAPE: Record<number, number[]> = {
  [BL | BR]: [0], [TL | BL]: [1], [TL | TR]: [2], [TR | BR]: [3],
  [TL | BR | BL]: [4], [TL | TR | BL]: [5], [TL | TR | BR]: [6], [TR | BR | BL]: [7],
  [TR]: [8], [BR]: [9], [BL]: [10], [TL]: [11],
  [TL | BR]: [11, 9], [TR | BL]: [8, 10],
}
/** รูปรอยต่อ 32×32: 0 = พื้นเดิม, 1 = พื้นชนิดที่สอง, 2 = เส้นขอบ */
const shapes = new Map<number, Uint8Array>()
function shape(t: Tiles, set: number, bits: number, flip: boolean): Uint8Array {
  const key = set * 64 + bits * 2 + (flip ? 1 : 0)
  let m = shapes.get(key)
  if (m) return m
  m = new Uint8Array(PX * PX)
  // กลับด้านขอบตรง = ได้ลายขอบเพิ่มอีกแบบ (ปลายสองข้างอยู่กึ่งกลางช่องเท่ากัน)
  const across = bits === (BL | BR) || bits === (TL | TR)
  const upright = bits === (TL | BL) || bits === (TR | BR)
  for (const n of SHAPE[bits])
    for (let y = 0; y < PX; y++)
      for (let x = 0; x < PX; x++) {
        const sx = flip && across ? PX - 1 - x : x
        const sy = flip && upright ? PX - 1 - y : y
        if (t.data[((192 + set * PX + sy) * t.width + n * PX + sx) * 4] > 127) m[y * PX + x] = 1
      }
  const solid = m.slice()
  for (let y = 0; y < PX; y++)
    for (let x = 0; x < PX; x++) {
      const i = y * PX + x
      if (solid[i] && ((x > 0 && !solid[i - 1]) || (x < PX - 1 && !solid[i + 1]) || (y > 0 && !solid[i - PX]) || (y < PX - 1 && !solid[i + PX]))) m[i] = 2
    }
  shapes.set(key, m)
  return m
}

const enum Land { grass, path, soil, water }
/** ชนิดพื้นที่จุดมุม (กึ่งกลางเมตร) */
function landAt(x: number, z: number): Land {
  if (landDepth(x, z) < 0.01) return Land.water
  const F = FIELD_BOX
  if (x > F.x0 && x < F.x1 && z > F.z0 && z < F.z1) return Land.soil
  if (pathDistance(x, z) < 0.12) return Land.path
  const d = islandDistance(x, z)
  return d > OUTER.path[0] - 0.2 && d < OUTER.path[1] + 0.2 ? Land.path : Land.grass
}

/** เงาฝั่งบนผิวน้ำ (px ใต้ตลิ่งด้านบน) */
const BANK = 7
/** วาดก้อนพื้นเป็นพิกเซล RGBA — น้ำเจาะโปร่งให้เห็นผิวน้ำที่เคลื่อนไหวชั้นล่าง (เรียกใน worker: terrain.worker.ts) */
export function paintChunk(t: Tiles, cx: number, cy: number, season: number): Uint8ClampedArray<ArrayBuffer> {
  const H = CHUNK + BANK
  const data = new Uint8ClampedArray(CHUNK * H * 4)
  const X0 = cx * CHUNK
  const Y0 = cy * CHUNK - BANK
  const half = PX / 2
  const ti0 = Math.floor((X0 - half) / PX)
  const tj0 = Math.floor((Y0 - half) / PX)
  const lands = new Map<string, Land>()
  const land = (i: number, j: number): Land => {
    const k = `${i},${j}`
    let v = lands.get(k)
    if (v === undefined) lands.set(k, (v = landAt(i + 0.5, j + 0.5)))
    return v
  }
  const copy = (o: number, from: number, f = 1) => {
    data[o] = t.data[from] * f
    data[o + 1] = t.data[from + 1] * f
    data[o + 2] = t.data[from + 2] * f
    data[o + 3] = 255
  }
  const rim = (o: number, set: number) => {
    const c = meta.rims[set]
    data[o] = c[0]
    data[o + 1] = c[1]
    data[o + 2] = c[2]
    data[o + 3] = 255
  }
  for (let j = tj0; j * PX + half < Y0 + H; j++)
    for (let i = ti0; i * PX + half < X0 + CHUNK; i++) {
      // ช่อง (i,j) มีมุมอยู่ที่จุดกึ่งกลางเมตร i..i+1
      const corner = [land(i, j), land(i + 1, j), land(i + 1, j + 1), land(i, j + 1)]
      const bitsOf = (test: (l: Land) => boolean) => corner.reduce((b, l, n) => (test(l) ? b | (1 << n) : b), 0)
      const grass = corner.includes(Land.grass)
      // ไม่มีหญ้าในช่อง: พื้นดินไหลลงไปใต้น้ำ ไม่ให้เห็นหญ้าแลบระหว่างรอยต่อ
      const path = bitsOf((l) => l === Land.path || (!grass && l === Land.water && corner.includes(Land.path)))
      const soil = bitsOf((l) => l === Land.soil || (!grass && l === Land.water && !corner.includes(Land.path)))
      const water = bitsOf((l) => l === Land.water)
      const flip = hash(i, j, 81) > 0.5
      const layers: [number, number, number][] = []
      if (path) layers.push([path, EDGE.grassPath, GROUND.path])
      if (soil) layers.push([soil, EDGE.grassSoil, GROUND.dry])
      if (water) layers.push([water, !grass && corner.includes(Land.path) ? EDGE.pathWater : EDGE.grassWater, GROUND.water])
      for (let y = 0; y < PX; y++) {
        const Y = j * PX + half + y
        const py = Y - Y0
        if (py < 0 || py >= H) continue
        for (let x = 0; x < PX; x++) {
          const X = i * PX + half + x
          const px = X - X0
          if (px < 0 || px >= CHUNK) continue
          const o = (py * CHUNK + px) * 4
          // หญ้า: สว่าง/เข้มเป็นหย่อมกว้างแบบภาพมาตรฐาน ไล่ด้วยจุดสลับ
          const wx = X / PX
          const wz = Y / PX
          if (grass) {
            const n = noise(wx * 0.42, wz * 0.5, 1) * 0.7 + noise(wx * 1.6, wz * 1.8, 2) * 0.3 + (hash(X, Y, 4) - 0.5) * 0.1
            let f = n > 0.6 ? 1.07 : n < 0.36 ? 0.86 : n < 0.44 ? 0.93 : 1
            const deep = islandDistance(wx, wz) - OUTER.forest + (noise(wx * 1.3, wz * 1.3, 19) - 0.5) * 1.6
            if (deep > 0.9) f = 0.34
            else if (deep > 0.2) f = 0.6
            copy(o, texel(t, season, X, Y), f)
          }
          for (const [bits, set, ground] of layers) {
            const m = bits === 15 ? 1 : shape(t, set, bits, flip)[y * PX + x]
            if (!m) continue
            if (m === 2) rim(o, set)
            else if (ground === GROUND.water) data[o + 3] = 0
            else copy(o, texel(t, ground, X, Y), ground === GROUND.path ? (noise(wx * 0.5, wz * 0.7, 41) > 0.62 ? 1.035 : 1) : 1)
          }
        }
      }
    }
  // เงาตลิ่งทอดลงผิวน้ำ: ฝั่งดูมีความสูง
  const out = new Uint8ClampedArray(CHUNK * CHUNK * 4)
  out.set(data.subarray(BANK * CHUNK * 4))
  for (let y = 0; y < CHUNK; y++)
    for (let x = 0; x < CHUNK; x++) {
      const o = (y * CHUNK + x) * 4
      if (out[o + 3]) continue
      let up = 1
      while (up <= BANK && !data[((y + BANK - up) * CHUNK + x) * 4 + 3]) up++
      if (up > BANK) continue
      out[o] = 4
      out[o + 1] = 62
      out[o + 2] = 74
      out[o + 3] = up < 4 ? 170 : 90
    }
  return out
}

/** ผิวน้ำ 256 px: layer 0 = แผ่น water-canal สุ่ม 4 แบบ, 1 = ริ้วแสงโปร่งที่เลื่อนช้า ๆ */
export function paintWater(t: Tiles, layer: 0 | 1): HTMLCanvasElement {
  const S = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = S
  const g = canvas.getContext('2d')!
  if (layer === 0) {
    const im = g.createImageData(S, S)
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const o = texel(t, GROUND.water, x, y)
        im.data.set([t.data[o], t.data[o + 1], t.data[o + 2], 255], (y * S + x) * 4)
      }
    g.putImageData(im, 0, 0)
    return canvas
  }
  const wrap = (x: number, y: number, w: number, color: string) => {
    g.fillStyle = color
    g.fillRect(x, y, w, 1)
    if (x + w > S) g.fillRect(x - S, y, w, 1)
  }
  for (let i = 0; i < 90; i++) {
    const r = hash(i, 4, 51)
    const x = Math.floor(hash(i, 5, 51) * S)
    const y = Math.floor(hash(i, 6, 51) * S)
    wrap(x, y, 4 + Math.floor(r * 10), r > 0.86 ? 'rgba(225,252,250,0.85)' : 'rgba(30,200,196,0.5)')
    if (r > 0.6) wrap((x + 3) % S, (y + 1) % S, 3 + Math.floor(r * 5), 'rgba(30,200,196,0.35)')
  }
  return canvas
}

/** ดินที่พรวนแล้ว 1 ช่อง: แผ่น "พรวน" ของ ground-farm-soil (เปียก = คูณสีด้วยอัตราส่วนดินเปียก/แห้งจริง)
 * mask 4 บิต (1 บน 2 ขวา 4 ล่าง 8 ซ้าย = ช่องข้าง ๆ พรวนด้วย) · part 0–15 = ส่วนย่อย 2×2 ของแผ่น + แบบที่สุ่ม */
export function paintSoil(t: Tiles, mask: number, wet: boolean, part: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = PX
  const g = canvas.getContext('2d')!
  const img = g.createImageData(PX, PX)
  const n = GROUND.tilled * 4 + (part >> 2)
  const [ox, oy] = [(n % 16) * T + (part & 1) * PX, (n >> 4) * T + ((part >> 1) & 1) * PX]
  for (let y = 0; y < PX; y++)
    for (let x = 0; x < PX; x++) {
      const [top, right, bottom, left] = [mask & 1 ? 99 : y, mask & 2 ? 99 : PX - 1 - x, mask & 4 ? 99 : PX - 1 - y, mask & 8 ? 99 : x]
      const corner = (p: number, q: number) => (p < 6 && q < 6 ? 6 - Math.hypot(6 - p, 6 - q) : 99)
      const e = Math.min(top, right, bottom, left, corner(top, left), corner(top, right), corner(bottom, left), corner(bottom, right)) - 0.6 - hash(x >> 2, y >> 2, 60 + mask) * 1.8
      if (e < 0) continue
      const s = ((oy + y) * t.width + ox + x) * 4
      const f = e < 1.2 ? 0.62 : 1
      const i = (y * PX + x) * 4
      for (let c = 0; c < 3; c++) img.data[i + c] = t.data[s + c] * f * (wet ? meta.wet[c] : 1)
      img.data[i + 3] = 255
    }
  g.putImageData(img, 0, 0)
  return canvas
}
