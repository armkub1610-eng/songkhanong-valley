// ศาลาริมบึง: ถวายของ ภูตน้ำค้าง (ให้ของ ชวนมาช่วยงาน) เมล็ดแอปเปิลทอง — กติกาใน sim/lotus
import { itemName } from '../data/items'
import { GOLDEN_SEEDS, SPIRIT_RULES, SPIRITS, TASK_NAME, type SpiritTask } from '../data/lotus'
import { VILLAGER } from '../data/town'
import { giftSpirit, hire, HIRE_ERROR_TEXT, offer, searchCaveMouth, treeBloom, workload, type SpiritNight } from '../sim/lotus'
import type { Ctx } from './ctx'

const EFFECT = { energy: 'พลังเพิ่มขึ้น', fatigue: 'หายล้า', spirits: 'ภูตทุกตนชอบใจ' } as const
const TASKS = Object.keys(TASK_NAME) as SpiritTask[]

export function createLotusScreens(c: Ctx) {
  const today = () => c.state().clock.dayIndex
  const open = () =>
    c.open('lotus', 'ศาลาริมบึง', (body) => {
      const s = c.state()
      const l = s.life.lotus
      const hand = s.inventory.handItem
      body.append(c.note(hand ? `ในมือ: ${itemName(hand.id)}` : 'ถือของที่อยากถวายหรือให้ภูตไว้ในมือ', 'lotus-hand'))
      const done = l.offered.day === today()
      const give = c.button(done ? 'วันนี้ถวายแล้ว' : 'ถวายของในมือ', 'lotus-offer', () => {
        const r = offer(c.state())
        if (!r) {
          c.bad()
          return c.toast(done ? 'ถวายได้วันละครั้ง' : 'ถวายได้เฉพาะพืช ดอกไม้ อาหาร ปลา และของที่เก็บได้')
        }
        c.adopt(r.state)
        c.good()
        c.toast(`${EFFECT[r.effect]}${r.turtle ? ' · เต่าเฒ่าโผล่ขึ้นมา' : ''}${r.seed || r.turtle ? ' · ได้เมล็ดแอปเปิลทอง' : ''}`)
        open()
      })
      body.append(c.row([give, c.button(`เมล็ดแอปเปิลทอง ${l.seeds.length}/${GOLDEN_SEEDS.length}`, 'lotus-seeds', openSeeds)]))
      const spirit = (x: (typeof SPIRITS)[number]) => c.button(`${x.name} ${l.spirits[x.id].points}${l.spirits[x.id].job ? ' · ช่วยงาน' : ''}`, `spirit-${x.id}`, () => openSpirit(x.id))
      body.append(c.row(SPIRITS.slice(0, 4).map(spirit)), c.row(SPIRITS.slice(4).map(spirit)))
    })
  const openSeeds = () =>
    c.open('seeds', 'เมล็ดแอปเปิลทอง', (body) => {
      const { lotus } = c.state().life
      body.append(c.note(`ต้นแอปเปิลออกดอก ${Math.round(treeBloom(lotus) * 100)}%`, 'seeds-bloom'))
      for (const g of GOLDEN_SEEDS) body.append(c.note(`${lotus.seeds.includes(g.id) ? '✓' : '·'} ${g.name}`, `seed-${g.id}`))
      body.append(c.row([c.button('กลับ', 'lotus-back', open)]))
    })
  const openSpirit = (id: string) => {
    const def = SPIRITS.find((x) => x.id === id)!
    c.open('spirit', def.name, (body) => {
      const s = c.state()
      const me = s.life.lotus.spirits[id]
      const hand = s.inventory.handItem
      body.append(c.note(`ความสนิท ${me.points}/${SPIRIT_RULES.max} · ถนัด${TASK_NAME[def.good]}`, 'spirit-points'))
      const gift = c.button(me.gifted === today() ? 'วันนี้ให้แล้ว' : hand ? `ให้${itemName(hand.id)}` : 'ให้ของในมือ', 'spirit-gift', () => {
        const r = giftSpirit(c.state(), id)
        if (!r) {
          c.bad()
          return c.toast(me.gifted === today() ? 'ให้ได้วันละชิ้น' : 'ให้ของในมือชิ้นนี้ไม่ได้')
        }
        c.adopt(r.state)
        if (r.delta > 0) c.good()
        else c.bad()
        c.toast(`${def.name} ${r.delta > 0 ? '+' : ''}${r.delta}`)
        openSpirit(id)
      })
      body.append(c.row([gift, c.button('กลับ', 'lotus-back', open)]))
      if (me.job) return void body.append(c.note(`กำลังช่วย${TASK_NAME[me.job.task]} อีก ${Math.max(1, me.job.until - today())} วัน`, 'spirit-job'))
      if (me.points < SPIRIT_RULES.hireAt) return void body.append(c.note(`สนิทถึง ${SPIRIT_RULES.hireAt} จึงชวนมาช่วยงานได้`, 'spirit-shy'))
      for (const task of TASKS) {
        body.append(c.note(`${TASK_NAME[task]} วันละ ${workload(id, me, task)} ${task === 'animals' ? 'ตัว' : 'ช่อง'}`))
        body.append(
          c.row(
            SPIRIT_RULES.days.map((days) =>
              c.button(`${days} วัน`, `hire-${task}-${days}`, () => {
                const r = hire(c.state(), id, task, days)
                if (!r.ok) {
                  c.bad()
                  return c.toast(HIRE_ERROR_TEXT[r.error])
                }
                c.adopt(r.state)
                c.good()
                c.toast(`${def.name}จะเริ่ม${TASK_NAME[task]}พรุ่งนี้เช้า`)
                openSpirit(id)
              }),
            ),
          ),
        )
      }
    })
  }
  /** ปุ่มค้นหลังปากเหมืองน้ำลด (มีเมล็ดแล้ว = ไม่มีปุ่ม) */
  const caveButton = (): HTMLElement | null =>
    c.state().life.lotus.seeds.includes('cavemouth')
      ? null
      : c.button('ค้นหลังปากเหมือง', 'cave-search', () => {
          const g = searchCaveMouth(c.state())
          if (!g) return c.bad()
          c.adopt(g)
          c.good()
          c.close()
          c.toast('ได้เมล็ดแอปเปิลทอง')
        })
  const morningNote = (n: SpiritNight): string => {
    const did = [n.watered && `รดน้ำ ${n.watered} ช่อง`, n.picked && `เก็บผล ${n.picked}`, n.tended && `ดูแลสัตว์ ${n.tended} ตัว`].filter(Boolean)
    const left = n.left.map((id) => SPIRITS.find((x) => x.id === id)!.name)
    return `${did.length ? ` · ภูตช่วย${did.join(' ')}` : ''}${left.length ? ` · ${left.join(' ')}กลับศาลาแล้ว` : ''}${n.flowers ? ` · ${VILLAGER.nuan.name}มาเก็บดอกไม้ ได้เมล็ดแอปเปิลทอง` : ''}`
  }
  return { open, caveButton, morningNote }
}
