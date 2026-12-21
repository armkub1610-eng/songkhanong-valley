// ตัวโหลดโซน: ใช้ของจริงจาก world/zones/*.mjs ถ้ามี ไม่มีก็ใช้โซนทดสอบใน starter/
import { INTERIOR_PREFIX, interiorZone, MINE_PREFIX, mineZone, TOWN_ZONES } from './town'
import type { ZoneData } from './types'

const real = import.meta.glob<{ default?: ZoneData; zone?: ZoneData }>('../../../world/zones/*.mjs', {
  eager: true,
})
const tests = import.meta.glob<{ default: ZoneData }>('./testZones/*.ts', { eager: true })

const zones = new Map<string, { data: ZoneData; source: 'world' | 'test' }>()
for (const mod of Object.values(tests)) zones.set(mod.default.id, { data: mod.default, source: 'test' })
for (const data of TOWN_ZONES) zones.set(data.id, { data, source: 'test' })
for (const mod of Object.values(real)) {
  const data = mod.default ?? mod.zone
  if (data?.id) zones.set(data.id, { data, source: 'world' })
}

export function getZone(id: string): ZoneData {
  if (id.startsWith(INTERIOR_PREFIX)) return interiorZone(id.slice(INTERIOR_PREFIX.length)) // ฉากภายในอาคาร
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
