// น้ำขึ้นน้ำลง — สูตรเดียวกับเกมต้นฉบับ (readable/game.mjs 34265): รอบละ 12 ชั่วโมง สูงสุด 11:00 และ 23:00
export const TIDE = { peakHour: 11, periodHours: 12 }

/** −1 (น้ำลงสุด) .. 1 (น้ำขึ้นสุด) */
export function tide(hour: number): number {
  return Math.sin(((hour - (TIDE.peakHour - TIDE.periodHours / 4)) * Math.PI * 2) / TIDE.periodHours)
}

export function isHighTide(hour: number): boolean {
  return tide(hour) > 0
}
