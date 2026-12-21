import * as THREE from 'three'

export interface WorldLabel {
  el: HTMLElement
  position: THREE.Vector3
  /** แสดงเมื่อผู้เล่นอยู่ในระยะนี้ (ไม่กำหนด = แสดงตลอดเมื่ออยู่ในจอ) */
  range?: number
}

export interface Labels {
  add(key: string, text: string, position: THREE.Vector3, range?: number): WorldLabel
  setText(key: string, text: string): void
  remove(key: string): void
  clear(): void
  /** วางป้าย HTML ตามจุดในโลก 3D ด้วย Vector3.project(camera) */
  update(camera: THREE.Camera, width: number, height: number, player?: { x: number; z: number }): void
}

const MAX_DISTANCE = 26
/** เว้นช่องว่างระหว่างป้าย (px) */
const GAP = 4

export function createLabels(layer: HTMLElement): Labels {
  const items = new Map<string, WorldLabel>()
  const v = new THREE.Vector3()
  /** ขนาดป้ายวัดครั้งแรกที่โชว์ (กัน layout ทุกเฟรม) */
  const sizes = new WeakMap<HTMLElement, { text: string | null; w: number; h: number }>()
  const sizeOf = (el: HTMLElement) => {
    let s = sizes.get(el)
    if (!s || s.text !== el.textContent) sizes.set(el, (s = { text: el.textContent, w: el.offsetWidth, h: el.offsetHeight }))
    return s
  }
  const placed: [x0: number, x1: number, y0: number, y1: number][] = []
  const order: { it: WorldLabel; d: number }[] = []
  return {
    add(key, text, position, range) {
      const el = document.createElement('div')
      el.className = 'world-label'
      el.dataset.label = key
      el.textContent = text
      layer.appendChild(el)
      const item = { el, position, range }
      items.set(key, item)
      return item
    },
    setText(key, text) {
      const it = items.get(key)
      if (it && it.el.textContent !== text) it.el.textContent = text
    },
    remove(key) {
      items.get(key)?.el.remove()
      items.delete(key)
    },
    clear() {
      for (const it of items.values()) it.el.remove()
      items.clear()
    },
    update(camera, width, height, player) {
      // ใกล้ผู้เล่นก่อน: ป้ายที่ทับป้ายที่วางแล้วถูกซ่อน (ชื่อไม่ซ้อนกัน)
      placed.length = 0
      order.length = 0
      for (const it of items.values()) order.push({ it, d: player ? Math.hypot(it.position.x - player.x, it.position.z - player.z) : 0 })
      order.sort((a, b) => a.d - b.d)
      for (const { it } of order) {
        const dist = v.copy(it.position).distanceTo(camera.position)
        v.project(camera)
        const near =
          !it.range || !player || Math.hypot(it.position.x - player.x, it.position.z - player.z) <= it.range
        const visible =
          near && v.z > -1 && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && dist < MAX_DISTANCE
        if (!visible) {
          if (it.el.style.display !== 'none') it.el.style.display = 'none'
          continue
        }
        const x = (v.x * 0.5 + 0.5) * width
        const y = (-v.y * 0.5 + 0.5) * height
        it.el.style.display = ''
        const s = sizeOf(it.el)
        const box: (typeof placed)[number] = [x - s.w / 2 - GAP, x + s.w / 2 + GAP, y - s.h - GAP, y + GAP]
        if (placed.some((p) => box[0] < p[1] && box[1] > p[0] && box[2] < p[3] && box[3] > p[2])) {
          it.el.style.display = 'none'
          continue
        }
        placed.push(box)
        it.el.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
        it.el.dataset.x = x.toFixed(1)
        it.el.dataset.y = y.toFixed(1)
      }
    },
  }
}
