import * as THREE from 'three'
import { LOOK_V3 } from '../data/look'
import { VISUAL, type Quality } from '../data/visual'
import { createPixelView, pixelGrid, type PixelView } from './pixelView'

export interface Engine {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  /** โหมดพิกเซล 2D (โซนหน้าตาใหม่) — ไม่มีเงานุ่มแบบ 3D (LOOK_GATE ข้อ 0) */
  setPixel(on: boolean): void
  render(): void
  /** ขนาดภาพที่วาดจริง และจำนวนพิกเซลจอต่อ 1 เม็ด (1 = ไม่ใช่โหมดพิกเซล) */
  grid: { w: number; h: number; block: number }
  quality: Quality
  setQuality(q: Quality): void
  resize(): void
  onResize(fn: () => void): void
  width: number
  height: number
}

export function createEngine(canvas: HTMLCanvasElement): Engine {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(VISUAL.colors.sky)
  scene.fog = new THREE.Fog(VISUAL.fog.color, VISUAL.fog.near, VISUAL.fog.far)
  const c = VISUAL.camera
  const camera = new THREE.PerspectiveCamera(c.fov, 1, c.near, c.far)
  const listeners: (() => void)[] = []
  let pixel = false
  let view: PixelView | null = null
  renderer.info.autoReset = false

  const engine: Engine = {
    renderer,
    scene,
    camera,
    quality: 'mid',
    width: 1,
    height: 1,
    grid: { w: 1, h: 1, block: 1 },
    setPixel(on) {
      if (pixel === on) return
      pixel = on
      engine.setQuality(engine.quality)
    },
    render() {
      renderer.info.reset()
      if (pixel && view) view.render(scene, camera)
      else renderer.render(scene, camera)
    },
    setQuality(q) {
      engine.quality = q
      const spec = VISUAL.quality[q]
      const shadows = spec.shadows && !pixel
      if (renderer.shadowMap.enabled !== shadows) {
        renderer.shadowMap.enabled = shadows
        renderer.shadowMap.needsUpdate = true
        scene.traverse((o) => {
          const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined
          if (Array.isArray(m)) m.forEach((x) => (x.needsUpdate = true))
          else if (m) m.needsUpdate = true
        })
      }
      engine.resize()
    },
    resize() {
      const w = canvas.parentElement?.clientWidth || window.innerWidth
      const h = canvas.parentElement?.clientHeight || window.innerHeight
      engine.width = w
      engine.height = h
      if (pixel) {
        const dpr = window.devicePixelRatio || 1
        const g = (engine.grid = pixelGrid(w, h, dpr, LOOK_V3.pixel.lines[engine.quality]))
        renderer.setPixelRatio(1)
        renderer.setSize(g.w, g.h, false)
        ;(view ??= createPixelView(renderer)).resize(g.w, g.h)
        // ภาพใหญ่กว่าจอไม่เกิน 1 เม็ด (ปัดขึ้น) เพื่อให้ทุกเม็ดเป็นจำนวนเต็มพิกเซลจอ
        canvas.style.width = `${(g.w * g.block) / dpr}px`
        canvas.style.height = `${(g.h * g.block) / dpr}px`
        canvas.style.imageRendering = 'pixelated'
        camera.aspect = g.w / g.h
      } else {
        renderer.setPixelRatio(VISUAL.quality[engine.quality].pixelRatio)
        renderer.setSize(w, h, false)
        engine.grid = { w, h, block: 1 }
        canvas.style.width = canvas.style.height = canvas.style.imageRendering = ''
        camera.aspect = w / h
      }
      camera.updateProjectionMatrix()
      for (const fn of listeners) fn()
    },
    onResize(fn) {
      listeners.push(fn)
    },
  }
  window.addEventListener('resize', () => engine.resize())
  window.visualViewport?.addEventListener('resize', () => engine.resize())
  engine.setQuality('mid')
  return engine
}
