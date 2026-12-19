import * as THREE from 'three'
import { VISUAL, type Quality } from '../data/visual'

export interface Engine {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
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

  const engine: Engine = {
    renderer,
    scene,
    camera,
    quality: 'mid',
    width: 1,
    height: 1,
    setQuality(q) {
      engine.quality = q
      const spec = VISUAL.quality[q]
      renderer.setPixelRatio(spec.pixelRatio)
      if (renderer.shadowMap.enabled !== spec.shadows) {
        renderer.shadowMap.enabled = spec.shadows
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
      renderer.setSize(w, h, false)
      camera.aspect = w / h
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
