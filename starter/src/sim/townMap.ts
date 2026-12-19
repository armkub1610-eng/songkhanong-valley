// ข้อมูลหน้าแผนที่ (ฟังก์ชันล้วน): โซน อาคาร สถานะเปิดปิดตอนนี้ และใครอยู่ที่ไหน
import { BUILDINGS, ZONES, type ZoneKey } from '../data/town'
import type { Weather } from '../data/weather'
import { buildingSign, canEnter, villagersInside, villagersOutside } from './schedule'

export interface MapBuilding {
  id: string
  name: string
  sign: string
  open: boolean
  services: string
  people: string[]
}

export interface MapZone {
  key: ZoneKey
  name: string
  here: boolean
  buildings: MapBuilding[]
  /** ชาวบ้านที่อยู่กลางแจ้งในโซนนี้ตอนนี้ */
  outside: string[]
}

export function mapZones(here: ZoneKey | null, dayIndex: number, minute: number, weather: Weather): MapZone[] {
  return (Object.keys(ZONES) as ZoneKey[]).map((key) => ({
    key,
    name: ZONES[key].name,
    here: key === here,
    buildings: BUILDINGS.filter((b) => b.zone === key).map((b) => ({
      id: b.id,
      name: b.name,
      sign: buildingSign(b),
      open: canEnter(b, dayIndex, minute, weather).ok,
      services: b.services,
      people: villagersInside(b.id, dayIndex, minute, weather).map((v) => v.name),
    })),
    outside: villagersOutside(key, dayIndex, minute, weather).map((v) => v.name),
  }))
}
