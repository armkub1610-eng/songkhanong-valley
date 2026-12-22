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
  /** ปิดเพลงอย่างเดียว เสียงประกอบยังอยู่ (sys-music ข้อ 1) */
  musicOn: boolean
  /** รุ่นค่าเสียง: 1 = ปรับเพลงเริ่มต้นเบาลงแล้ว */
  audioV?: number
  /** เสียงติ๊ดตอนตัวอักษรไหล */
  voice: boolean
  textSpeed: TextSpeed
  /** โหมดยาก: สัตว์ป่วยเกิน 4 วันตาย (ค่าเริ่มต้นปิด: ถูกรับไปรักษาแทน) */
  hardAnimals: boolean
  /** ลดการเคลื่อนไหว: เปลี่ยนโซน/เข้าประตูเป็นจางธรรมดา */
  reduceMotion: boolean
  /** ระยะภาพฉาก 2D: −1 ไกล · 0 ปกติ · 1 ใกล้ */
  zoom: -1 | 0 | 1
  /** แผนที่ย่อมุมขวาบน */
  minimap: boolean
}

const KEY = 'songkhanong.settings.v2'
/** เพลงเริ่มต้น: ครึ่งหนึ่งของเดิม (เดิม 0.6 · เจ้าของเกม 22 ธ.ค. 2026 ว่าเพลงดังและน่ารำคาญ) */
export const MUSIC_DEFAULT = 0.3
const OLD_MUSIC_DEFAULT = 0.6
const DEFAULTS: Settings = { minimap: true, leftHanded: false, buttonScale: 1, buttonOpacity: 0.7, vibrate: true, music: MUSIC_DEFAULT, sfx: 0.8, musicOn: true, audioV: 1, voice: true, textSpeed: 'mid', hardAnimals: false, reduceMotion: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, zoom: 0 }

/** ค่าที่เก็บไว้ → ค่าตั้ง: ค่าเก่าที่ยังเป็นเพลงเริ่มต้นเดิม (ไม่เคยเลื่อน) ลดเหลือค่าใหม่ ระดับที่ผู้เล่นตั้งเองคงไว้ */
export function readSettings(stored: unknown): Settings {
  const raw = (typeof stored === 'object' && stored !== null ? stored : {}) as Partial<Settings>
  const s: Settings = { ...DEFAULTS, ...raw }
  if (!raw.audioV) {
    if (raw.music === undefined || raw.music === OLD_MUSIC_DEFAULT) s.music = MUSIC_DEFAULT
    s.audioV = 1
  }
  if (typeof s.musicOn !== 'boolean') s.musicOn = true
  return s
}

export function loadSettings(): Settings {
  try {
    return readSettings(JSON.parse(localStorage.getItem(KEY) ?? '{}'))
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
