// ค่าตั้งของผู้เล่น เก็บใน localStorage (HARVEST_PLAN 3.0, 3.3)
import type { TextSpeed } from '../data/voices'

export interface Settings {
  /** สลับมือ: ปุ่มไปอยู่ซ้าย จอยไปอยู่ขวา */
  leftHanded: boolean
  /** ขนาดปุ่ม 0.85–1.2 */
  buttonScale: number
  /** ความโปร่งของปุ่ม 0.4–1 (ค่าเริ่ม 0.7) */
  buttonOpacity: number
  vibrate: boolean
  /** ระดับเสียง 0–1 */
  music: number
  sfx: number
  /** เสียงติ๊ดตอนตัวอักษรไหล */
  voice: boolean
  textSpeed: TextSpeed
  /** โหมดยาก: สัตว์ป่วยเกิน 4 วันตาย (ค่าเริ่มต้นปิด: ถูกรับไปรักษาแทน) */
  hardAnimals: boolean
  /** ลดการเคลื่อนไหว: เปลี่ยนโซน/เข้าประตูเป็นจางธรรมดา */
  reduceMotion: boolean
  /** ระยะภาพฉาก 2D: −1 ไกล · 0 ปกติ · 1 ใกล้ */
  zoom: -1 | 0 | 1
}

const KEY = 'songkhanong.settings.v2'
const DEFAULTS: Settings = { leftHanded: false, buttonScale: 1, buttonOpacity: 0.7, vibrate: true, music: 0.6, sfx: 0.8, voice: true, textSpeed: 'mid', hardAnimals: false, reduceMotion: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, zoom: 0 }

export function loadSettings(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return { ...DEFAULTS }
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* โหมดส่วนตัว/พื้นที่เต็ม: ใช้ค่าในหน่วยความจำต่อไป */
  }
}
