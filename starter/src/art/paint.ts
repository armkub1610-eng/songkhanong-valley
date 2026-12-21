// พื้นผิว "วาดมือ" ของทิศทางภาพ v2 (docs/ART_DIRECTION_V2.md ข้อ 2) — วาดด้วย canvas ตอนเริ่มฉาก ไม่มีไฟล์ภาพ ไม่ลอกของใคร
// ดินไร่เหลืองอมน้ำตาล · หญ้าเขียวสดมีลายใบ · ช่องไถสี่เหลี่ยมเข้มขอบนุ่ม · พื้นไร่ทั้งผืนที่ขอบหญ้าโค้งไม่สม่ำเสมอ · ลายไม้กระดาน
// ทุกฟังก์ชันต้องมี DOM (เรียกจากฉากเท่านั้น)
import * as THREE from 'three'

/** ตัวสุ่มคงที่ (ภาพเหมือนเดิมทุกครั้ง) */
function rng(seed: number): () => number {
  let n = seed >>> 0
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}

function canvasOf(w: number, h = w): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!]
}

/** วาดซ้ำที่ขอบให้ปูต่อกันได้ */
function wrapped(size: number, x: number, y: number, r: number, draw: (x: number, y: number) => void): void {
  for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) if (x + dx > -r && x + dx < size + r && y + dy > -r && y + dy < size + r) draw(x + dx, y + dy)
}

/** ดินไร่: เหลืองอมน้ำตาล มีรอยพู่กันและเม็ดดิน (ปูซ้ำได้) */
export function soilCanvas(size = 256): HTMLCanvasElement {
  const [c, g] = canvasOf(size)
  const r = rng(11)
  g.fillStyle = '#d8b068'
  g.fillRect(0, 0, size, size)
  for (let i = 0; i < 90; i++) {
    const x = r() * size, y = r() * size, w = 14 + r() * 30, h = 4 + r() * 7
    g.fillStyle = ['rgba(196,150,84,0.5)', 'rgba(232,198,128,0.5)', 'rgba(206,164,96,0.55)'][i % 3]
    wrapped(size, x, y, w, (px, py) => { g.beginPath(); g.ellipse(px, py, w, h, (r() - 0.5) * 0.5, 0, Math.PI * 2); g.fill() })
  }
  for (let i = 0; i < 160; i++) {
    const x = r() * size, y = r() * size, s = 1 + r() * 2.2
    g.fillStyle = i % 4 ? 'rgba(150,104,56,0.55)' : 'rgba(246,222,160,0.7)'
    wrapped(size, x, y, s, (px, py) => { g.beginPath(); g.arc(px, py, s, 0, Math.PI * 2); g.fill() })
  }
  return c
}

/** หญ้า: เขียวสด มีกอใบวาดเป็นขีดสั้น ๆ และดอกเล็กประปราย (ปูซ้ำได้) */
export function grassCanvas(size = 256): HTMLCanvasElement {
  const [c, g] = canvasOf(size)
  const r = rng(23)
  g.fillStyle = '#6fc043'
  g.fillRect(0, 0, size, size)
  for (let i = 0; i < 60; i++) {
    const x = r() * size, y = r() * size, w = 16 + r() * 30
    g.fillStyle = i % 2 ? 'rgba(98,178,56,0.5)' : 'rgba(134,208,84,0.5)'
    wrapped(size, x, y, w, (px, py) => { g.beginPath(); g.ellipse(px, py, w, w * 0.6, 0, 0, Math.PI * 2); g.fill() })
  }
  g.lineCap = 'round'
  for (let i = 0; i < 150; i++) {
    const x = r() * size, y = r() * size
    g.strokeStyle = i % 3 ? 'rgba(70,150,44,0.75)' : 'rgba(176,228,110,0.8)'
    g.lineWidth = 2
    wrapped(size, x, y, 10, (px, py) => {
      for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(px + k * 3, py); g.lineTo(px + k * 6, py - 7 - (k ? 0 : 3)); g.stroke() }
    })
  }
  for (let i = 0; i < 9; i++) {
    const x = r() * size, y = r() * size
    wrapped(size, x, y, 5, (px, py) => {
      g.fillStyle = i % 2 ? '#fff6d8' : '#ffd9e6'
      for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(px + Math.cos(p * 1.257) * 2.6, py + Math.sin(p * 1.257) * 2.6, 1.9, 0, Math.PI * 2); g.fill() }
      g.fillStyle = '#f5b83a'
      g.beginPath(); g.arc(px, py, 1.6, 0, Math.PI * 2); g.fill()
    })
  }
  return c
}

function textureOf(canvas: HTMLCanvasElement, repeat = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 4
  return t
}

/** ลายหญ้าวาดมือ (ปูซ้ำ) */
export const paintedGrass = (): THREE.CanvasTexture => textureOf(grassCanvas())
/** ลายดินไร่วาดมือ (ปูซ้ำ) */
export const paintedSoil = (): THREE.CanvasTexture => textureOf(soilCanvas())

/** ช่องที่ไถแล้ว: สี่เหลี่ยมมุมมนสีเข้มกว่าพื้น ขอบนุ่ม มีร่องไถ 4 แนว (ช่องรดน้ำแล้วใช้ภาพเดียวกันย้อมสีเข้มขึ้น) */
export function tilledTexture(size = 128): THREE.CanvasTexture {
  const [c, g] = canvasOf(size)
  const pad = size * 0.06
  const body = (inset: number, color: string) => {
    g.fillStyle = color
    g.beginPath()
    g.roundRect(pad + inset, pad + inset, size - 2 * (pad + inset), size - 2 * (pad + inset), size * 0.14)
    g.fill()
  }
  g.filter = `blur(${size * 0.02}px)`
  body(0, '#8a5a30')
  g.filter = 'none'
  body(size * 0.035, '#a8713c')
  g.lineCap = 'round'
  for (let i = 0; i < 4; i++) {
    const y = pad + size * 0.16 + (i * (size - 2 * pad - size * 0.3)) / 3
    g.strokeStyle = '#7d4f2a'
    g.lineWidth = size * 0.055
    g.beginPath(); g.moveTo(pad + size * 0.12, y); g.lineTo(size - pad - size * 0.12, y); g.stroke()
    g.strokeStyle = 'rgba(214,160,98,0.75)'
    g.lineWidth = size * 0.022
    g.beginPath(); g.moveTo(pad + size * 0.14, y + size * 0.05); g.lineTo(size - pad - size * 0.14, y + size * 0.05); g.stroke()
  }
  return textureOf(c, false)
}

export interface PlotRect {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

/**
 * พื้นไร่ทั้งผืนเป็นภาพเดียว: ดินเหลืองเต็มแปลง ขอบแปลงเป็นหญ้าแนวโค้งไม่สม่ำเสมอ มีหย่อมหญ้าและหย่อมดินแทรก
 * คืน texture + ฟังก์ชันแปลงตำแหน่งโลกเป็น uv
 */
export function farmGroundTexture(bounds: PlotRect, plots: readonly PlotRect[], pxPerMetre = 30): { texture: THREE.CanvasTexture; uv(x: number, z: number): [number, number] } {
  const W = bounds.maxX - bounds.minX
  const H = bounds.maxZ - bounds.minZ
  const [c, g] = canvasOf(Math.round(W * pxPerMetre), Math.round(H * pxPerMetre))
  const r = rng(47)
  const soil = g.createPattern(soilCanvas(), 'repeat')!
  const grass = g.createPattern(grassCanvas(), 'repeat')!
  const X = (x: number) => (x - bounds.minX) * pxPerMetre
  const Z = (z: number) => (z - bounds.minZ) * pxPerMetre
  g.fillStyle = grass
  g.fillRect(0, 0, c.width, c.height)
  for (const p of plots) {
    g.save()
    g.beginPath()
    g.rect(X(p.minX), Z(p.minZ), (p.maxX - p.minX) * pxPerMetre, (p.maxZ - p.minZ) * pxPerMetre)
    g.clip()
    g.fillStyle = soil
    g.fillRect(X(p.minX), Z(p.minZ), (p.maxX - p.minX) * pxPerMetre, (p.maxZ - p.minZ) * pxPerMetre)
    // ขอบหญ้าโค้ง: วงหญ้าขนาดไม่เท่ากันเรียงตามขอบแปลง
    const blob = (x: number, z: number, radius: number) => {
      g.fillStyle = 'rgba(86,160,50,0.9)'
      g.beginPath(); g.arc(X(x), Z(z) + 2, radius * pxPerMetre + 2.5, 0, Math.PI * 2); g.fill()
      g.fillStyle = grass
      g.beginPath(); g.arc(X(x), Z(z), radius * pxPerMetre, 0, Math.PI * 2); g.fill()
    }
    for (let x = p.minX; x <= p.maxX; x += 0.55) {
      blob(x + r() * 0.3, p.minZ - 0.1, 0.45 + r() * 0.55)
      blob(x + r() * 0.3, p.maxZ + 0.1, 0.45 + r() * 0.55)
    }
    for (let z = p.minZ; z <= p.maxZ; z += 0.55) {
      blob(p.minX - 0.1, z + r() * 0.3, 0.45 + r() * 0.55)
      blob(p.maxX + 0.1, z + r() * 0.3, 0.45 + r() * 0.55)
    }
    // หย่อมหญ้าเล็กแทรกในดิน และรอยดินเข้ม
    const area = (p.maxX - p.minX) * (p.maxZ - p.minZ)
    for (let i = 0; i < area / 9; i++) blob(p.minX + r() * (p.maxX - p.minX), p.minZ + r() * (p.maxZ - p.minZ), 0.14 + r() * 0.22)
    for (let i = 0; i < area / 5; i++) {
      g.fillStyle = 'rgba(176,128,70,0.35)'
      g.beginPath(); g.ellipse(X(p.minX + r() * (p.maxX - p.minX)), Z(p.minZ + r() * (p.maxZ - p.minZ)), (0.3 + r() * 0.5) * pxPerMetre, (0.12 + r() * 0.2) * pxPerMetre, 0, 0, Math.PI * 2); g.fill()
    }
    g.restore()
  }
  return { texture: textureOf(c, false), uv: (x, z) => [(x - bounds.minX) / W, 1 - (z - bounds.minZ) / H] }
}

/** ลายไม้กระดาน (ปูซ้ำ): แผ่นกระดานแนวนอน มีเสี้ยนและตาไม้ — ใช้กับผนัง/พื้นบ้าน */
export function plankTexture(base = '#c98a4c', size = 256): THREE.CanvasTexture {
  const [c, g] = canvasOf(size)
  const r = rng(71)
  g.fillStyle = base
  g.fillRect(0, 0, size, size)
  const rows = 4
  const h = size / rows
  for (let row = 0; row < rows; row++) {
    g.fillStyle = `rgba(${row % 2 ? '255,236,200' : '120,70,30'},0.10)`
    g.fillRect(0, row * h, size, h)
    g.strokeStyle = 'rgba(90,52,24,0.75)'
    g.lineWidth = 3
    g.beginPath(); g.moveTo(0, row * h + 1.5); g.lineTo(size, row * h + 1.5); g.stroke()
    const joint = ((row * 0.37 + 0.2) % 1) * size
    g.beginPath(); g.moveTo(joint, row * h); g.lineTo(joint, (row + 1) * h); g.stroke()
    g.lineWidth = 1.2
    for (let i = 0; i < 5; i++) {
      const y = row * h + 8 + r() * (h - 16)
      g.strokeStyle = i % 2 ? 'rgba(110,64,28,0.35)' : 'rgba(255,230,190,0.3)'
      g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(size * 0.3, y + (r() - 0.5) * 8, size * 0.6, y + (r() - 0.5) * 8, size, y); g.stroke()
    }
    g.strokeStyle = 'rgba(96,54,24,0.55)'
    const kx = r() * size, ky = row * h + h * (0.3 + r() * 0.4)
    g.beginPath(); g.ellipse(kx, ky, 7, 4, 0, 0, Math.PI * 2); g.stroke()
  }
  return textureOf(c)
}
