// แสง หมอก ท้องฟ้า — ย้ายจากเกมต้นฉบับ (readable/game.mjs 24063–24092, 36394, 36633–36640)
// ค่าตาม Handoff.pdf หน้า 3: ดวงอาทิตย์ (−12, 14, 9) เงา PCF 1024 ขอบ ±17 bias −0.0005,
// Hemisphere #FFFAFF / #FFE2BA, หมอก 14–84, ท้องฟ้าทรงกลมรัศมี 100 ไล่สีตามความสูง
import * as THREE from 'three'
import { daylight } from '../sim/daylight'

export const ATMOSPHERE = {
  sun: {
    color: 0xffefd1,
    /** ตำแหน่งเทียบกับผู้เล่น (แสงตามตัวผู้เล่นเพื่อให้เงาคมรอบตัวเสมอ) */
    offset: [-12, 14, 9] as const,
    /** ความเข้มตอนกลางวันเต็ม */
    intensity: 2.25,
    shadowMapSize: 1024,
    shadowExtent: 17,
    shadowBias: -0.0005,
  },
  hemisphere: { sky: 0xfffaff, ground: 0xffe2ba, base: 0.58, range: 1.48 },
  fog: { near: 14, far: 84 },
  /** สีฟ้าของพื้นหลังและหมอกตอนกลางวันเต็ม (คูณด้วยค่ากลางวัน) */
  dayColor: 0x77d4ff,
  skyDome: { radius: 100, widthSegments: 40, heightSegments: 24, horizon: [0.73, 0.91, 1.0], zenith: [0.16, 0.55, 0.98] },
}

export interface Atmosphere {
  sun: THREE.DirectionalLight
  hemi: THREE.HemisphereLight
  dome: THREE.Mesh
  /** ค่ากลางวันล่าสุด 0.1 (ดึก) .. 1 (กลางวัน) */
  day: number
  /** เรียกทุกเฟรม: hour 0–24, focus = ตำแหน่งผู้เล่น, cameraPos = ตำแหน่งกล้อง */
  update(hour: number, focus: THREE.Vector3, cameraPos: THREE.Vector3): void
}

export function createAtmosphere(scene: THREE.Scene): Atmosphere {
  const A = ATMOSPHERE
  const background = new THREE.Color(A.dayColor)
  scene.background = background
  const fog = new THREE.Fog(A.dayColor, A.fog.near, A.fog.far)
  scene.fog = fog

  const sun = new THREE.DirectionalLight(A.sun.color, A.sun.intensity)
  sun.position.set(...A.sun.offset)
  sun.castShadow = true
  const e = A.sun.shadowExtent
  Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e })
  sun.shadow.mapSize.set(A.sun.shadowMapSize, A.sun.shadowMapSize)
  sun.shadow.bias = A.sun.shadowBias
  const hemi = new THREE.HemisphereLight(A.hemisphere.sky, A.hemisphere.ground, A.hemisphere.base + A.hemisphere.range)
  scene.add(sun, sun.target, hemi)

  const d = A.skyDome
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(d.radius, d.widthSegments, d.heightSegments),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        brightness: { value: 1 },
        horizon: { value: new THREE.Vector3(...d.horizon) },
        zenith: { value: new THREE.Vector3(...d.zenith) },
      },
      vertexShader: /* glsl */ `
        varying vec3 p;
        void main() {
          p = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 p;
        uniform float brightness;
        uniform vec3 horizon;
        uniform vec3 zenith;
        void main() {
          float h = clamp(normalize(p).y * 2.2, 0., 1.);
          gl_FragColor = vec4(mix(horizon, zenith, pow(h, .65)) * brightness, 1.);
        }`,
    }),
  )
  dome.name = 'sky'
  dome.frustumCulled = false
  scene.add(dome)
  const domeMaterial = dome.material as THREE.ShaderMaterial

  const atmosphere: Atmosphere = {
    sun,
    hemi,
    dome,
    day: 1,
    update(hour, focus, cameraPos) {
      const day = daylight(hour)
      atmosphere.day = day
      hemi.intensity = A.hemisphere.base + day * A.hemisphere.range
      sun.intensity = day * A.sun.intensity
      background.set(A.dayColor).multiplyScalar(day)
      fog.color.copy(background)
      domeMaterial.uniforms.brightness.value = Math.sqrt(day)
      dome.position.copy(cameraPos)
      sun.position.set(focus.x + A.sun.offset[0], A.sun.offset[1], focus.z + A.sun.offset[2])
      sun.target.position.set(focus.x, 0, focus.z)
      sun.target.updateMatrixWorld()
    },
  }
  return atmosphere
}
