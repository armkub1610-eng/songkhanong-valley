import * as THREE from 'three'
import { VISUAL } from '../data/visual'
import { daylight } from '../sim/daylight'

export interface Sky {
  /** ตำแหน่งโดมและทิศแดด (สี แสง หมอก ตั้งโดย render/atmosphere.ts) */
  update(hour: number, cameraPos: THREE.Vector3): void
  setColors(top: number, horizon: number): void
  /** กล้องมองจากบนไม่เห็นฟ้า: ปิดโดม ให้เห็นสีพื้นหลังแทน */
  showDome(on: boolean): void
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
      uniforms: { top: { value: new THREE.Color(0x6ab8ff) }, horizon: { value: new THREE.Color(0xcfeaff) } },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        uniform vec3 top;
        uniform vec3 horizon;
        void main() {
          float h = clamp(normalize(vDir).y * 2.2, 0.0, 1.0);
          gl_FragColor = vec4(mix(horizon, top, pow(h, 0.65)), 1.0);
          #include <colorspace_fragment>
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

  const mat = dome.material as THREE.ShaderMaterial

  const sky: Sky = {
    sun,
    hemi,
    day: 1,
    showDome: (on) => void (dome.visible = on),
    setColors(top, horizon) {
      mat.uniforms.top.value.setHex(top)
      mat.uniforms.horizon.value.setHex(horizon)
    },
    update(hour, cameraPos) {
      sky.day = daylight(hour)
      dome.position.copy(cameraPos)
      // ทิศแสงคงที่ตามต้นฉบับ (−12, 14, 9) เทียบกับผู้เล่น; ผู้เรียกบวกตำแหน่งผู้เล่นเข้าไป
      sun.position.set(s.position[0], s.position[1], s.position[2])
    },
  }
  return sky
}
