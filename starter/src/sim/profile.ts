// ชื่อผู้เล่น วันเกิด ชื่อสวน ชื่อหมา (ART_DIRECTION_V2 5.1) — ฟังก์ชันล้วน
import { SEASONS, type Season } from '../data/calendar'

export interface Profile {
  player: string
  birthday: { season: Season; day: number }
  /** ไม่รวมคำว่า "สวน" */
  farm: string
  dog: string
}
export const NAME_MAX = 8
/** ชื่อหมาเริ่มต้นของเกมใหม่ (รุ่น Honey Hill) */
export const DOG_NAME_DEFAULT = 'บิสกิต'
/** ชื่อหมาของเซฟก่อนรุ่น Honey Hill ที่ไม่ได้เก็บชื่อหมาไว้ (ผู้เล่นรู้จักชื่อนี้มาแต่แรก) */
export const DOG_NAME_LEGACY = 'ข้าวตัง'

// ภาษาไทยนับเป็นกลุ่มอักษร สระและวรรณยุกต์ไม่กินโควตา
const segmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter('th', { granularity: 'grapheme' }) : null
const split = (t: string) => (segmenter ? [...segmenter.segment(t)].map((s) => s.segment) : Array.from(t))
export const cutName = (text: string): string => split(text.replace(/[\p{Cc}<>{}]/gu, '').replace(/\s+/g, ' ').trimStart()).slice(0, NAME_MAX).join('')
export const cleanName = (text: string): string => cutName(text).trim()
/** ชื่อสวน: ผู้เล่นพิมพ์ "สวน" นำหน้ามาเองก็ไม่ซ้ำ */
export const cleanFarm = (text: string): string => cleanName(text.trim().replace(/^สวน(?=.)/u, ''))
export const farmTitle = (p: Profile | null | undefined): string => (p ? `สวน${p.farm}` : 'สวนของเรา')

/** อ่านจากเซฟ: ไม่มีหรือไม่ครบ = undefined (เกมจะถามตั้งชื่อครั้งเดียว) */
export function readProfile(raw: unknown): Profile | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined
  const r = raw as Record<string, unknown>
  const s = (v: unknown) => (typeof v === 'string' ? cleanName(v) : '')
  const b = (typeof r.birthday === 'object' && r.birthday !== null ? r.birthday : {}) as Record<string, unknown>
  const p = { player: s(r.player), farm: s(r.farm), dog: s(r.dog) || DOG_NAME_LEGACY } // ชื่อที่ผู้เล่นตั้งเองคงไว้เสมอ
  if (!p.player || !p.farm) return undefined
  const season = SEASONS.find((x) => x === b.season) ?? 'spring'
  const day = typeof b.day === 'number' && Number.isInteger(b.day) && b.day >= 1 && b.day <= 30 ? b.day : 1
  return { ...p, birthday: { season, day } }
}
