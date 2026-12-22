// ชั้น UI ที่ลอยเหนือฉากเป็นครั้งคราว: กล่องบทสนทนา, แผ่นเมนู/กระเป๋า, วงแหวนจอยลอย
import { CONTROLS } from '../data/controls'
import { TEXT_PAUSE, TEXT_SPEED, type TextSpeed } from '../data/voices'
import { isKeyClick, el } from './icons'

// ---------- กล่องบทสนทนา ----------
export interface DialogueLook {
  face?: string
  portrait?: string
  /** true = ภาพเต็มตัวจากโมเดล ต้องขยายให้เห็นแค่หัวไหล่ */
  fullBody?: boolean
  heart?: string
  /** ชื่อและบทบาทของคนพูดบรรทัดนี้ (ฉากที่คุยกันหลายคน) */
  name?: string
  role?: string
  /** id คนพูด (เสียงติ๊ดตอนตัวอักษรไหล) */
  voice?: string
}
export interface DialogueOptions {
  speed(): TextSpeed
  /** ตัวอักษรโผล่ (ไม่เรียกตอนเว้นวรรค/เครื่องหมาย และอย่างมากทุก 2 ตัว) */
  onLetter(voice: string): void
}
export interface Dialogue {
  /** look: รูปหน้า (URL จาก registry) สีหน้า และสีหัวใจของคู่จีบ — เปลี่ยนตามบรรทัดได้ด้วย setFace */
  /** lineLooks: สีหน้า/รูปหน้าของแต่ละบรรทัด (ตามช่อง face ของบท) — ไม่ระบุใช้ look เดียวทั้งกล่อง */
  open(name: string, role: string, lines: string[], look?: DialogueLook, lineLooks?: DialogueLook[]): void
  setFace(look: DialogueLook): void
  /** แตะ: ถ้าตัวหนังสือยังไหลอยู่ให้แสดงครบ ไม่งั้นไปบรรทัดถัดไป/ปิด — คืน true ถ้ากล่องยังเปิดอยู่ */
  advance(): boolean
  close(): void
  isOpen(): boolean
  update(dt: number): void
}

// ภาษาไทยต้องตัดทีละกลุ่มตัวอักษร สระและวรรณยุกต์ไม่ลอยแยกจากพยัญชนะ
const segmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter('th', { granularity: 'grapheme' }) : null
export const graphemes = (text: string): string[] => (segmenter ? [...segmenter.segment(text)].map((s) => s.segment) : Array.from(text))
const LETTER = /[\p{L}\p{N}]/u

export function createDialogue(root: HTMLElement, onClose: () => void, opts?: DialogueOptions): Dialogue {
  const name = el('b', { testid: 'dialogue-name' })
  const role = el('small', { testid: 'dialogue-role' })
  const text = el('p', { testid: 'dialogue-text' })
  const more = el('span', { className: 'hud-dialogue-more', textContent: '▾' })
  const face = el('img', { alt: '', testid: 'dialogue-face' })
  face.hidden = true
  const frame = el('span', { className: 'hud-dialogue-face' }, [face])
  const heart = el('span', { className: 'hud-dialogue-heart', testid: 'dialogue-heart' })
  const box = el('div', { className: 'hud-dialogue paper', testid: 'dialogue' }, [frame, el('div', { className: 'hud-dialogue-name' }, [name, role]), text, more, heart])
  let voice = ''
  const setLook = (look: DialogueLook = {}) => {
    box.dataset.face = look.face ?? 'normal'
    if (look.name !== undefined) {
      name.textContent = look.name
      role.textContent = look.role ?? ''
    }
    if (look.portrait) {
      if (face.getAttribute('src') !== look.portrait) face.src = look.portrait
      frame.dataset.full = look.fullBody ? '1' : '0'
      face.hidden = false
    } else face.hidden = true
    box.dataset.portrait = look.portrait ? '1' : '0'
    heart.dataset.heart = look.heart ?? ''
    heart.textContent = look.heart ? '♥' : ''
    voice = look.voice ?? ''
  }
  box.setAttribute('role', 'dialog')
  box.setAttribute('aria-live', 'polite')
  box.hidden = true
  root.append(box)
  let lines: string[] = []
  let looks: DialogueLook[] = []
  let baseLook: DialogueLook | undefined
  let index = 0
  /** ตัวอักษรของบรรทัดนี้ จำนวนที่โผล่แล้ว และเวลาที่สะสมไว้ */
  let letters: string[] = []
  let shown = 0
  let wait = 0
  let sinceBlip = 0
  const startLine = () => {
    letters = graphemes(lines[index] ?? '')
    shown = 0
    wait = 0
    sinceBlip = 2
    text.textContent = ''
    more.hidden = letters.length > 0
  }
  const d: Dialogue = {
    setFace: setLook,
    open(n, r, l, look, perLine) {
      looks = perLine ?? []
      baseLook = look
      name.textContent = n
      role.textContent = r
      setLook(looks[0] ?? look)
      lines = l
      index = 0
      startLine()
      box.hidden = false
    },
    advance() {
      if (box.hidden) return false
      if (shown < letters.length) {
        shown = letters.length
        text.textContent = letters.join('')
        more.hidden = false
        return true
      }
      index++
      if (index >= lines.length) {
        d.close()
        return false
      }
      startLine()
      setLook(looks[index] ?? baseLook) // รูปหน้าเปลี่ยนตามบรรทัด
      return true
    },
    close() {
      if (box.hidden) return
      box.hidden = true
      onClose()
    },
    isOpen: () => !box.hidden,
    update(dt) {
      if (box.hidden) return
      if (shown >= letters.length) return
      const perSec = TEXT_SPEED[opts?.speed() ?? 'mid']
      if (perSec === Infinity) shown = letters.length
      else {
        wait -= dt
        while (wait <= 0 && shown < letters.length) {
          const c = letters[shown++]
          wait += 1 / perSec
          sinceBlip++
          if (LETTER.test(c)) {
            if (sinceBlip >= 2) {
              sinceBlip = 0
              opts?.onLetter(voice)
            }
          } else wait += c === ' ' ? TEXT_PAUSE.space : TEXT_PAUSE.end
        }
      }
      text.textContent = letters.slice(0, shown).join('')
      more.hidden = shown < letters.length
    },
  }
  box.addEventListener('click', () => d.advance())
  return d
}

// ---------- แผ่นเมนู (กระเป๋า / เมนูหลัก) ----------
export interface Panel {
  /** sheet = แผ่นเลื่อนขึ้นจากล่าง (กระเป๋า) สูงไม่เกิน 60% ของจอแนวนอน เห็นตัวละครด้านบน */
  open(title: string, build: (body: HTMLElement) => void, sheet?: boolean, look?: string): void
  close(): void
  isOpen(): boolean
}

export function createPanel(root: HTMLElement, onChange: (open: boolean) => void): Panel {
  const title = el('h2', { testid: 'panel-title' })
  const body = el('div', { className: 'hud-panel-body' })
  const closeBtn = el('button', { type: 'button', textContent: 'ปิด', testid: 'panel-close' })
  const card = el('div', { className: 'hud-panel', testid: 'panel' }, [el('div', { className: 'hud-panel-head' }, [title, closeBtn]), body])
  card.setAttribute('role', 'dialog')
  const backdrop = el('div', { className: 'hud-backdrop', testid: 'panel-backdrop' }, [card])
  backdrop.hidden = true
  root.append(backdrop)
  let pushed = false
  // แผ่นอาจเปิดขึ้นมาใต้นิ้วที่ยังกดปุ่ม HUD อยู่: click ที่ตามมาตอนยกนิ้วต้องไม่ไปโดนปุ่มในแผ่น
  // → รับ click ได้หลังมีการแตะใหม่บนแผ่นเท่านั้น (detail 0 = กดจากคีย์บอร์ด/โปรแกรมอ่านจอ ผ่านได้)
  let armed = false
  backdrop.addEventListener('pointerdown', () => (armed = true), true)
  backdrop.addEventListener(
    'click',
    (e) => {
      if (armed || isKeyClick(e)) return
      e.stopPropagation()
      e.preventDefault()
    },
    true,
  )
  const p: Panel = {
    open(t, build, sheet = false, look = '') {
      backdrop.dataset.look = look
      backdrop.dataset.sheet = sheet ? '1' : '0'
      // วาดแผ่นเดิมซ้ำ (เช่นแตะช่องในกระเป๋า) ต้องอยู่ตำแหน่งเลื่อนเดิม; เปิดแผ่นใหม่เริ่มบนสุด
      const top = !backdrop.hidden && title.textContent === t ? card.scrollTop : 0
      title.textContent = t
      body.replaceChildren()
      build(body)
      const fresh = backdrop.hidden
      backdrop.hidden = false
      card.scrollTop = top
      if (fresh) {
        armed = false
        // ปุ่มย้อนกลับของ Android ปิดเมนู ไม่ออกจากเกม
        history.pushState({ panel: true }, '')
        pushed = true
        onChange(true)
      }
    },
    close() {
      if (backdrop.hidden) return
      backdrop.hidden = true
      if (pushed) {
        pushed = false
        history.back()
      }
      onChange(false)
    },
    isOpen: () => !backdrop.hidden,
  }
  closeBtn.addEventListener('click', () => p.close())
  // แตะนอกกรอบเพื่อปิด (ฟัง pointerdown ไม่ใช่ click — click ที่ตามหลังการกดปุ่มเปิดจะไม่ปิดแผ่นเอง)
  backdrop.addEventListener('pointerdown', (e) => e.target === backdrop && p.close())
  window.addEventListener('popstate', () => {
    if (!backdrop.hidden) {
      pushed = false
      backdrop.hidden = true
      onChange(false)
    }
  })
  return p
}

// ---------- วงจอย (จาง ๆ ที่มุมล่างตลอด แตะแล้วย้ายไปใต้นิ้ว ปล่อยแล้วกลับที่เดิม) ----------
export interface StickRing {
  set(active: boolean, x: number, y: number, ax: number, ay: number): void
  enabled: boolean
}

/** วงกลมพิกเซล: เส้นนอกเข้ม ขอบ เนื้อใน (px ของภาพ = 2 px จอ) */
function disc(size: number, edge: number, colors: [string, string, string], line = false): string {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const d = size / 2 - Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2)
      if (d < 0) continue
      g.fillStyle = colors[d < 1 || (line && d >= edge && d < edge + 1) ? 0 : d < edge ? 1 : 2]
      g.fillRect(x, y, 1, 1)
    }
  return `url(${c.toDataURL()})`
}

export function createStickRing(root: HTMLElement): StickRing {
  const knob = el('div', { className: 'hud-stick-knob' })
  const ring = el('div', { className: 'hud-stick', testid: 'stick' }, [knob])
  ring.style.setProperty('--stick-size', `${CONTROLS.stick.radius * 2}px`)
  ring.style.setProperty('--stick-idle', String(CONTROLS.stick.idleOpacity))
  ring.style.setProperty('--stick-opacity', String(CONTROLS.stick.ringOpacity))
  ring.style.setProperty('--stick-fade', `${CONTROLS.stick.ringFadeMs}ms`)
  ring.style.setProperty('--disc', disc(CONTROLS.stick.radius, 6, ['#4a3216', '#ffe9b8', '#3a260f73'], true))
  knob.style.setProperty('--disc', disc(26, 4, ['#4a3216', '#ffffff', '#f0b060']))
  ring.dataset.active = '0'
  root.append(ring)
  const r: StickRing = {
    enabled: true,
    set(active, x, y, ax, ay) {
      ring.dataset.active = active && r.enabled ? '1' : '0'
      ring.style.left = active ? `${x - CONTROLS.stick.radius}px` : ''
      ring.style.top = active ? `${y - CONTROLS.stick.radius}px` : ''
      ring.style.right = ring.style.bottom = active ? 'auto' : ''
      knob.style.transform = `translate(${ax * CONTROLS.stick.radius}px, ${-ay * CONTROLS.stick.radius}px)`
    },
  }
  return r
}
