// ไอคอนรูปจริงของเครื่องมือ/ของ: เรนเดอร์ชิ้นงานจาก registry ลงภาพเล็ก (HARVEST_PLAN 3.0 "สลับแล้วต้องรู้ทันทีว่าถืออะไร")
// ใช้เป็นตัวแทนจนกว่าฝั่งกราฟิกจะส่งภาพไอคอนเรนเดอร์ของแต่ละชิ้น — เมื่อ registry มีภาพไอคอนแล้วให้เปลี่ยนที่นี่ที่เดียว
import * as THREE from 'three'
import * as assets from '../assets/registry'
import { THUMB } from '../data/visual'

export interface Thumbs {
  /** data URL ของภาพชิ้นงาน (เก็บแคชต่อ หมวด/id) */
  get(category: string, id: string, options?: assets.AssetOptions): string
}

export function createThumbs(): Thumbs {
  const cache = new Map<string, string>()
  let renderer: THREE.WebGLRenderer | null = null
  let idle: ReturnType<typeof setTimeout> | undefined
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, THUMB.hemi))
  const sun = new THREE.DirectionalLight(0xffffff, THUMB.sun)
  sun.position.set(2, 4, 3)
  scene.add(sun)
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 50)
  const box = new THREE.Box3()
  const center = new THREE.Vector3()
  const size = new THREE.Vector3()

  const ensure = () => {
    if (!renderer) {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
      renderer.setPixelRatio(1)
      renderer.setSize(THUMB.size, THUMB.size, false)
      renderer.setClearColor(0x000000, 0)
    }
    // ปล่อย WebGL context ของไอคอนเมื่อไม่ได้ใช้สักพัก (มือถือมี context จำกัด)
    clearTimeout(idle)
    idle = setTimeout(() => {
      renderer?.dispose()
      renderer?.forceContextLoss()
      renderer = null
    }, THUMB.releaseMs)
    return renderer
  }

  return {
    get(category, id, options) {
      const key = `${category}/${id}${options ? JSON.stringify(options) : ''}`
      const hit = cache.get(key)
      if (hit) return hit
      const obj = assets.make(category, id, options)
      obj.position.set(0, 0, 0)
      obj.rotation.set(0, 0, 0)
      obj.scale.setScalar(1)
      scene.add(obj)
      obj.updateMatrixWorld(true)
      box.setFromObject(obj)
      box.getCenter(center)
      box.getSize(size)
      const r = Math.max(size.x, size.y, size.z, 0.05) * 0.62
      camera.left = camera.bottom = -r
      camera.right = camera.top = r
      camera.position.set(center.x + THUMB.view[0] * r * 4, center.y + THUMB.view[1] * r * 4, center.z + THUMB.view[2] * r * 4)
      camera.lookAt(center)
      camera.updateProjectionMatrix()
      const gl = ensure()
      gl.render(scene, camera)
      const url = gl.domElement.toDataURL('image/png')
      scene.remove(obj)
      assets.dispose(obj)
      cache.set(key, url)
      return url
    },
  }
}
