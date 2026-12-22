// ของตกแต่งวันงานเทศกาลของโซน: ภาพ (ฉาก 2D) กับตัวชนของเสาโคม เปลี่ยนพร้อมกัน
import { FESTIVAL_RULE } from '../data/festivalRules'
import type { ZoneKey } from '../data/town'
import { setDressed } from '../farm2d/scenes'
import { fairBlocks } from '../farm2d/scenes/festival'
import { festivalOn } from '../sim/romance'
import { zoneKeyOf } from './travel'
import type { ZoneData, ZoneRect } from './types'

const BLOCKS = new Map<ZoneKey, ZoneRect[]>()
const blocksOf = (key: ZoneKey): ZoneRect[] => BLOCKS.get(key) ?? BLOCKS.set(key, fairBlocks(key)).get(key)!

/** จัดหรือเก็บของตกแต่งให้ตรงกับวันนี้ คืน true ถ้ามีอะไรเปลี่ยน (ผู้เรียกต้องสร้างโซนใหม่) */
export function dressZone(zone: ZoneData, dayIndex: number): boolean {
  const key = zone.flat ? zoneKeyOf(zone.id) : null
  if (!key) return false
  const festival = festivalOn(dayIndex)
  const on = !!festival && FESTIVAL_RULE[festival.id].zone === key
  const extra = blocksOf(key)
  if ((zone.blocks ?? []).includes(extra[0]) === on) return false
  zone.blocks = on ? [...(zone.blocks ?? []), ...extra] : zone.blocks!.filter((b) => !extra.includes(b))
  setDressed(zone.id, on ? key : null)
  return true
}
