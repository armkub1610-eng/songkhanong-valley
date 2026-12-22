// เปิดเกมและ "ตอนนี้ต้องทำอะไรต่อ" (docs/GAME_V5.md ข้อ 3) — ฟังก์ชันล้วน
// เซฟที่มีมาก่อนระบบนี้ = จบช่วงเปิดเกมแล้ว ไม่บังคับดูบทนำหรือบทสอนย้อนหลัง
import { GREETER, TUTOR, TUTOR_DAYS, TUTOR_STEPS, TUTOR_TILL, type TutorGoal, type TutorStep } from '../data/opening'
import { GATE_PLAN } from '../data/story'
import { VILLAGER } from '../data/town'
import { formatDate } from './clock'
import { cellOf } from './field'
import { nat, obj, withLife } from './patch'
import { bookReady, currentGate, gateOpensOn, nextClue } from './story'
import { GATES, type GameState } from './state'

export interface Opening {
  /** ดูบทนำจบ (หรือข้าม) แล้ว */
  intro: boolean
  /** รับกุญแจจากนายกแล้ว */
  mayor: boolean
  /** วันที่เริ่มเกม (บทสอนนับ 3 วันจากวันนี้) */
  start: number
  /** ขั้นของบทสอนที่กำลังทำ (= จำนวนขั้นทั้งหมด เมื่อเรียนจบหรือข้าม) */
  step: number
}
/** ค่าเริ่มต้น = ผ่านช่วงเปิดเกมแล้ว; เกมใหม่จากหน้าตั้งชื่อเรียก beginOpening */
export const createOpening = (): Opening => ({ intro: true, mayor: true, start: 0, step: TUTOR_STEPS.length })
export function readOpening(raw: unknown): Opening {
  const r = obj(raw)
  const done = createOpening()
  return {
    intro: r.intro !== false,
    mayor: r.mayor !== false,
    start: nat(r.start) ? r.start : done.start,
    step: nat(r.step) ? Math.min(r.step, done.step) : done.step,
  }
}

const set = (s: GameState, patch: Partial<Opening>): GameState => withLife(s, { opening: { ...s.life.opening, ...patch } })
export const beginOpening = (s: GameState): GameState => set(s, { intro: false, mayor: false, start: s.clock.dayIndex, step: 0 })
export const finishIntro = (s: GameState): GameState => set(s, { intro: true })
export const meetMayor = (s: GameState): GameState => set(s, { mayor: true })
export const skipTutor = (s: GameState): GameState => set(s, { step: TUTOR_STEPS.length })

/** ขั้นของบทสอนที่ทำได้วันนี้ (null = ยังไม่เริ่ม เรียนจบ ข้าม หรือพ้น 3 วันแรก) */
export function tutorStep(s: GameState): TutorStep | null {
  const o = s.life.opening
  const day = s.clock.dayIndex - o.start + 1
  const step = TUTOR_STEPS[o.step]
  return o.mayor && step && day <= TUTOR_DAYS && step.day <= day ? step : null
}
/** คนที่ยืนรอหน้าบ้านตอนนี้ */
export const waiting = (s: GameState): string | null => (!s.life.opening.mayor ? GREETER : tutorStep(s) ? TUTOR : null)

function met(s: GameState, goal: TutorGoal): boolean {
  const beds = s.plots.filter((p) => cellOf(p.id))
  if (goal === 'till') return beds.filter((p) => p.tilled).length >= TUTOR_TILL
  if (goal === 'sow') return beds.some((p) => p.crop)
  if (goal === 'water') return beds.some((p) => p.crop) && beds.every((p) => !p.crop || p.wet)
  if (goal === 'ship') return s.shipping.box.length > 0 || Object.keys(s.shipping.shipped).length > 0
  return false
}
/** ทำขั้นปัจจุบันสำเร็จหรือยัง (event = สิ่งที่เพิ่งทำ เช่น เปิดแผนที่) — null = ยังไม่คืบหน้า */
export function tutorAdvance(s: GameState, event?: TutorGoal): { state: GameState; next: TutorStep | null } | null {
  let now = s
  for (let step = tutorStep(now); step && (step.goal === event || met(now, step.goal)); step = tutorStep(now)) now = set(now, { step: now.life.opening.step + 1 })
  return now === s ? null : { state: now, next: tutorStep(now) }
}

/** ตอนนี้ต้องทำอะไรต่อ (หน้า "เรื่องของปู่") */
export function nextSteps(s: GameState): { id: string; text: string }[] {
  const out: { id: string; text: string }[] = []
  const name = (id: string) => VILLAGER[id].name
  if (!s.life.opening.mayor) out.push({ id: 'mayor', text: `คุยกับ${name(GREETER)}ที่หน้าบ้าน` })
  const lesson = tutorStep(s)
  if (lesson) out.push({ id: 'tutor', text: `${name(TUTOR)}: ${lesson.text}` })
  const gate = currentGate(s)
  if (gate) {
    const { step } = s.life.story
    const wood = GATE_PLAN[gate.index].wood
    const text =
      step === 0 ? `คุยกับ${name(gate.who)} เรื่องประตูระบายน้ำ · ${gate.story.title}` : step === 1 || !wood ? `ไปดู${gate.story.spot ?? 'ประตูระบายน้ำ'} · ${gate.story.place}` : `ซ่อมประตูระบายน้ำ ใช้ไม้ ${wood} ท่อน (มี ${s.home.wood}) · ${gate.story.place}`
    out.push({ id: 'gate', text })
  }
  const clue = nextClue(s)
  if (clue !== undefined) out.push({ id: 'clue', text: clue ? `คุยกับ${name(clue)} เรื่องเบาะแสของปู่` : 'ค้นหลังกรอบรูปของปู่ในบ้าน' })
  if (bookReady(s)) out.push({ id: 'book', text: `ไปหา${name('ploy')}ที่ห้องสมุด อ่านสมุดสีแดง` })
  if (!gate && s.gate.repaired < GATES) out.push({ id: 'later', text: `ประตูระบายน้ำบานต่อไป เริ่ม ${formatDate(gateOpensOn(s.gate.repaired))}` })
  return out
}
