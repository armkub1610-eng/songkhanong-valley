// หน้าของงานนอกไร่: สาวเบ็ด สมุดปลา อู่ช่างบูรณ์ — รับข้อมูลที่คำนวณแล้ว ไม่แตะสถานะเกม
import { FISHING } from '../data/gather'
import { createReel, stepReel } from '../sim/fishing'
import { el } from './icons'

/** มินิเกมแรงตึง: กดค้าง (ปุ่ม Space หรือจอย) เพื่อสาว ปล่อยเพื่อผ่อน — เลิกเองเมื่อหน้าถูกปิด */
export function renderReel(body: HTMLElement, rod: number, onDone: (won: boolean) => void): void {
  const needle = el('i', { className: 'reel-needle', testid: 'reel-needle' })
  const bar = el('div', { className: 'reel-bar' }, [needle])
  bar.style.background = `linear-gradient(to right,#c8d1dd ${FISHING.greenFrom}%,#56c982 ${FISHING.greenFrom}% ${FISHING.greenTo}%,#f69768 ${FISHING.greenTo}%)`
  const progress = el('progress', { max: 100, value: 0, testid: 'reel-progress' })
  progress.setAttribute('aria-label', 'สาวได้แล้ว')
  const left = el('small', {})
  const pullBtn = el('button', { type: 'button', textContent: 'กดค้างเพื่อสาวสาย', testid: 'reel-pull', className: 'reel-pull' })
  body.append(el('p', { textContent: 'รักษาแรงตึงให้อยู่ในช่วงสีเขียว ตึงเกินสายขาด' }), bar, progress, left, pullBtn)
  let touch = false
  let key = false
  pullBtn.addEventListener('pointerdown', (e) => {
    pullBtn.setPointerCapture(e.pointerId)
    touch = true
  })
  pullBtn.addEventListener('lostpointercapture', () => (touch = false))
  pullBtn.addEventListener('contextmenu', (e) => e.preventDefault())
  const onKey = (e: KeyboardEvent) => {
    if (e.code !== 'Space') return
    e.preventDefault()
    e.stopPropagation()
    key = e.type === 'keydown'
  }
  window.addEventListener('keydown', onKey, true)
  window.addEventListener('keyup', onKey, true)
  let reel = createReel()
  let last = performance.now()
  const tick = (now: number) => {
    const open = bar.isConnected && bar.offsetParent !== null
    const pull = touch || key || !!navigator.getGamepads?.()[0]?.buttons[0]?.pressed
    const r = open ? stepReel(reel, pull, Math.min(0.1, Math.max(0, now - last) / 1000), rod) : { reel, done: -1 as const }
    last = now
    reel = r.reel
    if (!open || r.done) {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('keyup', onKey, true)
      if (open) onDone(r.done > 0)
      return
    }
    needle.style.left = `${Math.min(100, reel.tension)}%`
    progress.value = reel.progress
    left.textContent = `เหลือ ${Math.ceil(FISHING.seconds - reel.time)} วินาที`
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

export interface Card {
  id: string
  icon: string
  name: string
  note: string
  /** ปุ่มขวา (ไม่มี = แสดงอย่างเดียว) */
  button?: { label: string; enabled: boolean; run(): void }
  /** แสดงเป็นเงา (ยังไม่เคยได้) */
  dim?: boolean
}
export function renderCards(body: HTMLElement, cards: Card[]): void {
  for (const c of cards) {
    const img = el('img', { src: c.icon, alt: '', className: 'hud-pic' })
    if (c.dim) img.style.filter = 'brightness(0) opacity(0.35)'
    const kids: Node[] = [img, el('div', {}, [el('b', { textContent: c.name }), el('br'), el('small', { textContent: c.note })])]
    if (c.button) {
      const b = el('button', { type: 'button', textContent: c.button.label, testid: `card-${c.id}` })
      b.dataset.afford = c.button.enabled ? '1' : '0'
      b.addEventListener('click', c.button.run)
      kids.push(b)
    }
    body.append(el('div', { className: 'hud-card', testid: `row-${c.id}` }, kids))
  }
}
