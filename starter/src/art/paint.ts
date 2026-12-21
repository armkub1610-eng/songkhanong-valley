// ลายพื้นแบบพิกเซล (ART_DIRECTION_V2 กล่องอัปเดตสุดท้าย ข้อ 4) — วาดทีละพิกเซลด้วยโค้ด สีจากพาเลตของเกม ไม่มีไฟล์ภาพ ไม่ลอกของใคร
// ความละเอียด 16 พิกเซลต่อเมตร (1 ช่องไร่ = 16×16 px) ขยายแบบ nearest ไม่เกลี่ยสี
// ดินไร่เหลือง · หญ้าเขียวสดมีกอใบ · ช่องไถสี่เหลี่ยมเข้มมีร่อง · พื้นไร่ทั้งผืนที่ขอบหญ้าโค้งไม่สม่ำเสมอ · ลายไม้กระดาน
// ทุกฟังก์ชันต้องมี DOM (เรียกจากฉากเท่านั้น)
import * as THREE from 'three'

/** พิกเซลของลายพื้นต่อเมตร */
export const GROUND_PX = 16

type RGB = readonly [number, number, number]
const rgb = (hex: number): RGB => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255]
// สีจากพาเลต (art/palette.ts)
const C = {
  soil: rgb(0xdab268), soilLight: rgb(0xfcc988), soilDark: rgb(0xbe924e), soilSpeck: rgb(0xb0743e), pebble: rgb(0xb8b4ac),
  grass: rgb(0x7ab222), grassLight: rgb(0x94c30e), grassDark: rgb(0x5ea317), grassEdge: rgb(0x2d6b0c), flower: rgb(0xfbf4e1), flowerPink: rgb(0xf9b69a), flowerGold: rgb(0xfae836),
  tilled: rgb(0x813f18), tilledDark: rgb(0x672a16), tilledLight: rgb(0xbd4924), tilledEdge: rgb(0x34110b),
}

/** ตัวสุ่มคงที่ (ภาพเหมือนเดิมทุกครั้ง) */
function rng(seed: number): () => number {
  let n = seed >>> 0
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}
const hash2 = (x: number, y: number) => ((Math.imul(Math.imul(x, 374761393) + Math.imul(y, 668265263), 1274126177) >>> 0) % 65536) / 65536
/** value noise เรียบ (0…1) */
function noise(x: number, y: number): number {
  const xi = Math.floor(x), yi = Math.floor(y)
  const fx = x - xi, fy = y - yi
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1)
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy
}

/** แผ่นพิกเซล: เขียนทีละจุด (wrap = ปูซ้ำได้) */
class Pixels {
  readonly data: Uint8ClampedArray
  constructor(readonly w: number, readonly h: number, readonly wrap = true) {
    this.data = new Uint8ClampedArray(w * h * 4)
  }
  set(x: number, y: number, c: RGB): void {
    if (this.wrap) {
      x = ((x % this.w) + this.w) % this.w
      y = ((y % this.h) + this.h) % this.h
    } else if (x < 0 || y < 0 || x >= this.w || y >= this.h) return
    const i = (y * this.w + x) * 4
    this.data[i] = c[0]
    this.data[i + 1] = c[1]
    this.data[i + 2] = c[2]
    this.data[i + 3] = 255
  }
  fill(c: RGB): void {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) this.set(x, y, c)
  }
  canvas(): HTMLCanvasElement {
    const canvas = document.createElement('canvas')
    canvas.width = this.w
    canvas.height = this.h
    const g = canvas.getContext('2d')!
    const image = g.createImageData(this.w, this.h)
    image.data.set(this.data)
    g.putImageData(image, 0, 0)
    return canvas
  }
}

/** สีดินที่จุด (x, y) ของลายดิน — ใช้ทั้งลายปูซ้ำและพื้นไร่ทั้งผืน */
function soilAt(x: number, y: number): RGB {
  const h = hash2(x, y)
  const band = noise(x / 9, y / 5)
  if (h < 0.012) return C.pebble
  if (h < 0.05) return C.soilSpeck
  if (h < 0.12) return C.soilLight
  // ริ้วดินแนวนอนสั้น ๆ
  if (band > 0.66 && hash2(x >> 2, y) < 0.5) return C.soilDark
  if (band < 0.3 && hash2(x >> 1, y + 7) < 0.35) return C.soilLight
  return C.soil
}

/** วาดกอหญ้า 5 พิกเซลรูปตัว v */
function tuft(p: Pixels, x: number, y: number, c: RGB): void {
  p.set(x, y, c); p.set(x - 1, y - 1, c); p.set(x + 1, y - 1, c); p.set(x - 2, y - 2, c); p.set(x + 2, y - 2, c)
}
function flower(p: Pixels, x: number, y: number, petal: RGB): void {
  p.set(x - 1, y, petal); p.set(x + 1, y, petal); p.set(x, y - 1, petal); p.set(x, y + 1, petal); p.set(x, y, C.flowerGold)
}

/** หญ้าปูซ้ำ 64×64 px (4 ม.): พื้นเขียวสด หย่อมอ่อน/เข้ม กอใบ ดอกเล็ก 3 ดอก */
function grassPixels(size = 64): Pixels {
  const p = new Pixels(size, size)
  const r = rng(23)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      // noise แบบปูซ้ำ: ผสมสองคาบ
      const n = (Math.sin((x / size) * Math.PI * 2 * 2 + Math.sin((y / size) * Math.PI * 2) * 1.3) + Math.sin((y / size) * Math.PI * 2 * 3 + Math.cos((x / size) * Math.PI * 2) * 1.7)) / 4 + 0.5
      const h = hash2(x, y)
      p.set(x, y, n > 0.74 && (x + y) % 2 === 0 ? C.grassLight : n < 0.24 && (x + y) % 2 === 0 ? C.grassDark : h < 0.03 ? C.grassLight : C.grass)
    }
  for (let i = 0; i < 26; i++) tuft(p, Math.floor(r() * size), Math.floor(r() * size), i % 3 ? C.grassDark : C.grassLight)
  for (let i = 0; i < 3; i++) flower(p, Math.floor(r() * size), Math.floor(r() * size), i % 2 ? C.flower : C.flowerPink)
  return p
}

function soilPixels(size = 64): Pixels {
  const p = new Pixels(size, size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) p.set(x, y, soilAt(x, y))
  return p
}

export const soilCanvas = (): HTMLCanvasElement => soilPixels().canvas()
export const grassCanvas = (): HTMLCanvasElement => grassPixels().canvas()

function textureOf(canvas: HTMLCanvasElement, repeat = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = THREE.NearestFilter
  t.minFilter = THREE.NearestFilter
  t.generateMipmaps = false
  return t
}

/** ลายหญ้าพิกเซล (ปูซ้ำ; 1 รอบ = 4 ม. → repeat = ความยาวเป็นเมตร / 4) */
export const paintedGrass = (): THREE.CanvasTexture => textureOf(grassCanvas())
/** ลายดินไร่พิกเซล (ปูซ้ำ; 1 รอบ = 4 ม.) */
export const paintedSoil = (): THREE.CanvasTexture => textureOf(soilCanvas())

/** ช่องที่ไถแล้ว 16×16 px: สี่เหลี่ยมเข้มมุมตัด ขอบเข้ม 1 พิกเซล มีร่องไถ 3 แนว (ช่องรดน้ำแล้วใช้ภาพเดียวกันย้อมสีเข้มขึ้น) */
export function tilledTexture(size = 16): THREE.CanvasTexture {
  const p = new Pixels(size, size, false)
  const last = size - 1
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const corner = (x === 0 || x === last) && (y === 0 || y === last)
      if (corner) continue
      const edge = x === 0 || y === 0 || x === last || y === last || ((x === 1 || x === last - 1) && (y === 1 || y === last - 1))
      const ridge = y % 4
      p.set(x, y, edge ? C.tilledEdge : ridge === 2 ? (hash2(x, y) < 0.8 ? C.tilledLight : C.tilled) : ridge === 3 ? C.tilledDark : hash2(x + 3, y) < 0.1 ? C.tilledDark : C.tilled)
    }
  return textureOf(p.canvas(), false)
}

export interface PlotRect {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

/**
 * พื้นไร่ทั้งผืนเป็นภาพพิกเซลเดียว: ดินเหลืองเต็มแปลง ขอบแปลงเป็นหญ้าแนวโค้งไม่สม่ำเสมอ (ขอบเข้ม 1 พิกเซล) มีหย่อมหญ้าแทรก
 * คืน texture + ฟังก์ชันแปลงตำแหน่งโลกเป็น uv
 */
export function farmGroundTexture(bounds: PlotRect, plots: readonly PlotRect[], pxPerMetre = GROUND_PX): { texture: THREE.CanvasTexture; uv(x: number, z: number): [number, number] } {
  const W = bounds.maxX - bounds.minX
  const H = bounds.maxZ - bounds.minZ
  const w = Math.round(W * pxPerMetre)
  const h = Math.round(H * pxPerMetre)
  const p = new Pixels(w, h, false)
  const grass = grassPixels()
  const isSoil = new Uint8Array(w * h)
  for (let py = 0; py < h; py++)
    for (let px = 0; px < w; px++) {
      const x = bounds.minX + (px + 0.5) / pxPerMetre
      const z = bounds.minZ + (py + 0.5) / pxPerMetre
      let inside = -1
      for (const plot of plots) if (x >= plot.minX && x <= plot.maxX && z >= plot.minZ && z <= plot.maxZ) inside = Math.min(x - plot.minX, plot.maxX - x, z - plot.minZ, plot.maxZ - z)
      // ขอบหญ้ากว้าง 0.25–0.85 ม. โค้งตาม noise · หย่อมหญ้าเล็กแทรกกลางแปลง
      const soil = inside > 0.25 + noise(x * 0.9, z * 0.9) * 0.6 && !(noise(x * 0.55 + 40, z * 0.55 + 9) > 0.8 && noise(x * 2.1, z * 2.1) > 0.35)
      if (soil) isSoil[py * w + px] = 1
      const i = (((py % grass.h) * grass.w + (px % grass.w)) * 4)
      p.set(px, py, soil ? soilAt(px, py) : [grass.data[i], grass.data[i + 1], grass.data[i + 2]])
    }
  // ขอบเข้มของหญ้าตรงที่ติดดิน (เงาใต้หญ้า 2 พิกเซลทางล่าง 1 พิกเซลด้านข้าง)
  for (let py = 0; py < h; py++)
    for (let px = 0; px < w; px++) {
      if (isSoil[py * w + px]) continue
      const at = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && isSoil[y * w + x] === 1
      if (at(px, py + 1) || at(px - 1, py) || at(px + 1, py) || at(px, py - 1)) p.set(px, py, C.grassEdge)
      else if (at(px, py + 2)) p.set(px, py, C.grassDark)
    }
  return { texture: textureOf(p.canvas(), false), uv: (x, z) => [(x - bounds.minX) / W, 1 - (z - bounds.minZ) / H] }
}

/** ลายไม้กระดานพิกเซล 32×32 px (ปูซ้ำ): กระดานแนวนอน 4 แผ่น มีรอยต่อ เสี้ยน และตาไม้ — ย้อมสีด้วยสีวัสดุ ใช้กับผนัง/พื้นบ้าน */
export function plankTexture(base = '#c98a4c', size = 32): THREE.CanvasTexture {
  const n = parseInt(base.slice(1), 16)
  const b = rgb(n)
  const shade = (k: number): RGB => [Math.min(255, b[0] * k), Math.min(255, b[1] * k), Math.min(255, b[2] * k)]
  const p = new Pixels(size, size)
  const rows = 4
  const hgt = size / rows
  for (let row = 0; row < rows; row++) {
    const joint = Math.floor(((row * 0.37 + 0.2) % 1) * size)
    for (let y = 0; y < hgt; y++)
      for (let x = 0; x < size; x++) {
        const gy = row * hgt + y
        const grain = hash2(x >> 2, gy * 3 + row) < 0.16
        p.set(x, gy, y === 0 || x === joint ? shade(0.62) : y === 1 ? shade(1.12) : y === hgt - 1 ? shade(0.86) : grain ? shade(0.9) : row % 2 ? shade(1.04) : b)
      }
    const kx = Math.floor(hash2(row, 5) * (size - 4)) + 2
    const ky = row * hgt + 4
    p.set(kx, ky, shade(0.7)); p.set(kx + 1, ky, shade(0.7)); p.set(kx - 1, ky, shade(0.86)); p.set(kx + 2, ky, shade(0.86))
  }
  return textureOf(p.canvas())
}
