import * as THREE from 'three'
import { VISUAL } from '../data/visual'
import { LIGHT } from '../data/light'
import { daylight, hemiIntensity, sunIntensity } from '../sim/daylight'

export interface Sky {
  /** ปรับท้องฟ้า แสง หมอก ตามชั่วโมง */
  update(hour: number, cameraPos: THREE.Vector3): void
  sun: THREE.DirectionalLight
  hemi: THREE.HemisphereLight
  day: number
}


export function createSky(scene: THREE.Scene): Sky {
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(VISUAL.skyDome.radius, 40, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { brightness: { value: 1 } },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        uniform float brightness;
        void main() {
          float h = clamp(normalize(vDir).y * 2.2, 0.0, 1.0);
          vec3 sky = mix(vec3(0.73, 0.91, 1.0), vec3(0.16, 0.55, 0.98), pow(h, 0.65));
          gl_FragColor = vec4(sky * brightness, 1.0);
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

  const sky: Sky = {
    sun,
    hemi,
    day: 1,
    update(hour, cameraPos) {
      const d = daylight(hour)
      sky.day = d
      mat.uniforms.brightness.value = Math.sqrt(d)
      dome.position.copy(cameraPos)
      // ทิศแสงคงที่ตามต้นฉบับ (−12, 14, 9) เทียบกับผู้เล่น; ผู้เรียกบวกตำแหน่งผู้เล่นเข้าไป
      sun.position.set(s.position[0], s.position[1], s.position[2])
      sun.intensity = sunIntensity(d)
      hemi.intensity = hemiIntensity(d)
      bg.set(LIGHT.background).multiplyScalar(d)
      fog.color.copy(bg)
    },
  }
  return sky
}
