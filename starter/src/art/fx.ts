// เอฟเฟกต์อนุภาค (หมวด fx ของ docs/ASSETS.md) และชุดสีท้องฟ้าตามฤดู × ช่วงวัน × อากาศ (หมวด sky) ระดับ "ดีพอใช้"
// ทุกเอฟเฟกต์เป็น THREE.Points ก้อนเดียว (1 draw call) คำนวณตำแหน่งจากเวลาแบบไม่เก็บสถานะ (วนซ้ำเอง ไม่ต้องจองหน่วยความจำเพิ่มระหว่างเล่น)
// ใช้: const fx = createFx('rain'); scene.add(fx.object); ทุกเฟรม fx.update(t, center) · เลิกใช้ fx.dispose()
//  - ชนิดอากาศ (rain storm fog leaves fireflies dust) คลุมกล่องรอบ center (ตามกล้อง/ผู้เล่น)
//  - ชนิดจุดเดียว (splash sparkle hearts smoke fireworks) เกิดที่ center แล้ววนทุก life วินาที
import * as THREE from 'three'
/** เลขสุ่มคงที่ 0–1 ต่ออนุภาค i ช่อง k (แต่ละช่องไม่สัมพันธ์กัน) */
const hash01 = (n: number): number => {
  const s = Math.sin(n * 127.1 + (n % 4) * 311.7 + 0.5) * 43758.5453
  return s - Math.floor(s)
}

export const FX = ['rain', 'storm', 'fog', 'leaves', 'fireflies', 'fireworks', 'dust', 'splash', 'sparkle', 'hearts', 'smoke'] as const
export type FxKind = (typeof FX)[number]

export const FX_NAME: Record<FxKind, string> = {
  rain: 'ฝน', storm: 'พายุ', fog: 'หมอก', leaves: 'ใบไม้ร่วง', fireflies: 'หิ่งห้อย', fireworks: 'ดอกไม้ไฟ',
  dust: 'ฝุ่นดิน', splash: 'น้ำกระเซ็น', sparkle: 'ประกายเก็บของ', hearts: 'หัวใจลอย', smoke: 'ควัน',
}

type Sprite = 'dot' | 'streak' | 'soft' | 'leaf' | 'heart' | 'star'
interface Spec {
  count: number
  sprite: Sprite
  size: number
  colors: number[]
  opacity: number
  additive?: boolean
  /** กล่องคลุม [กว้าง, สูง, ลึก] สำหรับชนิดอากาศ · ไม่ใส่ = ชนิดจุดเดียว */
  box?: [number, number, number]
  life: number
  /** ตำแหน่งอนุภาค i ที่ช่วงชีวิต u (0–1) เทียบ center · r = เลขสุ่มคงที่ 3 ตัวของอนุภาค */
  move: (out: THREE.Vector3, u: number, r: [number, number, number], t: number) => void
}

const TAU = Math.PI * 2
const fall = (speedX: number, sway: number): Spec['move'] => (o, u, r, t) => o.set((r[0] - 0.5) + speedX * u + Math.sin(t * 1.3 + r[2] * TAU) * sway, 1 - u, r[1] - 0.5)
const burst = (speed: number, gravity: number, up: number): Spec['move'] => (o, u, r) => {
  const a = r[0] * TAU
  const v = speed * (0.4 + r[1] * 0.6)
  o.set(Math.cos(a) * v * u, up * v * u * (0.5 + r[2]) - gravity * u * u, Math.sin(a) * v * u)
}

const SPECS: Record<FxKind, Spec> = {
  rain: { count: 1100, sprite: 'streak', size: 0.9, colors: [0xbfe4ff, 0xe6f4ff], opacity: 0.6, box: [34, 14, 34], life: 0.9, move: fall(0.04, 0) },
  storm: { count: 1600, sprite: 'streak', size: 1.1, colors: [0xa8c8e8, 0xd8e8f8], opacity: 0.7, box: [36, 14, 36], life: 0.55, move: fall(0.3, 0.01) },
  fog: { count: 60, sprite: 'soft', size: 16, colors: [0xffffff, 0xe8f0f0], opacity: 0.16, box: [44, 3, 44], life: 40, move: (o, u, r) => o.set(((r[0] + u) % 1) - 0.5, r[2] * 0.6 + 0.2, r[1] - 0.5) },
  leaves: { count: 140, sprite: 'leaf', size: 0.5, colors: [0xe0902e, 0xf2c84b, 0xc8622e, 0x9fbf3a], opacity: 1, box: [30, 9, 30], life: 7, move: fall(0.12, 0.03) },
  fireflies: { count: 50, sprite: 'soft', size: 0.5, colors: [0xfff27a, 0xd8ff7a], opacity: 0.95, additive: true, box: [26, 2.5, 26], life: 9,
    move: (o, _u, r, t) => o.set(r[0] - 0.5 + Math.sin(t * 0.4 + r[2] * TAU) * 0.03, 0.25 + r[2] * 0.6 + Math.sin(t * 0.9 + r[0] * TAU) * 0.12, r[1] - 0.5 + Math.cos(t * 0.33 + r[1] * TAU) * 0.03) },
  dust: { count: 26, sprite: 'soft', size: 0.7, colors: [0xd9b88a, 0xc8a070], opacity: 0.5, life: 0.7, move: burst(0.9, -0.2, 0.5) },
  splash: { count: 30, sprite: 'dot', size: 0.16, colors: [0xbfeaff, 0xffffff], opacity: 0.9, life: 0.6, move: burst(1.3, 3.2, 2.4) },
  sparkle: { count: 16, sprite: 'star', size: 0.34, colors: [0xfff27a, 0xffffff, 0xffd43b], opacity: 1, additive: true, life: 0.8, move: burst(0.9, -0.3, 1.2) },
  hearts: { count: 7, sprite: 'heart', size: 0.42, colors: [0xff6a9a, 0xff8ab8], opacity: 1, life: 1.6, move: (o, u, r) => o.set((r[0] - 0.5) * 0.7 + Math.sin(u * 5 + r[2] * TAU) * 0.1, u * 1.4 + r[1] * 0.2, (r[1] - 0.5) * 0.4) },
  smoke: { count: 22, sprite: 'soft', size: 1.3, colors: [0xd8d8d8, 0xb8b8b8, 0xf0f0f0], opacity: 0.4, life: 3.2, move: (o, u, r) => o.set((r[0] - 0.5) * 0.3 + u * u * 0.9, u * 3, (r[1] - 0.5) * 0.3) },
  fireworks: { count: 240, sprite: 'soft', size: 0.9, colors: [0xff5a6a, 0xffd43b, 0x6ad8ff, 0xb48cf0, 0x7aff9a], opacity: 1, additive: true, life: 2.4,
    // 4 ลูก ลูกละ 60 เม็ด แตกเป็นทรงกลมที่ความสูงต่างกัน (r[2] ถูกแทนด้วยเลขลูกใน createFx)
    move: (o, u, r) => {
      const shell = Math.floor(r[2] * 4)
      const k = Math.max(0, (u + shell * 0.25) % 1)
      const a = r[0] * TAU
      const b = Math.acos(2 * r[1] - 1)
      const e = 1 - (1 - k) * (1 - k)
      o.set((shell - 1.5) * 6 + Math.sin(b) * Math.cos(a) * 4 * e, 12 + (shell % 2) * 3 + Math.cos(b) * 4 * e - k * k * 2, Math.sin(b) * Math.sin(a) * 4 * e)
    } },
}

const textures = new Map<Sprite, THREE.Texture>()
function spriteTexture(kind: Sprite): THREE.Texture {
  let tex = textures.get(kind)
  if (tex) return tex
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  g.fillStyle = '#fff'
  if (kind === 'soft') {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    grad.addColorStop(0, 'rgba(255,255,255,1)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 64, 64)
  } else if (kind === 'streak') {
    g.fillRect(30, 2, 4, 60)
  } else if (kind === 'leaf') {
    g.beginPath()
    g.ellipse(32, 32, 26, 13, 0.6, 0, TAU)
    g.fill()
  } else if (kind === 'heart') {
    g.beginPath()
    g.moveTo(32, 56)
    g.bezierCurveTo(-8, 28, 12, 0, 32, 20)
    g.bezierCurveTo(52, 0, 72, 28, 32, 56)
    g.fill()
  } else if (kind === 'star') {
    g.beginPath()
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 9 : 30
      g.lineTo(32 + Math.sin((i / 8) * TAU) * r, 32 - Math.cos((i / 8) * TAU) * r)
    }
    g.fill()
  } else {
    g.beginPath()
    g.arc(32, 32, 28, 0, TAU)
    g.fill()
  }
  tex = new THREE.CanvasTexture(c)
  textures.set(kind, tex)
  return tex
}

export interface Fx {
  kind: FxKind
  object: THREE.Points
  /** t = วินาที, center = จุดเกิด (ชนิดจุดเดียว) หรือจุดกึ่งกลางกล่องอากาศ (ตามกล้อง) */
  update(t: number, center: THREE.Vector3): void
  dispose(): void
}

export function createFx(kind: FxKind): Fx {
  const spec = SPECS[kind]
  const n = spec.count
  const positions = new Float32Array(n * 3)
  const colors = new Float32Array(n * 3)
  const color = new THREE.Color()
  for (let i = 0; i < n; i++) {
    color.setHex(spec.colors[i % spec.colors.length])
    color.toArray(colors, i * 3)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  const material = new THREE.PointsMaterial({
    size: spec.size, map: spriteTexture(spec.sprite), vertexColors: true, transparent: true, opacity: spec.opacity,
    depthWrite: false, sizeAttenuation: true, blending: spec.additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: !spec.additive,
  })
  const object = new THREE.Points(geometry, material)
  object.name = `fx/${kind}`
  object.frustumCulled = false
  object.renderOrder = 5
  const v = new THREE.Vector3()
  const r: [number, number, number] = [0, 0, 0]
  return {
    kind,
    object,
    update(t, center) {
      const [bw, bh, bd] = spec.box ?? [1, 1, 1]
      for (let i = 0; i < n; i++) {
        r[0] = hash01(i * 4 + 1)
        r[1] = hash01(i * 4 + 2)
        r[2] = kind === 'fireworks' ? (Math.floor(i / 60) + 0.5) / 4 : hash01(i * 4 + 3)
        const phase = kind === 'fireworks' ? 0 : hash01(i * 4 + 4)
        const u = (t / spec.life + phase) % 1
        spec.move(v, u, r, t)
        if (spec.box) {
          // วนในกล่องรอบ center โดยไม่ให้อนุภาควิ่งตามกล้อง (ยึดพิกัดโลกแล้วพับกลับ)
          const wx = v.x * bw
          const wz = v.z * bd
          positions[i * 3] = center.x + ((((wx - center.x) % bw) + bw * 1.5) % bw) - bw / 2
          positions[i * 3 + 1] = v.y * bh
          positions[i * 3 + 2] = center.z + ((((wz - center.z) % bd) + bd * 1.5) % bd) - bd / 2
        } else {
          positions[i * 3] = center.x + v.x
          positions[i * 3 + 1] = center.y + v.y
          positions[i * 3 + 2] = center.z + v.z
        }
      }
      geometry.attributes.position.needsUpdate = true
      // ชนิดจุดเดียวจางตอนท้ายชีวิต (ใช้ค่าเฉลี่ยทั้งก้อน เพราะเกิดพร้อมกันเกือบหมด)
      if (!spec.box && kind !== 'fireworks') material.opacity = spec.opacity
    },
    dispose() {
      geometry.dispose()
      material.dispose()
      object.removeFromParent()
    },
  }
}

// ---------- ท้องฟ้า: ฤดู × ช่วงวัน × อากาศ ----------
export const SKY_SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const
export const SKY_PHASES = ['dawn', 'noon', 'dusk', 'night'] as const
export const SKY_WEATHERS = ['sun', 'rain', 'storm', 'fog', 'blizzard'] as const
export type SkySeason = (typeof SKY_SEASONS)[number]
export type SkyPhase = (typeof SKY_PHASES)[number]
export type SkyWeather = (typeof SKY_WEATHERS)[number]

export interface SkyLook {
  /** สีฟ้าบน / สีขอบฟ้า (= สีหมอก) */
  top: number
  horizon: number
  /** ระยะหมอก [เริ่ม, สุด] เมตร ที่มุมกล้องผู้เล่น */
  fog: [number, number]
  /** สีและความแรงของแดด (คูณกับค่าปกติของเกม) */
  sun: number
  sunScale: number
  /** ความแรงแสงรอบตัว (คูณ) */
  ambientScale: number
  /** ม่านสีทับทั้งภาพ 0–1 (เมฆครึ้ม/กลางคืน) */
  veil: number
  /** เอฟเฟกต์อนุภาคที่ควรเปิดคู่กัน */
  fx: FxKind[]
}

const PHASE: Record<SkyPhase, { top: number; horizon: number; sun: number; sunScale: number; ambient: number }> = {
  dawn: { top: 0x8fc4f0, horizon: 0xffd2b0, sun: 0xffc890, sunScale: 0.7, ambient: 0.85 },
  noon: { top: 0x6ab8ff, horizon: 0xcfeaff, sun: 0xfff4dc, sunScale: 1, ambient: 1 },
  dusk: { top: 0x7a78c8, horizon: 0xff9a6a, sun: 0xff9a5a, sunScale: 0.65, ambient: 0.75 },
  night: { top: 0x101c44, horizon: 0x2a3a6a, sun: 0x8fa8ff, sunScale: 0.25, ambient: 0.45 },
}
/** ฤดูเลื่อนโทนสี: [ผสมสี, น้ำหนัก] */
const SEASON: Record<SkySeason, [number, number]> = {
  spring: [0xd8ffe8, 0.12],
  summer: [0xfff2c0, 0.1],
  autumn: [0xffc890, 0.2],
  winter: [0xdfe8f8, 0.3],
}
const WEATHER: Record<SkyWeather, { grey: number; mix: number; fog: [number, number]; sun: number; ambient: number; veil: number; fx: FxKind[] }> = {
  sun: { grey: 0xffffff, mix: 0, fog: [40, 130], sun: 1, ambient: 1, veil: 0, fx: [] },
  rain: { grey: 0x8a9aa8, mix: 0.6, fog: [22, 80], sun: 0.45, ambient: 0.85, veil: 0.12, fx: ['rain'] },
  storm: { grey: 0x4a5564, mix: 0.8, fog: [14, 55], sun: 0.2, ambient: 0.7, veil: 0.28, fx: ['storm'] },
  fog: { grey: 0xdde6e6, mix: 0.75, fog: [5, 34], sun: 0.5, ambient: 0.95, veil: 0.08, fx: ['fog'] },
  blizzard: { grey: 0xc8d4e4, mix: 0.8, fog: [8, 40], sun: 0.35, ambient: 0.9, veil: 0.15, fx: ['storm', 'fog'] },
}

const A = new THREE.Color()
const B = new THREE.Color()
const mix = (a: number, b: number, k: number) => A.setHex(a).lerp(B.setHex(b), k).getHex()

export function skyLook(season: SkySeason, phase: SkyPhase, weather: SkyWeather): SkyLook {
  const p = PHASE[phase]
  const [tone, weight] = SEASON[season]
  const w = WEATHER[weather]
  const dark = phase === 'night' ? 0.35 : 1
  const grey = mix(0x000000, w.grey, dark)
  const fx = [...w.fx]
  if (weather === 'sun' && season === 'autumn' && phase !== 'night') fx.push('leaves')
  if (weather === 'sun' && phase === 'night' && season !== 'winter') fx.push('fireflies')
  return {
    top: mix(mix(p.top, tone, weight), grey, w.mix),
    horizon: mix(mix(p.horizon, tone, weight), grey, w.mix),
    fog: w.fog,
    sun: mix(p.sun, tone, weight),
    sunScale: p.sunScale * w.sun,
    ambientScale: p.ambient * w.ambient,
    veil: Math.min(0.6, w.veil + (phase === 'night' ? 0.3 : 0)),
    fx,
  }
}

/** ม่านสีครอบกล้อง (ทรงกลมกลับด้าน 1 draw call) ใช้ทับโดมฟ้าของเกมให้ได้สีตาม SkyLook โดยไม่ต้องแก้ render/sky.ts */
export function createVeil(): { object: THREE.Mesh; apply(look: SkyLook, camera: THREE.Vector3): void; dispose(): void } {
  const material = new THREE.MeshBasicMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false, fog: false })
  const object = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 8), material)
  object.name = 'fx/veil'
  object.frustumCulled = false
  object.renderOrder = 4
  return {
    object,
    apply(look, camera) {
      material.color.setHex(look.horizon)
      material.opacity = look.veil
      object.visible = look.veil > 0.01
      object.position.copy(camera)
    },
    dispose() {
      object.geometry.dispose()
      material.dispose()
      object.removeFromParent()
    },
  }
}

/** ปรับฉากตาม SkyLook: สีพื้นหลัง หมอก และแดด (เรียกหลัง sky.update ของเกมทุกเฟรม) */
export function applySkyLook(scene: THREE.Scene, sun: THREE.DirectionalLight | undefined, look: SkyLook, baseSun = 1): void {
  if (scene.background instanceof THREE.Color) scene.background.setHex(look.horizon)
  const fog = scene.fog as THREE.Fog | null
  if (fog) {
    fog.color.setHex(look.horizon)
    fog.near = look.fog[0]
    fog.far = look.fog[1]
  }
  if (sun) {
    sun.color.setHex(look.sun)
    sun.intensity = baseSun * look.sunScale
  }
}
