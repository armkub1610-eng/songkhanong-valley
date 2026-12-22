// HUD ตาม 2d-v4/README.md: เวลาซ้ายบน · เงิน พลัง กระเป๋า แผนที่ เมนู ขวาบน · แถบเครื่องมือ 5 ช่องล่างกลาง · ใช้ + เก็บ ขวาล่าง
// ปุ่มทุกปุ่มเรียก handlers ของ action map เดียวกับคีย์บอร์ด/จอยเกม — แผงทดสอบแสดงเฉพาะ ?debug=1
import { CONTROLS } from '../data/controls'
import { SLOT_COUNT } from '../sim/toolbar'
import { QUALITY_ORDER, VISUAL, type Quality } from '../data/visual'
import { backpackIcon, fatigueIcon, isKeyClick, el, icon, setIcon, type IconName } from './icons'
import { artV3 } from './artV3'
import type { Settings } from './settings'

export interface HudCallbacks {
  onUse(): void
  /** ปล่อยปุ่มใช้ (จบการชาร์จ) */
  onUseEnd(): void
  onStow(): void
  /** กดปุ่มเก็บค้าง / ปล่อย */
  onStowHold(active: boolean): void
  /** แตะช่องในแถบเครื่องมือ (0–4) */
  onSlot(index: number): void
  onBag(): void
  onMap(): void
  /** นกหวีด: เรียกหมาและม้า (นอกบ้านเท่านั้น) */
  onWhistle(): void
  /** ขึ้น/ลงหลังม้า */
  onRide(): void
  onMenu(): void
  /** กดค้างที่กรอบนาฬิกา */
  onClockHold(): void
  onHour(hour: number): void
  onQuality(q: Quality): void
}

/** หนึ่งช่องของแถบเครื่องมือ */
export interface SlotView {
  /** id เครื่องมือ หรือ 'seed' / 'item' */
  kind: string
  /** ชื่อเต็มสำหรับโปรแกรมอ่านจอ */
  label: string
  art: string
  /** ภาพเล็กมุมช่อง (ชนิดของเมล็ด) */
  tag?: string
  count?: number
  /** น้ำในบัว 0–1 */
  water?: number
  /** ไม่มีของชิ้นนี้ติดตัว */
  missing: boolean
  /** อยู่ในมือตอนนี้ (เครื่องมือกับของถือพร้อมกันได้) */
  held: boolean
  /** ช่องที่เลือกล่าสุด: กรอบเรือง */
  selected: boolean
}

export interface Hud {
  /** นาฬิกา + น้ำขึ้นลง (hour = ชั่วโมงทศนิยมสำหรับแถบเวลาในแผงทดสอบ) */
  setClock(text: string, hour: number, highTide: boolean): void
  /** art: URL ไอคอนฤดู */
  setDate(text: string, weekday: string, art: string): void
  /** icon: URL ภาพอากาศ */
  setWeather(text: string, icon?: string): void
  setEnergy(energy: number, max: number): void
  /** ไอคอนเตือนความล้า: 0 = ไม่แสดง */
  setFatigue(level: 0 | 1 | 2 | 3): void
  setZone(name: string): void
  setMoney(amount: number): void
  /** ปุ่มนกหวีดขึ้นเฉพาะนอกบ้าน */
  setWhistle(shown: boolean): void
  /** ปุ่มม้า: ซ่อน · ขึ้น (อยู่ใกล้ม้า) · ลง (กำลังขี่) */
  setRide(mode: 'off' | 'mount' | 'dismount'): void
  setUseIcon(name: IconName): void
  /** ภาพของชิ้นที่จะใช้บนปุ่มใช้ (null = ไอคอนเส้น) */
  setUseArt(url: string | null): void
  setSlots(slots: SlotView[]): void
  /** มีของยกอยู่ไหม (เปลี่ยนไอคอนปุ่มเก็บ) */
  setCarrying(on: boolean): void
  /** ซ่อนปุ่มขณะมีกล่องบทพูด/เมนู */
  setModal(on: boolean): void
  applySettings(s: Settings): void
  toast(text: string): void
  setQuality(q: Quality): void
  setStats(text: string): void
  wake(): void
}

const FATIGUE_TEXT = ['เริ่มล้า', 'ล้ามาก ควรพัก', 'ใกล้หมดสติ รีบพัก']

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
    opts: { tap(): void; hold?(active: boolean): void; immediate?: boolean; up?(): void; slot?: boolean },
  ): HTMLButtonElement {
    const b = el('button', { type: 'button', className: opts.slot ? 'bar-slot' : 'hud-btn', testid }, kids)
    b.setAttribute('aria-label', label)
    if (!opts.slot) b.dataset.hudArea = '1'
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

  // ---- กรอบเงินและพลัง (ขวาบน) — ข้อมูล ไม่ใช่ปุ่ม ----
  // ชื่อโซนมีป้ายบอกตอนเปลี่ยนฉาก และระดับน้ำอยู่หน้าพยากรณ์: บนจอเหลือไว้ให้โปรแกรมอ่านจอ
  const zone = el('b', { testid: 'zone', className: 'sr-only' })
  const clock = el('span', { className: 'hud-clock', testid: 'clock' })
  const tide = el('span', { testid: 'tide', className: 'sr-only' })
  const money = el('span', { testid: 'money' })
  const energy = el('progress', { max: 100, value: 100 })
  energy.setAttribute('aria-label', 'พลัง')
  const energyText = el('span', { testid: 'energy' })
  const fatigue = el('span', { className: 'hud-fatigue', testid: 'fatigue', hidden: true })
  fatigue.setAttribute('role', 'status')
  const date = el('span', { testid: 'date' })
  const weather = el('span', { testid: 'weather' })
  const status = el('aside', { className: 'hud-status', testid: 'status' }, [
    zone,
    tide,
    el('div', {}, [el('i', { className: 'hud-coin' }), money]),
    el('div', {}, [el('i', { className: 'hud-sprout' }), energy, energyText, fatigue]),
  ])
  // ---- กรอบเวลา (ซ้ายบน): ฤดู วันที่ วันในสัปดาห์ เวลา อากาศ — กดค้าง = ข้อมูลฟาร์ม ----
  const season = el('img', { className: 'hud-pic', alt: '', testid: 'season' })
  const weekday = el('span', { testid: 'weekday' })
  const face = el('aside', { className: 'hud-clockface paper', testid: 'clockface' }, [season, el('div', {}, [date, el('div', { className: 'hud-clockrow' }, [weekday, clock])]), weather])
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

  const corner = el('div', { className: 'hud-corner' }, [top, status])

  // ---- ขวาล่าง: ใช้ · เก็บ ----
  const useIcon = icon('hand')
  const use = button('btn-use', 'ใช้', [useIcon], { tap: cb.onUse, immediate: true, up: cb.onUseEnd })
  const stowIcon = icon('run')
  const stow = button('btn-stow', 'วิ่ง หรือยกเลิก', [stowIcon], { tap: cb.onStow, hold: cb.onStowHold })
  // นกหวีด: ปุ่มเล็กเหนือปุ่มเก็บ (ขนาดเท่าปุ่มขวาบน) ตามมือที่ตั้งไว้ · ขึ้นเฉพาะนอกบ้าน
  const whistleBtn = button('btn-whistle', 'นกหวีด เรียกหมาและม้า', [icon('note')], { tap: cb.onWhistle, immediate: true })
  // ขี่ม้า: ปุ่มเล็กเหนือปุ่มนกหวีด ขึ้นเมื่ออยู่ใกล้ม้าหรือกำลังขี่
  const rideBtn = button('btn-ride', 'ขึ้นขี่ม้า', [el('img', { alt: '', src: artV3('animals', 'horse') })], { tap: cb.onRide, immediate: true })
  Object.assign((rideBtn.firstElementChild as HTMLElement).style, { width: '80%', height: '80%', objectFit: 'contain', pointerEvents: 'none' })
  rideBtn.hidden = true
  const placeWhistle = (left: boolean) => {
    for (const [b, up] of [[whistleBtn, ''], [rideBtn, ' + var(--top) + var(--gap)']] as const) {
      const s = b.style
      s.width = s.height = 'var(--top)'
      s.bottom = `calc(var(--safe-b) + var(--sec) + var(--gap) * 2${up})`
      s.setProperty(left ? 'left' : 'right', `calc(var(${left ? '--safe-l' : '--safe-r'}) + var(--use) + var(--gap) + 2px)`)
      s.setProperty(left ? 'right' : 'left', 'auto')
    }
  }
  placeWhistle(false)
  const pad = el('div', { className: 'hud-pad' }, [use, stow, whistleBtn, rideBtn])
  const useArt = el('img', { className: 'hud-thumb', alt: '', hidden: true })
  use.append(useArt)

  // ---- ล่างกลาง: แถบเครื่องมือ 5 ช่อง แตะ = เลือก ----
  const slots = Array.from({ length: SLOT_COUNT }, (_, i) => {
    const art = el('img', { className: 'bar-art', alt: '' })
    const tag = el('img', { className: 'bar-tag', alt: '' })
    const count = el('span', { className: 'bar-count', testid: `slot-${i}-count` })
    const fill = el('i')
    const water = el('span', { className: 'hud-water', testid: `slot-${i}-water` }, [fill])
    const b = button(`slot-${i}`, '', [art, tag, count, water], { tap: () => cb.onSlot(i), immediate: true, slot: true })
    return { b, art, tag, count, water, fill }
  })
  const bar = el('div', { className: 'hud-bar', testid: 'toolbar' }, slots.map((s) => s.b))
  bar.setAttribute('role', 'toolbar')
  bar.setAttribute('aria-label', 'แถบเครื่องมือ')
  bar.dataset.hudArea = '1'
  const picture = (img: HTMLImageElement, url: string) => {
    img.hidden = !url
    if (url && img.getAttribute('src') !== url) img.src = url
  }

  document.addEventListener(
    'pointerdown',
    () => hud.wake(),
    true,
  )

  const toast = el('div', { className: 'hud-toast', testid: 'toast' })
  toast.setAttribute('role', 'status')
  toast.hidden = true
  let toastTimer = 0
  let idleTimer = 0

  root.append(face, corner, pad, bar, toast)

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
    setDate(text, day, art) {
      picture(season, art)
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
    setFatigue(level) {
      if (fatigue.dataset.level === String(level)) return
      fatigue.dataset.level = String(level)
      fatigue.hidden = !level
      status.dataset.fatigue = String(level)
      fatigue.replaceChildren(...(level ? [fatigueIcon(level), el('span', { className: 'sr-only', textContent: FATIGUE_TEXT[level - 1] })] : []))
    },
    setZone(name) {
      zone.textContent = name
    },
    setWhistle(shown) {
      whistleBtn.hidden = !shown
    },
    setRide(mode) {
      rideBtn.hidden = mode === 'off'
      rideBtn.dataset.riding = mode === 'dismount' ? '1' : '0'
      rideBtn.style.outline = mode === 'dismount' ? '3px solid #ffd35a' : ''
      rideBtn.setAttribute('aria-label', mode === 'dismount' ? 'ลงจากหลังม้า' : 'ขึ้นขี่ม้า')
    },
    setMoney(amount) {
      money.textContent = `${amount} เหรียญ`
    },
    setUseArt(url) {
      picture(useArt, url ?? '')
      if (url) use.dataset.thumb = '1'
      else delete use.dataset.thumb
    },
    setUseIcon(name) {
      setIcon(useIcon, name)
      use.dataset.icon = name
    },
    setSlots(views) {
      views.forEach((v, i) => {
        const s = slots[i]
        picture(s.art, v.art)
        picture(s.tag, v.tag ?? '')
        s.count.textContent = v.count && !v.missing ? String(v.count) : ''
        s.water.hidden = v.water === undefined
        s.fill.style.height = `${Math.round((v.water ?? 0) * 100)}%`
        s.water.dataset.empty = v.water === 0 ? '1' : '0'
        Object.assign(s.b.dataset, { kind: v.kind, item: v.label, held: v.held ? '1' : '0', selected: v.selected ? '1' : '0', missing: v.missing ? '1' : '0' })
        s.b.setAttribute('aria-label', `${v.label}${v.count && v.count > 1 ? ` ${v.count} ชิ้น` : ''}${v.held ? ' (อยู่ในมือ)' : ''}`)
        s.b.setAttribute('aria-pressed', String(v.held))
      })
    },
    setCarrying(on) {
      setIcon(stowIcon, on ? 'stow' : 'run')
      stow.dataset.carrying = on ? '1' : '0'
      stow.setAttribute('aria-label', on ? 'เก็บเข้ากระเป๋า กดค้างเพื่อวางลงพื้น' : 'วิ่ง หรือยกเลิก')
    },
    setModal(on) {
      root.dataset.modal = on ? '1' : '0'
    },
    applySettings(s) {
      vibrate = s.vibrate
      const B = CONTROLS.buttons
      root.dataset.hand = s.leftHanded ? 'left' : 'right'
      placeWhistle(s.leftHanded)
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
