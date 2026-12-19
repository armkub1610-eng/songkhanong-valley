import { FIXED_DT } from '../data/player'

export interface LoopHooks {
  /** ก้าว sim/physics คงที่ 60 Hz */
  fixed(dt: number): void
  /** วาดภาพ; alpha = สัดส่วนระหว่างก้าวล่าสุดกับก้าวถัดไป (ใช้ interpolate) */
  frame(alpha: number, dt: number, time: number): void
}

export interface Loop {
  start(): void
  stop(): void
  fps(): number
  /** เดินลูปด้วยมือ (ใช้ในเทสต์) */
  advance(seconds: number): void
}

export function createLoop(hooks: LoopHooks): Loop {
  let raf = 0
  let last = 0
  let acc = 0
  let time = 0
  let fps = 60

  function advance(dt: number) {
    acc += Math.min(dt, 0.25) // กันหมุนวนเมื่อแท็บหลับ
    while (acc >= FIXED_DT) {
      hooks.fixed(FIXED_DT)
      acc -= FIXED_DT
    }
    time += dt
    hooks.frame(acc / FIXED_DT, dt, time)
  }

  function tick(now: number) {
    raf = requestAnimationFrame(tick)
    const dt = last ? (now - last) / 1000 : FIXED_DT
    last = now
    if (dt > 0) fps += (1 / dt - fps) * 0.05
    advance(dt)
  }

  return {
    start() {
      if (!raf) {
        last = 0
        raf = requestAnimationFrame(tick)
      }
    },
    stop() {
      cancelAnimationFrame(raf)
      raf = 0
    },
    fps: () => fps,
    advance(seconds) {
      let left = seconds
      while (left > 0) {
        const step = Math.min(left, 1 / 30)
        advance(step)
        left -= step
      }
    },
  }
}
