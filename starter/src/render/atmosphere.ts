// ท้องฟ้าและอากาศ: สี/หมอก/แสงตามฤดู × เวลา × อากาศ และเอฟเฟกต์อนุภาค (ชุดสีและอนุภาคของฝั่งกราฟิก art/fx.ts)
import * as THREE from 'three'
import { createFx, createVeil, skyLook, type Fx, type FxKind, type SkyLook, type SkyPhase } from '../art/fx'
import { LIGHT } from '../data/light'
import { SKY } from '../data/visual'
import type { Season } from '../data/calendar'
import type { Weather } from '../data/weather'
import type { Sky } from './sky'

const PHASES: SkyPhase[] = ['dawn', 'noon', 'dusk', 'night']

/** ช่วงวันก่อนหน้า ช่วงวันถัดไป และสัดส่วนระหว่างสองช่วง (0–1) */
export function phaseAt(hour: number): { from: SkyPhase; to: SkyPhase; k: number } {
  const h = ((hour % 24) + 24) % 24
  const keys = SKY.phases
  for (let i = 0; i < keys.length - 1; i++) {
    const [at, from] = keys[i]
    const [next, to] = keys[i + 1]
    if (h >= at && h < next) return { from, to, k: (h - at) / (next - at) }
  }
  return { from: 'night', to: 'night', k: 0 }
}

export interface Atmosphere {
  /** ขยายม่านสีให้คลุมจอของกล้องออร์โธ */
  setVeilScale(scale: number): void
  update(s: { hour: number; season: Season; weather: Weather; indoor: boolean }, time: number, camera: THREE.Vector3, focus: THREE.Vector3): void
  /** เอฟเฟกต์จุดเดียวสั้น ๆ: น้ำกระเซ็น ฝุ่น ประกาย หัวใจ */
  burst(kind: 'splash' | 'dust' | 'sparkle' | 'hearts' | 'smoke', x: number, y: number, z: number): void
  active(): FxKind[]
}

export function createAtmosphere(scene: THREE.Scene, sky: Sky): Atmosphere {
  const veil = createVeil()
  scene.add(veil.object)
  const looks = new Map<string, SkyLook>()
  const lookOf = (season: Season, phase: SkyPhase, weather: Weather) => {
    const key = `${season}/${phase}/${weather}`
    let l = looks.get(key)
    if (!l) looks.set(key, (l = skyLook(season, phase, weather)))
    return l
  }
  const weatherFx = new Map<FxKind, Fx>()
  const bursts: { fx: Fx; start: number; at: THREE.Vector3; life: number }[] = []
  const a = new THREE.Color()
  const b = new THREE.Color()
  const mixHex = (x: number, y: number, k: number) => a.setHex(x).lerp(b.setHex(y), k).getHex()
  const mix = (x: number, y: number, k: number) => x + (y - x) * k
  const fog = scene.fog as THREE.Fog
  const background = scene.background as THREE.Color
  let clock = 0

  return {
    setVeilScale: (scale) => void veil.object.scale.setScalar(scale),
    update(s, time, camera, focus) {
      clock = time
      const { from, to, k } = s.indoor ? { from: PHASES[1], to: PHASES[1], k: 0 } : phaseAt(s.hour)
      const weather = s.indoor ? 'sun' : s.weather
      const x = lookOf(s.season, from, weather)
      const y = lookOf(s.season, to, weather)
      const look: SkyLook = {
        top: mixHex(x.top, y.top, k),
        horizon: mixHex(x.horizon, y.horizon, k),
        fog: [mix(x.fog[0], y.fog[0], k), mix(x.fog[1], y.fog[1], k)],
        sun: mixHex(x.sun, y.sun, k),
        sunScale: mix(x.sunScale, y.sunScale, k),
        ambientScale: mix(x.ambientScale, y.ambientScale, k),
        veil: mix(x.veil, y.veil, k) * SKY.veil,
        fx: s.indoor ? [] : (k < 0.5 ? x : y).fx,
      }
      sky.setColors(look.top, look.horizon)
      background.setHex(look.horizon)
      fog.color.setHex(look.horizon)
      fog.near = look.fog[0]
      fog.far = look.fog[1]
      sky.sun.color.setHex(look.sun)
      sky.sun.intensity = LIGHT.sunMax * look.sunScale
      sky.hemi.intensity = (LIGHT.hemiBase + LIGHT.hemiRange) * look.ambientScale
      veil.apply(look, camera)

      for (const [kind, fx] of weatherFx)
        if (!look.fx.includes(kind)) {
          fx.dispose()
          weatherFx.delete(kind)
        }
      for (const kind of look.fx) {
        let fx = weatherFx.get(kind)
        if (!fx) {
          weatherFx.set(kind, (fx = createFx(kind)))
          scene.add(fx.object)
        }
        fx.update(time, focus)
      }
      for (let i = bursts.length - 1; i >= 0; i--) {
        const q = bursts[i]
        const t = time - q.start
        if (t >= q.life) {
          q.fx.dispose()
          bursts.splice(i, 1)
          continue
        }
        q.fx.update(t, q.at)
        const m = q.fx.object.material as THREE.PointsMaterial
        m.opacity *= Math.min(1, (q.life - t) / (q.life * 0.4)) // จางช่วงท้าย
      }
    },
    burst(kind, x, y, z) {
      const fx = createFx(kind)
      scene.add(fx.object)
      const at = new THREE.Vector3(x, y, z)
      fx.update(0, at)
      bursts.push({ fx, start: clock, at, life: SKY.burstSeconds[kind] })
    },
    active: () => [...weatherFx.keys(), ...bursts.map((q) => q.fx.kind)],
  }
}
