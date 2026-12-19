// ค่าตั้งของผู้เล่น เก็บใน localStorage (HARVEST_PLAN 3.0, 3.3)
export interface Settings {
  /** สลับมือ: ปุ่มไปอยู่ซ้าย จอยไปอยู่ขวา */
  leftHanded: boolean
  /** ขนาดปุ่ม 0.85–1.2 */
  buttonScale: number
  /** ความโปร่งของปุ่ม 0.4–1 (ค่าเริ่ม 0.7) */
  buttonOpacity: number
  vibrate: boolean
}

const KEY = 'songkhanong.settings.v2'
const DEFAULTS: Settings = { leftHanded: false, buttonScale: 1, buttonOpacity: 0.7, vibrate: true }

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
