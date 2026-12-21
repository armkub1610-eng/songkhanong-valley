// ชุด sprite ของชิ้นตัวอย่างฟาร์ม (docs/tasks/look-v3-farm-slice.md ฝั่งกราฟิก ข้อ 1–2)
// ใช้เฉพาะตอนถ่าย (ฉากตรวจ ?review=sprites และ tools/bake-sprites.mjs) — เกมโหลดไฟล์ที่ถ่ายแล้วจาก src/assets/sprites ผ่าน art/sprites/index.ts
import type * as THREE from 'three'
import * as assets from '../../assets/registry'
import type { FrameSpec, SheetSpec } from './bake'

const TAU = Math.PI * 2
/** คาบท่าเดิน/วิ่งของตัวละคร (animate ใช้ sin(t×8) และ sin(t×13)) */
const WALK = TAU / 8
const RUN = TAU / 13
/** ความยาวจังหวะเหวี่ยงเครื่องมือ (assets/legacy.ts TOOL_SWING_SECONDS) */
const SWING = 0.58
const TOOLS = ['hoe', 'can', 'sickle', 'axe', 'hammer'] as const

/** เปลี่ยนของในมือ (null = มือเปล่า) */
function equip(obj: THREE.Object3D, tool: string | null): void {
  const held = obj.userData.spriteHeld as THREE.Object3D | undefined
  if (held) {
    held.removeFromParent()
    assets.dispose(held)
    obj.userData.spriteHeld = undefined
  }
  if (tool) {
    const item = assets.make('tools', tool)
    assets.hold(obj, item)
    obj.userData.spriteHeld = item
  }
}

function personFrames(full: boolean): FrameSpec[] {
  const frames: FrameSpec[] = [
    { clip: 'idle', frames: 2, fps: 1.5, loop: true, pose: (o, i) => { equip(o, null); assets.animate(o, 'idle', i * 0.9) } },
    { clip: 'walk', frames: 4, fps: 8, loop: true, pose: (o, i) => assets.animate(o, 'walk', (i / 4) * WALK + WALK / 8) },
  ]
  if (!full) return frames
  frames.push({ clip: 'run', frames: 4, fps: 11, loop: true, pose: (o, i) => assets.animate(o, 'run', (i / 4) * RUN + RUN / 8) })
  for (const tool of TOOLS)
    frames.push({ clip: tool, frames: 3, fps: 6, pose: (o, i) => { if (i === 0) equip(o, tool); assets.animate(o, tool, [0.12, 0.5, 0.92][i] * SWING) } })
  frames.push({ clip: 'carry', frames: 1, pose: (o) => { equip(o, null); assets.animate(o, 'idle', 0); assets.poseUpperBody(o, 'carry', 1) } })
  frames.push({ clip: 'carrywalk', frames: 4, fps: 8, loop: true, pose: (o, i) => { assets.animate(o, 'walk', (i / 4) * WALK + WALK / 8); assets.poseUpperBody(o, 'carry', 1) } })
  // นอนพัก (หน้าเริ่มเกม): หงายหลังบนหญ้า
  frames.push({ clip: 'rest', frames: 1, pose: (o) => { assets.animate(o, 'idle', 0); o.rotation.x = -1.42; o.position.y = 0.42; o.position.z = 1.0 } })
  return frames
}

const person = (id: string, full: boolean): SheetSpec => ({
  id,
  span: 2.9,
  actor: { make: () => assets.make('characters', id), dispose: (o) => { equip(o, null); assets.dispose(o) }, frames: personFrames(full) },
})

function animal(id: string, span: number, step: number, clips: ('run' | 'eat' | 'sleep')[]): SheetSpec {
  const period = TAU / step
  const frames: FrameSpec[] = [
    { clip: 'idle', frames: 2, fps: 1.5, loop: true, pose: (o, i) => assets.animate(o, 'idle', i * 0.8) },
    { clip: 'walk', frames: 4, fps: 8, loop: true, pose: (o, i) => assets.animate(o, 'walk', (i / 4) * period + period / 8) },
  ]
  if (clips.includes('run')) frames.push({ clip: 'run', frames: 4, fps: 11, loop: true, pose: (o, i) => assets.animate(o, 'run', ((i / 4) * period + period / 8) / 1.4) })
  if (clips.includes('eat')) frames.push({ clip: 'eat', frames: 2, fps: 3, loop: true, pose: (o, i) => assets.animate(o, 'eat', i * 0.5) })
  if (clips.includes('sleep')) frames.push({ clip: 'sleep', frames: 1, pose: (o) => assets.animate(o, 'sleep', 0) })
  return { id, span, actor: { make: () => assets.make('animals', id), dispose: assets.dispose, frames } }
}

/** พืช 4 ชนิดของฤดูแรก (data/crops.ts ฤดูใบไม้ผลิ) */
export const FIELD_CROPS = ['radish', 'morningglory', 'cucumber', 'cabbage'] as const
const STAGES = ['seedling', 'young', 'growing', 'ripe', 'regrowth', 'spent'] as const
/** เศษซากเรียงตามชนิดของ FieldCell.debris: weed stone twig stump rock */
const DEBRIS = ['weed', 'rock', 'twig', 'stump', 'boulder'] as const

const field: SheetSpec = {
  id: 'field',
  span: 1.9,
  elevation: 48,
  feet: 0.3,
  rows: [
    ...FIELD_CROPS.map((id) => ({ clip: `crop:${id}`, cells: STAGES.map((stage) => () => assets.make('flowers', id, { stage })), dispose: assets.dispose })),
    { clip: 'debris', cells: DEBRIS.map((id) => () => assets.make('nature', id)), dispose: assets.dispose },
  ],
}

export const SHEET_SPECS: Record<string, SheetSpec> = {
  playerb: person('playerb', true),
  kheng: person('kheng', false),
  dog: animal('dog', 1.45, 9, ['run', 'eat', 'sleep']),
  hen: animal('hen', 1.3, 12, ['eat', 'sleep']),
  horse: animal('horse', 3.3, 9, ['run', 'eat']),
  field,
}
