// โหลดภาพของฟาร์ม 2D: atlas ชิ้นงานฉาก (tools/cut.mjs) · แผ่นตัวละคร/สัตว์/พืช (tools/bake.mjs) · ชิ้นเล็กที่วาดด้วยโค้ด
import { Rectangle, Texture, type TextureSource } from 'pixi.js'

export interface Frame { texture: Texture; ax: number; ay: number }
/** at = เวลาเริ่มของแต่ละเฟรม (วินาที) สำหรับท่าที่จังหวะไม่เท่ากัน */
interface Clip { col: number; frames: number; fps: number; loop: boolean; row?: number; at?: number[] }
export interface Sheet { source: TextureSource; cell: number; rows: number; feet: number; height: number; clips: Record<string, Clip>; cells: Map<number, Texture>; cols: number }

const urls = import.meta.glob<string>('../assets/actors/*.webp', { eager: true, query: '?url', import: 'default' })
const metas = import.meta.glob<{ default: Omit<Sheet, 'source' | 'cells'> }>('../assets/actors/*.json')
const pathOf = (id: string, ext: string) => `../assets/actors/${id}.${ext}`

/** atlas รวม (atlas) และ atlas เฉพาะโซน (atlas-town ฯลฯ) */
interface Atlas { frames: Record<string, { x: number; y: number; w: number; h: number; ax: number; ay: number }> }
const atlasUrls = import.meta.glob<string>('../assets/atlas*.webp', { eager: true, query: '?url', import: 'default' })
const atlasMetas = import.meta.glob<{ default: Atlas }>('../assets/atlas*.json')
const atlases = new Map<string, Promise<void>>()
/** โหลด atlas หนึ่งแผ่น (ครั้งเดียว) */
export function loadAtlas(name: string): Promise<void> {
  let p = atlases.get(name)
  if (!p) atlases.set(name, (p = (async () => {
    const meta = atlasMetas[`../assets/${name}.json`]
    if (!meta) return
    const [t, m] = await Promise.all([image(atlasUrls[`../assets/${name}.webp`]), meta()])
    for (const [id, f] of Object.entries(m.default.frames)) frames.set(id, { texture: new Texture({ source: t.source, frame: new Rectangle(f.x, f.y, f.w, f.h) }), ax: f.ax, ay: f.ay })
  })()))
  return p
}

/** ชิ้นหน้าหนาว (<ชิ้น>@w จาก tools/winter.mjs) แผ่นใหญ่: โหลดตั้งแต่ใบไม้ร่วง ไม่รวมในการโหลดเปิดเกม */
let winterReady = false
export function winterArt(): boolean {
  if (!winterReady) void loadAtlas('atlas-winter').then(() => { winterReady = true })
  return winterReady
}

async function image(url: string): Promise<Texture> {
  const img = new Image()
  img.src = url
  await img.decode()
  const t = Texture.from(img)
  t.source.scaleMode = 'nearest'
  return t
}

export function fromCanvas(canvas: HTMLCanvasElement): Texture {
  const t = Texture.from(canvas, true)
  t.source.scaleMode = 'nearest'
  return t
}

const frames = new Map<string, Frame>()
export const frame = (name: string): Frame => {
  const f = frames.get(name)
  if (!f) throw new RangeError(`ไม่มีชิ้นงาน 2D: ${name}`)
  return f
}
export const hasFrame = (name: string): boolean => frames.has(name)

const sheets = new Map<string, Sheet | null>()
/** แผ่นภาพของตัวละคร: ยังไม่โหลดจะเริ่มโหลดแล้วคืน null (ตัวละครโผล่เมื่อพร้อม) */
export function sheet(id: string): Sheet | null {
  const hit = sheets.get(id)
  if (hit !== undefined) return hit
  sheets.set(id, null)
  void loadSheet(id)
  return null
}
export async function loadSheet(id: string): Promise<void> {
  const url = urls[pathOf(id, 'webp')]
  const meta = metas[pathOf(id, 'json')]
  if (!url || !meta) return
  const [t, m] = await Promise.all([image(url), meta()])
  sheets.set(id, { ...m.default, source: t.source, cells: new Map() })
}
export const hasSheet = (id: string): boolean => pathOf(id, 'webp') in urls

export function cellTexture(s: Sheet, col: number, row: number): Texture {
  // แผ่นที่พับเป็นหลายแถบ: เฟรมที่เกินความกว้างอยู่แถบถัดไป (แถบละ 8 ทิศ)
  row += Math.floor(col / s.cols) * 8
  col %= s.cols
  const key = row * s.cols + col
  let t = s.cells.get(key)
  if (!t) s.cells.set(key, (t = new Texture({ source: s.source, frame: new Rectangle(col * s.cell, row * s.cell, s.cell, s.cell) })))
  return t
}
/** เฟรมของท่า ณ วินาทีที่ t (ท่าไม่วนค้างเฟรมสุดท้าย) */
export function clipTexture(s: Sheet, clip: string, t: number, dir: number): Texture {
  const c = s.clips[clip] ?? s.clips.idle
  const f = c.at ? Math.max(0, c.at.filter((x) => t >= x - 1e-6).length - 1) : Math.max(0, Math.floor(t * c.fps))
  return cellTexture(s, c.col + (c.loop ? f % c.frames : Math.min(c.frames - 1, f)), c.row ?? dir)
}

// ---------- ชิ้นเล็กที่วาดด้วยโค้ด ----------
type Rows = [string[], Record<string, string>]
const INK = '#3a2a26'
function fromRows([rows, colors]: Rows, scale = 1): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(...rows.map((r) => r.length)) * scale
  canvas.height = rows.length * scale
  const g = canvas.getContext('2d')!
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    if (!colors[ch]) return
    g.fillStyle = colors[ch]
    g.fillRect(x * scale, y * scale, scale, scale)
  }))
  return canvas
}
/** เงาพุ่มไม้: กลุ่มใบมนซ้อนกัน มีรูแดดลอด ขอบไม่เรียบ (ตามเงาใต้ต้นคูนในภาพมาตรฐาน) */
/** เงาพุ่มขนาดพอดีต้น (px) — ไม่ขยายจากภาพเล็ก เม็ดพิกเซลจึงเท่าภาพอื่น */
export function treeShadow(width: number): Frame {
  const w = Math.round(width / 16) * 16
  const h = Math.round(w * 0.34)
  const name = `shadow-tree-${w}`
  let f = frames.get(name)
  if (!f) frames.set(name, (f = { texture: fromCanvas(dapple(w, h)), ax: w / 2, ay: h / 2 }))
  return f
}
/** เงาอาคาร: ทรงหลังคาจั่วทอดไปทางขวา (แดดซ้ายบน) ขอบนุ่มเป็นขั้นพิกเซล · จุดอ้างอิง = มุมซ้ายบนของฐานอาคาร w×h */
export function roofShadow(w: number, h: number): Frame {
  const name = `shadow-roof-${w}x${h}`
  let f = frames.get(name)
  if (f) return f
  const pad = 8
  const reach = Math.round(Math.min(46, h * 0.42)) // ปลายจั่วทอดไกลสุด
  // ชายคาหลัง → ปลายจั่ว → ชายคาหน้า → ใต้หน้าบ้าน
  const shape = [[w - 30, 8], [w + reach * 0.45, h * 0.2], [w + reach, h * 0.55], [w + reach * 0.55, h + 6], [24, h + 10], [6, h - 6]]
  const canvas = document.createElement('canvas')
  canvas.width = w + reach + pad * 2
  canvas.height = h + 10 + pad * 2
  const g = canvas.getContext('2d')!
  // ระยะจากขอบ (บวก = ข้างใน): รูปนูนเรียงตามเข็ม ใช้ระยะถึงเส้นที่ใกล้สุด
  const inset = (x: number, y: number): number => Math.min(...shape.map(([ax, ay], i) => {
    const [bx, by] = shape[(i + 1) % shape.length]
    return ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / Math.hypot(bx - ax, by - ay)
  }))
  for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
    const d = inset(x - pad + 0.5, y - pad + 0.5) + Math.sin(x * 0.7) * 0.6 + Math.sin(y * 0.9) * 0.6
    const a = d > 7 ? 1 : d > 4 ? 0.75 : d > 1 ? 0.5 : d > -2 ? 0.25 : 0
    if (!a) continue
    g.fillStyle = `rgba(255,255,255,${a})`
    g.fillRect(x, y, 1, 1)
  }
  frames.set(name, (f = { texture: fromCanvas(canvas), ax: pad, ay: pad }))
  return f
}
function dapple(w: number, h: number): HTMLCanvasElement {
  const many = Math.max(1, (w * h) / (128 * 48))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const g = canvas.getContext('2d')!
  const r = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v) }
  const leaf = (x: number, y: number, rx: number, ry: number, erase: boolean) => {
    for (let j = -ry; j <= ry; j++) {
      const half = Math.round(rx * Math.sqrt(1 - (j / (ry + 0.5)) ** 2))
      if (erase) g.clearRect(Math.round(x) - half, Math.round(y) + j, half * 2 + 1, 1)
      else g.fillRect(Math.round(x) - half, Math.round(y) + j, half * 2 + 1, 1)
    }
  }
  g.fillStyle = '#fff'
  for (let i = 0; i < 74 * many; i++) {
    const a = r(i, 1) * Math.PI * 2
    const d = Math.sqrt(r(i, 2))
    leaf(w / 2 + Math.cos(a) * d * (w / 2 - 9), h / 2 + Math.sin(a) * d * (h / 2 - 4), 4 + Math.round(r(i, 3) * 5), 2 + Math.round(r(i, 4) * 1.5), false)
  }
  for (let i = 0; i < 30 * many; i++) {
    const a = r(i, 5) * Math.PI * 2
    const d = Math.sqrt(r(i, 6)) * 0.9
    leaf(w / 2 + Math.cos(a) * d * (w / 2 - 8), h / 2 + Math.sin(a) * d * (h / 2 - 4), 1 + Math.round(r(i, 7) * 2), 1, true)
  }
  return canvas
}
type Draw = (rect: (x: number, y: number, w: number, h: number, color: string) => void) => void
function draw(w: number, h: number, fn: Draw): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const g = canvas.getContext('2d')!
  fn((x, y, rw, rh, color) => {
    g.fillStyle = color
    g.fillRect(x, y, rw, rh)
  })
  return canvas
}
/** เสารั้วไม้หัวตัดสีอ่อนแบบภาพอ้างอิง สูง 31 px (0.55 เท่าของผู้เล่น) */
function post(rect: Parameters<Draw>[0], x: number, y: number, h = 31): void {
  rect(x, y, 9, h, INK)
  rect(x + 1, y + 7, 7, h - 8, '#8a4f2a')
  rect(x + 2, y + 7, 2, h - 8, '#c98247')
  rect(x + 6, y + 7, 2, h - 8, '#633d2b')
  rect(x + 1, y + 1, 7, 6, '#f1c98a')
  rect(x + 1, y + 1, 7, 3, '#fff0c4')
  rect(x + 1, y + 6, 7, 1, '#b98a55')
}
const rail = (rect: Parameters<Draw>[0], x: number, y: number, w: number) => {
  rect(x, y, w, 6, INK)
  rect(x, y + 1, w, 2, '#e09a55')
  rect(x, y + 3, w, 2, '#a86437')
}

/** ชิ้นที่วาดด้วยโค้ดเป็นของสำรอง: ถ้า atlas มีชื่อเดียวกันแล้วใช้ของ atlas */
const add = (name: string, canvas: HTMLCanvasElement, ax: number, ay: number) => void (frames.has(name) || frames.set(name, { texture: fromCanvas(canvas), ax, ay }))

function drawSmall(): void {
  add('fence-post', draw(9, 31, (r) => post(r, 0, 0)), 4, 29)
  add('fence-rail', draw(32, 20, (r) => { rail(r, 0, 0, 32); rail(r, 0, 11, 32) }), 0, 21)
  add('fence-side', draw(9, 44, (r) => { r(2, 0, 5, 44, '#4a2612'); r(3, 0, 1, 44, '#e2a85c'); r(4, 0, 1, 44, '#bd7a38'); r(5, 0, 1, 44, '#8a4f24') }), 4, 34)
  add('chest', draw(30, 24, (r) => {
    r(0, 0, 30, 24, INK); r(1, 1, 28, 9, '#c98247'); r(1, 1, 28, 2, '#eab06c'); r(1, 11, 28, 12, '#a86437'); r(1, 20, 28, 3, '#7c4a2b')
    for (const x of [4, 23]) { r(x, 1, 3, 22, '#6f7682'); r(x, 1, 1, 22, '#aab3bd') }
    r(13, 8, 4, 6, INK); r(14, 9, 2, 4, '#ffd94a')
  }), 15, 22)
  add('tap', draw(24, 34, (r) => {
    r(4, 3, 7, 31, INK); r(5, 4, 5, 29, '#8f9aa5'); r(5, 4, 2, 29, '#c3ccd4'); r(10, 8, 8, 5, INK); r(10, 9, 7, 3, '#aab3bd'); r(14, 12, 4, 5, INK); r(15, 12, 2, 4, '#8f9aa5')
    r(8, 1, 8, 4, INK); r(9, 2, 6, 2, '#d8503c')
    r(11, 21, 13, 13, INK); r(12, 22, 11, 11, '#4f8fd0'); r(12, 22, 11, 3, '#8fd6ee'); r(12, 30, 11, 3, '#3a6ba3')
  }), 9, 32)
  for (const [name, across] of [['plank-h', true], ['plank-v', false]] as const)
    add(name, draw(across ? 76 : 64, across ? 64 : 76, (r) => {
      const [w, h] = across ? [76, 64] : [64, 76]
      r(0, 0, w, h, INK)
      const n = across ? w / 9 : h / 9
      for (let i = 0; i < n; i++) {
        const c = i % 3 === 1 ? '#c07a42' : '#cf8a4e'
        if (across) { r(1 + i * 9, 2, 8, h - 5, c); r(1 + i * 9, 2, 2, h - 5, '#e6a766') } else { r(2, 1 + i * 9, w - 4, 8, c); r(2, 1 + i * 9, w - 4, 2, '#e6a766') }
      }
      if (across) { r(0, 0, w, 3, '#7c4a2b'); r(0, h - 5, w, 4, '#7c4a2b') } else { r(0, 0, 3, h, '#7c4a2b'); r(w - 3, 0, 3, h, '#7c4a2b') }
    }), across ? 38 : 32, across ? 32 : 38)
  const bf: Record<string, string> = { a: '#ffd94a', b: '#ff9f43', k: INK, w: '#fff6e0', p: '#f6a5c0', l: '#8fd6ee', c: '#4f8fd0' }
  for (const [n, hi, lo] of [['y', 'a', 'b'], ['p', 'w', 'p'], ['b', 'l', 'c']]) {
    const paint = (rows: string[]) => fromRows([rows.map((r) => r.replace(/1/g, hi).replace(/2/g, lo)), bf])
    add(`fly-${n}0`, paint(['11...11', '1212121', '.12k21.', '..1k1..', '.2.k.2.']), 3, 2)
    add(`fly-${n}1`, paint(['..1.1..', '..1k1..', '..2k2..', '...k...', '...k...']), 3, 2)
  }
  const bird: Record<string, string> = { b: '#7a5236', l: '#a87a52', w: '#f3dfc0', k: INK, o: '#f0a33c' }
  add('bird-0', fromRows([['....kkk.', '...kbbbk', 'kk.kbkboo', 'kbkblwwk', '.kbbllwk', '..kkwwk.', '...o.o..'], bird]), 4, 7)
  add('bird-1', fromRows([['........', 'kk......', 'kbkkkkk.', '.kbblwbk', '..kllwkbo', '...kkkkk', '...o.o.o'], bird]), 4, 7)
  add('bird-2', fromRows([['kk....kk', 'kbkkkkbk', '.kbbbbkboo', '..kwwwk.', '...kkk..'], bird]), 4, 3)
  add('bird-3', fromRows([['........', '..kkkk..', '.kbbbbkboo', 'kbkwwkbk', 'kk.kk.kk'], bird]), 4, 3)
  const heart: Record<string, string> = { r: '#f0526e', l: '#ffb3c1', k: '#8a1f3a' }
  add('b-heart', fromRows([['.kk.kk.', 'klrkrrk', 'krrrrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...'], heart], 2), 7, 14)
  const ink: Record<string, string> = { k: INK, b: '#4f8fd0', l: '#bfeaf6', r: '#e23b2f', y: '#f2a52c' }
  add('b-note', fromRows([['..kkkk', '..kyyk', '..k..k', '..k..k', 'kkk.kk', 'kyk.kyk', '.k...k'], ink], 2), 6, 14)
  add('b-dots', fromRows([['kk.kk.kk', 'kk.kk.kk'], ink], 2), 8, 8)
  add('b-sweat', fromRows([['..k..', '.klk.', '.kbk.', 'klbbk', 'kbbbk', '.kkk.'], ink], 2), 5, 13)
  add('b-anger', fromRows([['r.r.r', '.r.r.', 'r...r', '.r.r.', 'r.r.r'], ink], 2), 5, 12)
  add('b-surprise', fromRows([['.rr.', '.rr.', '.rr.', '.rr.', '....', '.rr.'], ink], 2), 4, 13)
  add('puff', ellipse(12, 10), 6, 5)
  const plant: Record<string, string> = { d: '#578b39', g: '#8fc043', l: '#c4e65a', w: '#fff6e0', p: '#f6a5c0', y: '#ffd94a', o: '#ff9f6e', k: '#e08a2a', i: '#3f6e2e' }
  add('tuft', fromRows([['...l....', '.l.g..l.', '.g.g.lg.', '.gdg.gd.', '..dgdgd.', '..ddddi.'], plant]), 4, 6)
  add('reed', fromRows([['..l....', '..g..l.', 'l.g..g.', 'g.g.lg.', 'gdg.gd.', '.dg.gd.', '.dgdgd.', '.dddgi.', '..idd..'], plant]), 3, 9)
  for (const [n, c] of [['w', 'w'], ['p', 'p'], ['y', 'y'], ['o', 'o']]) add(`flower-${n}`, fromRows([['..1....', '.1k1.1.', '..1.1k1', '..d..1.', '.gd.gd.', '..dgd..', '..idi..'].map((r) => r.replace(/1/g, c)), plant]), 3, 7)
  add('petal', fromRows([['yy', '.y'], { y: '#ffd94a' }]), 1, 1)
  add('arrow', fromRows([['kkkkkkkkk', 'kwwwwwwwk', '.kyyyyyk.', '..kyyyk..', '...kyk...', '....k....'], { k: INK, w: '#fff6dc', y: '#ffd35a' }]), 4, 6)
  // กรอบช่องเป้า: มุมสี่ด้าน
  add('target', draw(34, 34, (r) => {
    for (const [x, y, dx, dy] of [[0, 0, 1, 1], [33, 0, -1, 1], [0, 33, 1, -1], [33, 33, -1, -1]]) {
      for (let i = 0; i < 9; i++) { r(x + dx * i, y, 1, 1, INK); r(x, y + dy * i, 1, 1, INK); r(x + dx * i, y + dy, 1, 1, '#fff6dc'); r(x + dx, y + dy * i, 1, 1, '#fff6dc') }
      for (let i = 2; i < 8; i++) { r(x + dx * i, y + dy * 2, 1, 1, '#ffd35a'); r(x + dx * 2, y + dy * i, 1, 1, '#ffd35a') }
    }
  }), 17, 17)
  // ชั้นวางของในร้าน: ถาดไม้ 2 ช่อง × n แถว ช่องละ 1 ใบป้าย (วาดเอง)
  for (const rows of [3, 5]) {
    const w = 56, h = rows * 24 + 12
    add(`shop-shelf-${rows}`, draw(w, h, (r) => {
      r(0, 0, w, h, INK); r(1, 1, w - 2, h - 2, '#8a5327'); r(2, 2, w - 4, h - 12, '#c98b4a'); r(1, h - 9, w - 2, 8, '#6e3f1c'); r(2, h - 8, w - 4, 2, '#a8682f')
      for (let j = 0; j < rows; j++) for (let i = 0; i < 2; i++) {
        const x = 3 + i * 25, y = 3 + j * 24
        r(x, y, 25, 22, '#8a5327'); r(x + 1, y + 1, 23, 20, '#f6e6bf'); r(x + 1, y + 1, 23, 2, '#fff6dc'); r(x + 1, y + 19, 23, 2, '#dcc08a')
      }
    }), w / 2, h)
  }
  // เมล็ดเพิ่งหว่าน: หลุมเล็ก 5 หลุม เมล็ดสีครีมโผล่ (วาดเอง) 3 แบบไม่ให้ซ้ำกันเป็นแถว
  const HOLES: [number, number][][] = [
    [[8, 8], [22, 7], [15, 15], [7, 22], [23, 23]], [[10, 7], [23, 10], [14, 16], [8, 23], [22, 22]], [[7, 9], [21, 8], [16, 14], [9, 21], [24, 21]],
  ]
  HOLES.forEach((holes, i) => add(`seeds@${i}`, draw(32, 32, (r) => {
    for (const [x, y] of holes) {
      r(x - 3, y - 1, 7, 4, '#4a2a14'); r(x - 2, y - 2, 5, 6, '#4a2a14')
      r(x - 3, y + 2, 7, 1, '#a9713f')
      r(x - 1, y - 1, 3, 3, '#e8cf94'); r(x - 1, y - 1, 2, 1, '#fff3cd'); r(x + 1, y + 1, 1, 1, '#b48a4c')
    }
  }), 0, 0))
  // กล่องทึบ 1 px และเงารี
  add('dot', draw(1, 1, (r) => r(0, 0, 1, 1, '#ffffff')), 0, 0)
  for (const [n, w, h] of [['s', 20, 7], ['m', 34, 11], ['l', 64, 20]] as const) add(`shadow-${n}`, ellipse(w, h), w / 2, h / 2)
  add('glow', glow(96), 48, 48)
  add('lattice', lattice(), 34, 0)
}
function ellipse(w: number, h: number): HTMLCanvasElement {
  return draw(w, h, (r) => {
    for (let y = 0; y < h; y++) {
      const half = Math.sqrt(Math.max(0, 1 - ((y + 0.5 - h / 2) / (h / 2)) ** 2)) * (w / 2)
      r(Math.round(w / 2 - half), y, Math.round(half * 2), 1, '#ffffff')
    }
  })
}
/** แสงโคม: วงซ้อนเป็นขั้น ๆ (ไม่ใช่ไล่สีเรียบ) */
/** แสงหน้าต่างบนพื้น: บานกระจก 4×2 ช่องเอียงตามแสง จางลงเมื่อไกลอาคาร */
function lattice(): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = 68
  c.height = 34
  const g = c.getContext('2d')!
  for (let r = 0; r < 2; r++) for (let q = 0; q < 4; q++) for (let y = 0; y < 13; y++) {
    g.fillStyle = `rgba(255,${168 - r * 14},62,${(r ? 0.5 : 0.85) - y * 0.014})`
    g.fillRect(q * 14 + 9 - Math.round((r * 15 + y) * 0.28), r * 15 + y, 12, 1)
  }
  return c
}
function glow(size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')!
  const img = g.createImageData(size, size)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2)
      const k = Math.max(0, Math.floor((1 - d + (((x + y) & 1) - 0.5) * 0.05) * 7) / 7)
      const i = (y * size + x) * 4
      img.data[i] = 255; img.data[i + 1] = 255; img.data[i + 2] = 255; img.data[i + 3] = k * k * 255
    }
  g.putImageData(img, 0, 0)
  return canvas
}

let ready: Promise<void> | null = null
/** โหลดของที่ต้องมีก่อนเฟรมแรก: ฉาก พืช ผู้เล่น และสัตว์ประจำฟาร์ม */
export function loadArt(): Promise<void> {
  return (ready ??= (async () => {
    await Promise.all(Object.keys(atlasMetas).filter((k) => !k.includes('winter')).map((k) => loadAtlas(k.slice(k.lastIndexOf('/') + 1, -5))))
    drawSmall()
    await Promise.all(['player', 'dog', 'hen', 'chick', 'cow'].map(loadSheet))
  })())
}

const icons = new Map<string, Texture | null>()
/** ภาพของชิ้นเล็ก (ของบนพื้น/ชูเหนือหัว) จากภาพไอคอน: ย่อเป็นพิกเซล size px พร้อมเส้นขอบ */
export function itemTexture(key: string, url: () => string, size = 22): Texture | null {
  const id = `${key}@${size}`
  const hit = icons.get(id)
  if (hit !== undefined) return hit
  icons.set(id, null)
  const img = new Image()
  img.onload = () => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size + 2
    const g = canvas.getContext('2d', { willReadFrequently: true })!
    g.imageSmoothingQuality = 'high'
    g.drawImage(img, 1, 1, size, size)
    const d = g.getImageData(0, 0, size + 2, size + 2)
    const W = size + 2
    const solid = Array.from({ length: W * W }, (_, i) => d.data[i * 4 + 3] > 110)
    for (let i = 0; i < W * W; i++) {
      const x = i % W
      if (solid[i]) d.data[i * 4 + 3] = 255
      else if ((x > 0 && solid[i - 1]) || (x < W - 1 && solid[i + 1]) || solid[i - W] || solid[i + W]) d.data.set([58, 42, 38, 255], i * 4)
      else d.data[i * 4 + 3] = 0
    }
    g.putImageData(d, 0, 0)
    icons.set(id, fromCanvas(canvas))
  }
  img.src = url()
  return null
}
