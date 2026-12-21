// ชุด sprite ของฟาร์ม 2D (remodel-2d-farm เฟส 3) — ใช้เฉพาะตอนถ่าย (?review=bake2d + farm2d/tools/bake.mjs)
// ผู้เล่นสูง 64 px (ถึงยอดหมวก) บนช่อง 32 px · สัตว์ตามสัดส่วนของผู้เล่น: ไก่ 0.35 หมา 0.50 แกะ 0.75 วัว 1.10 ม้า 1.25
import type * as THREE from 'three'
import * as assets from '../../assets/registry'
import { CROPS } from '../../data/crops'
import type { FrameSpec, SheetSpec } from './bake'

const TAU = Math.PI * 2
const WALK = TAU / 8
const RUN = TAU / 13
const SWING = 0.58
export const PLAYER_PX = 64

type Rig = { arms: THREE.Object3D[]; legs: THREE.Object3D[]; head: THREE.Object3D }
const rigOf = (o: THREE.Object3D) => o.userData.legacyRig as Rig | undefined

function equip(obj: THREE.Object3D, tool: string | null, category = 'tools'): void {
  const held = obj.userData.spriteHeld as THREE.Object3D | undefined
  if (held) {
    held.removeFromParent()
    assets.dispose(held)
    obj.userData.spriteHeld = undefined
  }
  if (tool && assets.has(category, tool)) {
    const item = assets.make(category, tool)
    assets.hold(obj, item)
    obj.userData.spriteHeld = item
  }
}

/** จังหวะเครื่องมือ 4 เฟรม: เงื้อ → เงื้อสุด → กระทบ → คืนตัว */
const SWING_AT = [0.1, 0.36, 0.66, 0.93]
const TOOLS = ['hoe', 'can', 'sickle', 'axe', 'hammer'] as const

function playerFrames(): FrameSpec[] {
  const f: FrameSpec[] = [
    { clip: 'idle', frames: 2, fps: 1.6, loop: true, pose: (o, i) => { equip(o, null); assets.animate(o, 'idle', i * 0.9) } },
    { clip: 'walk', frames: 6, fps: 9, loop: true, pose: (o, i) => assets.animate(o, 'walk', (i / 6) * WALK + WALK / 12) },
    { clip: 'run', frames: 6, fps: 13, loop: true, pose: (o, i) => assets.animate(o, 'run', (i / 6) * RUN + RUN / 12) },
  ]
  for (const tool of TOOLS)
    f.push({ clip: tool, frames: 4, fps: 4 / SWING, pose: (o, i) => { if (i === 0) equip(o, tool); assets.animate(o, tool, SWING_AT[i] * SWING) } })
  // เก็บเกี่ยว/หว่าน/ยื่นของ: ก้มยื่นมือ
  f.push({ clip: 'harvest', frames: 4, fps: 4 / SWING, pose: (o, i) => { equip(o, null); assets.animate(o, 'hold', SWING_AT[i] * SWING) } })
  f.push({ clip: 'gift', frames: 3, fps: 5, pose: (o, i) => { assets.animate(o, 'hold', [0.2, 0.5, 0.5][i] * SWING); const r = rigOf(o); if (r && i === 2) r.arms.forEach((a) => (a.rotation.x -= 0.25)) } })
  // ตกปลา: เหวี่ยง 3 เฟรม แล้วถือคันค้าง 2 เฟรม
  f.push({ clip: 'fish', frames: 5, fps: 6, pose: (o, i) => { if (i === 0) equip(o, 'rod', 'gear'); assets.animate(o, 'fish', [0.05, 0.3, 0.55, 0.9, 1.6][i]) } })
  f.push({ clip: 'carry', frames: 2, fps: 1.6, loop: true, pose: (o, i) => { equip(o, null); assets.animate(o, 'idle', i * 0.9); assets.poseUpperBody(o, 'carry', 1) } })
  f.push({ clip: 'carrywalk', frames: 6, fps: 9, loop: true, pose: (o, i) => { assets.animate(o, 'walk', (i / 6) * WALK + WALK / 12); assets.poseUpperBody(o, 'carry', 1) } })
  // ยกของขึ้นจากพื้น: ก้ม → ยกถึงอก → ชูเหนือหัว
  f.push({ clip: 'lift', frames: 3, fps: 9, pose: (o, i) => { if (i < 2) assets.animate(o, 'hold', [0.5, 0.2][i] * SWING); else { assets.animate(o, 'idle', 0); assets.poseUpperBody(o, 'carry', 1) } } })
  // ลูบสัตว์: ก้มเล็กน้อย แขนข้างหนึ่งยื่นลูบไปมา
  f.push({ clip: 'pet', frames: 4, fps: 6, loop: true, pose: (o, i) => { assets.animate(o, 'idle', 0); const r = rigOf(o); o.rotation.x += 0.3; if (r) { r.arms[0].rotation.x = -1.05 + Math.sin((i / 4) * TAU) * 0.22; r.arms[0].rotation.z = 0.1 } } })
  // หมดแรง: ก้มหน้า ไหล่ตก หอบ
  f.push({ clip: 'tired', frames: 2, fps: 2.2, loop: true, pose: (o, i) => { assets.animate(o, 'giftDislike', 1); o.rotation.x += 0.24 + i * 0.07; o.position.y -= i * 0.02 } })
  // นอน: หงายหลัง
  f.push({ clip: 'sleep', frames: 2, fps: 0.8, loop: true, pose: (o, i) => { assets.animate(o, 'idle', i * 0.9); o.rotation.x = -1.42; o.position.y = 0.42; o.position.z = 0.9 } })
  return f
}

function villagerFrames(): FrameSpec[] {
  return [
    { clip: 'idle', frames: 2, fps: 1.6, loop: true, pose: (o, i) => assets.animate(o, 'idle', i * 0.9) },
    { clip: 'walk', frames: 6, fps: 9, loop: true, pose: (o, i) => assets.animate(o, 'walk', (i / 6) * WALK + WALK / 12) },
    { clip: 'giftLove', frames: 2, fps: 5, loop: true, pose: (o, i) => assets.animate(o, 'giftLove', 0.3 + i * 0.3) },
    { clip: 'giftLike', frames: 2, fps: 4.5, loop: true, pose: (o, i) => assets.animate(o, 'giftLike', 0.11 + i * 0.22) },
    { clip: 'giftDislike', frames: 1, pose: (o) => assets.animate(o, 'giftDislike', 1) },
    { clip: 'giftHate', frames: 2, fps: 6, loop: true, pose: (o, i) => assets.animate(o, 'giftHate', 0.5 + i * 0.17) },
  ]
}

export interface Fitted {
  spec: SheetSpec
  /** ความสูงเป้าหมายของตัว (px) */
  fit: number
}

const person = (id: string, bag?: 'medium' | 'large'): Fitted => ({
  fit: PLAYER_PX,
  spec: {
    id: bag ? `${id}-${bag}` : id,
    cell: 88,
    feet: 0.2,
    elevation: 30,
    actor: { make: () => assets.make('characters', id, bag ? { bag } : {}), dispose: (o) => { equip(o, null); assets.dispose(o) }, frames: playerFrames() },
  },
})

const villager = (id: string): Fitted => ({
  // ชาวบ้านใช้อัตราส่วนเดียวกับผู้เล่น (โมเดลสูงต่างกันเล็กน้อยตามคน): ปรับภายหลังใน bake ด้วย density เดียวกัน
  fit: 0,
  spec: { id, cell: 84, feet: 0.2, elevation: 30, actor: { make: () => assets.make('characters', id), dispose: assets.dispose, frames: villagerFrames() } },
})

function animal(id: string, ratio: number, cell: number, step: number): Fitted {
  const period = TAU / step
  const frames: FrameSpec[] = [
    { clip: 'idle', frames: 2, fps: 1.5, loop: true, pose: (o, i) => assets.animate(o, 'idle', i * 0.8) },
    { clip: 'walk', frames: 4, fps: 7, loop: true, pose: (o, i) => assets.animate(o, 'walk', (i / 4) * period + period / 8) },
    { clip: 'eat', frames: 2, fps: 3, loop: true, pose: (o, i) => assets.animate(o, 'eat', i * 0.5) },
    { clip: 'sleep', frames: 1, pose: (o) => assets.animate(o, 'sleep', 0) },
  ]
  return { fit: Math.round(PLAYER_PX * ratio), spec: { id, cell, feet: 0.22, elevation: 30, actor: { make: () => assets.make('animals', id), dispose: assets.dispose, frames } } }
}

/** พืชทุกชนิด × 6 ระยะ และเศษซาก 5 ชนิด: ถ่ายจากโมเดลของเรา (พืชสุก 4 ชนิดที่มีในภาพอ้างอิงใช้ภาพตัดแทน ดู farm2d/view/plots.ts) */
const STAGES = ['seedling', 'young', 'growing', 'ripe', 'regrowth', 'spent'] as const
const DEBRIS = ['weed', 'rock', 'twig', 'stump', 'boulder'] as const
export const cropSheet = (): SheetSpec => ({
  id: 'crops',
  cell: 56,
  density: 27,
  elevation: 32,
  feet: 0.24,
  rows: [
    ...CROPS.map((c) => ({ clip: c.id, cells: STAGES.map((stage) => () => assets.make('flowers', c.id, { stage })), dispose: assets.dispose })),
    { clip: 'debris', cells: DEBRIS.map((id) => () => assets.make('nature', id)), dispose: assets.dispose },
  ],
})

export const PLAYER_ID = 'playerb'

export function fittedSpecs(): Record<string, Fitted> {
  const out: Record<string, Fitted> = {
    playerb: person('playerb'),
    'playerb-medium': person('playerb', 'medium'),
    'playerb-large': person('playerb', 'large'),
    hen: animal('hen', 0.35, 32, 12),
    chick: animal('chick', 0.2, 24, 14),
    dog: animal('dog', 0.5, 48, 9),
    sheep: animal('sheep', 0.75, 64, 9),
    lamb: animal('lamb', 0.48, 48, 10),
    cow: animal('cow', 1.1, 96, 8),
    calf: animal('calf', 0.7, 64, 9),
    horse: animal('horse', 1.25, 104, 9),
    foal: animal('foal', 0.85, 80, 9),
  }
  for (const raw of assets.list('characters') as unknown[]) {
    const id = typeof raw === 'string' ? raw : (raw as { id: string }).id
    if (!out[id] && !id.startsWith('player')) out[id] = villager(id)
  }
  return out
}
