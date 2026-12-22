// ชั้นอินพุตเดียว (action map): touch บนฉาก (จอยลอย/หมุนกล้อง/ซูม), คีย์บอร์ด, เมาส์ และจอยเกม แปลงเป็น "การกระทำ" ชุดเดียวกัน
// ปุ่มบนจอ 7 ปุ่ม (ui/hud.ts) เรียก handlers ชุดเดียวกันนี้
// ห้ามให้ระบบเกมฟัง event ของอุปกรณ์เอง — ใช้ handlers ชุดนี้เท่านั้น
import { CONTROLS } from '../data/controls'
import { GestureRecognizer } from './gestures'

export interface ActionState {
  /** ทิศเดิน −1..1 (x ขวา, y หน้า) ขนาดเวกเตอร์ = แรงโยก 0..1 */
  moveX: number
  moveY: number
}

export type InputKind = 'touch' | 'keyboard' | 'mouse' | 'gamepad'

export interface ActionHandlers {
  /** ปุ่มใช้: ใช้เครื่องมือ/คุย/เก็บ กับสิ่งตรงหน้า */
  use(): void
  /** ปล่อยปุ่มใช้ (จบการชาร์จเครื่องมือ) */
  useEnd(): void
  /** แตะสิ่งในฉากโดยตรง (พิกัดจอ) — ถ้าเป็นคน สัตว์ ของ จะเดินไปหาแล้วใช้ */
  tapScene(x: number, y: number): void
  /** ปุ่มเก็บ/วาง/โยน: มีของยกอยู่ = เก็บเข้ากระเป๋า, มือเปล่า = ยกเลิก */
  stow(): void
  /** กดปุ่มเก็บค้าง (มือเปล่า = วิ่ง) */
  run(active: boolean): void
  toolNext(): void
  toolSelect(index: number): void
  itemNext(): void
  openBag(): void
  openMap(): void
  openMenu(): void
  orbit(dx: number, dy: number): void
  zoom(factor: number): void
  /** ยกนิ้วจากการบีบ */
  zoomEnd(): void
  /** ล้อเมาส์/ทัชแพด (ตัวคูณระยะ มากกว่า 1 = ถอยออก) */
  wheel(factor: number): void
  cameraReset(): void
  cameraBehind(): void
  /** วงแหวนจอยล่องหน (ตำแหน่งศูนย์กลางเป็นพิกัดจอ) */
  stickRing(active: boolean, originX: number, originY: number, ax: number, ay: number): void
  /** แจ้งชนิดอุปกรณ์ที่เพิ่งใช้ (ใช้สลับ HUD และสอนท่าทาง) */
  inputKind(kind: InputKind): void
}

export interface Actions {
  state: ActionState
  /** เรียกทุกเฟรม */
  update(dt: number): void
  releaseAll(): void
  /** สลับมือ: จอยไปอยู่ฝั่งขวา */
  setMirrored(on: boolean): void
}

const USE_KEYS = new Set(['Space', 'Enter'])

export function createActions(canvas: HTMLElement, h: ActionHandlers): Actions {
  const state: ActionState = { moveX: 0, moveY: 0 }
  const keys = new Set<string>()
  const stick = { x: 0, y: 0, active: false }
  const pad = { x: 0, y: 0 }
  const padDown: boolean[] = []

  const gestures = new GestureRecognizer(
    {
      stick(x, y, active, ox, oy) {
        stick.x = x
        stick.y = y
        stick.active = active
        h.stickRing(active, ox, oy, x, y)
      },
      tap: (x, y) => h.tapScene(x, y),
      orbit: (dx, dy) => h.orbit(dx, dy),
      pinch: (f) => h.zoom(f),
      pinchEnd: () => h.zoomEnd(),
      doubleTap: () => h.cameraBehind(),
    },
    () => canvas.clientWidth || window.innerWidth,
  )

  // ---- คีย์บอร์ด ----
  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
    if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Tab') e.preventDefault()
    if (e.repeat) return
    keys.add(e.code)
    h.inputKind('keyboard')
    if (USE_KEYS.has(e.code)) h.use()
    else if (e.code === 'KeyF') h.stow()
    else if (e.code === 'KeyQ') h.toolNext()
    else if (e.code === 'KeyE') h.itemNext()
    else if (e.code === 'Tab') h.openBag()
    else if (e.code === 'KeyM') h.openMap()
    else if (e.code === 'Escape' || e.code === 'Backspace') h.openMenu()
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') h.run(true)
    else if (e.code === 'KeyR') h.cameraReset()
    else if (/^Digit[1-4]$/.test(e.code)) h.toolSelect(Number(e.code.slice(5)) - 1)
  })
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code)
    if (USE_KEYS.has(e.code)) h.useEnd()
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') h.run(false)
  })

  // ---- เมาส์และ touch (Pointer Events + pointer capture แยกนิ้วด้วย pointerId) ----
  let mouseId = -1
  let lastX = 0
  let lastY = 0
  let moved = 0
  const local = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId)
    if (e.pointerType === 'mouse') {
      h.inputKind('mouse')
      mouseId = e.pointerId
      lastX = e.clientX
      lastY = e.clientY
      moved = 0
      return
    }
    e.preventDefault()
    h.inputKind('touch')
    const p = local(e)
    gestures.down(e.pointerId, p.x, p.y, e.timeStamp)
  }, { passive: false })
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      if (e.pointerId !== mouseId) return
      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      lastX = e.clientX
      lastY = e.clientY
      moved += Math.abs(dx) + Math.abs(dy)
      if (moved > 6) h.orbit(dx, dy)
      return
    }
    const p = local(e)
    gestures.move(e.pointerId, p.x, p.y)
  })
  const end = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') {
      if (e.pointerId !== mouseId) return
      mouseId = -1
      if (moved <= 6 && e.type === 'pointerup') {
        const p = local(e)
        h.tapScene(p.x, p.y)
      }
      return
    }
    const p = local(e)
    if (e.type === 'pointerup') gestures.up(e.pointerId, p.x, p.y, e.timeStamp)
    else gestures.cancel(e.pointerId)
  }
  canvas.addEventListener('pointerup', end)
  canvas.addEventListener('pointercancel', end)
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      h.wheel(Math.exp(Math.min(0.32, Math.max(-0.32, e.deltaY * (e.deltaMode ? 0.032 : 0.0015)))))
    },
    { passive: false },
  )
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())

  const releaseAll = () => {
    keys.clear()
    gestures.releaseAll()
    mouseId = -1
    pad.x = pad.y = 0
    state.moveX = state.moveY = 0
  }
  window.addEventListener('blur', releaseAll)

  const key = (...codes: string[]) => codes.some((c) => keys.has(c))

  return {
    state,
    releaseAll,
    setMirrored(on) {
      gestures.mirrored = on
    },
    update(dt) {
      // ---- จอยเกม ----
      const gp = navigator.getGamepads?.()[0]
      pad.x = pad.y = 0
      if (gp) {
        const ax = gp.axes[0] ?? 0
        const ay = gp.axes[1] ?? 0
        if (Math.hypot(ax, ay) > 0.16) {
          pad.x = ax
          pad.y = -ay
          h.inputKind('gamepad')
        }
        const rx = gp.axes[2] ?? 0
        const ry = gp.axes[3] ?? 0
        if (Math.abs(rx) > 0.2 || Math.abs(ry) > 0.2) h.orbit(rx * dt * 400, ry * dt * 200)
        const press = (i: number, fn: () => void) => {
          const now = !!gp.buttons[i]?.pressed
          if (now && !padDown[i]) {
            h.inputKind('gamepad')
            fn()
          }
          else if (!now && padDown[i] && i === 0) h.useEnd()
          padDown[i] = now
        }
        press(0, () => h.use())
        press(1, () => h.stow())
        press(5, () => h.toolNext())
        press(7, () => h.itemNext())
        press(3, () => h.openBag())
        press(8, () => h.openMap())
        press(9, () => h.openMenu())
      }
      // ---- รวมเป็นทิศเดียว: touch > จอยเกม > คีย์บอร์ด ----
      if (stick.active) {
        state.moveX = stick.x
        state.moveY = stick.y
      } else if (pad.x || pad.y) {
        const len = Math.max(1, Math.hypot(pad.x, pad.y))
        state.moveX = pad.x / len
        state.moveY = pad.y / len
      } else {
        const x = (key('KeyD', 'ArrowRight') ? 1 : 0) - (key('KeyA', 'ArrowLeft') ? 1 : 0)
        const y = (key('KeyW', 'ArrowUp') ? 1 : 0) - (key('KeyS', 'ArrowDown') ? 1 : 0)
        const len = Math.hypot(x, y) || 1
        // คีย์บอร์ด: แรงโยกระดับเดิน (วิ่งด้วย Shift ผ่าน handlers.run)
        state.moveX = (x / len) * CONTROLS.runFrom
        state.moveY = (y / len) * CONTROLS.runFrom
      }
    },
  }
}
