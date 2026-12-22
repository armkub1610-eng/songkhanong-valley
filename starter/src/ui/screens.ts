// หน้าจอในเมนู: เมนูรวม สมุดชาวบ้าน ปฏิทิน สรุปฟาร์ม ของที่ส่ง พยากรณ์อากาศ และหน้าเริ่มเกม
// ทุกหน้ารับข้อมูลที่คำนวณแล้ว วาดเป็น DOM อย่างเดียว ไม่แตะสถานะเกม
import { festivalWhere } from '../sim/festival'
import {  } from '../data/town'
import { FESTIVALS } from '../data/festivals'
import { CALENDAR, SEASONS, SEASON_NAME, WEEKDAY_NAME, type Season } from '../data/calendar'
import { GIFT_PREFS, GIFT_REACTION, type GiftLevel } from '../data/gifts'
import { VILLAGERS } from '../data/town'
import { fullscreenButton } from './fullscreen'
import { el } from './icons'

const img = (src: string | undefined, className = 'hud-pic') => {
  const i = el('img', { alt: '', className })
  if (src) i.src = src
  return i
}

// ---------- เมนูรวม ----------
export interface MenuEntry {
  id: string
  label: string
  icon: string
  open: () => void
}
export function renderMenu(body: HTMLElement, entries: MenuEntry[]): void {
  body.append(
    el(
      'div',
      { className: 'menu-grid' },
      entries.map((e) => {
        const b = el('button', { type: 'button', testid: `menu-${e.id}` }, [img(e.icon), el('span', { textContent: e.label })])
        // 14 ปุ่มต้องพอดีจอ 844×390 โดยไม่เลื่อน แม้ป้ายยาวขึ้นสองบรรทัด
        Object.assign(b.style, { minHeight: '76px', padding: '2px', gap: '2px', lineHeight: '1.25' })
        Object.assign((b.firstElementChild as HTMLElement).style, { width: '28px', height: '28px' })
        b.addEventListener('click', e.open)
        return b
      }),
    ),
  )
}

/** ปุ่มกลับไปหน้าก่อน (วางบนสุดของหน้าในเมนู) */
export function backButton(onBack: () => void, label = '‹ เมนู'): HTMLElement {
  const b = el('button', { type: 'button', textContent: label, testid: 'screen-back', className: 'screen-back' })
  b.addEventListener('click', onBack)
  return b
}

// ---------- สมุดชาวบ้าน ----------
export interface PersonInfo {
  id: string
  name: string
  role: string
  met: boolean
  /** สีหัวใจ (เฉพาะคู่จีบ — คนอื่นไม่มี) */
  heart?: string
  points: number
  /** ความสนิท 0–1 สำหรับแถบมิตรภาพของคนที่ไม่ใช่คู่จีบ */
  friendship: number
  /** อยู่ที่ไหนตอนนี้ */
  place: string
  talkedToday: boolean
  giftedToday: boolean
  /** ของที่เคยให้ → ระดับความชอบ */
  gifts: { name: string; level: GiftLevel }[]
  /** วันนี้ไปไหนบ้าง (เวลา · สถานที่) */
  plan: string[]
}
/** คู่จีบ = หัวใจสี · คนอื่น = แถบมิตรภาพเรียบ ๆ ไม่มีหัวใจและไม่บอกแต้ม */
export function closenessMark(p: { heart?: string; friendship: number }): HTMLElement {
  const s = el('span', { className: p.heart ? 'hud-dialogue-heart' : 'friend-bar' })
  if (p.heart) {
    s.textContent = '♥'
    s.dataset.heart = p.heart
  } else {
    const fill = el('i')
    fill.style.width = `${Math.round(Math.min(1, Math.max(0, p.friendship)) * 100)}%`
    s.setAttribute('role', 'img')
    s.setAttribute('aria-label', 'แถบมิตรภาพ')
    s.append(fill)
  }
  return s
}
export function birthdayText(id: string): string | null {
  const b = GIFT_PREFS[id]?.birthday
  return b ? `${SEASON_NAME[b.season]} ${b.day}` : null
}
export function renderPeople(body: HTMLElement, people: PersonInfo[], portrait: (id: string) => { url: string; bust: boolean } | undefined, onPick: (id: string) => void): void {
  const met = people.filter((p) => p.met).length
  body.append(el('p', { textContent: `รู้จักแล้ว ${met}/${people.length} คน`, testid: 'people-count' }))
  const pending: [HTMLImageElement, string][] = []
  const grid = el('div', { className: 'people-grid' })
  for (const p of people) {
    const face = img(undefined, 'people-face')
    pending.push([face, p.id])
    const b = el('button', { type: 'button', testid: `person-${p.id}`, className: 'people-card' }, [
      face,
      el('span', {}, [
        el('b', { textContent: p.name }),
        ...(p.heart ? [closenessMark(p)] : []),
        el('small', { textContent: p.met ? p.role : 'ยังไม่ได้คุย' }),
        ...(!p.heart && p.met ? [closenessMark(p)] : []),
      ]),
    ])
    b.dataset.met = p.met ? '1' : '0'
    b.addEventListener('click', () => onPick(p.id))
    grid.append(b)
  }
  body.append(grid)
  // วาดรูปหน้าทีละคนต่อเฟรม ไม่ให้หน้าค้างตอนเปิด
  const next = () => {
    const job = pending.shift()
    if (!job || !grid.isConnected) return
    const p = portrait(job[1])
    if (p) {
      job[0].src = p.url
      if (!p.bust) job[0].dataset.full = '1'
    }
    requestAnimationFrame(next)
  }
  requestAnimationFrame(next)
}
export function renderPerson(body: HTMLElement, p: PersonInfo, face: string | undefined): void {
  const line = (label: string, value: string, testid?: string) => el('p', { testid }, [el('b', { textContent: `${label} ` }), value])
  const birthday = birthdayText(p.id)
  body.append(
    el('div', { className: 'person-page' }, [
      img(face, 'people-face big'),
      el('div', {}, [
        line('งาน', p.role),
        ...(birthday ? [line('วันเกิด', birthday)] : []),
        line('ตอนนี้อยู่', p.place, 'person-place'),
        ...(p.met && p.plan.length ? [line('แผนวันนี้', p.plan.join(' · '), 'person-plan')] : []),
        line('วันนี้', `${p.talkedToday ? 'คุยแล้ว' : 'ยังไม่ได้คุย'} · ${p.giftedToday ? 'ให้ของแล้ว' : 'ยังไม่ได้ให้ของ'}`),
        p.heart ? el('p', { testid: 'person-closeness' }, [el('b', { textContent: 'ความสนิท ' }), closenessMark(p), ` ${p.points} แต้ม`]) : el('p', { testid: 'person-closeness' }, [el('b', { textContent: 'มิตรภาพ ' }), closenessMark(p)]),
      ]),
    ]),
    el('h3', { textContent: 'ของที่เคยให้' }),
    el('p', { testid: 'person-gifts', textContent: p.gifts.length ? p.gifts.map((g) => `${g.name} (${GIFT_REACTION[g.level].label})`).join(' · ') : 'ยังไม่เคยให้ของ' }),
  )
}

// ---------- ปฏิทิน ----------
export interface CalendarDay {
  day: number
  festival?: string
  birthdays: string[]
}
/** วันของฤดู: เทศกาลและวันเกิดชาวบ้าน */
export function calendarDays(season: Season): CalendarDay[] {
  return Array.from({ length: CALENDAR.daysPerSeason }, (_, i) => {
    const day = i + 1
    return {
      day,
      festival: FESTIVALS.find((f) => f.season === season && f.day === day)?.name,
      birthdays: VILLAGERS.filter((v) => GIFT_PREFS[v.id]?.birthday.season === season && GIFT_PREFS[v.id]?.birthday.day === day).map((v) => v.name),
    }
  })
}
/** firstWeekday: วันในสัปดาห์ของวันที่ 1 (0 = จันทร์); today = วันที่ของวันนี้ ถ้าเป็นฤดูปัจจุบัน */
export function renderCalendar(
  body: HTMLElement,
  s: { season: Season; firstWeekday: number; today: number | null; icon: (id: string) => string },
  onSeason: (season: Season) => void,
): void {
  const tabs = el('div', { className: 'hud-panel-row' })
  for (const season of SEASONS) {
    const b = el('button', { type: 'button', testid: `cal-${season}` }, [img(s.icon(season)), SEASON_NAME[season]])
    b.setAttribute('aria-pressed', String(season === s.season))
    b.addEventListener('click', () => onSeason(season))
    tabs.append(b)
  }
  const grid = el('div', { className: 'cal-grid' }, WEEKDAY_NAME.map((w) => el('b', { textContent: w })))
  const days = calendarDays(s.season)
  for (const d of days) {
    const cell = el('div', { className: 'cal-day', testid: `cal-day-${d.day}` }, [
      String(d.day),
      ...(d.festival ? [el('i', { className: 'cal-fest', title: d.festival })] : []),
      ...(d.birthdays.length ? [el('i', { className: 'cal-birth', title: d.birthdays.join(' ') })] : []),
    ])
    if (d.day === 1) cell.style.gridColumnStart = String(s.firstWeekday + 1)
    if (d.day === s.today) cell.dataset.today = '1'
    grid.append(cell)
  }
  const list = el('div', { testid: 'cal-list' })
  for (const d of days) {
    if (d.festival) {
      // บอกว่าไปที่ไหน กี่โมง (เจ้าของถาม 22 ธ.ค. 2026 14:45)
      const f = FESTIVALS.find((x) => x.season === s.season && x.day === d.day)
      const where = f ? festivalWhere(f.id) : ''
      list.append(el('p', {}, [el('i', { className: 'cal-fest' }), ` ${d.day} · ${d.festival}`, ...(where ? [el('small', { className: 'cal-where', textContent: where })] : [])]))
    }
    if (d.birthdays.length) list.append(el('p', {}, [el('i', { className: 'cal-birth' }), ` ${d.day} · วันเกิด${d.birthdays.join(' และ')}`]))
  }
  body.append(tabs, el('div', { className: 'cal-page' }, [grid, list]))
}

// ---------- สรุปฟาร์ม / ของที่ส่ง / พยากรณ์ ----------
export function renderFacts(body: HTMLElement, rows: { icon?: string; label: string; value: string | HTMLElement; testid?: string }[]): void {
  for (const r of rows) body.append(el('div', { className: 'fact-row', testid: r.testid }, [img(r.icon), el('span', { textContent: r.label }), el('b', {}, [r.value])]))
}
export function renderItemGrid(body: HTMLElement, items: { icon: string; name: string; note: string }[], empty: string): void {
  if (!items.length) return body.append(el('p', { textContent: empty }))
  body.append(el('div', { className: 'item-grid' }, items.map((i) => el('div', { className: 'hud-card' }, [img(i.icon), el('div', {}, [el('b', { textContent: i.name }), el('br'), el('small', { textContent: i.note })])]))))
}

// ---------- หน้าเริ่มเกม ----------
export interface TitleOptions {
  /** ข้อความของเซฟล่าสุด: ชื่อผู้เล่น · ชื่อสวน · วันในเกม (null = ยังไม่มีเซฟ) */
  latest: string | null
  /** ภาพของฝั่งกราฟิก (ไม่มี = ป้ายไม้ CSS บนฉากฟาร์มจริง) */
  art?: { logo?: string; backdrop?: string }
  onSettings(): void
  onContinue(): void
  onNew(): void
  onSaves(): void
}
export function createTitle(root: HTMLElement, name: string, o: TitleOptions): { close(): void } {
  const button = (testid: string, text: string, tap: () => void) => {
    const b = el('button', { type: 'button', textContent: text, testid })
    b.addEventListener('click', tap)
    return b
  }
  const buttons = el('div', { className: 'title-buttons' })
  const main = () =>
    buttons.replaceChildren(
      ...(o.latest ? [button('title-continue', `เล่นต่อ · ${o.latest}`, o.onContinue)] : []),
      button('title-new', 'เริ่มใหม่', () => (o.latest ? sure() : o.onNew())),
      el('div', { className: 'title-row' }, [...(o.latest ? [button('title-saves', 'เลือกเซฟ', o.onSaves)] : []), button('title-settings', 'ตั้งค่า', o.onSettings)]),
    )
  // มีเซฟอยู่: ถามยืนยันก่อน
  const sure = () =>
    buttons.replaceChildren(
      el('p', { className: 'paper', textContent: 'มีเกมที่เล่นค้างอยู่ ถ้าเริ่มใหม่ เซฟอัตโนมัติเดิมจะถูกทับเมื่อเข้านอนคืนแรก (ช่อง 1–3 ไม่หาย)' }),
      button('title-new-yes', 'เริ่มใหม่ ทับของเดิม', o.onNew),
      button('title-new-no', 'กลับ', main),
    )
  const logo = o.art?.logo ? el('img', { src: o.art.logo, alt: name, className: 'title-logo' }) : el('h1', { className: 'title-sign', textContent: name })
  const tap = button('title-start', 'แตะเพื่อเริ่ม', () => undefined)
  tap.className = 'title-tap'
  const box = el('div', { className: 'title-screen', testid: 'title' }, [logo, tap])
  if (o.art?.backdrop) box.style.background = `center / cover url("${o.art.backdrop}")`
  box.setAttribute('role', 'dialog')
  // แตะตรงไหนก็เริ่มได้
  const enter = () => {
    box.removeEventListener('click', enter)
    main()
    tap.replaceWith(buttons)
  }
  box.addEventListener('click', enter)
  const full = fullscreenButton('title-full')
  if (full) box.append(full)
  root.append(box)
  return { close: () => box.remove() }
}
