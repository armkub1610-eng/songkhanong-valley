// ตัวสุ่มแบบ seed (mulberry32) — sim ทั้งหมดต้องใช้ตัวนี้ ห้ามใช้ Math.random
export interface Rng {
  next(): number
  int(maxExclusive: number): number
  state(): number
}

export function createRng(seed: number): Rng {
  let s = seed >>> 0
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return { next, int: (m) => Math.floor(next() * m), state: () => s }
}

export function hashSeed(...parts: (number | string)[]): number {
  let h = 2166136261
  for (const ch of parts.join('|')) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
