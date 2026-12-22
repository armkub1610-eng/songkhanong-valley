// หน้าตั้งชื่อตอนเริ่มใหม่ (ART_DIRECTION_V2 5.1): กระดาษครีมทีละหน้า ใช้แป้นพิมพ์ของมือถือ
import { CALENDAR, SEASONS, SEASON_NAME, type Season } from '../data/calendar'
import { RANDOM_NAMES } from '../data/names'
import { cleanFarm, cleanName, cutName, DOG_NAME_DEFAULT, NAME_MAX, type Profile } from '../sim/profile'
import { el } from './icons'

export function createNaming(root: HTMLElement, onDone: (p: Profile) => void, onCancel?: () => void): { close(): void } {
  const draft = { player: '', farm: '', dog: DOG_NAME_DEFAULT, season: 'spring' as Season, day: 1 }
  let page = 0
  const card = el('div', { className: 'paper naming-card' })
  const box = el('div', { className: 'naming', testid: 'naming' }, [card])
  box.setAttribute('role', 'dialog')
  root.append(box)
  const button = (testid: string, text: string, tap: () => void, main = false) => {
    const b = el('button', { type: 'button', textContent: text, testid, className: main ? 'paper-main' : '' })
    b.addEventListener('click', tap)
    return b
  }
  const go = (to: number) => {
    page = to
    draw()
  }
  const foot = (next: HTMLElement) => {
    const review = page === 4
    const back = review ? () => go(0) : page > 0 ? () => go(page - 1) : onCancel
    card.append(el('div', { className: 'naming-foot' }, [...(back ? [button('name-back', review ? 'แก้อีกครั้ง' : 'ย้อนกลับ', back)] : [el('span')]), next]))
  }
  const namePage = (key: 'player' | 'farm' | 'dog', title: string, prefix = '') => {
    const input = el('input', { type: 'text', value: draft[key], testid: `name-${key}`, autocomplete: 'off' })
    input.setAttribute('aria-label', title)
    input.setAttribute('enterkeyhint', 'next')
    const clean = key === 'farm' ? cleanFarm : cleanName
    const submit = () => {
      const v = clean(input.value)
      if (!v) return
      draft[key] = v
      go(page + 1)
    }
    const next = button('name-next', 'ต่อไป', submit, true)
    const sync = () => void (next.disabled = !clean(input.value))
    let composing = false
    const trim = () => {
      // ชื่อสวนยอมให้พิมพ์คำว่า "สวน" นำหน้า แล้วตัดออกตอนกดต่อไป
      const cut = key === 'farm' && input.value.startsWith('สวน') ? `สวน${cutName(input.value.slice(3))}` : cutName(input.value)
      if (cut !== input.value) input.value = cut
      sync()
    }
    input.addEventListener('compositionstart', () => (composing = true))
    input.addEventListener('compositionend', () => {
      composing = false
      trim()
    })
    input.addEventListener('input', () => (composing ? sync() : trim()))
    input.addEventListener('keydown', (e) => {
      e.stopPropagation()
      if (e.key === 'Enter' && !e.isComposing) submit()
    })
    const dice = button('name-random', 'สุ่มชื่อ', () => {
      const list = RANDOM_NAMES[key].filter((n) => n !== input.value)
      input.value = list[Math.floor(Math.random() * list.length)]
      sync()
    })
    sync()
    card.append(
      el('h2', { textContent: title }),
      el('div', { className: 'naming-row' }, [...(prefix ? [el('b', { textContent: prefix })] : []), input, dice]),
      el('small', { textContent: `ไม่เกิน ${NAME_MAX} ตัวอักษร` }),
    )
    foot(next)
  }
  const draw = () => {
    card.replaceChildren()
    if (page === 0) return namePage('player', 'ชื่อของคุณ')
    if (page === 2) return namePage('farm', 'ชื่อฟาร์ม', 'สวน')
    if (page === 3) return namePage('dog', 'ชื่อหมา')
    if (page === 1) {
      const season = el('select', { testid: 'birth-season' }, SEASONS.map((s) => el('option', { value: s, textContent: SEASON_NAME[s] })))
      season.value = draft.season
      season.addEventListener('change', () => (draft.season = season.value as Season))
      const day = el('select', { testid: 'birth-day' }, Array.from({ length: CALENDAR.daysPerSeason }, (_, i) => el('option', { value: String(i + 1), textContent: String(i + 1) })))
      day.value = String(draft.day)
      day.addEventListener('change', () => (draft.day = Number(day.value)))
      card.append(el('h2', { textContent: 'วันเกิด' }), el('div', { className: 'naming-row' }, [el('label', {}, ['ฤดู', season]), el('label', {}, ['วันที่', day])]))
      return foot(button('name-next', 'ต่อไป', () => go(2), true))
    }
    const row = (label: string, value: string) => el('div', { className: 'naming-fact' }, [el('span', { textContent: label }), el('b', { textContent: value })])
    card.append(
      el('h2', { textContent: 'ใช้ชื่อนี้ใช่ไหม' }),
      row('ชื่อ', draft.player),
      row('วันเกิด', `${SEASON_NAME[draft.season]} ${draft.day}`),
      row('ฟาร์ม', `สวน${draft.farm}`),
      row('หมา', draft.dog),
    )
    foot(button('name-done', 'เริ่มเลย', () => onDone({ player: draft.player, farm: draft.farm, dog: draft.dog, birthday: { season: draft.season, day: draft.day } }), true))
  }
  draw()
  return { close: () => box.remove() }
}
