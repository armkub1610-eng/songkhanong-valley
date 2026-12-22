// เปิดเกม: คำพูดนายกเฮเลนเช้าวันแรก และบทสอน 3 วันของลุงวอลเตอร์ (docs/GAME_V5.md ข้อ 3) — ข้อความทั้งหมดอยู่ใน docs/story-v5.json
import raw from '../../../docs/story-v5.json'

/** สิ่งที่ต้องทำให้สำเร็จในแต่ละขั้น: คุย ขุด หว่าน รดน้ำ ใส่กล่องส่งของ เปิดแผนที่ เปิดตู้จดหมาย */
export type TutorGoal = 'talk' | 'till' | 'sow' | 'water' | 'ship' | 'map' | 'mail'
export interface TutorStep {
  /** วันที่ของบทสอน (1–3) */
  day: number
  goal: TutorGoal
  text: string
}
/** คนยืนรอหน้าบ้าน: นายกเช้าวันแรก แล้วต่อด้วยคนสอน */
export const GREETER = 'arunee'
export const TUTOR = raw.tutorial[0].who
export const TUTOR_STEPS: TutorStep[] = raw.tutorial.flatMap((d) => d.steps.map((s) => ({ day: d.day, goal: s.goal as TutorGoal, text: s.text })))
export const TUTOR_DAYS = Math.max(...TUTOR_STEPS.map((s) => s.day))
/** ขุดกี่ช่องจึงผ่านขั้นขุดดิน (ตามข้อความในบท) */
export const TUTOR_TILL = 9
export const MAYOR_LINES: string[] = raw.mayor
/** หน้าของ STORY.intro ที่เด็กหญิงถามว่าจะกลับมาไหม (นับจาก 0) */
export const PROMISE_PAGE = 1
/** ยืนรอหน้าบ้าน: ห่างจากจุดประตูบ้าน (เมตร) */
export const WAIT_AT: [dx: number, dz: number] = [1.9, 1.9]
/** นายกเดินกลับเมือง (เมตรต่อวินาที) */
export const GREETER_PACE = 2.4
