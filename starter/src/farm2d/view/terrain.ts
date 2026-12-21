// จิตรกรพื้นของฟาร์ม 2D: วาดพื้นทีละก้อน 8×8 ม. (256 px) ตามผังใน layout.ts
// ชั้น 00–04 ของเฟส 4: หญ้าหลายเฉด → ขอบต่อภูมิประเทศ → ฝั่งคลอง (น้ำเจาะโปร่ง) → ทางดิน → แปลงยกร่อง
// ลายทุกอย่างคิดจากพิกัดโลก (seed คงที่) ก้อนข้าง ๆ จึงต่อกันสนิท และเปลี่ยนตามฤดูด้วยสีหญ้า
import { COLOR, GRASS } from '../../data/look2d'
import { FIELD_BOX, islandDistance, landDepth, MOAT, moatDepth, OUTER, pathDistance } from '../layout'

export const CHUNK = 256
const PX = 32
/** ความสูงกำแพงหินริมคลองที่เห็นด้านหน้า และเงาบนน้ำใต้กำแพง (px) */
const WALL = 9
const WALL_SHADE = 12
const ABOVE = WALL + WALL_SHADE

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

const FLOWERS = [0xfff6e0, 0xf6a5c0, 0xffd94a, 0xffb39c]
// สีเก็บจากภาพมาตรฐาน 2d-v3/00-style-ref-owner-approved.png
const SOIL = [0x482116, 0x7a391f, 0x8c4622, 0xa5582a]
const BRICK = [0x642d1a, 0x90431e, 0xdf7526, 0xf59837]
const ROAD = [0xd9912e, 0xfcb545, COLOR.road, 0xfed469]
const STONE = { top: 0xf0bd9e, light: 0xf9dcc2, body: 0x8d6c6c, dark: 0x6a4f58, seam: 0x33232b }
/** ก้อนอิฐดินขอบแปลง: t = ตำแหน่งตามแนวขอบ, e = ความลึกจากขอบ (px) */
const brick = (t: number, e: number): number => {
  const u = ((t % 8) + 8) % 8
  return u < 1 || e < 1 ? BRICK[0] : e < 3 && u < 6 ? BRICK[3] : u > 6 ? BRICK[1] : BRICK[2]
}

/** ลำดับลายใน tiles.png (tools/tiles.mjs) */
export const TILE = { grass: 0, path: 4, soil: 6, tilled: 8, water: 10 } as const
const TS = 128
const texel = (tiles: Uint8ClampedArray, id: number, x: number, y: number): number => {
  const i = ((id * TS + (y & 127)) * TS + (x & 127)) * 4
  return (tiles[i] << 16) | (tiles[i + 1] << 8) | tiles[i + 2]
}
/** ลายพื้นแบบสลับแผ่นปะขอบหยัก: ตัดจากตำแหน่งสุ่มของลาย จึงไม่เห็นเป็นตารางซ้ำ */
const weave = (tiles: Uint8ClampedArray, id: number, kinds: number, X: number, Y: number): number => {
  const jx = (noise(X / 9, Y / 9, 71) - 0.5) * 34
  const jy = (noise(X / 9, Y / 9, 72) - 0.5) * 30
  const px = Math.floor((X + jx) / 74)
  const py = Math.floor((Y + jy) / 58)
  return texel(tiles, id + Math.floor(hash(px, py, 73) * kinds), X + Math.floor(hash(px, py, 74) * TS), Y + Math.floor(hash(px, py, 75) * TS))
}
const shade = (c: number, k: number): number => (Math.min(255, ((c >> 16) & 255) * k) << 16) | (Math.min(255, ((c >> 8) & 255) * k) << 8) | Math.min(255, (c & 255) * k)

/** วาดก้อนพื้นเป็นพิกเซล RGBA (เรียกใน worker: terrain.worker.ts) */
export function paintChunk(tiles: Uint8ClampedArray, cx: number, cy: number, season: number): Uint8ClampedArray<ArrayBuffer> {
  const data = new Uint8ClampedArray(CHUNK * CHUNK * 4)
  const grass = GRASS[season] ?? GRASS[0]
  const X0 = cx * CHUNK
  const Y0 = cy * CHUNK
  // ความลึกของแผ่นดินทุกพิกเซล (เผื่อด้านบนไว้หากำแพงหิน) คิดทุก 2 px แล้วใช้ซ้ำ
  const H = CHUNK + ABOVE
  const depth = new Float32Array(CHUNK * H)
  for (let y = 0; y < H; y += 2)
    for (let x = 0; x < CHUNK; x += 2) {
      const wx = (X0 + x) / PX
      const wz = (Y0 + y - ABOVE) / PX
      const d = landDepth(wx, wz) + (noise(wx * 0.9, wz * 0.9, 5) - 0.5) * (moatDepth(wx, wz) > -0.6 ? 0.08 : 0.3)
      depth[y * CHUNK + x] = depth[y * CHUNK + x + 1] = d
      if (y + 1 < H) depth[(y + 1) * CHUNK + x] = depth[(y + 1) * CHUNK + x + 1] = d
    }
  const set = (i: number, c: number, a = 255) => {
    data[i] = (c >> 16) & 255
    data[i + 1] = (c >> 8) & 255
    data[i + 2] = c & 255
    data[i + 3] = a
  }
  for (let y = 0; y < CHUNK; y++)
    for (let x = 0; x < CHUNK; x++) {
      const i = (y * CHUNK + x) * 4
      const X = X0 + x
      const Y = Y0 + y
      const wx = X / PX
      const wz = Y / PX
      const d = depth[(y + ABOVE) * CHUNK + x]
      const mud = moatDepth(wx, wz) > -0.75
      if (d <= 0) {
        // น้ำ: โปร่ง เห็นผิวน้ำชั้นล่าง — ถ้ามีฝั่งอยู่เหนือขึ้นไปวาดกำแพงหน้าตั้งและเงา
        let up = 1
        while (up <= ABOVE && depth[(y + ABOVE - up) * CHUNK + x] <= 0) up++
        const wall = mud ? 7 : WALL
        if (up <= wall) {
          if (mud) set(i, up < 5 ? brick(X, up) : BRICK[0])
          else {
            const bw = 26
            const bx = Math.floor((X + 5 * hash(Math.floor(X / bw), 3)) / bw)
            const seam = (X + 5) % bw < 1
            const n = hash(X >> 1, Y >> 1, bx)
            set(i, seam ? STONE.seam : up >= wall - 1 ? STONE.seam : up < 3 ? STONE.dark : n > 0.86 ? STONE.light : n < 0.12 ? STONE.dark : STONE.body)
          }
        } else if (up <= wall + 1 && !mud) set(i, 0x6fd6dc, 190)
        else if (mud) {
          // ร่องน้ำในแปลง: ฟ้าสว่าง มีเส้นแสงซิกแซก
          const cross = Math.min(X / PX - MOAT.x0, MOAT.x1 - X / PX) > 0
          const [along, side] = cross ? [Y, X - ((MOAT.x0 + MOAT.x1) / 2) * PX] : [X, Y - ((MOAT.z0 + MOAT.z1) / 2) * PX]
          const zig = Math.abs(((along + 6000) % 22) - 11) - 5.5
          const line = Math.abs(side - zig) < 0.8 || (Math.abs(side - zig - 12) < 0.8 && hash(along >> 3, 4) > 0.45) || (Math.abs(side - zig + 13) < 0.8 && hash(along >> 3, 5) > 0.45)
          set(i, line ? 0xd5faf9 : up <= wall + 4 ? 0x1f8f98 : hash(X >> 2, Y, 8) > 0.72 ? 0x23c4c0 : 0x0fbdbb, line ? 225 : 175)
        } else if (up <= wall + WALL_SHADE) set(i, COLOR.waterShadow, hash(X >> 2, Y, 8) > 0.25 || up < wall + 7 ? 150 : 60)
        continue
      }
      const nearWater = d < 0.34
      if (nearWater && !mud) {
        // แนวหินบนขอบตลิ่ง
        const at = (y + ABOVE) * CHUNK + x
        const gx = Math.abs((depth[at + (x < CHUNK - 3 ? 3 : 0)] ?? d) - (depth[at - (x > 2 ? 3 : 0)] ?? d))
        const gy = Math.abs((depth[at + 3 * CHUNK] ?? d) - (depth[at - 3 * CHUNK] ?? d))
        const t = gx > gy ? Y : X
        const u = ((t % 17) + 17) % 17
        const id = Math.floor(t / 17)
        const e = d * PX
        const grain = hash(X >> 1, Y >> 1, 9)
        set(i, u < 1 || e < 1 || e > 10 ? STONE.seam : u < 3 || e > 8.4 ? STONE.light : u > 15 || e < 2.6 ? 0xb98a7e : grain > 0.93 ? 0xd5a58f : hash(id, 7, 9) > 0.5 ? STONE.top : 0xe6b294)
        continue
      }
      const iz = islandDistance(wx, wz)
      const F = FIELD_BOX
      const inField = Math.min(wx - F.x0, F.x1 - wx, wz - F.z0, F.z1 - wz)
      const jag = (noise(X / 3.2, Y / 6, 21) - 0.5) * 0.26
      const bed = (mud && inField > 0.08) || inField < -0.4 ? -1 : Math.min(inField + 0.3, d - 0.18) + jag * 0.8
      if (mud && inField > -0.2 && d < 0.2) {
        const vertical = Math.min(Math.abs(wx - MOAT.x0), Math.abs(wx - MOAT.x1)) < 0.75 && (wz < MOAT.z0 + 0.3 || wz > MOAT.z1 - 0.3)
        set(i, brick(vertical ? Y : X, d * PX))
        continue
      }
      const pd = Math.min(pathDistance(wx, wz), iz > 1 ? Math.abs(iz - (OUTER.path[0] + OUTER.path[1]) / 2) - (OUTER.path[1] - OUTER.path[0]) / 2 : 9) + jag * 1.2 + (noise(wx * 1.4, wz * 1.4, 7) - 0.5) * 0.35
      // ---- แปลงดินยกร่อง ----
      if (bed > 0 || (mud && inField > 0)) {
        const n = noise(X / 9, Y / 7, 31) * 0.6 + noise(X / 3, Y / 2.4, 32) * 0.4
        const south = F.z1 - wz
        let k = n > 0.62 ? 3 : n > 0.44 ? 2 : 1
        if (bed > 0 && bed < 0.2) {
          const side = Math.min(wx - F.x0, F.x1 - wx) < Math.min(wz - F.z0, F.z1 - wz)
          set(i, brick(side ? Y : X, bed * PX))
          continue
        }
        if (south < 0.12 && south > -0.3) k = 0
        // แนวร่องเดิมจาง ๆ ใต้ดินที่ยังไม่ไถ ให้แปลงอ่านเป็นไร่ ไม่ใช่พื้นเรียบ
        if (!mud) {
          const f = (((Y % 11) + 11) % 11) + (noise(X / 9, Y / 11, 36) - 0.5) * 3
          if (f > 8.6) k = Math.max(0, k - 1)
          else if (f < 3 && n > 0.4) k = 3
        }
        const grit = hash(X, Y, 33)
        if (grit > 0.985) set(i, 0xc56325)
        else if (grit < 0.02) set(i, SOIL[0])
        else set(i, shade(weave(tiles, TILE.soil, 1, X, Y), k === 0 ? 0.62 : k === 1 ? 0.84 : k === 3 ? 1.1 : 1))
        // หญ้าแซมในดินที่ยังไม่ถาง
        const tuftX = Math.floor(X / 14)
        const tuftY = Math.floor(Y / 12)
        const h = hash(tuftX, tuftY, 34)
        if (noise(wx * 0.33, wz * 0.33, 35) + h * 0.5 > 0.98) {
          const lx = X - tuftX * 14 - 3 - Math.floor(h * 6)
          const ly = Y - tuftY * 12
          if (ly > 3 && ly < 10 && lx >= 0 && lx < 7 && (lx + (9 - ly) * (lx < 3 ? -0.5 : 0.5)) % 2 < 1) set(i, ly < 5 ? grass[4] : ly < 8 ? grass[2] : grass[0])
        }
        continue
      }
      // ---- ทางดิน ----
      if (pd < 0) {
        // ดินทรายอุ่น มีริ้วส้มแนวนอนบาง ๆ แบบภาพมาตรฐาน
        const n = noise(X / 12, Y / 2.6, 41) * 0.65 + noise(X / 34, Y / 13, 42) * 0.35
        let col = shade(weave(tiles, TILE.path, 2, X, Y), n > 0.7 ? 0.95 : n < 0.26 ? 1.04 : 1)
        if (pd > -0.09) col = ROAD[0]
        else if (pd > -0.16) col = ROAD[1]
        const pebble = hash(X >> 1, Y >> 1, 44)
        if (pebble < 0.0016) col = 0xc98a3a
        // รอยเท้าจาง ๆ เป็นคู่
        const fx = Math.floor(X / 22)
        const fy = Math.floor(Y / 17)
        if (hash(fx, fy, 45) > 0.82 && pd < -0.45) {
          const lx = X - fx * 22 - 8
          const ly = Y - fy * 17 - 6
          if ((Math.abs(lx) < 2 && Math.abs(ly) < 2.6) || (Math.abs(lx - 6) < 2 && Math.abs(ly - 5) < 2.6)) col = shade(col, 0.93)
        }
        set(i, col)
        continue
      }
      // ---- หญ้า ----
      const n = noise(wx * 0.55, wz * 0.55, 1) * 0.55 + noise(wx * 1.7, wz * 1.9, 2) * 0.3 + noise(X / 5, Y / 4, 3) * 0.15
      let tone = n > 0.6 ? 4 : n > 0.44 ? 3 : n > 0.33 ? 2 : 1
      const dither = hash(X, Y, 4)
      if (dither > 0.93 && tone < 4) tone++
      else if (dither < 0.06 && tone > 1) tone--
      // ใบหญ้าเป็นขีดสั้น: ปลายสว่าง โคนเข้ม
      const bx = Math.floor(X / 6)
      const by = Math.floor(Y / 7)
      const bh = hash(bx, by, 6)
      if (bh > 0.42) {
        const lx = X - bx * 6 - Math.floor(bh * 41) % 5
        const ly = Y - by * 7 - Math.floor(bh * 97) % 3
        if (lx === 0 && ly >= 0 && ly < 3) tone = ly === 0 ? Math.min(4, tone + 1) : Math.max(1, tone - 1)
        else if (lx === 1 && ly === 2 && bh > 0.7) tone = Math.max(1, tone - 1)
      }
      // เงาขอบหญ้าที่ยื่นเหนือทาง/ดิน และริมตลิ่ง
      if (pd < 0.07 || (bed > -0.1 && bed <= 0)) tone = 0
      else if (pd < 0.16) tone = Math.max(1, tone - 1)
      if (d < 0.32 && !mud) tone = hash(X >> 1, Y, 12) > 0.4 ? 0 : 1
      let col = tone === 0 ? grass[0] : shade(weave(tiles, TILE.grass + season, 1, X, Y), pd < 0.16 ? 0.8 : n > 0.6 ? 1.06 : n < 0.34 ? 0.88 : 1)
      // กอหญ้าใหญ่ (หนาแน่นใกล้ขอบทาง)
      const tx = Math.floor(X / 26)
      const ty = Math.floor(Y / 22)
      const th = hash(tx, ty, 13)
      if (th > (pd < 0.8 ? 0.55 : 0.78)) {
        const ox = tx * 26 + 6 + Math.floor(hash(tx, ty, 14) * 12)
        const oy = ty * 22 + 14
        const lx = X - ox
        const ly = oy - Y
        if (ly >= 0 && ly < 8 && Math.abs(lx) < 7) {
          for (let b = -2; b <= 2; b++) {
            const h = 7 - Math.abs(b) * 1.5
            if (ly < h && Math.round(b * 1.6 + b * ly * 0.22) === lx) col = ly > h - 2.2 ? grass[4] : ly > 2 ? grass[1] : grass[0]
          }
        }
      }
      // ดอกไม้ป่าดอกเล็ก
      const fx = Math.floor(X / 17)
      const fy = Math.floor(Y / 15)
      const fh = hash(fx, fy, 15)
      if (fh > 0.86 && noise(wx * 0.4, wz * 0.4, 16) > 0.46) {
        const lx = X - fx * 17 - 4 - Math.floor(hash(fx, fy, 17) * 9)
        const ly = Y - fy * 15 - 6
        const kind = FLOWERS[Math.floor(hash(fx, fy, 18) * FLOWERS.length)]
        if (Math.abs(lx) + Math.abs(ly) === 1) col = kind
        else if (lx === 0 && ly === 0) col = kind === 0xffd94a ? 0xe08a2a : 0xf7c23c
        else if (lx === 0 && (ly === 2 || ly === 3)) col = grass[0]
      }
      // แนวป่าฝั่งนอก: พื้นเข้มลง
      if (iz > OUTER.forest) {
        const k = iz - OUTER.forest + (noise(wx * 1.3, wz * 1.3, 19) - 0.5) * 1.6
        if (k > 0.9) col = dither > 0.8 ? 0x1e4628 : dither > 0.3 ? 0x0d382d : 0x0d2821
        else if (k > 0.2) col = dither > 0.5 ? grass[0] : 0x2c5a24
      }
      set(i, col)
    }
  return data
}

/** ลายน้ำคลองจาก 2d-v3/tiles/water-canal.png */
export function waterTile(tiles: Uint8ClampedArray): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = TS
  const from = TILE.water * TS * TS * 4
  canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(tiles.slice(from, from + TS * TS * 4)), TS, TS), 0, 0)
  return canvas
}

/** ริ้วแสงโปร่งบนผิวน้ำ 128 px ต่อเนื่องทุกด้าน เลื่อนช้า ๆ ทับลายน้ำ */
export function paintWater(): HTMLCanvasElement {
  const S = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = S
  const g = canvas.getContext('2d')!
  const wrap = (x: number, y: number, w: number, color: string) => {
    g.fillStyle = color
    g.fillRect(x, y, w, 1)
    if (x + w > S) g.fillRect(x - S, y, w, 1)
  }
  for (let i = 0; i < 22; i++) {
    const r = hash(i, 4, 51)
    const x = Math.floor(hash(i, 5, 51) * S)
    const y = Math.floor(hash(i, 6, 51) * S)
    wrap(x, y, 4 + Math.floor(r * 9), r > 0.84 ? 'rgba(225,252,250,0.85)' : 'rgba(60,205,210,0.5)')
  }
  return canvas
}

/** ดินที่พรวนแล้ว 1 ช่อง: autotile 4 บิต (1 บน 2 ขวา 4 ล่าง 8 ซ้าย = ช่องข้าง ๆ พรวนด้วย) */
export function paintSoil(tiles: Uint8ClampedArray, mask: number, wet: boolean, col4: number, row4: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = PX
  const g = canvas.getContext('2d')!
  const img = g.createImageData(PX, PX)
  const c = wet ? [0x1f0f0c, 0x371a12] : [0x3b1a10, 0x5a2817]
  for (let y = 0; y < PX; y++)
    for (let x = 0; x < PX; x++) {
      const t = mask & 1 ? 99 : y
      const r = mask & 2 ? 99 : PX - 1 - x
      const b = mask & 4 ? 99 : PX - 1 - y
      const l = mask & 8 ? 99 : x
      const wob = hash(x >> 2, y >> 2, 60 + mask) * 1.6
      const corner = (p: number, q: number) => (p < 6 && q < 6 ? 6 - Math.hypot(6 - p, 6 - q) : 99)
      const e = Math.min(t, r, b, l, corner(t, l), corner(t, r), corner(b, l), corner(b, r)) - 1.4 - wob
      if (e < 0) continue
      // ลายร่องไถจากภาพจริง: ช่องข้าง ๆ ต่อกันทุก 4 ช่อง (128 px) ขอบแปลงเข้มลง
      const col = e < 1.4 ? c[b < 5 ? 0 : 1] : texel(tiles, TILE.tilled + (wet ? 1 : 0), col4 * PX + x, row4 * PX + y)
      const i = (y * PX + x) * 4
      img.data[i] = (col >> 16) & 255
      img.data[i + 1] = (col >> 8) & 255
      img.data[i + 2] = col & 255
      img.data[i + 3] = 255
    }
  g.putImageData(img, 0, 0)
  return canvas
}
