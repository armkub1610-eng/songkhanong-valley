// เล็งช่องในไร่ตาราง: เดินได้ทุกองศา แต่ช่องเป้าเลือกจาก 4 ทิศและไม่เด้งไปมา — ฟังก์ชันล้วน
import { FARM_AIM } from '../data/controls'
import { FIELD } from '../data/farm'
import { cellAt } from './field'

export type Cell = { col: number; row: number }
/** dir: 0 = +Z (ลงล่างจอ), 1 = +X (ขวา), 2 = −Z, 3 = −X */
export interface Aim { dir: number; cell: Cell | null }

const QUARTER = Math.PI / 2
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export const dirHeading = (dir: number): number => wrap(dir * QUARTER)
export const dirVector = (dir: number): [dx: number, dz: number] => [[0, 1], [1, 0], [0, -1], [-1, 0]][dir] as [number, number]
export const sameCell = (a: Cell | null, b: Cell | null): boolean => !!a && !!b && a.col === b.col && a.row === b.row

/** ปัดทิศที่หันเป็น 4 ทิศ: อยู่ทิศเดิมจนกว่าจะเลยแนวทแยงไปเกิน turnSlack */
export function snapDir(prev: number | null, heading: number): number {
  if (prev !== null && Math.abs(wrap(heading - dirHeading(prev))) <= Math.PI / 4 + (FARM_AIM.turnSlack * Math.PI) / 180) return prev
  return ((Math.round(heading / QUARTER) % 4) + 4) % 4
}

/** จุดอยู่นอกช่องนี้ลึกเท่าไร (หน่วยโลก) — 0 = อยู่ในช่อง */
const outside = (c: Cell, x: number, z: number): number => {
  const dx = Math.abs(x - (FIELD.origin.x + (c.col + 0.5) * FIELD.cell)) - FIELD.cell / 2
  const dz = Math.abs(z - (FIELD.origin.z + (c.row + 0.5) * FIELD.cell)) - FIELD.cell / 2
  return Math.max(0, dx, dz)
}

/** เป้าของเฟรมนี้จากเป้าเดิม: เปลี่ยนช่องเมื่อจุดเล็งเข้าไปในช่องอื่นลึกเกิน cellSlack เท่านั้น */
export function stepAim(prev: Aim | null, x: number, z: number, heading: number): Aim {
  const dir = snapDir(prev?.dir ?? null, heading)
  const [dx, dz] = dirVector(dir)
  const ax = x + dx * FARM_AIM.reach
  const az = z + dz * FARM_AIM.reach
  const keep = prev?.cell ?? null
  if (keep && outside(keep, ax, az) <= FARM_AIM.cellSlack) return { dir, cell: keep }
  const ahead = cellAt(ax, az)
  if (ahead) return { dir, cell: ahead }
  // หันออกนอกไร่: ใช้ช่องที่ยืนอยู่
  if (keep && outside(keep, x, z) <= FARM_AIM.cellSlack) return { dir, cell: keep }
  return { dir, cell: cellAt(x, z) }
}

/** ความเร็วขยับกลับกลางแถวของช่องที่ล็อก: ขวางกับทิศที่เล็งเท่านั้น ไม่เดินหน้าถอยหลัง */
export function centerPull(dir: number, target: { x: number; z: number }, x: number, z: number, dt: number): [vx: number, vz: number] {
  const pull = (d: number) => Math.max(-FARM_AIM.centerSpeed, Math.min(FARM_AIM.centerSpeed, d / dt))
  return dir % 2 ? [0, pull(target.z - z)] : [pull(target.x - x), 0]
}

/** ความเร็วแกนหนึ่งหลังผ่านไป dt: ไล่เข้าหาเป้าแบบเอ็กซ์โพเนนเชียล */
export const approach = (v: number, want: number, dt: number, time: number): number => v + (want - v) * (1 - Math.exp(-dt / time))

/** การกดปุ่มใช้หนึ่งครั้ง: ล็อกเป้าไว้จนจบท่า และจำการกดล่วงหน้าได้หนึ่งครั้ง */
export interface Press<T> {
  /** เริ่มเหวี่ยง: ล็อกเป้านี้ */
  lock(target: T | null): void
  /** จบท่า: ปล่อยเป้า */
  release(): void
  /** เป้าที่ใช้จริงตอนนี้: ที่ล็อกไว้ก่อน ไม่มีค่อยเล็งใหม่ */
  target(live: () => T | null): T | null
  /** กดระหว่างเหวี่ยง: จำไว้ถึงเวลา until (กดซ้ำไม่สะสม) */
  buffer(until: number): void
  /** ถึงเวลาลงมือจากการกดล่วงหน้าหรือยัง — คืน true ครั้งเดียว แล้วลืม */
  take(now: number, ready: () => boolean): boolean
  /** ทิ้งการกดล่วงหน้า */
  drop(): void
}
export function createPress<T>(): Press<T> {
  let held: T | null = null
  let until = 0
  return {
    lock: (t) => void (held = t),
    release: () => void (held = null),
    target: (live) => held ?? live(),
    buffer: (t) => void (until = t),
    take(now, ready) {
      if (!until) return false
      if (now > until) until = 0
      else if (ready()) {
        until = 0
        return true
      }
      return false
    },
    drop: () => void (until = 0),
  }
}

/** เพดานความเร็วในไร่ เมื่อเดินต่อเนื่องมาแล้ว walked ช่องโดยไม่ใช้เครื่องมือ: ช้าช่วงแรก แล้วไล่กลับถึงความเร็วที่โยก (want) */
export function fieldPace(walked: number, want: number, o: { maxSpeed: number; slowCells: number; easeCells: number }): number {
  if (want <= o.maxSpeed) return want
  const k = Math.min(1, Math.max(0, (walked - o.slowCells) / o.easeCells))
  return o.maxSpeed + (want - o.maxSpeed) * k * k * (3 - 2 * k)
}
