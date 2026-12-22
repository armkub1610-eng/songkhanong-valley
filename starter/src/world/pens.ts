// ทางเดินและประตูคอกของโซน 2D (CAST_AND_TOWN 2.1) — ฟังก์ชันล้วน อ่านข้อมูลจากฉาก farm2d ไม่แก้ฉาก
// - เดินบนทางเร็วขึ้น PLAYER.pathBoost (10%)
// - รั้วคอกทุกคอก: ช่องว่างระหว่างรั้วแนวเดียวกัน = ประตู เปิดเองเมื่อผู้เล่นเข้าใกล้ ปิดเองเมื่อเดินผ่านไปแล้ว สัตว์ไม่หลุด
import { PEN } from '../data/pens'
import { sceneOf } from '../farm2d/scenes'
import type { Scene } from '../farm2d/scene'
import type { ZoneData, ZoneGate } from './types'

/** อยู่บนทางเดิน/ลาน/ถนนของฉาก 2D ไหม (ฉาก 3D ใช้ view.onPath) */
export function onFlatPath(zone: ZoneData, x: number, z: number): boolean {
  if (zone.paths?.some((r) => Math.abs(x - r.at[0]) < r.size[0] / 2 && Math.abs(z - r.at[1]) < r.size[1] / 2)) return true
  const s = zone.flat ? sceneOf(zone.id) : undefined
  return !!s && s.path(x, z) < 0
}

export interface PenGate extends ZoneGate {
  /** แนวรั้ว: 'h' = รั้วแนวนอน (เดินผ่านตามแกน z) */
  axis: 'h' | 'v'
}

/** หาประตูจากช่องว่างระหว่างรั้วที่อยู่แนวเดียวกัน (กว้าง PEN.gateMin–PEN.gateMax) */
export function fenceGates(scene: Pick<Scene, 'fencesH' | 'fencesV'>): PenGate[] {
  const out: PenGate[] = []
  const scan = (list: [number, number, number][], axis: 'h' | 'v') => {
    const byLine = new Map<number, [number, number][]>()
    for (const [a, b, line] of list) byLine.set(line, [...(byLine.get(line) ?? []), [Math.min(a, b), Math.max(a, b)]])
    for (const [line, spans] of byLine) {
      spans.sort((p, q) => p[0] - q[0])
      for (let i = 1; i < spans.length; i++) {
        const gap = spans[i][0] - spans[i - 1][1]
        if (gap < PEN.gateMin || gap > PEN.gateMax) continue
        const [s, e] = [spans[i - 1][1], spans[i][0]]
        const key = `gate:${axis}:${line}:${s}`
        out.push(axis === 'h' ? { key, axis, from: [s, line], to: [e, line] } : { key, axis, from: [line, s], to: [line, e] })
      }
    }
  }
  scan(scene.fencesH, 'h')
  scan(scene.fencesV, 'v')
  return out
}

/** ประตูคอกของโซนนี้ (ข้อมูลโซนที่มีอยู่แล้ว หรือหาจากรั้วในฉาก 2D) */
export function penGatesOf(zone: ZoneData): ZoneGate[] {
  if (zone.gates?.length) return zone.gates
  const s = zone.flat ? sceneOf(zone.id) : undefined
  return s ? fenceGates(s) : []
}

const gateDistance = (g: ZoneGate, x: number, z: number) => {
  const [ax, az] = g.from
  const [bx, bz] = g.to
  const dx = bx - ax, dz = bz - az
  const len2 = dx * dx + dz * dz || 1
  const t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / len2, 0), 1)
  return Math.hypot(x - (ax + dx * t), z - (az + dz * t))
}

/**
 * สถานะประตูต่อเฟรม: เปิดเมื่อผู้เล่นเข้าใกล้กว่า PEN.openNear, ปิดเมื่อห่างเกิน PEN.closeFar (ระยะต่างกันกันประตูกระพือ)
 * คืน set ของ key ประตูที่เปิดอยู่
 */
export function stepGates(gates: ZoneGate[], open: ReadonlySet<string>, px: number, pz: number): Set<string> {
  const next = new Set<string>()
  for (const g of gates) {
    const d = gateDistance(g, px, pz)
    if (d < PEN.openNear || (open.has(g.key) && d < PEN.closeFar)) next.add(g.key)
  }
  return next
}

/** ตัวชนของประตูที่ปิดอยู่ (สำหรับสัตว์ และผู้เล่นที่อยู่ไกล) */
export function closedGateRects(gates: ZoneGate[], open: ReadonlySet<string>) {
  return gates
    .filter((g) => !open.has(g.key))
    .map((g) => {
      const x0 = Math.min(g.from[0], g.to[0]), x1 = Math.max(g.from[0], g.to[0])
      const z0 = Math.min(g.from[1], g.to[1]), z1 = Math.max(g.from[1], g.to[1])
      const t = PEN.thickness / 2
      return { at: [(x0 + x1) / 2, (z0 + z1) / 2] as [number, number], size: [Math.max(x1 - x0, 2 * t), Math.max(z1 - z0, 2 * t)] as [number, number] }
    })
}

/** สัตว์ในคอก: บีบตำแหน่งให้อยู่ในกล่องคอก (เว้นขอบ) — ประตูเปิดอยู่ก็ไม่หลุด เพราะสัตว์ไม่ข้ามแนวรั้ว */
export function confine(box: { x0: number; x1: number; z0: number; z1: number }, x: number, z: number): [number, number] {
  const m = PEN.animalMargin
  return [Math.min(Math.max(x, box.x0 + m), box.x1 - m), Math.min(Math.max(z, box.z0 + m), box.z1 - m)]
}
