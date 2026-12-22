// ห้องบ่มไวน์: หมัก เก็บขวด บ่ม หยิบออก — ฟังก์ชันล้วน (เก็บใน home.wine; เซฟเก่าไม่มี = ถังว่าง)
import { WINE, WINE_GRADES, type WineGrade } from '../data/wine'
import type { Home } from './home'
import { addToBag, type Inventory } from './inventory'
import { nat, obj } from './patch'
import { countItem, takeItem } from './tools'

export interface Wine {
  /** วันที่เริ่มหมักของแต่ละถัง (null = ว่าง) */
  barrels: (number | null)[]
  /** ขวดในห้องบ่ม: วันที่ไวน์ได้ที่ */
  rack: number[]
}
export const createWine = (): Wine => ({ barrels: Array.from({ length: WINE.barrels }, () => null), rack: [] })
export function readWine(raw: unknown): Wine {
  const r = obj(raw)
  const barrels = Array.isArray(r.barrels) ? r.barrels : []
  return { barrels: createWine().barrels.map((_, i) => (nat(barrels[i]) ? barrels[i] : null)), rack: (Array.isArray(r.rack) ? r.rack : []).filter(nat) }
}
export const hasCellar = (h: Home): boolean => h.built.includes('winecellar')
export const wineOf = (h: Home): Wine => h.wine ?? createWine()

export type BarrelState = 'empty' | 'aging' | 'ready'
export function barrelState(h: Home, i: number, today: number): { state: BarrelState; left: number } {
  const start = wineOf(h).barrels[i] ?? null
  if (start === null) return { state: 'empty', left: 0 }
  const left = Math.max(0, start + WINE.days - today)
  return { state: left ? 'aging' : 'ready', left }
}
const setBarrel = (w: Wine, i: number, v: number | null): Wine => ({ ...w, barrels: w.barrels.map((b, j) => (j === i ? v : b)) })

/** ใส่องุ่นลงถังว่าง (null = ไม่มีห้องบ่ม ถังไม่ว่าง หรือองุ่นไม่พอ) */
export function fillBarrel(h: Home, inv: Inventory, i: number, today: number): { home: Home; inv: Inventory } | null {
  const w = wineOf(h)
  if (!hasCellar(h) || w.barrels[i] !== null || countItem(inv, 'grape') < WINE.grapes) return null
  return { home: { ...h, wine: setBarrel(w, i, today) }, inv: takeItem(inv, 'grape', WINE.grapes) }
}
/** ถังที่ได้ที่แล้ว: ใส่ขวดเข้าห้องบ่ม (อายุนับจากวันที่ได้ที่) */
export function bottleBarrel(h: Home, i: number, today: number): Home | null {
  const w = wineOf(h)
  if (barrelState(h, i, today).state !== 'ready') return null
  return { ...h, wine: { ...setBarrel(w, i, null), rack: [...w.rack, w.barrels[i]! + WINE.days] } }
}
export const gradeOfAge = (age: number): WineGrade => [...WINE_GRADES].reverse().find((g) => age >= g.from) ?? WINE_GRADES[0]
/** ขวดในห้องบ่มแยกตามเกรด และอีกกี่วันขวดแรกของเกรดนั้นจะขึ้นเกรด */
export function rackList(h: Home, today: number): { grade: WineGrade; count: number; next: number | null }[] {
  const ages = wineOf(h).rack.map((d) => Math.max(0, today - d))
  return WINE_GRADES.flatMap((grade, k) => {
    const mine = ages.filter((a) => gradeOfAge(a).id === grade.id)
    const up = WINE_GRADES[k + 1]
    return mine.length ? [{ grade, count: mine.length, next: up ? up.from - Math.max(...mine) : null }] : []
  })
}
/** หยิบ 1 ขวดของเกรดนี้เข้ากระเป๋า (ขวดที่อ่อนสุดของเกรดก่อน) */
export function takeBottle(h: Home, inv: Inventory, gradeId: string, today: number): { home: Home; inv: Inventory } | null {
  const w = wineOf(h)
  const day = w.rack.filter((d) => gradeOfAge(today - d).id === gradeId).sort((a, b) => b - a)[0]
  if (day === undefined) return null
  const r = addToBag(inv, gradeId, 1)
  if (r.left) return null
  const at = w.rack.indexOf(day)
  return { home: { ...h, wine: { ...w, rack: w.rack.filter((_, i) => i !== at) } }, inv: r.inv }
}
