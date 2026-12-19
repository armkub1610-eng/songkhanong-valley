// ตัวโหลดโซน: โซนทั้งหมดเป็นไฟล์ data ใน src/world/zones/
// (world/zones/*.mjs ที่รากของ repo เป็นสไตล์เก่า ไม่นำมาใช้)
import type { ZoneData } from './types'

const files = import.meta.glob<{ default: ZoneData }>('./zones/*.ts', { eager: true })

const zones = new Map<string, ZoneData>()
for (const mod of Object.values(files)) zones.set(mod.default.id, mod.default)

export function getZone(id: string): ZoneData {
  const z = zones.get(id)
  if (!z) throw new RangeError(`ไม่พบโซน ${id}`)
  return z
}

export function zoneIds(): string[] {
  return [...zones.keys()].sort()
}
