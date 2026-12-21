// ชุด sprite ของชิ้นตัวอย่างฟาร์ม (docs/tasks/look-v3-farm-slice.md ฝั่งกราฟิก ข้อ 1–2)
// ใช้เฉพาะตอนถ่าย (ฉากตรวจ ?review=sprites และ tools/bake-sprites.mjs) — เกมโหลดไฟล์ที่ถ่ายแล้วจาก src/assets/sprites ผ่าน art/sprites/index.ts
import type * as THREE from 'three'
import * as assets from '../../assets/registry'
import type { FrameSpec, PixelArt, SheetSpec } from './bake'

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
  cell: 64,
  actor: { make: () => assets.make('characters', id), dispose: (o) => { equip(o, null); assets.dispose(o) }, frames: personFrames(full) },
})

function animal(id: string, cell: number, step: number, clips: ('run' | 'eat' | 'sleep')[]): SheetSpec {
  const period = TAU / step
  const frames: FrameSpec[] = [
    { clip: 'idle', frames: 2, fps: 1.5, loop: true, pose: (o, i) => assets.animate(o, 'idle', i * 0.8) },
    { clip: 'walk', frames: 4, fps: 8, loop: true, pose: (o, i) => assets.animate(o, 'walk', (i / 4) * period + period / 8) },
  ]
  if (clips.includes('run')) frames.push({ clip: 'run', frames: 4, fps: 11, loop: true, pose: (o, i) => assets.animate(o, 'run', ((i / 4) * period + period / 8) / 1.4) })
  if (clips.includes('eat')) frames.push({ clip: 'eat', frames: 2, fps: 3, loop: true, pose: (o, i) => assets.animate(o, 'eat', i * 0.5) })
  if (clips.includes('sleep')) frames.push({ clip: 'sleep', frames: 1, pose: (o) => assets.animate(o, 'sleep', 0) })
  return { id, cell, actor: { make: () => assets.make('animals', id), dispose: assets.dispose, frames } }
}

/** พืช 4 ชนิดของฤดูแรก (data/crops.ts ฤดูใบไม้ผลิ) */
export const FIELD_CROPS = ['radish', 'morningglory', 'cucumber', 'cabbage'] as const
const STAGES = ['seedling', 'young', 'growing', 'ripe', 'regrowth', 'spent'] as const
/** เศษซากเรียงตามชนิดของ FieldCell.debris: weed stone twig stump rock */
const DEBRIS = ['weed', 'rock', 'twig', 'stump', 'boulder'] as const

const INK = 0x2b1b17
/** วาดจากตัวอักษร: แต่ละบรรทัดเป็นแถวพิกเซล (จุด = เว้น) */
function stamp(art: PixelArt, x: number, y: number, rows: readonly string[], colors: Record<string, number>): void {
  rows.forEach((line, j) => [...line].forEach((ch, i) => { if (colors[ch] !== undefined) art.set(x + i, y + j, colors[ch]) }))
}
const RADISH = ['..kkkk..', '.kwwwwk.', 'kwwwwwgk', 'kwwwwggk', '.kwwwgk.', '..kkkk..']
const CUCUMBER = ['.kkk.', 'kllgk', 'klggk', 'klggk', 'klggk', 'klggk', 'kgggk', '.kkk.']
const BLOSSOM = ['.y.', 'yoy', '.y.']
const WEED = [
  '......k.......',
  '..k..klk..k...',
  '.klk.klk.klk..',
  '.kllkkgkkllk..',
  '..kllkgkllk.k.',
  'kk.klggglk.klk',
  'kllkkgggkkkllk',
  '.kllgggggglk..',
  '..kkgddgdgk...',
  '...kkkkkkk....',
]
/** ผลสุกให้เห็นชัดจากมุมบน (ช่อง 42 px: เท้าอยู่ที่ y ≈ 29) */
const RIPE: Record<string, (art: PixelArt) => void> = {
  radish: (art) => { for (const [x, y] of [[8, 27], [25, 27], [17, 31]]) stamp(art, x, y, RADISH, { k: INK, w: 0xfffaec, g: 0xb8b4ac }) },
  cucumber: (art) => {
    for (const [x, y] of [[8, 24], [19, 27], [30, 23]]) stamp(art, x, y, CUCUMBER, { k: INK, l: 0xbfc80b, g: 0x94c30e })
    for (const [x, y] of [[14, 14], [26, 17], [20, 21]]) stamp(art, x, y, BLOSSOM, { y: 0xfae836, o: 0xf99c18 })
  },
  morningglory: (art) => { for (const [x, y] of [[11, 18], [28, 17], [20, 23]]) stamp(art, x, y, ['.w.', 'wpw', '.w.'], { w: 0xfffaec, p: 0xd63a74 }) },
}
/** กะหล่ำปลีวาดมือ (ระยะ 1–4): ใบนอกซ้อนเป็นกลีบ หัวกลมอ่อนตรงกลางมีเส้นใบ */
function cabbage(col: number, art: PixelArt): void {
  const r = [0, 6, 9, 13, 10, 0][col]
  if (!r) return
  art.clear()
  const cx = 21, cy = 23
  const disc = (x0: number, y0: number, rad: number, fill: number, edge: number) => {
    for (let y = -Math.ceil(rad); y <= rad; y++) for (let x = -Math.ceil(rad); x <= rad; x++) {
      const d = Math.hypot(x, y * 1.15)
      if (d <= rad) art.set(Math.round(x0 + x), Math.round(y0 + y), d > rad - 1 ? edge : fill)
    }
  }
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + ((i % 2 ? i : -i) * Math.PI) / 7
    disc(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.5, r * 0.48, i % 2 ? 0x7ab222 : 0x94c30e, 0x2d6b0c)
  }
  const head = r * (col === 3 ? 0.62 : 0.45)
  disc(cx, cy - 1, head, col === 3 ? 0xbfc80b : 0x94c30e, 0x498b1c)
  // เส้นใบแผ่จากโคนหัว
  for (const s of [-1, 0, 1]) for (let k = 0; k < head * 1.3; k++) art.set(Math.round(cx + s * k * 0.55), Math.round(cy - 1 + head * 0.7 - k), col === 3 ? 0xfceaa3 : 0xbfc80b)
  const ink: [number, number][] = []
  for (let y = 0; y < art.size; y++) for (let x = 0; x < art.size; x++)
    if (!art.filled(x, y) && (art.filled(x - 1, y) || art.filled(x + 1, y) || art.filled(x, y - 1) || art.filled(x, y + 1))) ink.push([x, y])
  for (const [x, y] of ink) art.set(x, y, INK)
}
/** เศษซาก: วัชพืชวาดมือทั้งชิ้น ชิ้นอื่นเติมเงาลายตารางใต้ตัว */
function touchDebris(col: number, art: PixelArt): void {
  if (DEBRIS[col] === 'weed') {
    art.clear()
    stamp(art, 14, 21, WEED, { k: INK, l: 0x94c30e, g: 0x5ea317, d: 0x2d6b0c })
    return
  }
  const rx = [0, 7, 11, 12, 14][col]
  const cy = [0, 32, 30, 34, 34][col]
  for (let y = -4; y <= 4; y++) for (let x = -rx; x <= rx; x++)
    if ((x * x) / (rx * rx) + (y * y) / 16 <= 1 && (x + y) % 2 === 0 && !art.filled(21 + x, cy + y)) art.set(21 + x, cy + y, 0x704828)
}

const field: SheetSpec = {
  id: 'field',
  cell: 42,
  elevation: 48,
  feet: 0.3,
  rows: [
    ...FIELD_CROPS.map((id) => ({ clip: `crop:${id}`, cells: STAGES.map((stage) => () => assets.make('flowers', id, { stage })), touch: (col: number, art: PixelArt) => { if (id === 'cabbage') cabbage(col, art); else if (STAGES[col] === 'ripe') RIPE[id]?.(art) }, dispose: assets.dispose })),
    { clip: 'debris', cells: DEBRIS.map((id) => () => assets.make('nature', id)), touch: touchDebris, dispose: assets.dispose },
  ],
}

export const SHEET_SPECS: Record<string, SheetSpec> = {
  playerb: person('playerb', true),
  kheng: person('kheng', false),
  dog: animal('dog', 32, 9, ['run', 'eat', 'sleep']),
  hen: animal('hen', 28, 12, ['eat', 'sleep']),
  horse: animal('horse', 72, 9, ['run', 'eat']),
  field,
}
