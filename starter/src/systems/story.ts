// สมุด "เรื่องของปู่" และหน้าสมุดบันทึกในเมนู: ความชำนาญเครื่องมือ รายรับรายจ่าย ภูตที่จ้างไว้ ป้ายประกาศเทศกาล (docs/GAME_V5.md ข้อ 3–4)
import { SEASON_NAME } from '../data/calendar'
import { TOOLS } from '../data/hud'
import { SPIRITS, TASK_NAME } from '../data/lotus'
import { CLUE_PLAN, STORY } from '../data/story'
import { dateOf, formatDate } from '../sim/clock'
import { announcement, comingFestivals, festivalWhere } from '../sim/festival'
import { ledgerOn } from '../sim/ledger'
import { nextSteps } from '../sim/opening'
import { GATES } from '../sim/state'
import { EVALUATION_DAY } from '../sim/story'
import { isLevelTool, levelName } from '../sim/tools'
import { backButton } from '../ui/screens'
import type { Ctx } from './ctx'

export function createStoryScreens(c: Ctx, o: { menu(): void; gate(): void; verdict(): void; epilogue(): void; ownsTool(id: string): boolean }) {
  const page = (kind: string, title: string, build: (body: HTMLElement) => void) =>
    c.open(kind, title, (body) => {
      body.append(backButton(o.menu))
      build(body)
    })
  const fact = (label: string, value: string, testid: string) => c.note(`${label} · ${value}`, testid)

  /** เรื่องของปู่: ทำอะไรต่อ เบาะแส ประตูน้ำ วันที่เหลือก่อนประเมิน */
  const openBook = () =>
    page('grandpa', 'เรื่องของปู่', (body) => {
      const s = c.state()
      const { clues, verdict, finished } = s.life.story
      const title = (text: string) => {
        const h = document.createElement('h3')
        h.textContent = text
        return h
      }
      body.append(title('ตอนนี้ต้องทำอะไรต่อ'))
      const steps = nextSteps(s)
      for (const x of steps) body.append(c.note(x.text, `todo-${x.id}`))
      if (!steps.length) body.append(c.note('ทำครบแล้ว ดูแลสวนต่อได้ตามใจ', 'todo-none'))
      const left = EVALUATION_DAY - s.clock.dayIndex
      body.append(fact('ประตูระบายน้ำที่ซ่อมแล้ว', `${s.gate.repaired}/${GATES}`, 'story-gates'))
      body.append(verdict ? fact('ผลประเมินสามปี', verdict.pass ? 'ผ่าน' : 'ยังไม่ผ่าน', 'story-days') : fact('เหลือก่อนประเมิน', `${left} วัน`, 'story-days'))
      const more = [c.button('ดูประตูระบายน้ำ', 'story-gate', o.gate), ...(verdict ? [c.button('ผลประเมิน', 'story-verdict', o.verdict)] : []), ...(finished ? [c.button('บทส่งท้าย', 'story-ending', o.epilogue)] : [])]
      body.append(c.row(more))
      body.append(title(`เบาะแสของปู่ ${clues}/${CLUE_PLAN.length}`))
      if (!clues) body.append(c.note('ยังไม่พบเบาะแส', 'clue-none'))
      for (let i = 0; i < clues; i++) body.append(...c.text(STORY.clues[i]).map((p) => ((p.dataset.testid = `clue-${i + 1}`), p)))
    })
  const showClue = (text: string) => c.open('clue', 'เบาะแสของปู่', (body) => body.append(...c.text(text)))
  const showRedBook = (text: string) => c.open('redbook', 'สมุดสีแดง', (body) => body.append(...c.text(text)))

  /** ความชำนาญเครื่องมือ */
  const openTools = () =>
    page('tools', 'เครื่องมือ', (body) => {
      const { tools, job } = c.state().gather
      for (const t of TOOLS) {
        if (!isLevelTool(t.id)) continue
        const mine = tools[t.id]
        const away = job?.tool === t.id ? ` · อยู่ที่ช่างแบรม ได้คืน ${formatDate(job.done)}` : ''
        body.append(fact(t.label, o.ownsTool(t.id) || away ? `${levelName(t.id, mine.level)} · ชำนาญ ${mine.skill}%${away}` : 'ยังไม่มี', `skill-${t.id}`))
      }
    })
  /** รายรับรายจ่ายของฤดูนี้ */
  const openLedger = () =>
    page('ledger', 'รายรับรายจ่าย', (body) => {
      const s = c.state()
      const d = dateOf(s.clock.dayIndex)
      const l = ledgerOn(s.life.ledger, s.clock.dayIndex)
      const coins = (n: number) => `${n.toLocaleString('en-US')} เหรียญ`
      body.append(
        c.note(`${SEASON_NAME[d.season]} ปี ${d.year}`, 'ledger-season'),
        fact('รายรับ', coins(l.income), 'ledger-income'),
        fact('รายจ่าย', coins(l.expense), 'ledger-expense'),
        fact('คงเหลือจากฤดูนี้', coins(l.income - l.expense), 'ledger-net'),
        fact('เงินตอนนี้', coins(s.money), 'ledger-money'),
      )
    })
  /** ภูตที่จ้างไว้ และวันที่เหลือ */
  const openSpirits = () =>
    page('spirits', 'ภูตที่จ้างไว้', (body) => {
      const s = c.state()
      const hired = SPIRITS.flatMap((x) => {
        const job = s.life.lotus.spirits[x.id].job
        return job ? [{ ...x, job }] : []
      })
      if (!hired.length) body.append(c.note('ตอนนี้ไม่ได้จ้างใคร · จ้างได้ที่ศาลาริมบึง', 'spirit-none'))
      for (const x of hired) body.append(fact(x.name, `${TASK_NAME[x.job.task]} · เหลือ ${Math.max(0, x.job.until - s.clock.dayIndex)} วัน (ถึง ${formatDate(x.job.until)})`, `spirit-${x.id}`))
    })
  /** ประกาศงานของพรุ่งนี้ (หน้าพยากรณ์และป้ายประกาศใช้ร่วมกัน) */
  const tomorrowNews = (): HTMLElement[] => {
    const a = announcement(c.content, c.state().clock.dayIndex)
    return a ? [c.note(`พรุ่งนี้มีงาน · ${a.festival.name} · ${festivalWhere(a.festival.id)}`, 'news-tomorrow'), ...c.text(a.text)] : []
  }
  /** ป้ายประกาศที่ศาลากลาง: งานที่กำลังจะมาถึง สถานที่และเวลาตามกติกาของงานเท่านั้น */
  const openNotice = () =>
    c.open('notice', 'ป้ายประกาศ', (body) => {
      body.append(...tomorrowNews())
      for (const { festival, dayIndex } of comingFestivals(c.state().clock.dayIndex, 4)) body.append(fact(formatDate(dayIndex), `${festival.name} · ${festivalWhere(festival.id)}`, `notice-${festival.id}`))
    })

  return { openBook, showClue, showRedBook, openTools, openLedger, openSpirits, openNotice, tomorrowNews }
}
