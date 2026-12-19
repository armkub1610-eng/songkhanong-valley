// แสงตามเวลา — ฟังก์ชันล้วน ไม่แตะ three.js
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** 0 = มืดสนิท, 1 = กลางวันเต็ม; hour เป็นชั่วโมง 0–24 (ทศนิยมได้) */
export function daylight(hour: number): number {
  const h = ((hour % 24) + 24) % 24
  return Math.min(smooth(5, 7.5, h), 1 - smooth(17.5, 19.5, h))
}

/** มุมดวงอาทิตย์ 0..1 ตลอดช่วงกลางวัน (06:00 → 0, 18:30 → 1) */
export function sunArc(hour: number): number {
  const h = ((hour % 24) + 24) % 24
  return Math.min(1, Math.max(0, (h - 6) / 12.5))
}

/** ความอุ่นของแสง 0..1 (เช้า/เย็นอุ่น กลางวันขาว) */
export function warmth(hour: number): number {
  const d = daylight(hour)
  return d <= 0 ? 0 : 1 - smooth(0.35, 1, d)
}

export function formatClock(hour: number): string {
  const h = ((hour % 24) + 24) % 24
  const hh = Math.floor(h)
  const mm = Math.floor((h - hh) * 60)
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
}
