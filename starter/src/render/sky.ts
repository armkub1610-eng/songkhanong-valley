import * as THREE from 'three'
import { VISUAL } from '../data/visual'
import { daylight, sunArc, warmth } from '../sim/daylight'

export interface Sky {
  /** ปรับท้องฟ้า แสง หมอก ตามชั่วโมง */
  update(hour: number, cameraPos: THREE.Vector3): void
  sun: THREE.DirectionalLight
  hemi: THREE.HemisphereLight
  day: number
}

const DAY_FOG = new THREE.Color(VISUAL.fog.color)
const NIGHT_FOG = new THREE.Color(0x0d1b33)
const DUSK_FOG = new THREE.Color(0xf2b28a)
const SUN_WHITE = new THREE.Color(VISUAL.colors.sun)
const SUN_WARM = new THREE.Color(0xff9a52)

export function createSky(scene: THREE.Scene): Sky {
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(VISUAL.skyDome.radius, 40, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { brightness: { value: 1 }, warm: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        uniform float brightness;
        uniform float warm;
        void main() {
          float h = clamp(normalize(vDir).y * 2.2, 0.0, 1.0);
          vec3 low = mix(vec3(0.73, 0.91, 1.0), vec3(1.0, 0.72, 0.5), warm);
          vec3 high = mix(vec3(0.16, 0.55, 0.98), vec3(0.3, 0.36, 0.72), warm);
          vec3 night = mix(vec3(0.05, 0.09, 0.2), vec3(0.01, 0.02, 0.07), h);
          vec3 day = mix(low, high, pow(h, 0.65));
          gl_FragColor = vec4(mix(night, day, brightness), 1.0);
        }`,
    }),
  )
  dome.renderOrder = -1
  dome.frustumCulled = false
  scene.add(dome)

  const s = VISUAL.sun
  const sun = new THREE.DirectionalLight(VISUAL.colors.sun, s.intensity)
  sun.position.set(...s.position)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -s.shadowExtent,
    right: s.shadowExtent,
    top: s.shadowExtent,
    bottom: -s.shadowExtent,
    near: 1,
    far: 60,
  })
  sun.shadow.mapSize.set(s.shadowMap, s.shadowMap)
  sun.shadow.bias = s.shadowBias
  const hemi = new THREE.HemisphereLight(VISUAL.hemi.sky, VISUAL.hemi.ground, VISUAL.hemi.intensity)
  scene.add(sun, sun.target, hemi)

  const fog = scene.fog as THREE.Fog
  const bg = scene.background as THREE.Color
  const mat = dome.material as THREE.ShaderMaterial
  const dist = Math.hypot(...s.position)

  const sky: Sky = {
    sun,
    hemi,
    day: 1,
    update(hour, cameraPos) {
      const d = daylight(hour)
      const w = warmth(hour)
      sky.day = d
      mat.uniforms.brightness.value = Math.sqrt(d)
      mat.uniforms.warm.value = w
      dome.position.copy(cameraPos)
      // ดวงอาทิตย์โคจรจากตะวันออกไปตะวันตก ผ่านตำแหน่งอ้างอิงตอนสาย
      const a = sunArc(hour) * Math.PI
      const elev = Math.max(0.18, Math.sin(a))
      sun.position.set(-Math.cos(a) * dist * 0.75, elev * dist * 0.8, 9)
      sun.intensity = s.intensity * d
      sun.color.copy(SUN_WHITE).lerp(SUN_WARM, w)
      hemi.intensity = 0.28 + (VISUAL.hemi.intensity - 0.28) * d
      fog.color.copy(NIGHT_FOG).lerp(DAY_FOG, Math.sqrt(d)).lerp(DUSK_FOG, w * 0.45)
      bg.copy(fog.color)
    },
  }
  return sky
}
