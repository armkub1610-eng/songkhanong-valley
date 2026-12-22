// แผนที่ย่อมุมขวาบน: โซนที่ยืนอยู่ทั้งโซน จุดผู้เล่น (ชี้ทางที่หัน) ชาวบ้าน และทางออก (เจ้าของสั่ง 22 ธ.ค. 2026 13:49) · แตะ = เปิดแผนที่ใหญ่
import { Land, type Scene } from '../farm2d/scene'
import { el, isKeyClick } from './icons'

export interface MapExit { edge: 'north' | 'south' | 'east' | 'west'; at: [number, number] }
export interface Minimap {
  /** scene = null: ในอาคาร ซ่อนแผนที่ */
  setZone(scene: Scene | null, exits: MapExit[], season: number, label: string): void
  update(x: number, z: number, heading: number, people: { x: number; z: number }[]): void
  setEnabled(on: boolean): void
}

/** พิกเซลต่อช่อง และด้านยาวสุดบนจอ (px) */
export const MINIMAP = { px: 2, side: 128 } as const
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

function paintBase(s: Scene, exits: MapExit[], season: number): HTMLCanvasElement {
  const P = MINIMAP.px
  const c = document.createElement('canvas')
  c.width = Math.round((s.bounds.x1 - s.bounds.x0) * P)
  c.height = Math.round((s.bounds.z1 - s.bounds.z0) * P)
  const g = c.getContext('2d')!
  const rect = (x: number, y: number, w: number, h: number, color: string) => { g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) }
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) rect(x, y, 1, 1, mapColor(s, s.bounds.x0 + (x + 0.5) / P, s.bounds.z0 + (y + 0.5) / P, season))
  if (s.field) { const [x, y] = toMap(s.bounds, s.field.x0, s.field.z0); rect(x, y, (s.field.x1 - s.field.x0) * P, (s.field.z1 - s.field.z0) * P, '#a06a3c') }
  for (const b of s.bridges) { const [x, y] = toMap(s.bounds, ...b.at); rect(x - 5, y - 6, 10, 6, '#8a5327'); rect(x - 4, y - 5, 8, 4, '#d9994f') }
  // อาคาร: หลังคาแดงขอบเข้ม
  for (const p of s.props) {
    if (!p.solid || p.sprite === 'waterfall') continue
    const w = (p.solid.x1 - p.solid.x0) * P, h = (p.solid.z1 - p.solid.z0) * P
    if (w < 7 || h < 4) continue
    const [x, y] = toMap(s.bounds, p.solid.x0, p.solid.z0)
    rect(x, y, w, h, '#5b2a1a'); rect(x + 1, y + 1, w - 2, h - 2, season === 3 ? '#f4f8fb' : '#c8503a')
  }
  for (const e of exits) {
    const [x, y] = toMap(s.bounds, ...e.at, 5)
    const turn = { north: 0, east: 1, south: 2, west: 3 }[e.edge] * (Math.PI / 2)
    arrow(g, x, y, turn, 5, '#ffd84a')
  }
  return c
}

/** สามเหลี่ยมชี้ทาง (0 = ขึ้นบน ตามเข็มนาฬิกา) */
function arrow(g: CanvasRenderingContext2D, x: number, y: number, turn: number, r: number, color: string): void {
  g.save()
  g.translate(Math.round(x), Math.round(y)); g.rotate(turn)
  g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.85, r * 0.8); g.lineTo(-r * 0.85, r * 0.8); g.closePath()
  g.lineWidth = 2.5; g.strokeStyle = '#3a1f12'; g.stroke(); g.fillStyle = color; g.fill()
  g.restore()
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
  let base: HTMLCanvasElement | null = null
  let enabled = true
  let key = ''
  let last = -1e9
  const show = () => { box.hidden = !enabled || !scene }
  return {
    setZone(s, exits, season, label) {
      scene = s
      show()
      if (!s) return
      box.setAttribute('aria-label', `แผนที่ย่อ ${label} แตะเพื่อเปิดแผนที่ใหญ่`)
      if (key === `${s.id}:${season}`) return
      key = `${s.id}:${season}`
      base = paintBase(s, exits, season)
      canvas.width = base.width
      canvas.height = base.height
      const k = MINIMAP.side / Math.max(base.width, base.height)
      canvas.style.width = `${Math.round(base.width * k)}px`
      canvas.style.height = `${Math.round(base.height * k)}px`
      last = -1e9
    },
    update(x, z, heading, people) {
      const now = performance.now()
      if (!scene || !base || box.hidden || now - last < 100) return
      last = now
      g.drawImage(base, 0, 0)
      for (const p of people) {
        const [px, py] = toMap(scene.bounds, p.x, p.z, 3)
        g.fillStyle = '#3a1f12'; g.fillRect(Math.round(px) - 2, Math.round(py) - 2, 5, 5)
        g.fillStyle = '#fff'; g.fillRect(Math.round(px) - 1, Math.round(py) - 1, 3, 3)
      }
      const [px, py] = toMap(scene.bounds, x, z, 7)
      g.beginPath(); g.arc(px, py, 9 + Math.sin(now / 260) * 1.5, 0, 7); g.lineWidth = 1.5; g.strokeStyle = '#fff'; g.stroke()
      arrow(g, px, py, Math.PI - heading, 7, '#ff3b30')
    },
    setEnabled(on) { enabled = on; show() },
  }
}
