// มินิเกมในแผ่นของเกม: จังหวะ (พาย ว่าย ขลุ่ย หมา) และปาโคลน — วาดด้วย DOM ในแผ่นเดิม ปิดแผ่น = เลิกเล่น
import { MUD, RHYTHM } from '../data/festivalRules'
import { createMud, stepMud, type Beat, type MudMatch, type RhythmGame } from '../sim/festival'
import { el } from '../ui/icons'

const KEYS: Record<RhythmGame, string[]> = { race: ['พายซ้าย', 'พายขวา'], swim: ['จ้วง', 'หายใจ'], flute: ['ต่ำ', 'กลาง', 'สูง'], fetch: ['ปาบอล'] }
const COLORS = ['#c96a2b', '#1f6f63', '#7a4fa3']
/** เห็นจังหวะล่วงหน้ากี่วินาที */
const AHEAD = 2.2

const pad = (label: string, testid: string, tap: () => void, color = '') => {
  const b = el('button', { type: 'button', textContent: label, testid })
  b.style.cssText = `min-height:64px;flex:1;touch-action:none;${color ? `border-bottom:6px solid ${color};` : ''}`
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    tap()
  })
  return b
}
/** เรียก step ทุกเฟรมจนกว่าแผ่นจะปิดหรือ step คืน true */
function run(root: HTMLElement, step: (time: number, dt: number) => boolean) {
  let start = 0
  let last = 0
  const frame = (now: number) => {
    if (!root.isConnected || !root.offsetParent) return
    if (!start) start = last = now
    const over = step((now - start) / 1000, Math.min(0.1, (now - last) / 1000))
    last = now
    if (!over) requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

export function playRhythm(body: HTMLElement, game: RhythmGame, chart: Beat[], done: (taps: Beat[]) => void) {
  const taps: Beat[] = []
  let clock = 0
  const lane = el('div', { testid: 'rhythm-lane' })
  lane.style.cssText = 'position:relative;height:72px;overflow:hidden;border-radius:8px;background:rgba(0,0,0,.12);margin:4px 0 10px'
  const mark = el('i')
  mark.style.cssText = 'position:absolute;left:44px;top:6px;width:56px;height:56px;border:4px solid #5b3a1e;border-radius:50%;box-sizing:border-box'
  lane.append(mark)
  const dots = chart.map((b) => {
    const d = el('i')
    d.style.cssText = `position:absolute;left:50px;top:12px;width:44px;height:44px;border-radius:50%;background:${COLORS[b.key]}`
    lane.append(d)
    return d
  })
  const left = el('p', { testid: 'rhythm-left' })
  const keys = el('div', { className: 'gift-actions' }, KEYS[game].map((k, i) => pad(k, `rhythm-key-${i}`, () => taps.push({ time: clock, key: i }), COLORS[i])))
  body.append(left, lane, keys)
  const end = chart[chart.length - 1].time + 1
  run(lane, (time) => {
    clock = time
    const width = lane.clientWidth
    chart.forEach((b, i) => {
      const wait = b.time - time
      dots[i].hidden = wait > AHEAD || wait < -0.25
      dots[i].style.transform = `translateX(${(wait / AHEAD) * (width - 50)}px)`
    })
    const next = chart.find((b) => b.time > time - 0.02)
    lane.dataset.next = next ? `${(next.time - time).toFixed(3)}:${next.key}` : ''
    left.textContent = `จังหวะ ${chart.filter((b) => b.time <= time).length}/${RHYTHM[game].beats}`
    if (time < end) return false
    done(taps)
    return true
  })
}

export function playMud(body: HTMLElement, seed: number, done: (m: MudMatch) => void) {
  let m = createMud()
  const input = { move: 0, shoot: false }
  const score = el('p', { testid: 'mud-score' })
  const field = el('div', { testid: 'mud-field' })
  field.style.cssText = `position:relative;height:120px;border-radius:8px;background:rgba(90,60,30,.25);margin:4px 0 10px;overflow:hidden`
  const piece = (size: number, color: string) => {
    const d = el('i')
    d.style.cssText = `position:absolute;width:${size}px;height:${size}px;margin-left:-${size / 2}px;border-radius:50%;background:${color}`
    field.append(d)
    return d
  }
  const me = piece(30, '#1f6f63')
  const foe = piece(30, '#c96a2b')
  const balls = Array.from({ length: 10 }, () => piece(16, '#4a2f18'))
  const x = (lane: number) => `${((lane + 0.5) / MUD.lanes) * 100}%`
  body.append(
    score,
    field,
    el('div', { className: 'gift-actions' }, [pad('◀', 'mud-left', () => (input.move = -1)), pad('ปา', 'mud-throw', () => (input.shoot = true)), pad('▶', 'mud-right', () => (input.move = 1))]),
  )
  run(field, (_, dt) => {
    const r = stepMud(m, input, dt, seed)
    m = r.match
    input.move = 0
    input.shoot = false
    me.style.left = x(m.lane)
    me.style.top = '86px'
    foe.style.left = x(m.target)
    foe.style.top = '4px'
    field.dataset.lane = String(m.lane)
    field.dataset.target = String(m.target)
    balls.forEach((d, i) => {
      const b = m.balls[i]
      d.hidden = !b
      if (!b) return
      const k = 1 - (b.lands - m.time) / MUD.flight
      d.style.left = x(b.lane)
      d.style.top = `${(b.mine ? 1 - k : k) * 90 + 8}px`
    })
    score.textContent = `โดน ${m.hits} · ถูกปา ${m.taken} · เหลือ ${Math.max(0, Math.ceil(MUD.seconds - m.time))} วินาที`
    if (r.over) done(m)
    return r.over
  })
}
