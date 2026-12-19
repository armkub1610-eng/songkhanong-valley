// HUD จัดแบบเกมต้นฉบับ: สถานะซ้ายบน · เมนูขวาบน · เครื่องมือล่างกลาง · ซูมขวาล่าง
// แผงทดสอบ (เวลา คุณภาพภาพ ตัวเลขเฟรม) อยู่ในแผ่นเมนู และส่วนดีบักแสดงเฉพาะโหมด debug
import { QUALITY_ORDER, VISUAL, type Quality } from '../data/visual'
import { formatClock } from '../sim/daylight'
import { icon, type IconName } from './icons'

export const TOOLS = [
  { id: 'hoe', name: 'จอบ', key: '1' },
  { id: 'seed', name: 'เมล็ด', key: '2' },
  { id: 'can', name: 'บัวรดน้ำ', key: '3' },
  { id: 'sickle', name: 'เคียว', key: '4' },
] as const
export type ToolId = (typeof TOOLS)[number]['id']

export interface HudCallbacks {
  onHour(hour: number): void
  onQuality(q: Quality): void
  onResetCamera(): void
  onZoom(factor: number): void
  /** กดปุ่มทำงานตามบริบท (ปุ่มเหนือแถบเครื่องมือ หรือปุ่ม E) */
  onAct(): void
  onTool(tool: ToolId): void
}

export interface HudStatus {
  zone: string
  cash: number
  date: string
  hour: number
  highTide: boolean
  salinity: number
  energy: number
  maxEnergy: number
  hint: string
}

export interface Hud {
  setStatus(s: HudStatus): void
  setHour(hour: number): void
  setQuality(q: Quality): void
  setTool(tool: ToolId): void
  /** ข้อความปุ่มทำงานตามบริบท ('' = ซ่อนปุ่ม) */
  setAction(text: string): void
  setZoom(percent: number): void
  setStats(text: string): void
  toast(text: string): void
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> & { testid?: string } = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const { testid, ...rest } = props
  const node = Object.assign(document.createElement(tag), rest)
  if (testid) node.dataset.testid = testid
  node.append(...children)
  return node
}

function button(label: string, testid: string, onClick: () => void, iconName?: IconName, iconOnly = false) {
  const b = el('button', { type: 'button', testid })
  if (iconName) b.append(icon(iconName))
  if (iconOnly) b.setAttribute('aria-label', label)
  else b.append(el('span', { textContent: label }))
  b.addEventListener('click', onClick)
  return b
}

export function createHud(root: HTMLElement, cb: HudCallbacks, debug: boolean): Hud {
  // ---- สถานะ (ซ้ายบน) ----
  const zone = el('b', { testid: 'zone' })
  const cash = el('span', { testid: 'cash' })
  const date = el('span', { testid: 'date' })
  const clock = el('span', { className: 'hud-clock', testid: 'clock' })
  const tide = el('span', { testid: 'tide' })
  const energyBar = el('progress', { max: 100, value: 100, testid: 'energy' })
  energyBar.setAttribute('aria-label', 'พลัง')
  const energyText = el('span')
  const hint = el('small', { testid: 'hint' })
  const status = el('section', { className: 'hud-card hud-status', testid: 'status' }, [
    el('div', { className: 'hud-line' }, [zone, cash]),
    el('div', { className: 'hud-line' }, [date, clock, tide]),
    el('div', { className: 'hud-line hud-energy' }, [icon('bolt'), energyBar, energyText]),
    hint,
  ])
  status.setAttribute('aria-label', 'สถานะ')

  // ---- เมนู (ขวาบน) ----
  const sheet = el('div', { className: 'hud-card hud-sheet', testid: 'sheet', hidden: true })
  const toggleSheet = () => {
    sheet.hidden = !sheet.hidden
    menuButton.setAttribute('aria-expanded', String(!sheet.hidden))
  }
  const notYet = (name: string) => () => hud.toast(`${name}จะเปิดใช้เมื่อระบบนั้นพร้อม`)
  const menuButton = button('เมนู', 'menu', toggleSheet, 'menu')
  menuButton.setAttribute('aria-expanded', 'false')
  const menu = el('nav', { className: 'hud-card hud-menu' }, [
    button('แผนที่', 'map', notYet('แผนที่'), 'map'),
    button('กระเป๋า', 'bag', notYet('กระเป๋า'), 'bag'),
    menuButton,
  ])
  menu.setAttribute('aria-label', 'เมนู')

  const quality = el('select', { id: 'hud-quality', testid: 'quality' })
  for (const q of QUALITY_ORDER) quality.append(el('option', { value: q, textContent: VISUAL.quality[q].label }))
  quality.addEventListener('change', () => cb.onQuality(quality.value as Quality))
  const slider = el('input', { type: 'range', min: '0', max: '24', step: '0.25', id: 'hud-time', testid: 'time' })
  slider.addEventListener('input', () => cb.onHour(Number(slider.value)))
  const stats = el('div', { className: 'hud-stats', testid: 'stats' })
  sheet.append(
    el('h2', { textContent: 'ตั้งค่า' }),
    el('label', { htmlFor: 'hud-quality', textContent: 'คุณภาพภาพ' }),
    quality,
    el('p', {
      className: 'hud-help',
      textContent: 'เดิน WASD หรือลูกศร · วิ่ง Shift · ลากเพื่อหมุนกล้อง · ล้อเมาส์ซูม · E ทำงาน · 1–4 เลือกเครื่องมือ · R รีเซ็ตกล้อง',
    }),
  )
  if (debug)
    sheet.append(
      el('h2', { textContent: 'โหมดทดสอบ' }),
      el('label', { htmlFor: 'hud-time', textContent: 'เวลาในวัน' }),
      slider,
      stats,
    )

  // ---- เครื่องมือ (ล่างกลาง) ----
  const action = button('', 'act', cb.onAct)
  action.className = 'hud-act'
  action.hidden = true
  const toolButtons = new Map<ToolId, HTMLButtonElement>()
  const tools = el('footer', { className: 'hud-card hud-tools' })
  tools.setAttribute('aria-label', 'เครื่องมือ')
  for (const t of TOOLS) {
    const b = el('button', { type: 'button', testid: `tool-${t.id}` }, [el('kbd', { textContent: t.key }), el('span', { textContent: t.name })])
    b.setAttribute('aria-pressed', 'false')
    b.addEventListener('click', () => cb.onTool(t.id))
    toolButtons.set(t.id, b)
    tools.append(b)
  }

  // ---- ซูม (ขวาล่าง) ----
  const zoomText = el('output', { testid: 'zoom', textContent: '100%' })
  const zoom = el('div', { className: 'hud-zoom' }, [
    button('ซูมออก', 'zoom-out', () => cb.onZoom(1.25), 'minus', true),
    zoomText,
    button('ซูมเข้า', 'zoom-in', () => cb.onZoom(0.8), 'plus', true),
    button('รีเซ็ตกล้อง', 'reset', cb.onResetCamera, 'reset', true),
  ])

  const toastBox = el('div', { className: 'hud-toast', testid: 'toast', hidden: true })
  toastBox.setAttribute('role', 'status')
  let toastTimer = 0

  root.append(status, menu, sheet, action, tools, zoom, toastBox)

  const hud: Hud = {
    setStatus(s) {
      zone.textContent = s.zone
      cash.textContent = `${s.cash.toLocaleString('th-TH')} ฿`
      date.textContent = s.date
      clock.textContent = formatClock(s.hour)
      tide.textContent = `${s.highTide ? 'น้ำสูง' : 'น้ำต่ำ'} · เค็ม ${s.salinity}‰`
      energyBar.max = s.maxEnergy
      energyBar.value = s.energy
      energyText.textContent = String(Math.round(s.energy))
      hint.textContent = s.hint
      hint.hidden = !s.hint
    },
    setHour(hour) {
      slider.value = String(hour)
      clock.textContent = formatClock(hour)
    },
    setQuality(q) {
      quality.value = q
    },
    setTool(tool) {
      for (const [id, b] of toolButtons) b.setAttribute('aria-pressed', String(id === tool))
    },
    setAction(text) {
      action.hidden = text === ''
      if (text) action.replaceChildren(el('kbd', { textContent: 'E' }), el('span', { textContent: text }))
    },
    setZoom(percent) {
      zoomText.textContent = `${percent}%`
    },
    setStats(text) {
      stats.textContent = text
    },
    toast(text) {
      toastBox.textContent = text
      toastBox.hidden = false
      window.clearTimeout(toastTimer)
      toastTimer = window.setTimeout(() => (toastBox.hidden = true), 2200)
    },
  }
  return hud
}
