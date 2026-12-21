// ต้นไม้/พุ่ม/กอบัวตามฤดู และดอกไม้ที่เหลือ (หมวด nature + flowers ของ docs/ASSETS.md) ระดับ "ดีพอใช้"
// option season = spring/summer/autumn/winter (สีใบเปลี่ยน หน้าหนาวใบบางลง) · cassia มี level 1–5 · grass/jasmine มี stage
// จุดกำเนิดกลางโคนต้น · ชิ้นละ 1 draw call
import * as THREE from 'three'
import { Builder, mergeTree } from '../build'
import { BALL_LOW, BALL_MID, BALL_TINY, BLADE, POST } from '../kit'

type Opt = Record<string, string | number | boolean>
interface Piece {
  name: string
  options?: Record<string, unknown[]>
  build: (b: Builder, o: Opt) => void
}

const SEASONS = ['spring', 'summer', 'autumn', 'winter']
const TRUNK = 0x8a5a34
/** สีใบ [หลัก, อ่อน] ตามฤดู */
const LEAVES: Record<string, [number, number]> = {
  spring: [0x6fc23e, 0xa6e06a],
  summer: [0x3f9a2e, 0x6fbe3a],
  autumn: [0xe0902e, 0xf2c84b],
  winter: [0x8fae8a, 0xc8d8c0],
}
const leaf = (o: Opt) => LEAVES[String(o.season)] ?? LEAVES.summer
const thin = (o: Opt) => (o.season === 'winter' ? 0.8 : 1)

/** ทรงพุ่มกลมหลายก้อนรอบยอด */
function crown(b: Builder, o: Opt, y: number, r: number, n = 5, flat = 0.75) {
  const [main, light] = leaf(o)
  const k = thin(o)
  b.q(main, 0, y, 0, r * 2 * k, r * 2 * flat * k, r * 2 * k, BALL_MID)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.4
    b.q(i % 2 ? light : main, Math.cos(a) * r * 0.7, y + (i % 2 ? 0.25 : -0.2) * r, Math.sin(a) * r * 0.7, r * 1.2 * k, r * flat * 1.1 * k, r * 1.2 * k, BALL_LOW)
  }
}

function fruitDots(b: Builder, color: number, y: number, r: number, n: number, s = 0.22, sy = s) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4
    b.q(color, Math.cos(a) * r, y - (i % 3) * 0.2, Math.sin(a) * r, s, sy, s, BALL_TINY)
  }
}

function fronds(b: Builder, color: number, y: number, len: number, n: number, droop = 0.5) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    b.beam(color, 0, y, 0, Math.cos(a) * len, y - len * droop + (i % 2) * 0.3, Math.sin(a) * len, 0.7, BALL_LOW).scale.y = 0.3
  }
}

const NATURE: Record<string, Piece> = {
  cassia: {
    name: 'คูน',
    options: { level: [1, 2, 3, 4, 5], season: SEASONS },
    build(b, o) {
      // ระดับ 1 ต้นกล้า → 5 ต้นใหญ่ช่อดอกเหลืองห้อย
      const lv = Math.min(5, Math.max(1, Number(o.level ?? 3)))
      const s = 0.35 + lv * 0.33
      b.box(TRUNK, 0, 0, 0, 0.3 * s, 2.2 * s, 0.3 * s, POST)
      crown(b, o, 2.8 * s, 1.3 * s, 5)
      if (lv >= 3 && o.season !== 'winter') {
        for (let i = 0; i < lv * 3; i++) {
          const a = i * 2.4
          b.q(0xffd43b, Math.cos(a) * 1.1 * s, 2.2 * s - (i % 3) * 0.2 * s, Math.sin(a) * 1.1 * s, 0.3 * s, 0.8 * s, 0.3 * s, BALL_LOW)
        }
      }
    },
  },
  nipa: {
    name: 'ต้นจาก',
    options: { season: SEASONS },
    build(b, o) {
      const [main, light] = leaf(o)
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2
        b.beam(i % 2 ? light : main, 0, 0.1, 0, Math.cos(a) * 1.3, 2.6 - (i % 2) * 0.5, Math.sin(a) * 1.3, 0.7, BLADE).scale.z = 0.25
      }
      b.q(0x7a4e2c, 0.3, 0.3, 0.3, 0.5, 0.5, 0.5, BALL_LOW)
    },
  },
  mango: {
    name: 'มะม่วง',
    options: { season: SEASONS },
    build(b, o) {
      b.box(TRUNK, 0, 0, 0, 0.5, 2.0, 0.5, POST)
      crown(b, o, 3.3, 1.9, 6)
      if (o.season === 'summer') fruitDots(b, 0xf7b83c, 2.3, 1.3, 7, 0.24, 0.34)
    },
  },
  tamarind: {
    name: 'มะขาม',
    options: { season: SEASONS },
    build(b, o) {
      b.box(0x6b4a2c, 0, 0, 0, 0.6, 2.6, 0.6, POST)
      for (const s of [-1, 1]) b.beam(0x6b4a2c, 0, 2.2, 0, s * 1.3, 3.4, s * 0.3, 0.26)
      crown(b, o, 4.0, 2.3, 7, 0.55)
      if (o.season === 'autumn' || o.season === 'winter') fruitDots(b, 0x8a5a36, 3.2, 1.6, 6, 0.14, 0.5)
    },
  },
  coconut: {
    name: 'มะพร้าว',
    options: { season: SEASONS },
    build(b, o) {
      b.beam(0xa8885a, 0, 0, 0, 0.5, 5.0, 0, 0.34, POST)
      fronds(b, leaf(o)[0], 5.0, 2.2, 8)
      for (let i = 0; i < 3; i++) b.q(0x6f8a3a, 0.5 + Math.cos(i * 2.1) * 0.22, 4.7, Math.sin(i * 2.1) * 0.22, 0.34, 0.36, 0.34, BALL_LOW)
    },
  },
  banyan: {
    name: 'ไทร',
    options: { season: SEASONS },
    build(b, o) {
      b.box(0x7a5a3a, 0, 0, 0, 1.4, 3.0, 1.4, POST)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2
        b.box(0x8a6a48, Math.cos(a) * 1.7, 0, Math.sin(a) * 1.7, 0.12, 3.2, 0.12, POST)
        b.beam(0x7a5a3a, 0, 2.6, 0, Math.cos(a) * 1.8, 3.6, Math.sin(a) * 1.8, 0.3)
      }
      crown(b, o, 4.6, 3.2, 8, 0.6)
    },
  },
  bush: {
    name: 'พุ่มไม้',
    options: { season: SEASONS },
    build(b, o) {
      crown(b, o, 0.45, 0.55, 4, 0.8)
      if (o.season === 'spring') fruitDots(b, 0xf58ab8, 0.8, 0.4, 5, 0.14)
      if (o.season === 'autumn') fruitDots(b, 0xd9483b, 0.8, 0.4, 5, 0.12)
    },
  },
  grass: {
    name: 'หญ้าเลี้ยงสัตว์',
    options: { stage: [1, 2, 3] },
    build(b, o) {
      const st = Math.min(3, Math.max(1, Number(o.stage ?? 3)))
      const h = 0.15 + st * 0.17
      for (let i = 0; i < 4 + st * 3; i++) {
        const a = i * 2.4
        const r = 0.08 + (i % 4) * 0.09
        b.q(i % 2 ? 0x8fd04a : 0x6fbe3a, Math.cos(a) * r, h / 2, Math.sin(a) * r, 0.1, h, 0.05, BLADE).rotation.set(Math.sin(a) * 0.3, a, 0)
      }
    },
  },
  lotus: {
    name: 'กอบัว',
    options: { season: SEASONS },
    build(b, o) {
      const [main, light] = leaf(o)
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26
        const r = i === 0 ? 0 : 0.7
        b.box(i % 2 ? light : main, Math.cos(a) * r, 0.02, Math.sin(a) * r, 0.8, 0.04, 0.8, POST)
      }
      if (o.season === 'winter') return
      for (const [x, z, h] of [[0.2, 0.1, 0.6], [-0.5, 0.4, 0.45]] as const) {
        b.box(0x5a9a3a, x, 0, z, 0.05, h, 0.05)
        for (let i = 0; i < 5; i++) b.q(0xf58ab8, x + Math.cos(i * 1.26) * 0.1, h + 0.1, z + Math.sin(i * 1.26) * 0.1, 0.14, 0.3, 0.14, BLADE)
        b.q(0xffd43b, x, h + 0.06, z, 0.12, 0.1, 0.12, BALL_TINY)
      }
    },
  },
}

const FLOWERS: Record<string, Piece> = {
  jasmine: {
    name: 'มะลิ',
    options: { stage: [1, 2, 3, 4] },
    build(b, o) {
      // 1 ต้นกล้า · 2 พุ่มเล็ก · 3 พุ่มโต · 4 ดอกขาวเต็มพุ่ม (เก็บซ้ำได้ กลับไป 3)
      const st = Math.min(4, Math.max(1, Number(o.stage ?? 4)))
      const r = 0.1 + st * 0.07
      b.box(0x5a8a3a, 0, 0, 0, 0.05, r * 1.4, 0.05)
      b.q(0x3f9a2e, 0, r * 1.5, 0, r * 2, r * 1.7, r * 2, BALL_LOW)
      for (let i = 0; i < st; i++) b.q(0x6fbe3a, Math.cos(i * 1.6) * r * 0.8, r * 1.2, Math.sin(i * 1.6) * r * 0.8, r, r, r, BALL_LOW)
      if (st === 4) {
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4
          b.q(0xffffff, Math.cos(a) * r * 0.9, r * 1.5 + ((i % 3) - 1) * r * 0.5, Math.sin(a) * r * 0.9, 0.1, 0.1, 0.1, BALL_TINY)
        }
        b.q(0xffffff, 0, r * 2.4, 0, 0.11, 0.11, 0.11, BALL_TINY)
      }
    },
  },
  'cassia-bloom': {
    name: 'ดอกคูน',
    build(b) {
      b.box(0x6f8a3a, 0, 0.3, 0, 0.04, 0.34, 0.04).rotation.z = 0.3
      for (let i = 0; i < 9; i++) b.q(i % 3 ? 0xffd43b : 0xffe98a, Math.cos(i * 2.4) * 0.09, 0.06 + i * 0.045, Math.sin(i * 2.4) * 0.09, 0.14, 0.12, 0.14, BALL_LOW)
    },
  },
  bouquet: {
    name: 'ช่อดอกไม้',
    build(b) {
      b.q(0xf7ecd0, 0, 0.16, 0, 0.3, 0.34, 0.3, BLADE).rotation.x = Math.PI
      b.q(0xf46aa8, 0, 0.14, 0.1, 0.16, 0.08, 0.06, BALL_LOW)
      const colors = [0xf58ab8, 0xffd43b, 0xb48cf0, 0xffffff, 0xf2627a]
      for (let i = 0; i < 7; i++) {
        const r = i === 0 ? 0 : 0.13
        b.q(colors[i % 5], Math.cos(i * 1.05) * r, 0.42 + (i === 0 ? 0.06 : 0), Math.sin(i * 1.05) * r, 0.16, 0.14, 0.16, BALL_LOW)
      }
      for (let i = 0; i < 4; i++) b.q(0x5cb536, Math.cos(i * 1.57 + 0.5) * 0.2, 0.36, Math.sin(i * 1.57 + 0.5) * 0.2, 0.16, 0.05, 0.1, BALL_TINY).rotation.y = -i * 1.57
    },
  },
}

const material = new THREE.MeshLambertMaterial({ vertexColors: true })

function moduleOf(category: string, table: Record<string, Piece>) {
  return {
    names: Object.fromEntries(Object.entries(table).map(([id, p]) => [id, p.name])) as Record<string, string>,
    has: (id: string) => id in table,
    options: (id: string): Record<string, unknown[]> => table[id]?.options ?? {},
    make(id: string, options: Opt = {}): THREE.Group {
      const piece = table[id]
      if (!piece) throw new RangeError(`${category}/${id}`)
      const temp = new THREE.Group()
      piece.build(new Builder(temp), options)
      const mesh = new THREE.Mesh(mergeTree(temp), material)
      mesh.castShadow = true
      const box = new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position as THREE.BufferAttribute)
      const root = new THREE.Group()
      root.name = `${category}/${id}`
      root.add(mesh)
      root.userData = { id, options, merged: true, size: { width: box.max.x - box.min.x, depth: box.max.z - box.min.z, height: box.max.y }, anchors: {} }
      return root
    },
    dispose(root: THREE.Object3D): void {
      root.traverse((o) => (o as THREE.Mesh).geometry?.dispose())
      root.removeFromParent()
    },
  }
}

export const natureExtra = moduleOf('nature', NATURE)
export const flowersExtra = moduleOf('flowers', FLOWERS)
