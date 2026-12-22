// แผนที่ย่อมุมขวาบน: โซนที่ยืนอยู่ทั้งโซน จุดผู้เล่น (ชี้ทางที่หัน) ชาวบ้าน และทางออก (เจ้าของสั่ง 22 ธ.ค. 2026 13:49) · แตะ = เปิดแผนที่ใหญ่
import { Land, type Scene } from '../farm2d/scene'
import { el, isKeyClick } from './icons'

export interface MapExit { edge: 'north' | 'south' | 'east' | 'west'; at: [number, number] }
export interface Minimap {
  /** scene = null: ในอาคาร ซ่อนแผนที่ */
  setZone(scene: Scene | null, exits: MapExit[], season: number, label: string): void
  update(x: number, z: number, heading: number, people: { x: number; z: number }[]): void
  setEnabled(on: boolean): void
  /** ดาวทอง: จุดจัดงานในโซนนี้ หรือทางออกที่ไปงาน (null = ไม่มีงาน) */
  setGoal(at: readonly [number, number] | null): void
}

/** พิกเซลต่อช่อง และด้านยาวสุดบนจอ (px) */
export const MINIMAP = { px: 2, side: 144 } as const
const GRASS = ['#86bf4b', '#76b340', '#c9a83f', '#e9f1f7'] as const
const WOODS = ['#4f8a35', '#457d2f', '#a9652a', '#aab9c6'] as const
const GROUND: Record<Exclude<Land, Land.grass>, string> = { [Land.sand]: '#efd896', [Land.mud]: '#80675a', [Land.soil]: '#a06a3c', [Land.path]: '#e0b56c', [Land.paving]: '#b29a86', [Land.water]: '#38a9bd' }

/** โลก → พิกเซลบนแผนที่ย่อ (อยู่ในกรอบเสมอ) */
export function toMap(b: Scene['bounds'], x: number, z: number, pad = 0): [number, number] {
  const w = (b.x1 - b.x0) * MINIMAP.px, h = (b.z1 - b.z0) * MINIMAP.px
  const fit = (v: number, max: number) => Math.min(max - pad, Math.max(pad, v))
  return [fit((x - b.x0) * MINIMAP.px, w), fit((z - b.z0) * MINIMAP.px, h)]
}

export function mapColor(s: Scene, x: number, z: number, season: number): string {
  const land = s.land(x, z)
  if (land !== Land.grass) return GROUND[land]
  return s.woods(x, z) > 0.4 ? WOODS[season] : GRASS[season]
}

/** ภาพสำรองระหว่างโหลดภาพจริง: สีพื้นอย่างเดียว */
function paintPlain(s: Scene, season: number): HTMLCanvasElement {
  const P = MINIMAP.px
  const c = document.createElement('canvas')
  c.width = Math.round((s.bounds.x1 - s.bounds.x0) * P)
  c.height = Math.round((s.bounds.z1 - s.bounds.z0) * P)
  const g = c.getContext('2d')!
  for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) { g.fillStyle = mapColor(s, s.bounds.x0 + (x + 1) / P, s.bounds.z0 + (y + 1) / P, season); g.fillRect(x, y, 2, 2) }
  return c
}
/** ฉากจริงของเกมย่อส่วน (tools/minimap.mjs): <โซน>-<ฤดู>.webp โหลดเมื่อเข้าโซน */
const ART = import.meta.glob<string>('./minimap-art/*.webp', { query: '?url', import: 'default' })
export const hasMapArt = (zone: string, season: number): boolean => `./minimap-art/${zone}-${SEASON_KEY[season]}.webp` in ART
/** ที่อยู่ภาพฉากย่อของโซนตามฤดู (หน้าแผนที่ใช้ร่วมกัน) */
export const mapArt = (zone: string, season: number): Promise<string> | undefined => ART[`./minimap-art/${zone}-${SEASON_KEY[season]}.webp`]?.()
const SEASON_KEY = ['spring', 'summer', 'autumn', 'winter'] as const

/** สามเหลี่ยมชี้ทาง (0 = ขึ้นบน ตามเข็มนาฬิกา) */
function arrow(g: CanvasRenderingContext2D, x: number, y: number, turn: number, r: number, color: string): void {
  g.save()
  g.translate(Math.round(x), Math.round(y)); g.rotate(turn)
  g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.85, r * 0.8); g.lineTo(-r * 0.85, r * 0.8); g.closePath()
  g.fillStyle = color; g.fill()
  g.restore()
}

const dot = (g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = color; g.fill() }

function star(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  g.beginPath()
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) }
  g.closePath(); g.lineWidth = 2; g.strokeStyle = '#5b2a05'; g.stroke(); g.fillStyle = '#ffe14d'; g.fill()
}

export function createMinimap(root: HTMLElement, onTap: () => void): Minimap {
  const canvas = el('canvas')
  const box = el('button', { type: 'button', className: 'hud-minimap', testid: 'minimap', hidden: true }, [canvas])
  box.dataset.hudArea = '1'
  box.addEventListener('pointerdown', (e) => e.preventDefault())
  // นิ้วอาจถูกกันไม่ให้เกิด click (ฉากกันการเลื่อนจอ) จึงฟังตอนยกนิ้ว ส่วน click ใช้กับคีย์บอร์ด
  box.addEventListener('pointerup', onTap)
  box.addEventListener('click', (e) => isKeyClick(e) && onTap())
  root.append(box)
  const g = canvas.getContext('2d')!
  let scene: Scene | null = null
  let base: CanvasImageSource | null = null
  let gates: MapExit[] = []
  let goal: readonly [number, number] | null = null
  let enabled = true
  let key = ''
  let last = -1e9
  /** ขนาดบนจอ (px ของ CSS) และความคม */
  let w = 0, h = 0
  const sharp = Math.min(3, Math.max(2, Math.ceil(window.devicePixelRatio || 1)))
  const show = () => { box.hidden = !enabled || !scene }
  return {
    setZone(s, exits, season, label) {
      scene = s
      gates = exits
      show()
      if (!s) return
      box.setAttribute('aria-label', `แผนที่ย่อ ${label} แตะเพื่อเปิดแผนที่ใหญ่`)
      const now = `${s.id}-${SEASON_KEY[season]}`
      if (key === now) return
      key = now
      base = paintPlain(s, season)
      const bw = s.bounds.x1 - s.bounds.x0, bh = s.bounds.z1 - s.bounds.z0
      const k = MINIMAP.side / Math.max(bw, bh)
      w = Math.round(bw * k)
      h = Math.round(bh * k)
      canvas.width = w * sharp
      canvas.height = h * sharp
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      last = -1e9
      void ART[`./minimap-art/${now}.webp`]?.().then(async (url) => {
        const img = new Image()
        img.src = url
        await img.decode()
        if (key === now) base = img
      }).catch(() => {}) // โหลดไม่ได้: ใช้ภาพสีพื้นต่อ
    },
    update(x, z, heading, people) {
      const now = performance.now()
      if (!scene || !base || box.hidden || now - last < 66) return
      last = now
      const b = scene.bounds
      const at = (px: number, pz: number, pad: number): [number, number] => [
        Math.min(w - pad, Math.max(pad, ((px - b.x0) / (b.x1 - b.x0)) * w)),
        Math.min(h - pad, Math.max(pad, ((pz - b.z0) / (b.z1 - b.z0)) * h)),
      ]
      g.setTransform(sharp, 0, 0, sharp, 0, 0)
      g.imageSmoothingQuality = 'high'
      g.drawImage(base, 0, 0, w, h)
      for (const p of people) { const [px, py] = at(p.x, p.z, 3); dot(g, px, py, 2.6, '#3a1f12'); dot(g, px, py, 1.7, '#fff') }
      // ทางไปแมพอื่น: จุดแดงกะพริบ มีหัวลูกศรชี้ออก
      const beat = (now / 1100) % 1
      for (const e of gates) {
        const [px, py] = at(...e.at, 8)
        const turn = { north: 0, east: 1, south: 2, west: 3 }[e.edge] * (Math.PI / 2)
        g.globalAlpha = 0.55 * (1 - beat); dot(g, px, py, 5 + beat * 7, '#ff2d20'); g.globalAlpha = 1
        dot(g, px, py, 6, '#fff'); dot(g, px, py, 4.8, '#e8261a')
        arrow(g, px, py, turn, 2.6, '#fff')
      }
      if (goal) { const [px, py] = at(...goal, 9); star(g, px, py - 1, 8 + Math.sin(now / 180)) }
      // ตัวเรา: หน้าใส่หมวกฟางในวงเหลือง มีปลายชี้ทางที่หัน
      const [px, py] = at(x, z, 8)
      g.save(); g.translate(px, py); g.rotate(Math.PI - heading)
      g.beginPath(); g.moveTo(0, -11.5); g.lineTo(4.6, -5.5); g.lineTo(-4.6, -5.5); g.closePath(); g.fillStyle = '#ffd84a'; g.fill(); g.lineWidth = 1; g.strokeStyle = '#3a1f12'; g.stroke()
      g.restore()
      dot(g, px, py, 7.6, '#3a1f12'); dot(g, px, py, 6.6, '#ffd84a'); dot(g, px, py + 1.2, 4, '#f2c08d')
      g.fillStyle = '#c8812a'; g.beginPath(); g.ellipse(px, py - 1, 5.8, 1.9, 0, 0, 7); g.fill()
      g.fillStyle = '#e9a93c'; g.beginPath(); g.ellipse(px, py - 2.4, 3.2, 2.4, 0, 0, 7); g.fill()
      g.fillStyle = '#3a1f12'; g.fillRect(px - 1.9, py + 1.6, 1.1, 1.5); g.fillRect(px + 0.8, py + 1.6, 1.1, 1.5)
    },
    setEnabled(on) { enabled = on; show() },
    setGoal(at) { goal = at },
  }
}
