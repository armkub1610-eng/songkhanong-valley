// ม่านเปลี่ยนฉาก (วงกลมครีม / จางครีม / จางดำ) และป้ายชื่อโซน — div เดียว ไม่สร้างของหนัก
import { TRANSITION } from '../data/transition'
import { el } from './icons'

export type Shade = 'circle' | 'cream' | 'dark'

export interface Curtain {
  /** k = 0 เปิดโล่ง … 1 ปิดสนิท; x,y = จุดศูนย์กลางวงกลม (พิกเซลจอ) */
  set(shade: Shade, k: number, x?: number, y?: number): void
  /** กันปุ่มและการแตะระหว่างเปลี่ยนฉาก */
  lock(on: boolean): void
  banner(name: string, still: boolean): void
}

/** ม่านรับนิ้วทั้งจอระหว่างเปลี่ยนฉาก: ถ้าแตะตรงปุ่มกระเป๋า/แผนที่/เมนู ส่งต่อให้ปุ่ม (เกมจำไว้เปิดตอนฉากว่าง) */
function passNav(e: PointerEvent): void {
  for (const n of document.elementsFromPoint(e.clientX, e.clientY)) {
    const b = n.closest<HTMLElement>('.hud-top .hud-btn')
    if (b) return b.click()
  }
}

export function createCurtain(): Curtain {
  const veil = el('div', { className: 'curtain', testid: 'curtain' })
  const sign = el('div', { className: 'zone-banner', testid: 'zone-banner' })
  sign.setAttribute('role', 'status')
  sign.hidden = true
  document.body.append(veil, sign)
  let timer = 0
  return {
    set(shade, k, x = innerWidth / 2, y = innerHeight / 2) {
      veil.dataset.shade = shade
      if (shade === 'circle') {
        const full = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
        const r = full * (1 - k)
        veil.style.opacity = k > 0 ? '1' : '0'
        veil.style.background = `radial-gradient(circle at ${x.toFixed(0)}px ${y.toFixed(0)}px, transparent ${r.toFixed(1)}px, var(--curtain-cream) ${(r + 1.5).toFixed(1)}px)`
      } else {
        veil.style.background = ''
        veil.style.opacity = String(k)
      }
    },
    lock(on) {
      veil.onpointerdown = on ? passNav : null
      veil.style.pointerEvents = on ? 'auto' : 'none'
    },
    banner(name, still) {
      sign.textContent = name
      sign.hidden = true
      void sign.offsetWidth // เริ่ม animation ใหม่ทุกครั้ง
      sign.dataset.still = still ? '1' : '0'
      sign.hidden = false
      clearTimeout(timer)
      timer = window.setTimeout(() => (sign.hidden = true), TRANSITION.bannerHold * 1000 + 600)
    },
  }
}
