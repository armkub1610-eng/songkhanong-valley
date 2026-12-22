// งานเทศกาล: เข้าร่วม กิจกรรม คะแนน รางวัล นัดไปงาน (HARVEST_PLAN 11) — กติกาใน sim/festival, sim/social
import { BOATS, RACE_COINS, RHYTHM, type Prize } from '../data/festivalRules'
import { SEED_COST } from '../data/lotus'
import { itemName } from '../data/items'
import { VILLAGER, ZONES } from '../data/town'
import { attend, betBoat, buyCoins, canShow, chartToday, enter, ENTRY_ERROR_TEXT, festivalNow, giveSweet, greet, type Entry, type FestivalNow, type Outcome, yearSummary } from '../sim/festival'
import { tradeCoins } from '../sim/lotus'
import { hashSeed } from '../sim/rng'
import { dateOffer } from '../sim/romance'
import { invite } from '../sim/social'
import type { Ctx } from './ctx'
import { playMud, playRhythm } from './rhythm'

const hours = (n: FestivalNow) => n.rule.hours.map((h) => `${String(h % 24).padStart(2, '0')}:00`).join('–')
const prizeText = (p: Prize | null) => [p?.money ? `${p.money.toLocaleString('en-US')} เหรียญ` : '', p?.coins ? `เหรียญงาน ${p.coins}` : '', p?.item ? itemName(p.item) : ''].filter(Boolean).join(' · ')
const TASTE = { great: 'อร่อยมาก', good: 'อร่อยดี', bad: 'รสแปลก' } as const
/** จุดร่วมงานของแต่ละโซน: ที่ว่างกลางลาน ไม่ทับที่ยืนของชาวบ้าน */
export const FESTIVAL_SPOT = { A: [-10.5, 1.2], B: [-4, 4], C: [6, 2.9], D: [0, 16.4], E: [-11, 1.6], F: [0, 4.6], G: [11, 3], H: [-3, -14.6] } as const

export function createFestivalScreens(c: Ctx, playerName: () => string) {
  const now = () => {
    const { clock } = c.state()
    return festivalNow(clock.dayIndex, clock.minute)
  }
  const name = (id: string) => (id === 'player' ? playerName() : (VILLAGER[id]?.name ?? id))
  const place = (n: FestivalNow) => ZONES[n.rule.zone].name

  const submit = (e: Entry) => {
    const r = enter(c.state(), e)
    if (!r.ok) {
      c.bad()
      return c.toast(ENTRY_ERROR_TEXT[r.error])
    }
    c.adopt(r.state)
    c.good()
    result(r.outcome)
  }
  const result = (o: Outcome) => {
    const n = now()
    c.open('festival-result', `ผล${n ? ` · ${n.festival.name}` : ''}`, (body) => {
      if (o.rank) body.append(c.note(`ได้ที่ ${o.rank} จาก ${o.board.length}`, 'festival-rank'))
      if (o.taste) body.append(c.note(`รสหม้อรวม: ${TASTE[o.taste]}`, 'festival-taste'))
      const prize = prizeText(o.prize)
      if (prize) body.append(c.note(`รางวัล: ${prize}${o.prize?.item ? ' · ของรางวัลวางรอที่ตู้จดหมาย' : ''}`, 'festival-prize'))
      const shown = (x: number) => (x <= 1 ? `${Math.round(x * 100)}%` : String(Math.round(x)))
      if (o.board.length) o.board.forEach((b, i) => body.append(c.note(`${i + 1}. ${name(b.id)} · ${shown(b.score)}`, `board-${b.id}`)))
      else if (!o.taste) body.append(c.note(n?.rule.play === 'circle' ? `ทักทายคนในวง ${o.score} คน` : `คะแนน ${shown(o.score)}`, 'festival-score'))
      body.append(c.row([c.button('กลับไปที่งาน', 'festival-back', () => open())]))
    })
  }

  /** ส่งท้ายปี: สรุปปีที่ผ่านมา */
  const summary = (): HTMLElement[] => {
    const y = yearSummary(c.state())
    const rows: [string, string][] = [
      ['shipped', `ส่งของ ${y.shippedKinds} ชนิด รวม ${y.shippedTotal.toLocaleString('en-US')} ชิ้น`],
      ['festivals', `ไปงานเทศกาล ${y.festivals.length} งาน`],
      ['friends', `เพื่อนสนิท ${y.friends.length} คน${y.friends.length ? ` · ${y.friends.map(name).join(' ')}` : ''}`],
      ['animals', `สัตว์ ${y.animals} ตัว`],
      ['gates', `ซ่อมประตูน้ำ ${y.gates} แห่ง`],
      ['money', `เงิน ${y.money.toLocaleString('en-US')} เหรียญ`],
    ]
    return [c.note(`สรุปปีที่ ${y.year}`, 'year-title'), ...rows.map(([k, text]) => c.note(text, `year-${k}`))]
  }
  /** ปุ่มลงกิจกรรมของงานวันนี้ */
  const activities = (n: FestivalNow): HTMLElement[] => {
    const s = c.state()
    const played = s.life.festival.today.day === s.clock.dayIndex && s.life.festival.today.played
    const out: HTMLElement[] = []
    const play = n.rule.play
    if (play === 'summary') return summary()
    if (played) out.push(c.note('ลงกิจกรรมของวันนี้แล้ว', 'festival-played'))
    else if (!n.canEnter) out.push(c.note(ENTRY_ERROR_TEXT.watch, 'festival-watch'))
    else if (play === 'circle') out.push(c.row([c.button('วงคนหนุ่มสาว', 'play-young', () => submit({ play, with: 'young' })), c.button('วงผู้ใหญ่', 'play-elders', () => submit({ play, with: 'elders' }))]))
    else if (play === 'race' || play === 'swim' || play === 'flute' || play === 'fetch')
      out.push(
        c.row([
          c.button('ลงแข่ง', 'play-start', () => {
            if (play === 'fetch') {
              const test = enter(c.state(), { play, taps: [] })
              if (!test.ok) return c.toast(ENTRY_ERROR_TEXT[test.error])
            }
            c.open('festival-play', `${n.festival.name} · กดให้ตรงกรอบ`, (body) => playRhythm(body, play, chartToday(c.state(), play), (taps) => submit({ play, taps })))
          }),
        ]),
        c.note(`${RHYTHM[play].beats} จังหวะ`),
      )
    else if (play === 'mud')
      out.push(
        c.row([
          c.button('ลงแข่ง', 'play-start', () =>
            c.open('festival-play', n.festival.name, (body) => playMud(body, hashSeed(c.state().weatherSeed, c.state().clock.dayIndex), (m) => submit({ play, match: { hits: m.hits, taken: m.taken } }))),
          ),
        ]),
      )
    else if (play === 'animal') {
      const mine = s.ranch.animals.filter((a) => canShow(a, n.rule.animal))
      out.push(mine.length ? c.row(mine.map((a) => c.button(`ส่ง${a.name}`, `play-animal-${a.id}`, () => submit({ play, id: a.id })))) : c.note('ยังไม่มีสัตว์ที่ส่งประกวดได้', 'festival-none'))
    } else if (play === 'dish' || play === 'stew') {
      const h = s.inventory.handItem
      out.push(h ? c.row([c.button(`ใช้${itemName(h.id)}ในมือ`, 'play-item', () => submit({ play }))]) : c.note(play === 'dish' ? 'ถืออาหารที่ทำเองมาส่งประกวด' : 'ถือของที่จะใส่หม้อรวมมา', 'festival-none'))
    } else if (play === 'sweets') out.push(c.note('ถือขนมไว้ในมือ แล้วกดใช้ที่คนที่อยากแจก', 'festival-none'))
    else if (play === 'thanks') out.push(c.note('ขนมจากเพื่อนบ้านวางรออยู่ที่ตู้จดหมาย', 'festival-none'))
    if (play === 'race') out.push(...coins())
    return out
  }
  /** เหรียญงานแข่งเรือ: ซื้อ ทายลำที่ชนะ แลกเมล็ด */
  const coins = (): HTMLElement[] => {
    const s = c.state()
    const have = s.life.festival.coins
    const bet = s.life.festival.today.day === s.clock.dayIndex && s.life.festival.today.bet
    const done = (g: ReturnType<typeof buyCoins>, no: string) => {
      if (!g) {
        c.bad()
        return c.toast(no)
      }
      c.adopt(g)
      c.good()
      open()
    }
    const out = [
      c.note(`เหรียญงาน ${have}`, 'festival-coins'),
      c.row([10, 50].map((k) => c.button(`ซื้อ ${k} เหรียญงาน · ${k * RACE_COINS.price} เหรียญ`, `coins-buy-${k}`, () => done(buyCoins(c.state(), k), 'เงินไม่พอ')))),
    ]
    if (!bet && have >= 10)
      out.push(
        c.note('ทายลำที่ชนะ ใช้ 10 เหรียญงาน'),
        c.row(
          BOATS.map((b) =>
            c.button(`${b.name} ×${b.pays}`, `bet-${b.id}`, () => {
              const r = betBoat(c.state(), b.id, 10)
              if (!r) return c.bad()
              c.adopt(r.state)
              c.good()
              open()
              c.toast(`ลำที่ชนะ: ${BOATS.find((x) => x.id === r.winner)!.name}${r.won ? ` · ได้ ${r.won} เหรียญงาน` : ''}`)
            }),
          ),
        ),
      )
    if (!s.life.lotus.seeds.includes('coins')) out.push(c.row([c.button(`แลกเมล็ดแอปเปิลทอง · ${SEED_COST.coins} เหรียญงาน`, 'coins-seed', () => done(tradeCoins(c.state()), 'เหรียญงานไม่พอ'))]))
    return out
  }

  /** แผ่นของงานวันนี้: กดที่จุดร่วมงาน = เข้าร่วม */
  const open = () => {
    const joined = attend(c.state())
    if (joined) c.adopt(joined.state)
    const n = now()
    if (!n) return
    const wins = c.state().life.festival.wins[n.festival.id]
    c.open('festival', n.festival.name, (body) => {
      body.dataset.festival = n.festival.id
      body.append(c.note(`${place(n)} · ${hours(n)}${joined ? ' · มาร่วมงานแล้ว' : ''}${wins ? ` · เคยชนะ ${wins} ครั้ง` : ''}`, 'festival-info'))
      if (joined?.partner) body.append(c.note(`มางานกับ${name(joined.partner)}`, 'festival-partner'))
      if (n.phase === 'open') body.append(...activities(n))
      else body.append(c.note(ENTRY_ERROR_TEXT.closed))
    })
  }
  /** จุดร่วมงานในโซนนี้ (null = ไม่มีงานเปิดอยู่ที่นี่) */
  const spot = (zone: string | null): { name: string; at: readonly [number, number] } | null => {
    const n = now()
    return n?.phase === 'open' && n.rule.zone === zone ? { name: n.festival.name, at: FESTIVAL_SPOT[n.rule.zone] } : null
  }
  /** ทักคนในโซนที่จัดงาน: ครั้งแรกของงานได้มิตรภาพเพิ่ม */
  const meet = (id: string, zone: string | null) => {
    if (spot(zone)) c.adopt(greet(c.state(), id))
  }
  /** ปุ่มแจกขนมวันขนมแทนใจ (null = วันนี้หรือของในมือใช้ไม่ได้) */
  const sweetButton = (id: string): HTMLElement | null =>
    giveSweet(c.state(), id)
      ? c.button('แจกขนมวันงาน', 'gift-sweet', () => {
          const g = giveSweet(c.state(), id)
          if (!g) return
          c.adopt(g)
          c.good()
          c.close()
          c.toast(`แจกขนมให้${name(id)}แล้ว`)
        })
      : null
  /** ชวนคู่จีบไปงานพรุ่งนี้ (true = เปิดแผ่นแล้ว) */
  const askInvite = (id: string, talk: () => void): boolean => {
    const s = c.state()
    const f = dateOffer(s.life.romance, id, s.hearts[id] ?? 0, s.clock.dayIndex)
    if (!f) return false
    c.open('invite', `ชวน${name(id)}ไป${f.name}?`, (body) =>
      body.append(
        c.row([
          c.button('ชวนไปงาน', 'invite-yes', () => {
            const g = invite(c.state(), id)
            if (!g) return c.bad()
            c.adopt(g)
            c.good()
            c.close()
            c.toast(`นัด${name(id)}ไป${f.name}พรุ่งนี้แล้ว`)
          }),
          c.button('แค่คุย', 'invite-talk', () => {
            c.close()
            talk()
          }),
        ]),
      ),
    )
    return true
  }
  const morningNote = (): string => {
    const n = now()
    return n ? ` · วันนี้${n.festival.name} ที่${place(n)} ${hours(n)}` : ''
  }
  return { open, spot, meet, sweetButton, askInvite, morningNote }
}
