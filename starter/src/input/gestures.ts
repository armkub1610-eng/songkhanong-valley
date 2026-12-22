// ตัวรู้จำท่าทาง touch บนฉาก (HARVEST_PLAN 3.0) — ตรรกะล้วน ไม่แตะ DOM (ทดสอบด้วย unit test)
// ฝั่งจอย: จอยอนาล็อกลอย · ฝั่งกล้อง: แตะ = ชี้สิ่งในฉาก, ลาก = หมุนกล้อง, สองนิ้ว = ซูม, แตะสองครั้ง = กล้องกลับหลัง
import { CONTROLS } from '../data/controls'

export interface GestureEvents {
  /** แกนจอย −1..1 (x ขวา, y ขึ้น = เดินหน้า) และศูนย์กลางวงแหวน; active=false เมื่อปล่อยนิ้ว */
  stick(x: number, y: number, active: boolean, originX: number, originY: number): void
  /** แตะสั้นบนฉาก (ทั้งสองฝั่ง) — ใช้ชี้คน สัตว์ ของ โดยตรง */
  tap(x: number, y: number): void
  orbit(dx: number, dy: number): void
  pinch(factor: number): void
  /** ยกนิ้วออกจากการบีบ (เหลือนิ้วบนฝั่งกล้องไม่ถึงสอง) */
  pinchEnd?(): void
  doubleTap(): void
}

interface Touch {
  id: number
  side: 'stick' | 'camera'
  startX: number
  startY: number
  x: number
  y: number
  startT: number
  dragging: boolean
}

export class GestureRecognizer {
  private touches = new Map<number, Touch>()
  private stickId = -1
  private lastTap = { t: -1e9, x: 0, y: 0 }
  private pinchDist = 0
  /** true = สลับมือ: จอยอยู่ฝั่งขวา */
  mirrored = false

  constructor(
    private ev: GestureEvents,
    private width: () => number,
  ) {}

  private cameras(): Touch[] {
    return [...this.touches.values()].filter((t) => t.side === 'camera')
  }

  private onStickSide(x: number): boolean {
    const w = this.width()
    return this.mirrored ? x > w * (1 - CONTROLS.split) : x < w * CONTROLS.split
  }

  down(id: number, x: number, y: number, t: number): void {
    // สองนิ้วลงแทบพร้อมกันคร่อมกลางจอ = ตั้งใจบีบซูม ไม่ใช่เดิน
    const other = this.touches.size === 1 ? [...this.touches.values()][0] : null
    const together = !!other && !other.dragging && t - other.startT <= CONTROLS.pinchTogetherMs && (other.side === 'stick') !== this.onStickSide(x)
    if (together && other.side === 'stick') {
      other.side = 'camera'
      this.stickId = -1
      this.ev.stick(0, 0, false, other.startX, other.startY)
    }
    const side = !together && this.onStickSide(x) && this.stickId < 0 ? 'stick' : 'camera'
    this.touches.set(id, { id, side, startX: x, startY: y, x, y, startT: t, dragging: false })
    if (side === 'stick') {
      this.stickId = id
      this.ev.stick(0, 0, true, x, y) // จอยย้ายมาใต้นิ้วทันที — แตะสั้นฝั่งจอยยังใช้ชี้ของในฉากได้
      return
    }
    const c = this.cameras()
    if (c.length === 2) {
      this.pinchDist = Math.hypot(c[0].x - c[1].x, c[0].y - c[1].y)
      for (const o of c) o.dragging = true // สองนิ้ว = ซูม ไม่นับเป็นแตะ
    }
  }

  move(id: number, x: number, y: number): void {
    const p = this.touches.get(id)
    if (!p) return
    const dx = x - p.x
    const dy = y - p.y
    p.x = x
    p.y = y
    if (!p.dragging && Math.hypot(x - p.startX, y - p.startY) > CONTROLS.tap.movePx) p.dragging = true
    if (id === this.stickId) {
      const S = CONTROLS.stick
      let ax = (x - p.startX) / S.radius
      let ay = (y - p.startY) / S.radius
      const len = Math.hypot(ax, ay)
      if (len > 1) {
        ax /= len
        ay /= len
      }
      // deadzone แบบ radial แล้วยืดช่วงที่เหลือให้เต็ม 0..1
      const m = Math.min(1, len)
      const k = m <= S.deadzone ? 0 : (m - S.deadzone) / (1 - S.deadzone) / m
      this.ev.stick(ax * k, -ay * k, true, p.startX, p.startY)
      return
    }
    const c = this.cameras()
    if (c.length >= 2) {
      const d = Math.hypot(c[0].x - c[1].x, c[0].y - c[1].y)
      if (this.pinchDist > 0 && d > 0) this.ev.pinch(this.pinchDist / d)
      this.pinchDist = d
      return
    }
    if (p.dragging) this.ev.orbit(dx, dy)
  }

  up(id: number, x: number, y: number, t: number): void {
    const p = this.touches.get(id)
    if (!p) return
    this.touches.delete(id)
    if (id === this.stickId) {
      this.stickId = -1
      this.ev.stick(0, 0, false, p.startX, p.startY)
    } else this.endPinch()
    if (p.dragging || t - p.startT > CONTROLS.tap.maxMs) return
    const last = this.lastTap
    if (
      p.side === 'camera' &&
      t - last.t <= CONTROLS.doubleTapMs &&
      Math.hypot(x - last.x, y - last.y) <= CONTROLS.doubleTapPx
    ) {
      this.lastTap = { t: -1e9, x: 0, y: 0 }
      this.ev.doubleTap()
      return
    }
    if (p.side === 'camera') this.lastTap = { t, x, y }
    this.ev.tap(x, y)
  }

  cancel(id: number): void {
    const p = this.touches.get(id)
    if (!p) return
    this.touches.delete(id)
    if (id === this.stickId) {
      this.stickId = -1
      this.ev.stick(0, 0, false, p.startX, p.startY)
    }
    this.endPinch()
  }

  private endPinch(): void {
    if (this.cameras().length >= 2 || this.pinchDist === 0) return
    this.pinchDist = 0
    this.ev.pinchEnd?.()
  }

  /** ปล่อยทุกนิ้ว (สลับแท็บ/หมุนจอ/มีสายเข้า) */
  releaseAll(): void {
    for (const id of [...this.touches.keys()]) this.cancel(id)
  }

  get activeTouches(): number {
    return this.touches.size
  }
}
