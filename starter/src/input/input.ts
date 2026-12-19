// อินพุตเฟส 0: คีย์บอร์ด + เมาส์ (เฟส 1 จะแทนด้วย action map เดียวที่รวม touch/จอยเกม)
export interface InputState {
  /** แกนเดิน −1..1 (x ขวา, y หน้า) */
  moveX: number
  moveY: number
  run: boolean
}

export interface InputEvents {
  onInteract(): void
  onToolKey(index: number): void
  onResetCamera(): void
  onOrbit(dx: number, dy: number): void
  onZoom(factor: number): void
  onTap(clientX: number, clientY: number): void
}

export function createInput(canvas: HTMLElement, ev: InputEvents): { state: InputState; releaseAll(): void } {
  const state: InputState = { moveX: 0, moveY: 0, run: false }
  const down = new Set<string>()

  const refresh = () => {
    const x = (down.has('KeyD') || down.has('ArrowRight') ? 1 : 0) - (down.has('KeyA') || down.has('ArrowLeft') ? 1 : 0)
    const y = (down.has('KeyW') || down.has('ArrowUp') ? 1 : 0) - (down.has('KeyS') || down.has('ArrowDown') ? 1 : 0)
    const len = Math.hypot(x, y) || 1
    state.moveX = x / len
    state.moveY = y / len
    state.run = down.has('ShiftLeft') || down.has('ShiftRight')
  }

  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
    if (e.repeat) return
    down.add(e.code)
    refresh()
    if (e.code === 'KeyE' || e.code === 'Space') ev.onInteract()
    else if (e.code === 'KeyR') ev.onResetCamera()
    else if (/^Digit[1-4]$/.test(e.code)) ev.onToolKey(Number(e.code.slice(5)) - 1)
  })
  window.addEventListener('keyup', (e) => {
    down.delete(e.code)
    refresh()
  })
  const releaseAll = () => {
    down.clear()
    refresh()
  }
  window.addEventListener('blur', releaseAll)
  document.addEventListener('visibilitychange', () => document.hidden && releaseAll())

  let dragId = -1
  let lastX = 0
  let lastY = 0
  let moved = 0
  canvas.addEventListener('pointerdown', (e) => {
    dragId = e.pointerId
    lastX = e.clientX
    lastY = e.clientY
    moved = 0
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== dragId) return
    const dx = e.clientX - lastX
    const dy = e.clientY - lastY
    lastX = e.clientX
    lastY = e.clientY
    moved += Math.abs(dx) + Math.abs(dy)
    if (moved > 6) ev.onOrbit(dx, dy)
  })
  const end = (e: PointerEvent) => {
    if (e.pointerId !== dragId) return
    dragId = -1
    if (moved <= 6 && e.type === 'pointerup') ev.onTap(e.clientX, e.clientY)
  }
  canvas.addEventListener('pointerup', end)
  canvas.addEventListener('pointercancel', end)
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      // ต้นฉบับ: ล้อเมาส์ซูมแบบ exp จำกัดครั้งละ ±0.32
      ev.onZoom(Math.exp(Math.min(0.32, Math.max(-0.32, e.deltaY * (e.deltaMode ? 0.032 : 0.0015)))))
    },
    { passive: false },
  )
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  return { state, releaseAll }
}
