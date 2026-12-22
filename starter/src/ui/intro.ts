// หน้าเล่าเรื่องเต็มจอ (บทนำ) และหน้าถามที่ต้องตอบก่อนเล่นต่อ — ใช้กระดาษชุดเดียวกับหน้าตั้งชื่อ
import { el } from './icons'

interface Page {
  close(): void
}
const button = (testid: string, text: string, tap: () => void, main = false) => {
  const b = el('button', { type: 'button', textContent: text, testid, className: main ? 'paper-main' : '' })
  b.addEventListener('click', tap)
  return b
}
function sheet(root: HTMLElement, testid: string): { card: HTMLElement; close(): void } {
  const card = el('div', { className: 'paper naming-card' })
  const box = el('div', { className: 'naming', testid }, [card])
  box.setAttribute('role', 'dialog')
  root.append(box)
  return { card, close: () => box.remove() }
}
const stack = (buttons: HTMLElement[]) => el('div', { className: 'gift-actions' }, buttons)

/** บทนำทีละหน้า: หน้า askAt ต้องเลือกคำสัญญาก่อนไปต่อ — กดข้ามก่อนถึงหน้านั้น = ไปหน้าเลือกคำสัญญา */
export function createIntro(root: HTMLElement, o: { pages: string[]; askAt: number; promises: string[]; onPromise(which: 1 | 2): void; onDone(): void }): Page {
  const s = sheet(root, 'intro')
  let page = 0
  let asked = false
  const show = () => {
    s.card.dataset.page = String(page + 1)
    s.card.replaceChildren(el('p', { className: 'story-text', textContent: o.pages[page], testid: 'intro-text' }))
    if (page === o.askAt && !asked)
      return s.card.append(
        stack(
          o.promises.map((text, i) =>
            button(`promise-${i + 1}`, text, () => {
              asked = true
              o.onPromise((i + 1) as 1 | 2)
              go(page + 1)
            }),
          ),
        ),
      )
    const last = page === o.pages.length - 1
    s.card.append(el('div', { className: 'naming-foot' }, [last ? el('span') : button('intro-skip', 'ข้าม', () => go(asked ? o.pages.length : o.askAt)), button('intro-next', 'ต่อไป', () => go(page + 1), true)]))
  }
  const go = (to: number) => {
    page = to
    if (page >= o.pages.length) return o.onDone()
    show()
  }
  show()
  return { close: s.close }
}

/** คำถามที่ต้องเลือกข้อใดข้อหนึ่ง (ไม่มีปุ่มปิด) */
export function createChoice(root: HTMLElement, title: string, choices: { id: string; text: string; pick(): void }[]): Page {
  const s = sheet(root, 'choice')
  s.card.append(el('h2', { textContent: title }), stack(choices.map((c) => button(c.id, c.text, c.pick))))
  return { close: s.close }
}
