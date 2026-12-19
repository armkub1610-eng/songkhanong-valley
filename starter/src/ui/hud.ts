import { QUALITY_ORDER, VISUAL, type Quality } from '../data/visual'
import { formatClock } from '../sim/daylight'

export interface HudCallbacks {
  onHour(hour: number): void
  onQuality(q: Quality): void
  onResetCamera(): void
  onZoom(factor: number): void
  onWater(): void
  onTill(): void
}

export interface Hud {
  setHour(hour: number): void
  setQuality(q: Quality): void
  setPlot(text: string, canTill: boolean, wet: boolean): void
  setStats(text: string): void
  setZone(name: string): void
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

export function createHud(root: HTMLElement, cb: HudCallbacks): Hud {
  const clock = el('span', { className: 'hud-clock', testid: 'clock' })
  const zone = el('span', { className: 'hud-zone', testid: 'zone' })
  const slider = el('input', { type: 'range', min: '0', max: '24', step: '0.25', id: 'hud-time', testid: 'time' })
  slider.setAttribute('aria-label', 'เวลาในวัน')
  slider.addEventListener('input', () => cb.onHour(Number(slider.value)))

  const quality = el('select', { id: 'hud-quality', testid: 'quality' })
  quality.setAttribute('aria-label', 'คุณภาพภาพ')
  for (const q of QUALITY_ORDER) quality.append(el('option', { value: q, textContent: VISUAL.quality[q].label }))
  quality.addEventListener('change', () => cb.onQuality(quality.value as Quality))

  const btn = (text: string, testid: string, fn: () => void) => {
    const b = el('button', { type: 'button', textContent: text, testid })
    b.addEventListener('click', fn)
    return b
  }
  const water = btn('รดน้ำ', 'water', cb.onWater)
  const till = btn('พรวนดิน', 'till', cb.onTill)
  const plot = el('div', { className: 'hud-plot', testid: 'plot' })
  const stats = el('div', { className: 'hud-stats', testid: 'stats' })

  root.append(
    el('div', { className: 'hud-card hud-top' }, [
      el('strong', { textContent: 'ทรงคนอง Valley' }),
      zone,
      clock,
    ]),
    el('div', { className: 'hud-card hud-panel' }, [
      el('label', { htmlFor: 'hud-time', textContent: 'เวลา' }),
      slider,
      el('label', { htmlFor: 'hud-quality', textContent: 'คุณภาพภาพ' }),
      quality,
      el('div', { className: 'hud-row' }, [
        btn('ซูมเข้า', 'zoom-in', () => cb.onZoom(0.8)),
        btn('ซูมออก', 'zoom-out', () => cb.onZoom(1.25)),
        btn('รีเซ็ตกล้อง', 'reset', cb.onResetCamera),
      ]),
      stats,
    ]),
    el('div', { className: 'hud-card hud-action' }, [plot, el('div', { className: 'hud-row' }, [water, till])]),
    el('div', { className: 'hud-card hud-help', testid: 'help' }, [
      'เดิน WASD/ลูกศร · วิ่ง Shift · ลากเมาส์หมุนกล้อง · ล้อเมาส์ซูม · E รดน้ำ · T พรวน · R รีเซ็ตกล้อง',
    ]),
  )

  return {
    setHour(hour) {
      slider.value = String(hour)
      clock.textContent = `${formatClock(hour)} น.`
    },
    setQuality(q) {
      quality.value = q
    },
    setPlot(text, canTill, wet) {
      plot.textContent = text
      water.textContent = wet ? 'ทำให้แห้ง' : 'รดน้ำ'
      water.disabled = text === ''
      till.disabled = !canTill
      if (text === '') plot.textContent = 'เดินเข้าใกล้แปลงดินเพื่อเลือก'
    },
    setStats(text) {
      stats.textContent = text
    },
    setZone(name) {
      zone.textContent = name
    },
  }
}
