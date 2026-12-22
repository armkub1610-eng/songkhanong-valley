// ตัวโหลดโซน: ใช้ของจริงจาก world/zones/*.mjs ถ้ามี ไม่มีก็ใช้โซนทดสอบใน starter/
import { INTERIOR_PREFIX, interiorZone, MINE_PREFIX, mineZone, TOWN_ZONES } from './town'
import { FLAT_ENABLED } from '../data/look2d'
import { beachZone } from '../farm2d/scenes/beach'
import { forestZone } from '../farm2d/scenes/forest'
import { hillZone } from '../farm2d/scenes/hill'
import { mountainZone } from '../farm2d/scenes/mountain'
import { plazaZone } from '../farm2d/scenes/plaza'
import { ranchZone } from '../farm2d/scenes/ranch'
import { flatRoom } from '../farm2d/scenes/rooms'
import { townZone } from '../farm2d/scenes/town'
import { farm2dZone } from './farm2dZone'

/** โซนที่มีฉาก 2D แล้ว */
const FLAT = new Map<string, ZoneData>([farm2dZone, townZone, hillZone, ranchZone, beachZone, plazaZone, forestZone, mountainZone].map((z) => [z.id, z]))
import type { ZoneData } from './types'

const real = import.meta.glob<{ default?: ZoneData; zone?: ZoneData }>('../../../world/zones/*.mjs', {
  eager: true,
})
const tests = import.meta.glob<{ default: ZoneData }>('./testZones/*.ts', { eager: true })

const zones = new Map<string, { data: ZoneData; source: 'world' | 'test' }>()
for (const mod of Object.values(tests)) zones.set(mod.default.id, { data: mod.default, source: 'test' })
for (const data of TOWN_ZONES) zones.set(data.id, { data, source: 'test' })
// โซนใหม่ของแผนที่ v5 มีเฉพาะฉาก 2D
for (const [id, data] of FLAT) if (!zones.has(id)) zones.set(id, { data, source: 'world' })
for (const mod of Object.values(real)) {
  const data = mod.default ?? mod.zone
  if (data?.id) zones.set(data.id, { data, source: 'world' })
}

/** ฟาร์ม 2D (remodel-2d-farm) ใช้แทนฉาก 3D เดิมของโซน A; ?render=3d หรือเปิด WebGL ไม่ได้ = ฉากเดิม */
let flat = FLAT_ENABLED
export const useFlatFarm = (on: boolean): void => {
  flat = on
}

export function getZone(id: string): ZoneData {
  if (flat && FLAT.has(id)) return FLAT.get(id)!
  if (id.startsWith(INTERIOR_PREFIX)) {
    // ฉากภายในอาคาร
    const room = interiorZone(id.slice(INTERIOR_PREFIX.length))
    return flat ? flatRoom(room) : room
  }
  if (id.startsWith(MINE_PREFIX)) return mineZone(id.slice(MINE_PREFIX.length)) // ชั้นเหมือง
  const z = zones.get(id)
  if (!z) throw new RangeError(`ไม่พบโซน ${id}`)
  return z.data
}

export function zoneSource(id: string): 'world' | 'test' | undefined {
  return zones.get(id)?.source
}

export function zoneIds(): string[] {
  return [...zones.keys()].sort()
}

/** โซนที่ยังเป็นโซนทดสอบ (ใช้จดลง PROGRESS) */
export function testZoneIds(): string[] {
  return zoneIds().filter((id) => zones.get(id)!.source === 'test')
}
