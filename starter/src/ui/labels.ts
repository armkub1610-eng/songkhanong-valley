import * as THREE from 'three'

export interface WorldLabel {
  el: HTMLElement
  position: THREE.Vector3
  /** แสดงเมื่อผู้เล่นอยู่ในระยะนี้ (เมตร บนพื้น) — ต้นฉบับ: คน/จุดสนใจ 3.2 ป้ายสถานที่ 12 */
  range: number
}

export interface Labels {
  add(key: string, text: string, position: THREE.Vector3, range?: number): WorldLabel
  setText(key: string, text: string): void
  clear(): void
  /** วางป้าย HTML ตามจุดในโลก 3D ด้วย Vector3.project(camera) */
  update(camera: THREE.Camera, width: number, height: number, focus?: THREE.Vector3): void
}

const MAX_DISTANCE = 26

export function createLabels(layer: HTMLElement): Labels {
  const items = new Map<string, WorldLabel>()
  const v = new THREE.Vector3()
  return {
    add(key, text, position, range = Infinity) {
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
    clear() {
      for (const it of items.values()) it.el.remove()
      items.clear()
    },
    update(camera, width, height, focus) {
      for (const it of items.values()) {
        const dist = v.copy(it.position).distanceTo(camera.position)
        v.project(camera)
        const near = !focus || Math.hypot(it.position.x - focus.x, it.position.z - focus.z) <= it.range
        const visible = near && v.z > -1 && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && dist < MAX_DISTANCE
        if (!visible) {
          if (it.el.style.display !== 'none') it.el.style.display = 'none'
          continue
        }
        const x = (v.x * 0.5 + 0.5) * width
        const y = (-v.y * 0.5 + 0.5) * height
        it.el.style.display = ''
        it.el.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
        it.el.dataset.x = x.toFixed(1)
        it.el.dataset.y = y.toFixed(1)
      }
    },
  }
}
