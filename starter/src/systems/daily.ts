// วิทยุที่บ้าน ตู้จดหมาย เรื่องของวันนี้ และของรอหน้าประตู (HARVEST_PLAN 12.3–12.4)
import { CHANNEL_NAME, DRAMA_EPISODES, EVENTS, type Channel } from '../data/daily'
import { itemName } from '../data/items'
import { RECIPE } from '../data/home'
import { VILLAGER } from '../data/town'
import { WEATHER_NAME } from '../data/weather'
import { formatDate } from '../sim/clock'
import { answerEvent, fulfil, learnFromRadio, listen, openMail, orderRadio, radioShop, readMail, unread } from '../sim/daily'
import { takePorch } from '../sim/life'
import { countItem } from '../sim/tools'
import type { Ctx } from './ctx'

const inDays = (n: number) => (n === 0 ? 'วันนี้' : n === 1 ? 'พรุ่งนี้' : `อีก ${n} วัน`)
const goodsName = (id: string) => (id === 'golden-seed' ? 'เมล็ดแอปเปิลทอง' : itemName(id))

export function createDailyScreens(c: Ctx) {
  const channels = Object.keys(CHANNEL_NAME) as Channel[]
  /** วิทยุ: เลือกช่อง ฟัง และสั่งของวันเสาร์ */
  const openRadio = (on?: Channel) =>
    c.open('radio', 'วิทยุ', (body) => {
      body.append(c.row(channels.map((ch) => c.button(CHANNEL_NAME[ch], `radio-${ch}`, () => openRadio(ch)))))
      const s = c.state()
      if (on) {
        const b = listen(c.content, s, on, c.weather())
        body.dataset.channel = b.channel
        if (b.channel === 'static') body.append(c.note('สัญญาณขาดหายเพราะพายุ', 'radio-static'))
        else {
          if (b.channel === 'forecast') body.append(c.note(`พรุ่งนี้: ${WEATHER_NAME[b.weather]}`, 'radio-fact'))
          if (b.channel === 'news') {
            if (b.festival) body.append(c.note(`${b.festival.name} · ${inDays(b.festival.inDays)}`, 'radio-fact'))
            for (const x of b.birthdays) body.append(c.note(`วันเกิด${VILLAGER[x.id].name} · ${inDays(x.inDays)}`, 'radio-birthday'))
          }
          if (b.channel === 'drama') body.append(c.note(`ตอนที่ ${b.episode + 1}/${DRAMA_EPISODES}`, 'radio-fact'))
          body.append(...c.text(b.text))
          if (b.channel === 'lesson' && b.recipe) {
            const id = b.recipe
            body.append(
              c.row([
                c.button(`จดสูตร${RECIPE[id].name}`, 'radio-learn', () => {
                  const next = learnFromRadio(c.state())
                  if (!next) return c.bad()
                  c.adopt(next)
                  c.good()
                  openRadio('lesson')
                  c.toast(`ได้สูตร${RECIPE[id].name}แล้ว`)
                }),
              ]),
            )
          }
        }
      }
      const goods = radioShop(s)
      if (!goods.length) return
      body.append(c.note('สั่งของทางวิทยุ · ส่งถึงหน้าประตูพรุ่งนี้เช้า'))
      body.append(
        c.row(
          goods.map((g) =>
            c.button(`${goodsName(g.id)}${g.count > 1 ? ` ×${g.count}` : ''} · ${g.price.toLocaleString('en-US')} เหรียญ`, `radio-buy-${g.id}`, () => {
              const next = orderRadio(c.state(), g.id)
              if (!next) {
                c.bad()
                return c.toast('เงินไม่พอ')
              }
              c.adopt(next)
              c.good()
              openRadio(on)
              c.toast(`สั่ง${goodsName(g.id)}แล้ว`)
            }),
          ),
        ),
      )
    })

  /** ตู้จดหมาย: จดหมายใหม่ก่อน แล้วเรื่องวันนี้ คำขอ และของที่วางรอ */
  const openMailbox = () =>
    c.open('mailbox', 'ตู้จดหมาย', (body) => {
      const s = c.state()
      const d = s.life.daily
      if (s.life.porch.length) {
        body.append(c.note(`ของวางรอ: ${s.life.porch.map((x) => `${itemName(x.id)} ×${x.count}`).join(' · ')}`, 'porch-list'))
        body.append(
          c.row([
            c.button('หยิบเข้ากระเป๋า', 'porch-take', () => {
              const now = c.state()
              const r = takePorch(now.life.porch, now.inventory)
              if (!r.taken) {
                c.bad()
                return c.toast('กระเป๋าเต็ม')
              }
              c.adopt({ ...now, inventory: r.inv, life: { ...now.life, porch: r.porch } })
              c.good()
              openMailbox()
            }),
          ]),
        )
      }
      if (d.event) body.append(c.row([c.button(EVENTS.find((e) => e.id === d.event!.id)!.title, 'mail-event', openEvent)]))
      for (const q of d.requests) {
        const have = countItem(s.inventory, q.item)
        const title = EVENTS.find((e) => e.id === q.id)!.title
        body.append(c.note(`${title} · ${itemName(q.item)} ${have}/${q.count} · ได้ ${q.pay} เหรียญ · ภายใน ${formatDate(q.due)}`, `request-${q.id}`))
        body.append(
          c.row([
            c.button('อ่านคำขอ', `request-read-${q.id}`, () => openScript(q.id)),
            c.button('ส่งของ', `request-give-${q.id}`, () => {
              const next = fulfil(c.state(), q.id)
              if (!next) {
                c.bad()
                return c.toast('ของยังไม่พอ')
              }
              c.adopt(next)
              c.good()
              openMailbox()
              c.toast(`ส่งของแล้ว ได้ ${q.pay} เหรียญ`)
            }),
          ]),
        )
      }
      const mail = [...d.mail].reverse()
      if (!mail.length) body.append(c.note('ยังไม่มีจดหมาย', 'mail-empty'))
      body.append(
        c.row(
          mail.map((m, i) => c.button(`${m.read ? '' : 'ใหม่ · '}${openMail(c.content, m).title} · ${formatDate(m.day)}`, `mail-${i}`, () => openLetter(m.id, m.day))),
        ),
      )
    })
  const openLetter = (id: string, day: number) => {
    c.adopt(readMail(c.state(), id, day))
    const m = c.state().life.daily.mail.find((x) => x.id === id && x.day === day)
    if (!m) return
    const l = openMail(c.content, m)
    c.open('letter', l.title, (body) => body.append(...c.text(l.text), c.row([c.button('กลับ', 'mail-back', openMailbox)])))
  }
  /** บทของเหตุการณ์จาก docs/content/events.json */
  const script = (id: string): HTMLElement[] =>
    (c.content.events.find((e) => e.id === id)?.script ?? []).flatMap((l) => c.text(VILLAGER[l.speaker] ? `${VILLAGER[l.speaker].name}: ${l.text}` : l.text))
  const openScript = (id: string) => c.open('letter', EVENTS.find((e) => e.id === id)!.title, (body) => body.append(...script(id), c.row([c.button('กลับ', 'mail-back', openMailbox)])))
  const openEvent = () => {
    const e = EVENTS.find((x) => x.id === c.state().life.daily.event?.id)
    if (!e) return
    const cost = [e.cost?.money ? `${e.cost.money} เหรียญ` : '', e.cost?.energy ? `พลัง ${e.cost.energy}` : '', e.cost?.item ? 'ของในกระเป๋า 1 ชิ้น' : ''].filter(Boolean).join(' · ')
    const reply = (yes: boolean) => () => {
      const next = answerEvent(c.state(), yes)
      if (!next) {
        c.bad()
        return c.toast(`ต้องใช้ ${cost}`)
      }
      c.adopt(next)
      c.good()
      c.close()
    }
    c.open('event', e.title, (body) => {
      body.append(...script(e.id))
      if (cost) body.append(c.note(`ใช้ ${cost}`, 'event-cost'))
      body.append(c.row([c.button('ตกลง', 'event-yes', reply(true)), c.button('ไม่เป็นไร', 'event-no', reply(false))]))
    })
  }
  /** ต่อท้ายข้อความตอนเช้า */
  const morningNote = (): string => {
    const s = c.state()
    const n = unread(s)
    return `${n ? ` · จดหมายใหม่ ${n} ฉบับ` : ''}${s.life.porch.length ? ' · มีของวางรอที่ตู้จดหมาย' : ''}`
  }
  return { openRadio, openMailbox, morningNote }
}
