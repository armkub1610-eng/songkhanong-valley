// ฉากหลังของห้อง 2D: พื้นไม้/กระเบื้อง/หิน ผนังหลัง เสา คาน และช่องประตูออก วาดเป็นพิกเซลด้วยโค้ดครั้งเดียวต่อห้อง
import type { RoomLook } from '../scene'

const PX = 32
const hash = (x: number, y: number, s = 0) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
type RGB = [number, number, number]
const css = ([r, g, b]: RGB, k = 1) => `rgb(${Math.min(255, r * k) | 0},${Math.min(255, g * k) | 0},${Math.min(255, b * k) | 0})`
const WOOD: RGB = [196, 116, 48]
const INK = '#2a1610'
const WALLS: Record<RoomLook['wall'], { face: RGB; plank: boolean; skirt: RGB }> = {
  wood: { face: [176, 98, 42], plank: true, skirt: [120, 62, 28] },
  plaster: { face: [238, 214, 178], plank: false, skirt: [168, 96, 44] },
  mint: { face: [196, 226, 206], plank: false, skirt: [58, 134, 122] },
  blue: { face: [150, 190, 214], plank: false, skirt: [46, 104, 152] },
  pink: { face: [236, 196, 214], plank: false, skirt: [150, 92, 158] },
  stone: { face: [128, 110, 104], plank: false, skirt: [80, 66, 64] },
}

/** ภาพฉากหลัง: จุด (0,0) ของภาพ = มุมซ้ายบนของผนังหลัง ขยายขอบ pad px รอบห้อง */
export function paintRoom(look: RoomLook, w: number, d: number, wall: number, pad: number): HTMLCanvasElement {
  const [W, D, H] = [w * PX, d * PX, Math.round(wall * PX)]
  const c = document.createElement('canvas')
  c.width = W + pad * 2
  c.height = H + D + pad * 2
  const g = c.getContext('2d')!
  const rect = (color: string, x: number, y: number, rw: number, rh: number) => { g.fillStyle = color; g.fillRect(x, y, rw, rh) }
  rect(INK, 0, 0, c.width, c.height)
  g.translate(pad, pad)
  // พื้น
  if (look.floor === 'wood')
    for (let r = 0; r * 10 < D; r++) {
      const y = H + r * 10
      for (let x = -Math.floor(hash(r, 1) * 60); x < W;) {
        const len = 52 + Math.floor(hash(r, x, 2) * 60)
        const k = 0.92 + hash(r, x, 3) * 0.17
        const x0 = Math.max(0, x)
        const lw = Math.min(W, x + len) - x0
        rect(css(WOOD, k), x0, y, lw, 10)
        rect(css(WOOD, k * 1.14), x0, y, lw, 1)
        rect(css(WOOD, k * 0.72), x0, y + 9, lw, 1)
        for (let n = 0; n < 3; n++) { const gx = x0 + Math.floor(hash(r, x, 10 + n) * Math.max(1, lw - 16)); rect(css(WOOD, k * 0.88), gx, y + 3 + n * 2, Math.min(14, x0 + lw - gx), 1) }
        rect(css(WOOD, 0.62), x0 + lw - 1, y, 1, 10)
        x += len
      }
    }
  else {
    const base: RGB = look.floor === 'tile' ? [236, 214, 180] : [140, 122, 114]
    const s = look.floor === 'tile' ? 32 : 24
    for (let r = 0; r * s < D; r++) for (let q = -1; q * s < W; q++) {
      const off = look.floor === 'stone' && r % 2 ? s / 2 : 0
      const x0 = Math.max(0, q * s + off)
      const x1 = Math.min(W, q * s + off + s)
      if (x1 <= x0) continue
      const y = H + r * s
      const h = Math.min(s, D - r * s)
      const k = look.floor === 'tile' ? ((r + q) & 1 ? 1 : 0.94) : 0.88 + hash(q, r, 5) * 0.22
      rect(css(base, k), x0, y, x1 - x0, h)
      rect(css(base, k * 1.07), x0, y, x1 - x0, 1)
      rect(css(base, k * 0.8), x0, y + h - 1, x1 - x0, 1)
      rect(css(base, k * 0.8), x1 - 1, y, 1, h)
    }
  }
  // ผนังหลัง
  const T = WALLS[look.wall]
  if (T.plank)
    for (let x = 0, i = 0; x < W; x += 14, i++) {
      const k = 0.92 + hash(i, 7) * 0.16
      rect(css(T.face, k), x, 0, 14, H)
      rect(css(T.face, k * 1.13), x, 0, 1, H)
      rect(css(T.face, 0.6), x + 13, 0, 1, H)
      for (let n = 0; n < 4; n++) rect(css(T.face, k * 0.86), x + 3 + Math.floor(hash(i, n, 8) * 7), Math.floor(hash(i, n, 9) * (H - 20)), 1, 14)
    }
  else if (look.wall === 'stone')
    for (let r = 0; r * 12 < H; r++) for (let q = -1; q * 22 < W; q++) {
      const x0 = Math.max(0, q * 22 + (r % 2) * 11)
      const x1 = Math.min(W, q * 22 + (r % 2) * 11 + 22)
      if (x1 <= x0) continue
      const k = 0.84 + hash(q, r, 11) * 0.3
      rect(css(T.face, k), x0, r * 12, x1 - x0, 12)
      rect(css(T.face, k * 1.16), x0, r * 12, x1 - x0, 1)
      rect(css(T.face, 0.52), x0, r * 12 + 11, x1 - x0, 1)
      rect(css(T.face, 0.52), x1 - 1, r * 12, 1, 12)
    }
  else {
    rect(css(T.face), 0, 0, W, H)
    for (let i = 0; i < 90; i++) rect(css(T.face, 0.965), Math.floor(hash(i, 3) * W), Math.floor(hash(i, 4) * H), 3 + Math.floor(hash(i, 5) * 9), 2)
    // บัวล่างไม้ครึ่งผนัง
    rect(css(T.skirt), 0, H - 26, W, 26)
    rect(css(T.skirt, 1.25), 0, H - 26, W, 2)
    for (let x = 0; x < W; x += 16) rect(css(T.skirt, 0.72), x, H - 24, 1, 22)
  }
  // คานบน เสามุม และบัวเชิงผนัง
  const beam: RGB = [150, 80, 36]
  rect(css(beam), 0, 0, W, 9); rect(css(beam, 1.3), 0, 0, W, 2); rect(css(beam, 0.6), 0, 8, W, 1)
  rect('rgba(40,16,10,0.28)', 0, 9, W, 4)
  for (const x of [0, W - 11]) { rect(css(beam), x, 0, 11, H + 2); rect(css(beam, 1.28), x, 0, 2, H + 2); rect(css(beam, 0.6), x + 10, 0, 1, H + 2) }
  rect(css(T.skirt, 0.8), 0, H - 4, W, 4); rect(INK, 0, H - 1, W, 1)
  rect('rgba(50,20,10,0.26)', 0, H, W, 6); rect('rgba(50,20,10,0.14)', 0, H + 6, W, 5)
  // ผนังข้าง (สันกำแพงมองจากบน) และผนังหน้าที่เว้นช่องประตู
  const cap = (x: number, y: number, rw: number, rh: number) => { rect(css(beam, 1.05), x, y, rw, rh); rect(css(beam, 1.4), x, y, rw, 2); rect(css(beam, 0.6), x, y + rh - 1, rw, 1) }
  rect(css(beam, 0.9), -8, -4, 8, H + D + 4); rect(css(beam, 1.3), -8, -4, 2, H + D + 4); rect(INK, -1, H, 1, D)
  rect(css(beam, 0.9), W, -4, 8, H + D + 4); rect(css(beam, 1.3), W + 6, -4, 2, H + D + 4); rect(INK, W, H, 1, D)
  cap(-8, -8, W + 16, 8)
  const gap = 34
  cap(-8, H + D, W / 2 - gap + 8, 9); cap(W / 2 + gap, H + D, W / 2 - gap + 8, 9)
  // แสงนอกประตูทอดเข้ามา
  rect('#c98a4a', W / 2 - gap, H + D, gap * 2, 9); rect('#e8b468', W / 2 - gap + 3, H + D, gap * 2 - 6, 5)
  rect('rgba(255,226,150,0.16)', W / 2 - gap + 6, H + D - 26, gap * 2 - 12, 26)
  return c
}
