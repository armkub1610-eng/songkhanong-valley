// ชีวิตในฉาก (เฟส 6): อนุภาค ผีเสื้อ นก ปลา ควันครัว หิ่งห้อย ไก่และวัวประจำฟาร์ม — ทุกตัวมีจังหวะของตัวเอง
import { Container, Sprite, type Texture } from 'pixi.js'
import type { Scene } from '../scene'
import { frame } from './sheets'

const PX = 32
/** เป็ด: ความเร็ว (ม./วิ) รัศมีที่ว่ายห่างบ้าน และความลึกจากฝั่งที่ยอมเข้าใกล้ */
const DUCK = { speed: 0.42, roam: 1.7, shore: -0.75 }
export const rand = (a: number, b: number) => a + Math.random() * (b - a)

interface Bit { s: Sprite; x: number; y: number; vx: number; vy: number; g: number; age: number; life: number; floor: number; fade: boolean }
export interface Particles {
  add(texture: Texture, x: number, y: number, o: Partial<Pick<Bit, 'vx' | 'vy' | 'g' | 'life' | 'floor' | 'fade'>> & { tint?: number; w?: number; h?: number; alpha?: number }): void
  update(dt: number): void
  clear(): void
  count(): number
}
export function createParticles(layer: Container): Particles {
  const live: Bit[] = []
  const pool: Sprite[] = []
  return {
    add(texture, x, y, o) {
      const s = pool.pop() ?? new Sprite()
      s.texture = texture
      s.anchor.set(0.5)
      s.scale.set(o.w ?? 1, o.h ?? 1)
      s.tint = o.tint ?? 0xffffff
      s.alpha = o.alpha ?? 1
      s.position.set(Math.round(x), Math.round(y))
      layer.addChild(s)
      live.push({ s, x, y, vx: o.vx ?? 0, vy: o.vy ?? 0, g: o.g ?? 0, age: 0, life: o.life ?? 0.6, floor: o.floor ?? Infinity, fade: o.fade ?? true })
    },
    update(dt) {
      for (let i = live.length - 1; i >= 0; i--) {
        const b = live[i]
        b.age += dt
        b.vy += b.g * dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        if (b.age >= b.life || b.y > b.floor) {
          b.s.removeFromParent()
          pool.push(b.s)
          live.splice(i, 1)
          continue
        }
        b.s.position.set(Math.round(b.x), Math.round(b.y))
        // จางเป็นขั้น ไม่ลื่นแบบเวกเตอร์
        if (b.fade && b.age > b.life * 0.6) b.s.alpha = Math.min(b.s.alpha, b.age > b.life * 0.82 ? 0.35 : 0.7)
      }
    },
    clear() {
      for (const b of live) b.s.removeFromParent()
      live.length = 0
    },
    count: () => live.length,
  }
}

/** เศษจากเครื่องมือที่มีเฉพาะฉาก 2D */
export type HitBurst = 'leaf' | 'chip' | 'stone' | 'water'
export type Burst = HitBurst | 'splash' | 'dust' | 'sparkle' | 'hearts' | 'smoke'
export function burst(p: Particles, kind: Burst, x: number, z: number): void {
  const [px, py] = [x * PX, z * PX]
  const dot = frame('dot').texture
  if (kind === 'splash')
    for (let i = 0; i < 26; i++) p.add(dot, px + rand(-11, 11), py - rand(6, 20), { vx: rand(-34, 34), vy: rand(-70, 6), g: 300, life: rand(0.3, 0.6), floor: py + rand(0, 12), tint: [0xbff4ff, 0x6fd6ee, 0x32a8b4][i % 3], w: i % 3 ? 1 : 2, h: 2 })
  else if (kind === 'water')
    for (let i = 0; i < 18; i++) p.add(dot, px + rand(-10, 10), py - rand(0, 5), { vx: rand(-30, 30), vy: rand(-62, -22), g: 320, life: rand(0.25, 0.45), floor: py + rand(2, 10), tint: [0xe6fbff, 0x8fe0f2, 0x3aa9c8][i % 3], w: 2, h: 2 })
  else if (kind === 'leaf')
    for (let i = 0; i < 16; i++) p.add(dot, px + rand(-10, 10), py - rand(2, 12), { vx: rand(-52, 52), vy: rand(-92, -34), g: 190, life: rand(0.45, 0.75), floor: py + rand(4, 12), tint: [0x8fca3c, 0x5a9a2c, 0xd8e07a][i % 3], w: 3, h: i % 2 ? 1 : 2 })
  else if (kind === 'chip' || kind === 'stone') {
    const tints = kind === 'chip' ? [0xf0c07a, 0xc07a3c, 0x7a4424] : [0xd9d6d2, 0x9c98a0, 0x625e6c]
    for (let i = 0; i < 16; i++) p.add(dot, px + rand(-6, 6), py - rand(6, 14), { vx: rand(-62, 62), vy: rand(-110, -36), g: 360, life: rand(0.4, 0.65), floor: py + rand(3, 11), tint: tints[i % 3], w: i % 3 ? 2 : 3, h: 2 })
    for (let i = 0; i < 4; i++) p.add(frame('puff').texture, px + rand(-8, 8), py - rand(2, 8), { vx: rand(-14, 14), vy: rand(-14, -4), life: rand(0.3, 0.5), tint: 0xefe4d2, alpha: 0.7, w: 0.6, h: 0.6 })
  } else if (kind === 'dust') {
    for (let i = 0; i < 16; i++) p.add(dot, px + rand(-9, 9), py + rand(-3, 4), { vx: rand(-46, 46), vy: rand(-90, -30), g: 330, life: rand(0.35, 0.6), floor: py + rand(2, 9), tint: [0x633d2b, 0x99653a, 0xc98f57][i % 3], w: 2, h: 2 })
    for (let i = 0; i < 5; i++) p.add(frame('puff').texture, px + rand(-10, 10), py + rand(-3, 4), { vx: rand(-16, 16), vy: rand(-14, -4), life: rand(0.35, 0.55), tint: 0xe3c49a, alpha: 0.7, w: 0.7, h: 0.6 })
  } else if (kind === 'sparkle')
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      p.add(dot, px + Math.cos(a) * 6, py - 14 + Math.sin(a) * 5, { vx: Math.cos(a) * 44, vy: Math.sin(a) * 34 - 26, life: rand(0.4, 0.75), tint: i % 2 ? 0xfff6c0 : 0xffd35a, w: 2, h: 2 })
    }
  else if (kind === 'hearts') for (let i = 0; i < 4; i++) p.add(frame('b-heart').texture, px + rand(-12, 12), py - 40 - i * 3, { vx: rand(-8, 8), vy: -26, life: 1 + i * 0.15, w: 0.5, h: 0.5 })
  else for (let i = 0; i < 6; i++) p.add(frame('puff').texture, px + rand(-6, 6), py - rand(4, 16), { vx: rand(-5, 5), vy: rand(-24, -12), life: rand(0.6, 1.1), tint: 0xf4f1ea, alpha: 0.7 })
}

/** สัตว์ประจำฟาร์มที่เดินเล่นเอง (ไม่ใช่สัตว์ที่ผู้เล่นเลี้ยง): เดินไปจุดสุ่มในเขต หยุดกิน ยืนมอง */
export interface Wanderer { asset: string; x: number; z: number; heading: number; clip: string; t: number }
export function createWanderer(asset: string, area: [number, number, number, number], speed: number, restBias = 0.5): Wanderer & { update(dt: number, px: number, pz: number, night: boolean): void } {
  const [x0, z0, x1, z1] = area
  const pick = () => [rand(x0, x1), rand(z0, z1)] as const
  const [sx, sz] = pick()
  let goal: readonly [number, number] = [sx, sz]
  let wait = rand(0, 3)
  const w = {
    asset, x: sx, z: sz, heading: rand(-3, 3), clip: 'idle', t: rand(0, 5),
    update(dt: number, px: number, pz: number, night: boolean) {
      w.t += dt
      if (night) return void (w.clip = 'sleep')
      const near = Math.hypot(px - w.x, pz - w.z)
      // ผู้เล่นวิ่งเข้าใกล้: ไก่หลบ
      if (speed > 0.6 && near < 0.9 && wait > 0.3) {
        wait = 0
        goal = [Math.min(x1, Math.max(x0, w.x + (w.x - px) * 2)), Math.min(z1, Math.max(z0, w.z + (w.z - pz) * 2))]
      }
      wait -= dt
      if (wait > 0) return
      const dx = goal[0] - w.x
      const dz = goal[1] - w.z
      const d = Math.hypot(dx, dz)
      if (d < 0.06) {
        wait = rand(1.2, 5)
        goal = pick()
        w.clip = Math.random() < restBias ? 'eat' : 'idle'
        w.t = 0
        return
      }
      w.clip = 'walk'
      w.heading = Math.atan2(dx, dz)
      const step = Math.min(d, speed * dt)
      w.x += (dx / d) * step
      w.z += (dz / d) * step
    },
  }
  return w
}

export interface Life {
  destroy(): void
  update(dt: number, time: number, view: { x: number; y: number; w: number; h: number }, player: { x: number; z: number }, dark: number, rainy: boolean): void
}
const inView = (v: { x: number; y: number; w: number; h: number }, x: number, y: number, m = 24) => x > v.x - m && x < v.x + v.w + m && y > v.y - m && y < v.y + v.h + m

export function createLife(o: { under: Container; over: Container; glowing: Container; particles: Particles; flowers: [number, number][]; scene: Scene }): Life {
  const { scene } = o
  const { bounds: BOUNDS, depth: landDepth, path: pathDistance } = scene
  const kinds = ['y', 'p', 'b']
  const flies = o.flowers.map(([x, z], i) => {
    const s = new Sprite(frame(`fly-${kinds[i % 3]}0`).texture)
    s.anchor.set(0.5)
    o.over.addChild(s)
    return { s, x, z, kind: kinds[i % 3], p: Math.random() * 100, speed: rand(0.7, 1.3), beat: rand(7, 11) }
  })
  // นก: จิกพื้นเป็นฝูงเล็ก บินหนีเมื่อผู้เล่นเข้าใกล้ แล้วกลับมาลงที่ใหม่
  const spot = (): [number, number] => {
    for (let i = 0; i < 40; i++) {
      const x = rand(BOUNDS.x0 + 9, BOUNDS.x1 - 9)
      const z = rand(BOUNDS.z0 + 6, scene.field ? 3 : BOUNDS.z1 - 6)
      if (landDepth(x, z) > 0.8 && scene.woods(x, z) < -1.5 && pathDistance(x, z) < 1.2 && !scene.props.some((p) => p.solid && x > p.solid.x0 - 0.3 && x < p.solid.x1 + 0.3 && z > p.solid.z0 - 1 && z < p.solid.z1 + 0.4)) return [x, z]
    }
    return [(BOUNDS.x0 + BOUNDS.x1) / 2, BOUNDS.z0 - 40]
  }
  const birds = Array.from({ length: 9 }, (_, i) => {
    const s = new Sprite(frame('bird-0').texture)
    s.anchor.set(0.5, 1)
    o.over.addChild(s)
    const [x, z] = scene.field && i < 3 ? [-5 + i * 0.7, -1 + (i % 2) * 0.6] : spot()
    return { s, x, z, h: 0, vx: 0, vz: 0, away: 0, hop: rand(0, 3), face: 1, t: Math.random() * 9 }
  })
  const wet = (): [number, number] | null => {
    for (let i = 0; i < 60; i++) {
      const [x, z] = [rand(BOUNDS.x0 + 1, BOUNDS.x1 - 1), rand(BOUNDS.z0 + 1, BOUNDS.z1 - 1)]
      if (landDepth(x, z) < -1) return [x, z]
    }
    return null
  }
  const fish = Array.from({ length: 16 }, () => {
    const s = new Sprite(frame('shadow-s').texture)
    s.anchor.set(0.5)
    s.scale.set(0.55, 0.5)
    s.tint = 0x0f5566
    s.alpha = 0.55
    o.under.addChild(s)
    const [x, z] = wet() ?? [0, -999]
    return { s, x, z, a: rand(-3, 3), turn: rand(1, 6), speed: rand(0.35, 0.8) }
  })
  // เป็ด: ว่ายวนใกล้บ้านตัวเอง หยุดลอยตัว และมุดหัวหากินเป็นพัก รอยคลื่นสองเส้นแผ่ตามหลัง
  const ducks = (scene.ducks ?? []).map(([hx, hz]) => {
    const wake = [0, 1].map(() => {
      const w = new Sprite(frame('dot').texture)
      w.anchor.set(0.5)
      w.tint = 0xd6fbff
      o.under.addChild(w)
      return w
    })
    const s = new Sprite(frame('duck@0').texture)
    o.under.addChild(s)
    return { s, wake, x: hx, z: hz, hx, hz, gx: hx, gz: hz, act: 'float' as 'float' | 'swim' | 'dabble', left: rand(0.5, 3), t: rand(0, 5), face: Math.random() < 0.5 ? -1 : 1 }
  })
  const glows = Array.from({ length: 26 }, () => {
    const s = new Sprite(frame('glow').texture)
    s.anchor.set(0.5)
    s.scale.set(0.12)
    s.tint = 0xd8ff6a
    s.blendMode = 'add'
    o.glowing.addChild(s)
    return { s, x: 0, y: 0, p: Math.random() * 60, seed: Math.random() }
  })
  const sparks = Array.from({ length: 46 }, () => {
    const s = new Sprite(frame('dot').texture)
    o.under.addChild(s)
    return { s, age: Math.random() * 2, life: 0, x: 0, y: 0 }
  })
  let petal = 0
  let smoke = 0
  return {
    destroy() {
      for (const a of [flies, birds, fish, ducks, glows, sparks]) for (const x of a) x.s.destroy()
      for (const d of ducks) for (const w of d.wake) w.destroy()
    },
    update(dt, time, v, player, dark, rainy) {
      for (const f of flies) {
        f.p += dt * f.speed
        const x = (f.x + Math.sin(f.p * 1.1) * 1.1 + Math.sin(f.p * 2.7) * 0.4) * PX
        const y = (f.z - 0.7 + Math.cos(f.p * 0.8) * 0.5 + Math.sin(f.p * 3.1) * 0.18) * PX
        f.s.visible = dark < 0.4 && !rainy && inView(v, x, y)
        if (!f.s.visible) continue
        f.s.texture = frame(`fly-${f.kind}${Math.floor(f.p * f.beat) % 2}`).texture
        f.s.position.set(Math.round(x), Math.round(y))
      }
      for (const b of birds) {
        b.t += dt
        if (b.away > 0) {
          b.away -= dt
          b.x += b.vx * dt
          b.z += b.vz * dt
          b.h += dt * 2.2
          if (b.away <= 0) {
            ;[b.x, b.z] = spot()
            b.h = 0
          }
        } else if (Math.hypot(player.x - b.x, player.z - b.z) < 2.1 || dark > 0.6) {
          b.away = rand(5, 9)
          const a = Math.atan2(b.x - player.x, b.z - player.z) + rand(-0.5, 0.5)
          b.vx = Math.sin(a) * 4.6
          b.vz = Math.cos(a) * 2.2 - 1.5
          b.face = b.vx < 0 ? -1 : 1
        } else if ((b.hop -= dt) < 0) {
          b.hop = rand(0.5, 2.8)
          const nx = b.x + rand(-0.35, 0.35)
          if (landDepth(nx, b.z) > 0.6) { b.face = nx < b.x ? -1 : 1; b.x = nx }
        }
        const x = b.x * PX
        const y = (b.z - b.h) * PX
        b.s.visible = !(dark > 0.6 && b.away <= 0) && !(b.away > 0 && b.h > 7) && inView(v, x, y)
        if (!b.s.visible) continue
        b.s.scale.x = b.face
        b.s.texture = frame(b.away > 0 ? `bird-${2 + (Math.floor(b.t * 11) % 2)}` : `bird-${b.t % 2.2 < 0.7 && Math.floor(b.t * 5) % 2 ? 1 : 0}`).texture
        b.s.position.set(Math.round(x), Math.round(y))
      }
      for (const f of fish) {
        f.turn -= dt
        if (f.turn < 0) { f.turn = rand(2, 7); f.a += rand(-0.5, 0.5) }
        const nx = f.x + Math.cos(f.a) * f.speed * dt
        const nz = f.z + Math.sin(f.a) * f.speed * dt
        if (landDepth(nx, nz) > -0.7) f.a += dt * 3
        else { f.x = nx; f.z = nz }
        f.s.visible = inView(v, f.x * PX, f.z * PX)
        f.s.rotation = f.a + Math.sin(time * 7 + f.turn) * 0.12
        f.s.position.set(Math.round(f.x * PX), Math.round(f.z * PX))
      }
      for (const d of ducks) {
        d.t += dt
        d.left -= dt
        if (d.act === 'swim') {
          const [dx, dz] = [d.gx - d.x, d.gz - d.z]
          const far = Math.hypot(dx, dz)
          const [nx, nz] = far > 0.05 ? [d.x + (dx / far) * DUCK.speed * dt, d.z + (dz / far) * DUCK.speed * dt] : [d.x, d.z]
          if (far <= 0.05 || landDepth(nx, nz) > DUCK.shore) {
            d.act = Math.random() < 0.45 ? 'dabble' : 'float'
            d.left = d.act === 'dabble' ? rand(1.6, 3) : rand(1, 3.5)
          } else { d.x = nx; d.z = nz }
        } else if (d.left < 0) {
          const [gx, gz] = [d.hx + rand(-DUCK.roam, DUCK.roam), d.hz + rand(-DUCK.roam, DUCK.roam)]
          d.left = 0.3
          if (landDepth(gx, gz) < DUCK.shore) { d.act = 'swim'; d.gx = gx; d.gz = gz; if (Math.abs(gx - d.x) > 0.1) d.face = gx < d.x ? -1 : 1 }
        }
        const [x, y] = [Math.round(d.x * PX), Math.round(d.z * PX)]
        const seen = inView(v, x, y, 40)
        d.s.visible = seen
        const swim = d.act === 'swim'
        const f = frame(`duck@${d.act === 'dabble' ? 4 + (Math.floor(d.t * 3) % 2) : swim ? Math.floor(d.t * 6) % 4 : 0}`)
        d.s.texture = f.texture
        d.s.pivot.set(f.ax, f.ay)
        d.s.scale.x = d.face
        d.s.position.set(x, y + (Math.sin(d.t * (swim ? 4.7 : 1.9)) > 0.2 ? 1 : 0))
        d.wake.forEach((w, i) => {
          const k = (d.t * (swim ? 1.1 : 0.45) + i * 0.5) % 1
          w.visible = seen
          w.alpha = k < 0.55 ? 0.8 : k < 0.8 ? 0.5 : 0.25
          w.scale.set(Math.round((swim ? 9 : 24) + k * 14), 1)
          w.position.set(x - (swim ? d.face * Math.round(13 + k * 12) : 0), y + (swim ? (i ? 3 : -1) : 1 + Math.round(k * 3)))
        })
      }
      for (const s of sparks) {
        s.age += dt
        if (s.age > s.life) {
          s.age = 0
          s.life = rand(0.5, 1.6)
          s.x = v.x + Math.random() * v.w
          s.y = v.y + Math.random() * v.h
          const water = landDepth(s.x / PX, s.y / PX) < -0.5
          s.s.visible = water
          s.s.tint = Math.random() > 0.4 ? 0xf4ffff : 0x7ff0ee
        }
        const k = Math.sin((s.age / s.life) * Math.PI)
        s.s.scale.set(Math.max(1, Math.round(k * 9)), k > 0.75 ? 2 : 1)
        s.s.alpha = dark > 0.6 ? 0.45 : 0.95
        s.s.position.set(Math.round(s.x - s.s.scale.x / 2), Math.round(s.y))
      }
      for (const g of glows) {
        g.p += dt
        if (!g.x || !inView(v, g.x, g.y, 60)) { g.x = v.x + Math.random() * v.w; g.y = v.y + Math.random() * v.h; g.s.visible = pathDistance(g.x / PX, g.y / PX) > 0.8 }
        g.s.alpha = dark > 0.55 && !rainy ? Math.max(0, Math.sin(g.p * (0.8 + g.seed))) * dark * 0.9 : 0
        g.s.position.set(Math.round(g.x + Math.sin(g.p * 0.7 + g.seed * 9) * 14), Math.round(g.y + Math.cos(g.p * 0.9) * 9))
      }
      // กลีบคูนร่วง
      const koon = scene.petals
      if (koon && (petal -= dt) < 0) {
        petal = rand(0.25, 0.8)
        const x = (koon[0] + rand(-4.4, 4.4)) * PX
        const y = koon[1] * PX - rand(90, 200)
        if (inView(v, x, y, 80)) o.particles.add(frame('petal').texture, x, y, { vx: rand(3, 16), vy: rand(16, 26), life: rand(4, 7), floor: koon[1] * PX + rand(-10, 26) })
      }
      // ควันครัวเช้าและเย็น
      if ((smoke -= dt) < 0) {
        smoke = rand(0.3, 0.55)
        for (const [cx, cy] of scene.smoke ?? []) if (inView(v, cx * PX, cy * PX, 120)) o.particles.add(frame('puff').texture, cx * PX + rand(-2, 2), cy * PX, { vx: rand(4, 10), vy: rand(-17, -11), life: rand(2.4, 3.8), tint: 0xf6f3ee, alpha: 0.62, w: rand(0.7, 1.1), h: rand(0.7, 1) })
      }
    },
  }
}
