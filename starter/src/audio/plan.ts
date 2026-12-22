// ลำดับการเล่นเพลง (sys-music ข้อ 2) — ฟังก์ชันล้วน ทดสอบได้ไม่ต้องมีเสียงจริง
// - เล่นเพลงจนจบ แล้วเงียบ 40–90 วิ (เหลือเสียงธรรมชาติ) ค่อยเล่นเพลงถัดไปตามฉากตอนนั้น
// - เปลี่ยนโซน เข้าออกบ้าน เปลี่ยนฤดู/กลางคืนระหว่างเพลง: เพลงเดิมเล่นต่อจนจบ (ความดังจัดการที่อื่น)
// - ร้านและงานเทศกาลเป็น "เพลงของสถานที่": เข้าแล้วเปลี่ยนเพลงทันที ออกมาแล้วเพลงเดิมเล่นต่อจากตรงที่ค้าง
//   (ถ้าตอนเข้ากำลังเงียบอยู่ ออกมาก็เงียบต่อเท่าเวลาที่เหลือ)
import type { MusicId } from './index'

export const PLAY = {
  gapMin: 40,
  gapMax: 90,
  /** เปิดเกม/เปิดเพลงกลับ/พายุหยุด: รอแป๊บเดียวแล้วเริ่ม */
  startDelay: 4,
  /** เพลงสถานที่ */
  places: ['shop', 'festival'] as MusicId[],
} as const

type Slot = { kind: 'play'; id: MusicId; startedAt: number } | { kind: 'gap'; until: number } | { kind: 'off' }
/** ที่เก็บไว้ตอนเข้าสถานที่ (เวลาเป็นแบบสัมพัทธ์) */
type Stash = { kind: 'play'; id: MusicId; offset: number } | { kind: 'gap'; left: number }

export interface Plan {
  slot: Slot
  place: MusicId | null
  stash: Stash | null
}

export type Cmd = { type: 'play'; id: MusicId; offset: number } | { type: 'stop' }

export const newPlan = (now: number): Plan => ({ slot: { kind: 'gap', until: now + PLAY.startDelay }, place: null, stash: null })

export const isPlace = (id: MusicId | null): boolean => !!id && PLAY.places.includes(id)

/** ช่วงเงียบหลังเพลงจบ (วินาที) จาก r ∈ [0,1) */
export const gapSeconds = (r: number): number => PLAY.gapMin + r * (PLAY.gapMax - PLAY.gapMin)

/**
 * เดินแผนหนึ่งก้าว
 * @param want เพลงที่ฉากตอนนี้อยากได้ (null = ปิดเพลง/พายุ)
 * @param lengthOf ความยาวเพลง (วินาที) ถ้ายังไม่พร้อม (ยังเรนเดอร์ไม่เสร็จ) = undefined
 */
export function stepPlan(plan: Plan, now: number, want: MusicId | null, lengthOf: (id: MusicId) => number | undefined, rnd: () => number): { plan: Plan; cmd: Cmd | null } {
  const { slot } = plan
  // ปิดเพลง
  if (want === null) {
    if (slot.kind === 'off') return { plan, cmd: null }
    return { plan: { slot: { kind: 'off' }, place: null, stash: null }, cmd: slot.kind === 'play' ? { type: 'stop' } : null }
  }
  if (slot.kind === 'off') return { plan: { ...newPlan(now) }, cmd: null }

  // เข้า/ออก/ย้ายสถานที่
  const place = isPlace(want) ? want : null
  if (place !== plan.place) {
    if (place) {
      const stash = plan.place ? plan.stash : toStash(slot, now)
      return { plan: { slot: { kind: 'play', id: place, startedAt: now }, place, stash }, cmd: { type: 'play', id: place, offset: 0 } }
    }
    const back = plan.stash
    if (back?.kind === 'play' && back.offset < (lengthOf(back.id) ?? Infinity)) {
      return { plan: { slot: { kind: 'play', id: back.id, startedAt: now - back.offset }, place: null, stash: null }, cmd: { type: 'play', id: back.id, offset: back.offset } }
    }
    const left = back?.kind === 'gap' ? back.left : gapSeconds(rnd())
    return { plan: { slot: { kind: 'gap', until: now + left }, place: null, stash: null }, cmd: { type: 'stop' } }
  }

  if (slot.kind === 'play') {
    const length = lengthOf(slot.id)
    if (length !== undefined && now >= slot.startedAt + length) {
      return { plan: { ...plan, slot: { kind: 'gap', until: now + gapSeconds(rnd()) } }, cmd: { type: 'stop' } }
    }
    return { plan, cmd: null }
  }
  // ช่วงเงียบ: ถึงเวลาและเพลงพร้อมแล้วจึงเริ่ม (ยังไม่พร้อม = รอเงียบต่อ)
  if (now >= slot.until && lengthOf(want) !== undefined) {
    return { plan: { ...plan, slot: { kind: 'play', id: want, startedAt: now } }, cmd: { type: 'play', id: want, offset: 0 } }
  }
  return { plan, cmd: null }
}

function toStash(slot: Slot, now: number): Stash | null {
  if (slot.kind === 'play') return { kind: 'play', id: slot.id, offset: now - slot.startedAt }
  if (slot.kind === 'gap') return { kind: 'gap', left: Math.max(0, slot.until - now) }
  return null
}

/** ตอนนี้กำลังเงียบ (ให้เล่นเสียงธรรมชาติ) */
export const inGap = (plan: Plan): boolean => plan.slot.kind === 'gap'
