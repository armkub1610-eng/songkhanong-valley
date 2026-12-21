// ลำดับเหตุการณ์สั้น ๆ ที่เดินตามเวลา (เปลี่ยนโซน เข้าประตู): ทีละขั้น ไม่แตะ DOM/three
export interface Step {
  seconds: number
  start?(): void
  /** k = 0..1 ของขั้นนี้ (ขั้นสุดท้ายของเวลาได้ 1 เสมอ) */
  tick?(k: number): void
  end?(): void
}

/** เฟรมที่กระตุก (เพิ่งโหลดโซน) นับไม่เกินนี้ ภาพจะได้ไม่ข้ามช่วงเปิดจอ */
const MAX_DT = 0.05

export interface Sequence {
  busy(): boolean
  play(steps: Step[]): void
  update(dt: number): void
}

/** กดระหว่างลำดับกำลังเดิน: จำการกดล่าสุดไว้ แล้วทำทันทีที่ลำดับจบ (ไม่ทิ้งการกด) */
export interface TapQueue {
  run(fn: () => void): void
  /** เรียกทุกเฟรมหลังเดินลำดับ */
  flush(): void
}
export function createTapQueue(busy: () => boolean): TapQueue {
  let next: (() => void) | null = null
  return {
    run(fn) {
      if (busy()) next = fn
      else fn()
    },
    flush() {
      if (!next || busy()) return
      const fn = next
      next = null
      fn()
    },
  }
}

export function createSequence(): Sequence {
  let steps: Step[] = []
  let t = -1 // −1 = ขั้นแรกยังไม่เริ่ม
  return {
    busy: () => steps.length > 0,
    play(next) {
      steps = [...next]
      t = -1
    },
    update(dt) {
      let left = Math.min(dt, MAX_DT)
      while (steps.length) {
        const s = steps[0]
        if (t < 0) {
          t = 0
          s.start?.()
        }
        t += left
        if (t < s.seconds) {
          s.tick?.(t / s.seconds)
          return
        }
        left = t - s.seconds
        s.tick?.(1)
        s.end?.()
        steps.shift()
        t = -1
      }
    },
  }
}
