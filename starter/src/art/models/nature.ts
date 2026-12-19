// เศษซากในไร่และของธรรมชาติชิ้นเล็ก (หมวด nature ของ docs/ASSETS.md) — ใช้แทนกล่องชั่วคราวบนช่องที่ยังรก
// สไตล์เดียวกับฉากสวนของเกมแรก: กอหญ้าเป็นใบเรียวเอียงสามทิศ หินเป็นทรงกลมแบนสีเทาอุ่น ไม้เป็นท่อนสีน้ำตาลแดง
// จุดกำเนิดอยู่กลางฐาน ขนาดพอดีช่อง 1 ม. option variant (เลขใดก็ได้) หมุนและสลับสีให้แต่ละช่องไม่ซ้ำกัน
import * as THREE from 'three'
import { BALL_LOW, BALL_MID, BALL_TINY, BLADE, POST, POST_LOW, bake, disposeBaked, partsFor, type PartFn } from '../kit'

interface Piece {
  name: string
  size: readonly [width: number, height: number, depth: number]
  build: (q: PartFn, v: number) => void
}

const GREENS = [0x6fbe3a, 0x4f9e2f, 0x8fd04a, 0xb5df76]
const STONES = [0x9ba3a8, 0x8a9399, 0xaab2b7]

const PIECES: Record<string, Piece> = {
  weed: {
    name: 'วัชพืช',
    size: [0.7, 0.5, 0.7],
    build(q, v) {
      // กอวัชพืช 3 กอย่อย กอละ 3 ใบเอียงออก + ดอกเหลืองเล็ก
      for (let c = 0; c < 3; c++) {
        const a = c * 2.1 + v
        const cx = Math.sin(a) * 0.17
        const cz = Math.cos(a) * 0.17
        const h = 0.3 + ((c + v) % 3) * 0.08
        for (const k of [-1, 0, 1]) q(GREENS[(c + k + 4 + v) % GREENS.length], cx + k * 0.07, h / 2, cz, 0.1, h, 0.1, BLADE).rotation.z = -k * 0.5
      }
      q(0xffd23c, 0.02, 0.4, 0.03, 0.09, 0.07, 0.09, BALL_TINY)
      q(0x4f9e2f, 0.02, 0.2, 0.03, 0.03, 0.4, 0.03, POST_LOW)
    },
  },
  rock: {
    name: 'หิน',
    size: [0.6, 0.3, 0.5],
    build(q, v) {
      q(STONES[v % 3], 0, 0.11, 0, 0.5, 0.26, 0.42, BALL_LOW)
      q(STONES[(v + 1) % 3], 0.2, 0.07, 0.14, 0.26, 0.16, 0.22, BALL_LOW)
      q(0xc3cacf, -0.06, 0.2, 0.05, 0.18, 0.07, 0.14, BALL_TINY) // เงาสว่างบนหิน
    },
  },
  twig: {
    name: 'กิ่งไม้',
    size: [0.9, 0.2, 0.5],
    build(q, v) {
      const main = q(0x8a5a34, 0, 0.06, 0, 0.11, 0.86, 0.11, POST)
      main.rotation.set(0, 0, Math.PI / 2)
      const fork = q(0x7a4e2c, 0.2, 0.08, -0.13, 0.08, 0.4, 0.08, POST)
      fork.rotation.set(Math.PI / 2, 0, -0.9)
      const fork2 = q(0x7a4e2c, -0.18, 0.08, 0.12, 0.07, 0.3, 0.07, POST)
      fork2.rotation.set(Math.PI / 2, 0, 0.8)
      q(GREENS[v % 4], 0.33, 0.1, -0.24, 0.2, 0.05, 0.11, BALL_TINY).rotation.y = 0.6 // ใบที่ยังติดกิ่ง
      q(GREENS[(v + 1) % 4], -0.28, 0.1, 0.2, 0.18, 0.05, 0.1, BALL_TINY).rotation.y = -0.5
    },
  },
  stump: {
    name: 'ตอไม้',
    size: [0.9, 0.5, 0.9],
    build(q) {
      q(0x8a5a34, 0, 0.2, 0, 0.9, 0.4, 0.9, POST)
      q(0xd9b27a, 0, 0.41, 0, 0.6, 0.04, 0.6, POST) // หน้าตัด
      q(0xb98a54, 0, 0.43, 0, 0.34, 0.02, 0.34, POST) // วงปี
      for (let i = 0; i < 4; i++) q(0x7a4e2c, Math.sin(i * 1.6 + 0.4) * 0.36, 0.08, Math.cos(i * 1.6 + 0.4) * 0.36, 0.3, 0.18, 0.22, BALL_LOW).rotation.y = i * 1.6 + 0.4 // รากโผล่
      q(0x6fbe3a, 0.3, 0.3, 0.2, 0.2, 0.1, 0.16, BALL_TINY) // มอส
    },
  },
  boulder: {
    name: 'ก้อนหินใหญ่',
    size: [1.1, 0.8, 1],
    build(q) {
      q(0x8f989e, 0, 0.34, 0, 1.0, 0.76, 0.9, BALL_MID)
      q(0x9ba3a8, 0.34, 0.2, 0.26, 0.5, 0.42, 0.46, BALL_LOW)
      q(0x818a90, -0.36, 0.16, -0.2, 0.44, 0.34, 0.4, BALL_LOW)
      q(0xb7bfc4, -0.08, 0.62, 0.1, 0.44, 0.16, 0.36, BALL_TINY)
      q(0x6fbe3a, 0.2, 0.56, -0.22, 0.34, 0.1, 0.28, BALL_TINY) // มอส
    },
  },
}

export const names: Record<string, string> = Object.fromEntries(Object.entries(PIECES).map(([id, p]) => [id, p.name]))

export function options(_id: string): Record<string, unknown[]> {
  return { variant: [0, 1, 2, 3] }
}

export function make(id: string, options: Record<string, string | number | boolean> = {}): THREE.Group {
  const piece = PIECES[id]
  if (!piece) throw new RangeError(`nature/${id}`)
  const variant = Math.abs(Math.floor(Number(options.variant ?? 0))) || 0
  const root = new THREE.Group()
  root.name = `nature/${id}`
  piece.build(partsFor(root), variant)
  bake(root)
  root.rotation.y = variant * 1.3
  const [w, h, d] = piece.size
  root.userData = { id, options: { variant }, size: { width: w, depth: d, height: h }, anchors: {} }
  return root
}

export function dispose(root: THREE.Object3D): void {
  disposeBaked(root)
  root.removeFromParent()
}
