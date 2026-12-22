// ช่องต่อระหว่างหน้าจอของระบบเสริม (วิทยุ จดหมาย เทศกาล ช่าง ภูต ครอบครัว) กับ game.ts
// กติกาอยู่ใน sim ทั้งหมด หน้าจอใช้แผ่นและปุ่มชุดเดิมของเกม
import type { Weather } from '../data/weather'
import type { Content } from '../sim/content'
import type { GameState } from '../sim/state'

export interface Ctx {
  content: Content
  state(): GameState
  /** รับสถานะใหม่จาก sim ทั้งชุด (ยกเว้นไร่และตำแหน่งผู้เล่น) */
  adopt(g: GameState): void
  /** เปิดแผ่น; kind = ชื่อหน้า ใช้จัดรูปแบบและให้เทสต์อ่าน */
  open(kind: string, title: string, build: (body: HTMLElement) => void): void
  close(): void
  toast(text: string): void
  /** เสียงสำเร็จ / ไม่สำเร็จ */
  good(): void
  bad(): void
  weather(): Weather
  button(text: string, testid: string, tap: () => void): HTMLElement
  /** ย่อหน้าบทจาก docs/content (เติมชื่อผู้เล่นให้) */
  text(text: string | null | undefined): HTMLElement[]
  /** บรรทัดข้อมูลสั้น ๆ */
  note(text: string, testid?: string): HTMLElement
  row(buttons: HTMLElement[]): HTMLElement
}
