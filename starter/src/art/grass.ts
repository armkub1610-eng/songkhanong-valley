// ลายพื้นหญ้า — ย้ายจากเกมต้นฉบับ (readable/game.mjs 23758) ค่าตาม Handoff.pdf หน้า 2
// Canvas 2D 512×512 พื้น #9ECF47 แล้วแต้มวงรีโปร่ง 6,400 รูป (300 รูปแรกเป็นปื้นใหญ่ ที่เหลือเป็นจุดเล็ก)
import * as THREE from 'three'
import { GRASS_SEED, lehmer } from './rng'

export const GRASS = {
  size: 512,
  base: '#9ecf47',
  /** เขียวเข้มโปร่ง / เหลืองอ่อนโปร่ง สลับกันครึ่งต่อครึ่ง */
  dabs: ['#407e181f', '#ffe56d29'] as const,
  count: 6400,
  bigCount: 300,
  bigRadius: 68,
  smallRadius: 5,
  repeat: [5, 6] as const,
}

/** วาดลายหญ้าลง canvas (แยกไว้ให้ทดสอบ/ดูตัวอย่างได้) */
export function paintGrass(ctx: CanvasRenderingContext2D): void {
  const { size } = GRASS
  const rnd = lehmer(GRASS_SEED)
  ctx.fillStyle = GRASS.base
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < GRASS.count; i++) {
    const x = rnd() * size
    const y = rnd() * size
    const radius = rnd() * (i < GRASS.bigCount ? GRASS.bigRadius : GRASS.smallRadius)
    ctx.fillStyle = rnd() < 0.5 ? GRASS.dabs[0] : GRASS.dabs[1]
    ctx.beginPath()
    ctx.ellipse(x, y, radius, radius * (0.2 + rnd() * 0.6), rnd(), 0, Math.PI * 2)
    ctx.fill()
  }
}

/** CanvasTexture แบบ sRGB ซ้ำ 5×6 ครั้ง สำหรับพื้นสวน */
export function grassTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = GRASS.size
  paintGrass(canvas.getContext('2d')!)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(GRASS.repeat[0], GRASS.repeat[1])
  return texture
}
