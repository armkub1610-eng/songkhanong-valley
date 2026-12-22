// HUD มือถือตาม HARVEST_PLAN 3.0: ปุ่ม 7 ปุ่มชิดขอบ + แถบสถานะซ้ายบน (พื้นที่รวม ≤ 12% ของจอ)
//   ขวาล่าง: ใช้ (64) · เก็บ/วาง (48) · สลับเครื่องมือ (48) · สลับของ (48)   ขวาบน: กระเป๋า · แผนที่ · เมนู (44)
// ปุ่มทุกปุ่มเรียก handlers ของ action map เดียวกับคีย์บอร์ด/จอยเกม — แผงทดสอบแสดงเฉพาะ ?debug=1
import { CONTROLS } from '../data/controls'
import { TOOLS, type ToolId } from '../data/hud'
import { QUALITY_ORDER, VISUAL, type Quality } from '../data/visual'
import { backpackIcon, isKeyClick, el, icon, setIcon, type IconName } from './icons'
import type { Settings } from './settings'

export interface HudCallbacks {
  onUse(): void
  /** ปล่อยปุ่มใช้ (จบการชาร์จ) */
  onUseEnd(): void
  onStow(): void
  /** กดปุ่มเก็บค้าง / ปล่อย */
  onStowHold(active: boolean): void
  onToolNext(): void
  /** เลือกจากวงล้อเครื่องมือ (ลำดับตาม setToolOptions) */
  onToolPick(index: number): void
  onItemNext(): void
  onItemPick(index: number): void
  onBag(): void
  onMap(): void
  onMenu(): void
  /** กดค้างที่กรอบนาฬิกา */
  onClockHold(): void
  onHour(hour: number): void
  onQuality(q: Quality): void
}

export interface WheelOption {
  label: string
  icon: IconName
  color?: string
}

export interface Hud {
  /** นาฬิกา + น้ำขึ้นลง (hour = ชั่วโมงทศนิยมสำหรับแถบเวลาในแผงทดสอบ) */
  setClock(text: string, hour: number, highTide: boolean): void
  setDate(text: string, weekday: string): void
  /** icon: URL ภาพอากาศ */
  setWeather(text: string, icon?: string): void
  setEnergy(energy: number, max: number): void
  setZone(name: string): void
  setMoney(amount: number): void
  setUseIcon(name: IconName): void
  /** ภาพเรนเดอร์ของชิ้นจริงบนปุ่ม (null = ใช้ไอคอนเส้น) + ชื่อสั้นใต้ภาพของปุ่มสลับ */
  setThumb(button: 'use' | 'tool' | 'item', url: string | null, caption?: string): void
  setTool(tool: ToolId | null): void
  /** แถบน้ำเล็กบนปุ่มเครื่องมือ (0–1) — null = ไม่ได้ถือบัว */
  setWater(ratio: number | null): void
  /** ของในมือ: ชื่อ รูป สี และจำนวน (0 = ไม่แสดงตัวเลข) */
  setItem(label: string, iconName: IconName, color: string, count: number): void
  setToolOptions(options: WheelOption[]): void
  /** มีของยกอยู่ไหม (เปลี่ยนไอคอนปุ่มเก็บ) */
  setCarrying(on: boolean): void
  /** รายการของสำหรับวงล้อ (กดปุ่มสลับของค้าง) */
  setItemOptions(options: WheelOption[]): void
  /** ซ่อนปุ่มขณะมีกล่องบทพูด/เมนู */
  setModal(on: boolean): void
  applySettings(s: Settings): void
  toast(text: string): void
  setQuality(q: Quality): void
  setStats(text: string): void
  wake(): void
}

const TOOL_ICON: Record<ToolId, IconName> = { hoe: 'hoe', can: 'can', sickle: 'sickle', axe: 'axe', hammer: 'hammer', rod: 'rod' }

export function createHud(root: HTMLElement, cb: HudCallbacks, debug: boolean): Hud {
  let vibrate = true
  const buzz = () => {
    if (vibrate) navigator.vibrate?.(CONTROLS.vibrateMs)
  }

  /** ปุ่มกลม: tap ทันทีที่แตะ (immediate) หรือเมื่อปล่อย; กดค้างเรียก hold(true) แล้ว hold(false) ตอนปล่อย */
  function button(
    testid: string,
    label: string,
    kids: (Node | string)[],
    opts: { tap(): void; hold?(active: boolean): void; immediate?: boolean; up?(): void },
  ): HTMLButtonElement {
    const b = el('button', { type: 'button', className: 'hud-btn', testid }, kids)
    b.setAttribute('aria-label', label)
    b.dataset.hudArea = '1'
    let id = -1
    let timer = 0
    let held = false
    const release = (fire: boolean) => {
      clearTimeout(timer)
      b.classList.remove('pressed')
      opts.up?.()
      if (held) opts.hold?.(false)
      else if (fire && !opts.immediate) opts.tap()
      held = false
      id = -1
    }
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      if (id >= 0) return
      id = e.pointerId
      b.setPointerCapture(id)
      b.classList.add('pressed')
      buzz()
      if (opts.immediate) opts.tap()
      if (opts.hold)
        timer = window.setTimeout(() => {
          held = true
          opts.hold!(true)
        }, CONTROLS.holdMs)
    })
    // ฟังที่ window: ปุ่มที่เปิดแผ่นทันทีจะถูกซ่อนใต้นิ้ว ตอนยกนิ้วเหตุการณ์จึงไม่กลับมาที่ปุ่ม (ไม่ปล่อย = กดครั้งต่อไปไม่ติด)
    window.addEventListener('pointerup', (e) => e.pointerId === id && release(true), true)
    window.addEventListener('pointercancel', (e) => e.pointerId === id && release(false), true)
    b.addEventListener('contextmenu', (e) => e.preventDefault())
    // คีย์บอร์ด/โปรแกรมอ่านจอ: Enter หรือ Space บนปุ่ม
    b.addEventListener('click', (e) => {
      if (!isKeyClick(e)) return
      opts.tap()
      opts.up?.()
    })
    return b
  }

  // ---- แถบสถานะ (ซ้ายบน) — ข้อมูล ไม่ใช่ปุ่ม ----
  const zone = el('b', { testid: 'zone' })
  const clock = el('span', { className: 'hud-clock', testid: 'clock' })
  const tide = el('span', { testid: 'tide' })
  const money = el('span', { testid: 'money' })
  const energy = el('progress', { max: 100, value: 100 })
  energy.setAttribute('aria-label', 'พลัง')
  const energyText = el('span', { testid: 'energy' })
  const date = el('span', { testid: 'date' })
  const weather = el('span', { testid: 'weather' })
  const status = el('aside', { className: 'hud-status', testid: 'status' }, [
    el('div', {}, [zone, tide]),
    el('div', {}, [money, el('i', { className: 'hud-sprout' }), energy, energyText]),
  ])
  // ---- กรอบนาฬิกากระดาษครีม (ขวาบน): อากาศ วันที่ วันในสัปดาห์ เวลา — กดค้าง = ข้อมูลฟาร์ม ----
  const weekday = el('span', { testid: 'weekday' })
  const face = el('aside', { className: 'hud-clockface paper', testid: 'clockface' }, [weather, el('div', {}, [date, el('div', { className: 'hud-clockrow' }, [weekday, clock])])])
  face.dataset.hudArea = '1'
  let press = 0
  face.addEventListener('pointerdown', () => (press = window.setTimeout(cb.onClockHold, CONTROLS.holdMs)))
  for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const) face.addEventListener(type, () => clearTimeout(press))
  face.addEventListener('contextmenu', (e) => e.preventDefault())
  status.dataset.hudArea = '1'

  // ---- ขวาบน: กระเป๋า แผนที่ เมนู ----
  const top = el('div', { className: 'hud-top' }, [
    button('btn-bag', 'กระเป๋า', [backpackIcon(), el('span', { className: 'hud-under', textContent: 'กระเป๋า' })], { tap: cb.onBag, immediate: true }),
    button('btn-map', 'แผนที่', [icon('map')], { tap: cb.onMap, immediate: true }),
    button('btn-menu', 'เมนู', [icon('menu')], { tap: cb.onMenu, immediate: true }),
  ])

  // ---- ขวาล่าง: ใช้ · เก็บ · สลับเครื่องมือ · สลับของ ----
  const useIcon = icon('hand')
  const use = button('btn-use', 'ใช้', [useIcon], { tap: cb.onUse, immediate: true, up: cb.onUseEnd })
  const stowIcon = icon('run')
  const stow = button('btn-stow', 'วิ่ง หรือยกเลิก', [stowIcon], { tap: cb.onStow, hold: cb.onStowHold })
  const toolIcon = icon('can')
  let toolOptions: WheelOption[] = []
  const tool = button('btn-tool', 'สลับเครื่องมือ', [toolIcon], {
    tap: cb.onToolNext,
    hold: (on) => on && wheel(tool, toolOptions, cb.onToolPick),
  })
  const waterFill = el('i')
  const waterBar = el('span', { className: 'hud-water', testid: 'can-water' }, [waterFill])
  waterBar.hidden = true
  tool.append(waterBar)
  const itemIcon = icon('seed')
  let itemOptions: WheelOption[] = []
  const itemBadge = el('span', { className: 'hud-badge', testid: 'item-count' })
  const item = button('btn-item', 'สลับของ', [itemIcon, itemBadge], {
    tap: cb.onItemNext,
    hold: (on) => on && wheel(item, itemOptions, cb.onItemPick),
  })
  const pad = el('div', { className: 'hud-pad' }, [use, stow, tool, item])
  const thumbs = { use, tool, item }
  const thumbParts = new Map<HTMLElement, { img: HTMLImageElement; cap: HTMLElement }>()
  for (const b of Object.values(thumbs)) {
    const img = el('img', { className: 'hud-thumb', alt: '' })
    img.hidden = true
    const cap = el('span', { className: 'hud-cap' })
    b.append(img, cap)
    thumbParts.set(b, { img, cap })
  }

  // ---- วงล้อเลือก (กดปุ่มสลับค้าง) — เลือกด้วยการแตะ ----
  const wheelBox = el('div', { className: 'hud-wheel', testid: 'wheel' })
  wheelBox.hidden = true
  function wheel(anchor: HTMLElement, options: WheelOption[], pick: (index: number) => void) {
    wheelBox.replaceChildren(
      ...options.map((o, i) => {
        const b = el('button', { type: 'button', className: 'hud-wheel-item', testid: `wheel-${i}` }, [
          icon(o.icon, o.color),
          el('span', { textContent: o.label }),
        ])
        b.addEventListener('click', () => {
          wheelBox.hidden = true
          pick(i)
        })
        return b
      }),
    )
    const r = anchor.getBoundingClientRect()
    wheelBox.style.bottom = `${window.innerHeight - r.top + 8}px`
    wheelBox.dataset.side = r.left > window.innerWidth / 2 ? 'right' : 'left'
    wheelBox.hidden = false
  }
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!wheelBox.hidden && !wheelBox.contains(e.target as Node)) wheelBox.hidden = true
      hud.wake()
    },
    true,
  )

  const toast = el('div', { className: 'hud-toast', testid: 'toast' })
  toast.setAttribute('role', 'status')
  toast.hidden = true
  let toastTimer = 0
  let idleTimer = 0

  root.append(status, face, top, pad, wheelBox, toast)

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

  const hud: Hud = {
    setClock(text, hour, highTide) {
      if (clock.textContent !== text) {
        clock.textContent = text
        if (document.activeElement !== slider) slider.value = String(hour)
      }
      const t = highTide ? 'น้ำสูง' : 'น้ำต่ำ'
      if (tide.textContent !== t) tide.textContent = t
    },
    setDate(text, day) {
      if (date.textContent !== text) date.textContent = text
      if (weekday.textContent !== day) weekday.textContent = day
    },
    setWeather(text, url) {
      if (weather.textContent !== text) weather.replaceChildren(...(url ? [el('img', { src: url, alt: '', className: 'hud-pic' })] : []), text)
    },
    setEnergy(value, max) {
      energy.max = max
      energy.value = value
      const t = String(Math.round(value))
      if (energyText.textContent !== t) energyText.textContent = t
    },
    setZone(name) {
      zone.textContent = name
    },
    setMoney(amount) {
      money.textContent = `${amount} ฿`
    },
    setThumb(which, url, caption = '') {
      const b = thumbs[which]
      const { img, cap } = thumbParts.get(b)!
      if (url) {
        if (img.getAttribute('src') !== url) img.src = url
        img.hidden = false
        b.dataset.thumb = '1'
      } else {
        img.hidden = true
        delete b.dataset.thumb
      }
      if (cap.textContent !== caption) cap.textContent = caption
      b.dataset.cap = caption ? '1' : '0'
    },
    setUseIcon(name) {
      setIcon(useIcon, name)
      use.dataset.icon = name
    },
    setTool(t) {
      setIcon(toolIcon, t ? TOOL_ICON[t] : 'hand')
      tool.dataset.tool = t ?? ''
      tool.setAttribute('aria-label', `สลับเครื่องมือ (ตอนนี้: ${t ? TOOLS.find((x) => x.id === t)!.label : 'ไม่มี'})`)
    },
    setWater(ratio) {
      waterBar.hidden = ratio === null
      waterFill.style.width = `${Math.round((ratio ?? 0) * 100)}%`
      waterBar.dataset.empty = ratio === 0 ? '1' : '0'
    },
    setToolOptions(options) {
      toolOptions = options
    },
    setItem(label, iconName, color, count) {
      const badge = count > 1 ? String(count) : ''
      if (itemBadge.textContent !== badge) itemBadge.textContent = badge
      // ชื่อของยาวเกินปุ่ม 48px (ป้ายเล็กสุดต้อง ≥ 12px) จึงบอกด้วยรูป+สี ชื่ออยู่ใน aria-label และข้อความแจ้งตอนสลับ
      setIcon(itemIcon, iconName, color)
      item.dataset.item = label
      item.setAttribute('aria-label', `สลับของ (ตอนนี้: ${label})`)
    },
    setCarrying(on) {
      setIcon(stowIcon, on ? 'stow' : 'run')
      stow.dataset.carrying = on ? '1' : '0'
      stow.setAttribute('aria-label', on ? 'เก็บเข้ากระเป๋า กดค้างเพื่อวางลงพื้น' : 'วิ่ง หรือยกเลิก')
    },
    setItemOptions(options) {
      itemOptions = options
    },
    setModal(on) {
      root.dataset.modal = on ? '1' : '0'
    },
    applySettings(s) {
      vibrate = s.vibrate
      const B = CONTROLS.buttons
      root.dataset.hand = s.leftHanded ? 'left' : 'right'
      root.style.setProperty('--btn-scale', String(Math.min(B.scaleMax, Math.max(B.scaleMin, s.buttonScale))))
      root.style.setProperty('--btn-opacity', String(s.buttonOpacity))
      root.style.setProperty('--btn-idle-opacity', String((s.buttonOpacity * B.idleOpacity) / B.opacity))
    },
    toast(text) {
      toast.textContent = text
      toast.hidden = false
      clearTimeout(toastTimer)
      toastTimer = window.setTimeout(() => (toast.hidden = true), 2400)
    },
    setQuality(q) {
      quality.value = q
    },
    setStats(text) {
      stats.textContent = text
    },
    wake() {
      root.dataset.idle = '0'
      clearTimeout(idleTimer)
      idleTimer = window.setTimeout(() => (root.dataset.idle = '1'), CONTROLS.buttons.idleMs)
    },
  }
  hud.wake()
  return hud
}
