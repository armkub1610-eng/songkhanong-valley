import * as THREE from 'three'
import { VISUAL } from '../data/visual'
import { createRng } from '../sim/rng'

/** พื้นหญ้า: Canvas 2D 512×512 วงรี 6,400 รูป seed 2805 (Handoff หน้า 2) */
export function grassTexture(): THREE.Texture {
  const g = VISUAL.grassTexture
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = g.size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#9ecf47'
  ctx.fillRect(0, 0, g.size, g.size)
  const rng = createRng(g.seed)
  for (let i = 0; i < g.blades; i++) {
    const x = rng.next() * g.size
    const y = rng.next() * g.size
    const l = 42 + rng.next() * 22
    const h = 78 + rng.next() * 26
    ctx.fillStyle = `hsla(${h},58%,${l}%,0.55)`
    ctx.beginPath()
    ctx.ellipse(x, y, 1.5 + rng.next() * 3.5, 4 + rng.next() * 7, rng.next() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 4
  return tex
}

/** ผิวดิน: จุดด่างโทนเดียว แล้วย้อมสีผ่าน material.color ตอนแห้ง/พรวน/เปียก */
export function soilTexture(): THREE.Texture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#e8e2dc'
  ctx.fillRect(0, 0, size, size)
  const rng = createRng(1907)
  for (let i = 0; i < 900; i++) {
    const v = 150 + rng.int(105)
    ctx.fillStyle = `rgba(${v},${v - 6},${v - 14},0.5)`
    ctx.beginPath()
    ctx.ellipse(rng.next() * size, rng.next() * size, 1 + rng.next() * 4, 1 + rng.next() * 3, rng.next() * 3, 0, 7)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

/** เงาสัมผัสใต้วัตถุ: radial gradient 64×64 ปิด depthWrite */
export function contactShadowMaterial(): THREE.MeshBasicMaterial {
  const s = VISUAL.contactShadow.size
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = s
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2)
  grad.addColorStop(0, 'rgba(0,0,0,0.42)')
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, s, s)
  const tex = new THREE.CanvasTexture(canvas)
  return new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
}
