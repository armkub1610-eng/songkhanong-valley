// พืชและเศษซากวาดมือเป็นพิกเซล (LOOK_GATE ข้อ 0 และ 4): 1 ต้นเต็มช่อง ผลผลิตเห็นชัดจากมุมบน
// ช่อง 64 px: กลางช่องไร่อยู่ที่ (32, 46) · ขอบช่องไร่บนจอเป็นข้าวหลามตัดกว้าง ±28 สูง ±20 px
import type { PixelArt } from './bake'

const CX = 32
const CY = 46
const INK = 0x2b1b17

interface Greens { light: number; mid: number; dark: number; edge: number }
const GREEN: Greens = { light: 0xb4c464, mid: 0x8fa84a, dark: 0x6b8638, edge: 0x44582a }
const DEEP: Greens = { light: 0x9cb458, mid: 0x74924a, dark: 0x56743a, edge: 0x3a4e2a }
const DRY: Greens = { light: 0xcdb27a, mid: 0xb0925a, dark: 0x8f7142, edge: 0x5f4a2c }

/** ใบเรียวปลายแหลม: โคนที่ (x, y) ชี้ตามมุม (องศา, 0 = ขวา, −90 = ขึ้น) โค้งตกลงตาม droop */
function leaf(art: PixelArt, x: number, y: number, angle: number, length: number, width: number, g: Greens, droop = 0): void {
  const a = (angle * Math.PI) / 180
  const pass = (grow: number, color: (s: number) => number) => {
    const steps = Math.ceil((length + grow) * 2)
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const along = t * (length + grow)
      const w = width * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08) ** 0.75) + grow
      const px = x + Math.cos(a) * along
      const py = y + Math.sin(a) * along + droop * t * t
      for (let s = -w; s <= w; s += 0.5) art.set(Math.round(px - Math.sin(a) * s), Math.round(py + Math.cos(a) * s), color(s / Math.max(1, w)))
    }
  }
  pass(1, () => g.edge)
  // สองโทนตัดคม: ครึ่งบนสว่าง ครึ่งล่างเข้ม เส้นกลางใบ
  const upper = Math.cos(a) >= 0 ? -1 : 1
  pass(0, (s) => (Math.abs(s) < 0.16 && width > 2.4 ? g.dark : s * upper > 0 ? g.light : g.mid))
}

/** ก้อนกลมสามโทนตัดคม มีขอบ 1 พิกเซล */
function ball(art: PixelArt, x: number, y: number, rx: number, ry: number, light: number, mid: number, dark: number, edge: number): void {
  for (let j = -Math.ceil(ry); j <= ry; j++)
    for (let i = -Math.ceil(rx); i <= rx; i++) {
      const d = Math.hypot(i / rx, j / ry)
      if (d > 1) continue
      const rim = Math.hypot((Math.abs(i) + 1) / rx, j / ry) > 1 || Math.hypot(i / rx, (Math.abs(j) + 1) / ry) > 1
      const lit = Math.hypot(i / rx + 0.35, j / ry + 0.4)
      art.set(Math.round(x + i), Math.round(y + j), rim ? edge : lit < 0.55 ? light : lit > 1.12 ? dark : mid)
    }
}

/** เส้นขอบเข้ม 1 พิกเซลรอบรูปทั้งต้น */
function outline(art: PixelArt): void {
  const ink: [number, number][] = []
  for (let y = 0; y < art.size; y++)
    for (let x = 0; x < art.size; x++)
      if (!art.filled(x, y) && (art.filled(x - 1, y) || art.filled(x + 1, y) || art.filled(x, y - 1) || art.filled(x, y + 1))) ink.push([x, y])
  for (const [x, y] of ink) art.set(x, y, INK)
}

function flower(art: PixelArt, x: number, y: number, petal: number, heart: number): void {
  for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1], [-2, 0], [2, 0], [0, -2], [0, 2]]) art.set(x + i, y + j, petal)
  art.set(x, y, heart)
  art.set(x + 1, y, heart)
}

/** ต้นอ่อน: ใบเลี้ยงคู่ */
function sprout(art: PixelArt, g: Greens): void {
  leaf(art, CX, CY + 2, -150, 8, 2.6, g)
  leaf(art, CX, CY + 2, -30, 8, 2.6, g)
  leaf(art, CX, CY + 2, -90, 6, 1.8, g)
}

// ระยะ: 0 ต้นอ่อน · 1 เล็ก · 2 กำลังโต · 3 สุก · 4 งอกใหม่ · 5 เหี่ยว
const SIZE = [0.4, 0.55, 0.8, 1, 0.75, 0.75]

function radish(col: number, art: PixelArt): void {
  const s = SIZE[col]
  const g = col === 5 ? DRY : GREEN
  const top = CY - (col === 3 ? 6 : col === 2 ? 2 : -2)
  for (const [a, l, d] of [[-90, 25, 0], [-125, 26, 3], [-55, 26, 3], [-155, 24, 8], [-25, 24, 8]]) leaf(art, CX, top, a, l * s, 4.8 * s, g, d * s)
  // หัวไชเท้าขาวโผล่พ้นดิน
  if (col === 3) {
    ball(art, CX, CY + 2, 11, 10, 0xfffaec, 0xefe4cc, 0xcfc0a0, 0x7a664a)
    for (const [x, y] of [[-6, 4], [-5, 4], [-4, 5], [3, 0], [4, 0], [5, 1]]) art.set(CX + x, CY + 2 + y, 0xcfc0a0)
    for (const a of [-120, -60, -90]) leaf(art, CX, top + 1, a, 9, 2.4, g)
  } else if (col === 2) ball(art, CX, CY + 2, 6, 5, 0xfffaec, 0xefe4cc, 0xcfc0a0, 0x7a664a)
}

function morningglory(col: number, art: PixelArt): void {
  const s = SIZE[col]
  const g = col === 5 ? DRY : GREEN
  // กอผักบุ้ง: ยอดตั้งหลายยอด ใบหอกออกสองข้าง
  const stems: [number, number, number][] = [[-9, -4, 24], [9, -4, 24], [0, -6, 28], [-14, 3, 19], [14, 3, 19], [-5, 5, 22], [6, 5, 22]]
  const n = col === 0 ? 0 : col === 1 ? 3 : 7
  for (const [dx, dy, h] of stems.slice(0, n)) {
    const x = CX + dx * s
    const base = CY + dy * s + 4
    const tip = base - h * s
    for (let y = tip; y <= base; y++) { art.set(Math.round(x), Math.round(y), 0xc2cc84); art.set(Math.round(x) + 1, Math.round(y), g.dark) }
    leaf(art, x, tip + 9 * s, -160, 11 * s, 2.8 * s, g, 1)
    leaf(art, x, tip + 9 * s, -20, 11 * s, 2.8 * s, g, 1)
    leaf(art, x, tip + 3 * s, -90, 10 * s, 3 * s, g)
  }
  if (col === 3) for (const [x, y] of [[-12, -12], [11, -14], [1, -3]]) flower(art, CX + x, CY + y, 0xf6e6e2, 0xc47a90)
}

function cucumber(col: number, art: PixelArt): void {
  const s = SIZE[col]
  const g = col === 5 ? DRY : DEEP
  const leaves: [number, number, number][] = [[0, -20, 9], [-13, -13, 9], [13, -13, 9], [0, -8, 9], [-17, -2, 7], [17, -2, 7]]
  for (const [x, y, r] of leaves.slice(0, col === 1 ? 4 : 6)) {
    const lx = CX + x * s, ly = CY + 2 + y * s
    ball(art, lx, ly, r * s + 1, r * s * 0.85 + 1, g.light, g.mid, g.dark, g.edge)
    // เส้นใบรูปตัววี
    for (let k = 0; k < r * s * 0.6; k++) { art.set(Math.round(lx), Math.round(ly + k), g.dark); art.set(Math.round(lx - k * 0.7), Math.round(ly + 1 - k * 0.5), g.dark); art.set(Math.round(lx + k * 0.7), Math.round(ly + 1 - k * 0.5), g.dark) }
  }
  if (col === 3) {
    // แตงกวาลูกใหญ่ห้อยหน้าพุ่ม 3 ลูก
    for (const [x, y] of [[-11, 5], [11, 5], [0, 7]]) {
      ball(art, CX + x, CY + y, 5, 9, 0xc6d27a, 0x9cb458, 0x74924a, 0x34462a)
      for (let k = -4; k <= 4; k += 2) art.set(CX + x + 1, CY + y + k, 0xdfe6a6)
      art.set(CX + x, CY + y + 8, 0xe8c85a)
    }
    for (const [x, y] of [[-7, -17], [9, -9], [-18, -6]]) flower(art, CX + x, CY + y, 0xe8c85a, 0xc48a3a)
  }
}

function cabbage(col: number, art: PixelArt): void {
  const s = SIZE[col] * (col === 4 ? 0.9 : 1)
  const g = col === 5 ? DRY : GREEN
  const r = 23 * s
  // ใบนอกแผ่เป็นวง แล้วหัวกลมอ่อนซ้อนตรงกลาง
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 4.5
    ball(art, CX + Math.cos(a) * r * 0.62, CY - 2 + Math.sin(a) * r * 0.42, r * 0.42, r * 0.36, i % 2 ? g.light : g.mid, g.mid, g.dark, g.edge)
  }
  if (col < 2) return
  const h = r * (col === 3 ? 0.64 : 0.46)
  const [l, m, d] = col === 3 ? [0xe6eab4, 0xcdd68c, 0xa8b866] : [g.light, g.light, g.mid]
  ball(art, CX, CY - 5 * s, h, h * 0.9, l, m, d, g.edge)
  // เส้นใบแผ่จากโคน
  for (const k of [-0.75, -0.3, 0.2, 0.7]) for (let t = 0; t < h * 1.25; t++) art.set(Math.round(CX + Math.sin((t / h) * 1.2) * k * h * 0.75), Math.round(CY - 5 * s + h * 0.7 - t), col === 3 ? 0xf4f2d0 : g.dark)
}

const CROPS: Record<string, (col: number, art: PixelArt) => void> = { radish, morningglory, cucumber, cabbage }

/** วาดพืช id ที่ระยะ col ลงช่อง (แทนรูปที่ถ่ายจากโมเดล) */
export function drawCrop(id: string, col: number, art: PixelArt): void {
  art.clear()
  if (col === 0) sprout(art, id === 'cucumber' ? DEEP : GREEN)
  else CROPS[id](col, art)
  outline(art)
}

/** วัชพืช: กอหญ้าใบแหลมแผ่เป็นพัด */
function weed(art: PixelArt): void {
  for (const [a, l, d] of [[-90, 19, 0], [-112, 18, 1], [-68, 18, 1], [-138, 18, 4], [-42, 18, 4], [-165, 16, 7], [-15, 16, 7]]) leaf(art, CX, CY + 4, a, l, 2, DEEP, d)
}

/** หินมน: ก้อนเหลี่ยมมนสามโทน ฐานแบน */
function rock(art: PixelArt, rx: number, ry: number, big: boolean): void {
  const cy = CY + 6 - ry
  for (let j = -Math.ceil(ry); j <= ry; j++)
    for (let i = -Math.ceil(rx); i <= rx; i++) {
      // ซูเปอร์วงรี: ด้านล่างแบนกว่าด้านบน
      const p = j > 0 ? 3.4 : 2.3
      const at = (a: number, b: number) => Math.abs(a / rx) ** p + Math.abs(b / ry) ** p
      if (at(i, j) > 1) continue
      const light = i * 0.5 + j + (big ? Math.sin(i * 0.5) * 1.2 : 0)
      art.set(CX + i, Math.round(cy + j), light < -ry * 0.42 ? 0xcbc4b4 : light < ry * 0.42 ? 0xa49c8e : 0x7f776c)
    }
  const mark = (points: number[][], c: number) => { for (const [x, y] of points) art.set(CX + x, Math.round(cy + y), c) }
  mark([[-4, -3], [-3, -3], [-4, -2]], 0xe4dfd0)
  if (big) {
    // รอยแตกและตะไคร่บนก้อนใหญ่
    mark([[3, -12], [4, -11], [4, -10], [3, -9], [3, -8], [4, -7], [5, -6], [6, -5], [6, -4], [5, -3], [7, -4], [8, -3], [-9, 5], [-8, 6], [-7, 6], [-6, 7]], 0x5f584f)
    mark([[-13, -8], [-12, -9], [-11, -10], [-10, -10], [-9, -11], [-8, -11], [-7, -12], [-12, -8], [-11, -9], [-10, -9], [-9, -10], [-8, -10], [-11, -8], [-10, -8]], 0x8fa84a)
    mark([[-12, -7], [-11, -7], [-9, -9], [-7, -11], [-6, -12]], 0x6b8638)
  }
}

/** ตอไม้: หน้าตัดเห็นวงปี ลำตัวเปลือกไม้ รากแผ่ */
function stump(art: PixelArt): void {
  const top = CY - 8
  for (let y = 0; y <= 15; y++) {
    const w = 15 + (y > 10 ? (y - 10) * 0.9 : 0)
    for (let x = -Math.round(w); x <= w; x++) {
      const drop = Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) * 6 - (y > 11 && Math.abs(x) % 9 > 5 ? 3 : 0)
      art.set(CX + x, Math.round(top + y + drop - 2), x % 6 === 0 || (x + y) % 11 === 0 ? 0x5c4230 : x < -5 ? 0x9a7450 : x > 8 ? 0x765434 : 0x8a6440)
    }
  }
  for (let j = -8; j <= 8; j++)
    for (let i = -15; i <= 15; i++) {
      const d = Math.hypot(i / 15.4, j / 8.4)
      if (d > 1) continue
      const ring = Math.hypot((i + 1) / 15.4, j / 8.4)
      art.set(CX + i, top + j, d > 0.87 ? 0x765434 : Math.abs(ring - 0.62) < 0.06 || Math.abs(ring - 0.34) < 0.06 || ring < 0.08 ? 0xa5824c : i + j < -4 ? 0xe6cf9c : 0xd4b67c)
    }
  for (let k = 0; k < 6; k++) art.set(CX + 5 + k, top + 1 + Math.round(k * 0.5), 0x8a6440) // รอยแยก
}

/** กิ่งไม้: กิ่งใหญ่ทอดเฉียง มีกิ่งย่อยและใบแห้ง */
function twig(art: PixelArt): void {
  const stick = (x0: number, y0: number, x1: number, y1: number, w: number) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2)
    for (let i = 0; i <= n; i++) for (let k = 0; k < w; k++) art.set(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n) + k, k === 0 ? 0xbb995f : k === w - 1 ? 0x765434 : 0x8a6440)
  }
  stick(15, 50, 49, 41, 4)
  stick(28, 46, 21, 37, 3)
  stick(37, 44, 45, 51, 3)
  leaf(art, 21, 37, -120, 7, 2.2, DRY)
  leaf(art, 47, 41, -40, 7, 2.2, DRY)
}

/** รัศมีเงาขอบแข็งใต้เศษซากแต่ละชนิด [กว้าง, จุดกลางแนวตั้ง] */
const SHADOW: Record<string, [number, number]> = { weed: [13, 51], rock: [13, 51], twig: [18, 52], stump: [23, 53], boulder: [24, 51] }

/** เศษซากในไร่: weed · rock (หินเล็ก) · twig · stump · boulder (หินใหญ่) */
export function drawDebris(kind: string, art: PixelArt): void {
  art.clear()
  if (kind === 'weed') weed(art)
  else if (kind === 'rock') rock(art, 10, 8, false)
  else if (kind === 'boulder') rock(art, 21, 16, true)
  else if (kind === 'stump') stump(art)
  else twig(art)
  outline(art)
  const [rx, cy] = SHADOW[kind]
  for (let y = -5; y <= 5; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / 25 <= 1 && !art.filled(CX + x + 2, cy + y)) art.set(CX + x + 2, cy + y, 0xa5824c)
}
