// ระบบเลือกบทพูด (CAST_AND_TOWN หัวข้อ 5) — ฟังก์ชันล้วน
// ลำดับ (เอาข้อแรกที่เข้าเงื่อนไข): ฉากเนื้อเรื่อง/หัวใจ → วันเกิด → เทศกาล → สมรส/คบกัน → อากาศ → สถานที่ → ฤดู × ความสนิท → ทั่วไป
// (ข้อที่ยังไม่มีระบบ/ข้อมูลรองรับจะถูกข้ามไปโดยอัตโนมัติจนกว่าจะเพิ่มในเฟส 9–12)
import { EXTRA_LINES } from '../data/dialogue/lines'
import { VILLAGER, VILLAGERS, type VillagerDef } from '../data/town'
import { villagerByName } from '../data/villagers'
import type { Weather } from '../data/weather'
import { createRng, hashSeed } from './rng'
import type { Activity } from './schedule'
import { isWet } from './weather'

/** บทบรรทัดแรก: จากเกมต้นฉบับ หรือ firstLine ของตัวละครใหม่ */
export function firstLine(v: VillagerDef): string {
  return (v.legacyName ? villagerByName(v.legacyName)?.line : undefined) ?? v.firstLine ?? ''
}

export interface TalkContext {
  dayIndex: number
  weather: Weather
  activity: Activity
  /** เคยคุยกับคนนี้มาก่อนไหม (ครั้งแรกได้บทบรรทัดแรกของต้นฉบับเสมอ) */
  met: boolean
  /** บรรทัดที่พูดเมื่อวาน (ห้ามซ้ำสองวันติดกัน) */
  lastLine?: string
  seed: number
}

/** ชุดบทที่เข้าเงื่อนไข เรียงตามลำดับความสำคัญ */
function pools(v: VillagerDef, ctx: TalkContext): string[][] {
  const extra = EXTRA_LINES[v.id]
  const out: string[][] = []
  if (!extra) return [[firstLine(v)]]
  if (isWet(ctx.weather)) out.push(extra.rain) // อากาศ
  if (ctx.activity === 'work') out.push(extra.work) // สถานที่: อยู่ที่ทำงาน/ในร้าน
  out.push([firstLine(v), ...extra.general]) // ทั่วไป
  return out
}

/** เลือกบทพูดของวันนี้: คงที่ทั้งวัน (seed ตามวัน) และไม่ซ้ำกับบรรทัดของเมื่อวาน */
export function pickLine(villagerId: string, ctx: TalkContext): string {
  const v = VILLAGER[villagerId]
  if (!v) return '…'
  if (!ctx.met) return firstLine(v)
  const all = pools(v, ctx)
  for (const pool of all) {
    const choices = pool.filter((l) => l && l !== ctx.lastLine)
    if (!choices.length) continue
    return choices[createRng(hashSeed('talk', ctx.seed, villagerId, ctx.dayIndex)).int(choices.length)]
  }
  return firstLine(v)
}

/** จำนวนบรรทัดที่มีต่อคน (ใช้รายงานความครบของบท) */
export function lineCount(villagerId: string): number {
  const v = VILLAGER[villagerId]
  const e = EXTRA_LINES[villagerId]
  return (v && firstLine(v) ? 1 : 0) + (e ? e.general.length + e.rain.length + e.work.length : 0)
}

/** เลือกหนึ่งบรรทัดจากชุดบทที่เตรียมไว้ (เช่น บทจีบตามฤดู×หัวใจจาก docs/content): คงที่ทั้งวัน ไม่ซ้ำกับเมื่อวาน — ไม่มีให้เลือกคืน null */
export function pickFrom<T extends { text: string }>(lines: T[], villagerId: string, dayIndex: number, seed: number, lastLine?: string): T | null {
  const choices = lines.filter((l) => l.text && l.text !== lastLine)
  if (!choices.length) return null
  return choices[createRng(hashSeed('content', seed, villagerId, dayIndex)).int(choices.length)]
}

export const allVillagerIds = (): string[] => VILLAGERS.map((v) => v.id)
