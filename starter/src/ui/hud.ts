// HUD จัดวางแบบเกมต้นฉบับ: แผงสถานะซ้ายบน · แถบเมนูขวาบน · แถบเครื่องมือล่าง · ปุ่มบริบท · แว่นซูมขวาล่าง
// แผงทดสอบ (เวลา คุณภาพภาพ fps) แสดงเฉพาะโหมด debug
import { HUD_DEFAULTS, MENU, TOOLS, type ToolId } from '../data/hud'
import { QUALITY_ORDER, VISUAL, type Quality } from '../data/visual'
import { formatClock } from '../sim/daylight'

export interface HudCallbacks {
  onHour(hour: number): void
  onQuality(q: Quality): void
  onResetCamera(): void
  onZoom(factor: number): void
  onTool(tool: ToolId): void
  onAction(): void
  onMenu(id: string): void
}

export interface Hud {
  setHour(hour: number, highTide: boolean): void
  setQuality(q: Quality): void
  setTool(tool: ToolId): void
  /** ข้อความปุ่มบริบท ('' = ซ่อน) */
  setAction(text: string): void
  setZoom(percent: number): void
  setStats(text: string): void
  setZone(name: string): void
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

const SVG = 'http://www.w3.org/2000/svg'
function icon(path: string, color: string): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg')
  svg.setAttribute('viewBox', '0 0 16 16')
  svg.setAttribute('aria-hidden', 'true')
  svg.classList.add('hud-icon')
  const p = document.createElementNS(SVG, 'path')
  p.setAttribute('d', path)
  p.setAttribute('fill', color)
  svg.append(p)
  return svg
}
const ICON_BOLT = 'M9.5 0 3 9h4l-1 7 7-10H8.5z'
const ICON_SPROUT = 'M8 16V9C8 6 6 4 2 4c0 3 2 5 6 5m0 0c0-3 2-6 6-6 0 4-2 6-6 6'
const ICON_HEART = 'M8 14S1.5 10 1.5 5.5A3.5 3.5 0 0 1 8 4a3.5 3.5 0 0 1 6.5 1.5C14.5 10 8 14 8 14'
const ICON_MENU = 'M2 3h12v2H2zm0 4h12v2H2zm0 4h12v2H2z'

export function createHud(root: HTMLElement, cb: HudCallbacks, debug: boolean): Hud {
  const btn = (children: (Node | string)[], testid: string, fn: () => void, label?: string) => {
    const b = el('button', { type: 'button', testid }, children)
    if (label) b.setAttribute('aria-label', label)
    b.addEventListener('click', fn)
    return b
  }

  // ---- แผงสถานะ (ซ้ายบน) ----
  const zone = el('b', { testid: 'zone' })
  const clock = el('span', { className: 'hud-clock', testid: 'clock' })
  const tideText = el('span', { className: 'hud-gap', testid: 'tide' })
  const energy = el('progress', { max: HUD_DEFAULTS.energyMax, value: HUD_DEFAULTS.energy })
  energy.setAttribute('aria-label', 'พลัง')
  const status = el('aside', { className: 'hud-status', testid: 'status' }, [
    el('div', {}, [zone, el('span', { className: 'hud-gap', textContent: `${HUD_DEFAULTS.money} ฿`, testid: 'money' })]),
    el('div', {}, [
      el('span', { textContent: HUD_DEFAULTS.date, testid: 'date' }),
      clock,
      tideText,
    ]),
    el('div', { className: 'hud-energy' }, [
      icon(ICON_BOLT, '#f08a3c'),
      energy,
      el('span', { textContent: String(HUD_DEFAULTS.energy), testid: 'energy' }),
    ]),
    el('small', { textContent: HUD_DEFAULTS.hint, testid: 'hint' }),
  ])

  // ---- แถบเมนู (ขวาบน) ----
  const nav = el('nav', { className: 'hud-menu' })
  nav.setAttribute('aria-label', 'เมนูหลัก')
  for (const m of MENU) {
    const kids: (Node | string)[] = []
    if (m.id === 'villagers') kids.push(icon(ICON_HEART, 'currentColor'))
    if (m.id === 'menu') kids.push(icon(ICON_MENU, 'currentColor'))
    kids.push(el('span', { textContent: m.label }))
    if (m.key) kids.push(el('kbd', { textContent: m.key }))
    const b = btn(kids, `menu-${m.id}`, () => cb.onMenu(m.id), m.label)
    b.dataset.menu = m.id
    nav.append(b)
  }

  // ---- แถบเครื่องมือ (ล่างกลาง) ----
  const footer = el('footer', { className: 'hud-tools' })
  const toolButtons = new Map<ToolId, HTMLButtonElement>()
  for (const t of TOOLS) {
    const b = btn([el('kbd', { textContent: t.key }), el('span', { textContent: t.label })], `tool-${t.id}`, () => cb.onTool(t.id), t.label)
    toolButtons.set(t.id, b)
    footer.append(b)
  }
  footer.append(
    btn([icon(ICON_SPROUT, '#3f9b4b'), el('span', { textContent: `${HUD_DEFAULTS.seed} ▸` })], 'seed-next', () => cb.onMenu('seed'), 'เปลี่ยนเมล็ด'),
    btn([el('span', { textContent: 'กระเป๋า' })], 'bag', () => cb.onMenu('bag'), 'กระเป๋า'),
  )

  // ---- ปุ่มบริบท + ข้อความแจ้ง ----
  const action = btn([], 'action', cb.onAction)
  const tip = el('div', { className: 'hud-tip' }, [action])
  tip.hidden = true
  const toast = el('div', { className: 'hud-toast', testid: 'toast' })
  toast.setAttribute('role', 'status')
  toast.hidden = true
  let toastTimer = 0

  // ---- แว่นซูม (ขวาล่าง) ----
  const scale = el('output', { textContent: '100%', testid: 'zoom' })
  const lens = el('div', { className: 'hud-lens' }, [
    btn(['−'], 'zoom-out', () => cb.onZoom(Math.exp(0.2)), 'ซูมออก'),
    scale,
    btn(['+'], 'zoom-in', () => cb.onZoom(Math.exp(-0.2)), 'ซูมเข้า'),
    btn(['↺'], 'reset', cb.onResetCamera, 'คืนมุมกล้อง'),
  ])

  root.append(status, nav, footer, tip, toast, lens)

  // ---- แผงทดสอบ (เฉพาะโหมด debug) ----
  const slider = el('input', { type: 'range', min: '0', max: '24', step: '0.25', id: 'hud-time', testid: 'time' })
  slider.setAttribute('aria-label', 'เวลาในวัน')
  slider.addEventListener('input', () => cb.onHour(Number(slider.value)))
  const quality = el('select', { id: 'hud-quality', testid: 'quality' })
  quality.setAttribute('aria-label', 'คุณภาพภาพ')
  for (const q of QUALITY_ORDER) quality.append(el('option', { value: q, textContent: VISUAL.quality[q].label }))
  quality.addEventListener('change', () => cb.onQuality(quality.value as Quality))
  const stats = el('div', { className: 'hud-stats', testid: 'stats' })
  if (debug)
    root.append(
      el('div', { className: 'hud-debug', testid: 'debug' }, [
        el('label', { htmlFor: 'hud-time', textContent: 'เวลา' }),
        slider,
        el('label', { htmlFor: 'hud-quality', textContent: 'คุณภาพภาพ' }),
        quality,
        stats,
      ]),
    )

  return {
    setHour(hour, highTide) {
      slider.value = String(hour)
      clock.textContent = formatClock(hour)
      tideText.textContent = `${highTide ? 'น้ำสูง' : 'น้ำต่ำ'} · เค็ม ${HUD_DEFAULTS.salinity}‰`
    },
    setQuality(q) {
      quality.value = q
    },
    setTool(tool) {
      for (const [id, b] of toolButtons) {
        b.classList.toggle('on', id === tool)
        b.setAttribute('aria-pressed', String(id === tool))
      }
    },
    setAction(text) {
      tip.hidden = text === ''
      if (action.textContent !== text) action.textContent = text
    },
    setZoom(percent) {
      const t = `${percent}%`
      if (scale.textContent !== t) scale.textContent = t
    },
    setStats(text) {
      stats.textContent = text
    },
    setZone(name) {
      zone.textContent = name
    },
    toast(text) {
      toast.textContent = text
      toast.hidden = false
      clearTimeout(toastTimer)
      toastTimer = window.setTimeout(() => (toast.hidden = true), 2600)
    },
  }
}
