// เปอร์เซ็นต์ความสมบูรณ์ของสวน: เฉลี่ย 5 เรื่อง (สูตรอาหาร ของที่ส่ง ปลา เครื่องมือ มิตรภาพ)
import { FISH, MAX_LEVEL } from '../data/gather'
import { RECIPES } from '../data/home'
import { ITEMS } from '../data/items'
import { VILLAGERS } from '../data/town'
import { maxPoints } from './friendship'
import type { GameState } from './state'

export function completion(s: Pick<GameState, 'home' | 'shipping' | 'gather' | 'hearts'>): number {
  const ratio = (n: number, of: number) => (of > 0 ? Math.min(1, n / of) : 0)
  const levels = Object.keys(MAX_LEVEL) as (keyof typeof MAX_LEVEL)[]
  const parts = [
    ratio(s.home.recipes.length, RECIPES.length),
    ratio(Object.keys(s.shipping.shipped).length, Object.values(ITEMS).filter((i) => i.sell !== undefined).length),
    ratio(Object.keys(s.gather.fish).length, FISH.length),
    ratio(levels.reduce((n, t) => n + s.gather.tools[t].level - 1, 0), levels.reduce((n, t) => n + MAX_LEVEL[t] - 1, 0)),
    VILLAGERS.reduce((n, v) => n + ratio(s.hearts[v.id] ?? 0, maxPoints(v.id)), 0) / VILLAGERS.length,
  ]
  return Math.floor((parts.reduce((a, b) => a + b, 0) / parts.length) * 100)
}
