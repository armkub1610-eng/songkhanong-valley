// น้ำชุดเดียวของทั้งเกม (HARVEST_PLAN โน้ต "น้ำต้องดูเป็นน้ำ" ข้อ 1–4): คลอง สระ คูน้ำ ทะเล แอ่งน้ำตก บ่อน้ำอุ่น
// ใช้ shader เดียวกัน ต่างกันที่ค่า WaterStyle เท่านั้น — Lambert + onBeforeCompile (ยังรับแสง เงา หมอก และมืดตามเวลาเหมือนเดิม)
//   สีไล่ตื้น→ลึกตามระยะจากตลิ่ง · คลื่นเล็กสองชั้นเลื่อนตามทิศน้ำไหล · เส้นแสงระยิบ · เงาฟ้าตามมุมมอง
//   ฟองขาวตามแนวตลิ่ง/รอบหิน เสา เรือ · เห็นทรายและหินใต้น้ำตรงตื้น · วงกระเพื่อมใต้น้ำตก
// ระยะจากตลิ่งมาจาก "แผนที่ตลิ่ง" (shoreMask: texture ช่องเดียว คำนวณครั้งเดียวตอนสร้างฉาก) หรือจากวงกลม (บ่อ)
// งบ: ผิวน้ำ 1 draw call ต่อผืน · น้ำตกทุกสายรวม 1 · ไอน้ำ+ละอองรวม 1 (≤ 300 อนุภาค คำนวณใน vertex shader ไม่ใช้ CPU ต่อเฟรม)
import * as THREE from 'three'
import { LIGHT } from '../data/light'

export interface WaterStyle {
  shallow: number
  deep: number
  foam: number
  /** ทิศและความเร็วการไหล (ม./วินาที บนแกน x, z) */
  flow: readonly [number, number]
  /** 0 = น้ำใส · 1 = น้ำขุ่นฟ้าขาว (บ่อน้ำอุ่น) */
  milky: number
}

export const WATER_STYLE = {
  canal: { shallow: 0x5ed6d0, deep: 0x2a8fb0, foam: 0xffffff, flow: [0.35, 0], milky: 0 },
  /** คลองฟาร์มแบบพิกเซล: เขียวน้ำทะเลเข้มตามภาพ 2d/maps/E-zone-A ฟองเป็นฟ้าอ่อน ไม่ขาว */
  pixelCanal: { shallow: 0x1fb0b4, deep: 0x077488, foam: 0x5fcfd6, flow: [0.35, 0], milky: 0 },
  river: { shallow: 0x5ed6d0, deep: 0x2a8fb0, foam: 0xffffff, flow: [0, 0.4], milky: 0 },
  pond: { shallow: 0x6fdcc8, deep: 0x2f96a8, foam: 0xf4fffb, flow: [0.04, 0.03], milky: 0 },
  sea: { shallow: 0x62d8d6, deep: 0x257fae, foam: 0xffffff, flow: [0.1, -0.22], milky: 0 },
  spring: { shallow: 0xa6ecf0, deep: 0x6fcfe0, foam: 0xffffff, flow: [0.03, 0.02], milky: 1 },
} as const satisfies Record<string, WaterStyle>

export type Box4 = readonly [x0: number, z0: number, x1: number, z1: number]
export interface ShoreMask {
  texture: THREE.DataTexture
  box: Box4
  /** สัดส่วนช่องที่เป็นน้ำ (0 = ไม่มีน้ำเลย แปลว่าเขตน้ำที่ส่งมาใช้ไม่ได้) */
  wet: number
}

/** ระยะไกลสุดที่แผนที่ตลิ่งเก็บ (เมตร) — เกินนี้ถือว่าน้ำลึก */
const SHORE_RANGE = 5

/**
 * แผนที่ตลิ่ง: แต่ละช่องเก็บระยะ (0–5 ม.) ถึงแผ่นดินหรือสิ่งกีดขวางที่ใกล้ที่สุด
 * obstacles = หิน เสา เรือ [x, z, รัศมี] ที่อยากให้มีฟองล้อม
 */
export function shoreMask(isLand: (x: number, z: number) => boolean, box: Box4, resolution = 256, obstacles: readonly (readonly [number, number, number])[] = []): ShoreMask {
  const [x0, z0, x1, z1] = box
  const w = resolution
  const h = Math.max(8, Math.round((resolution * (z1 - z0)) / (x1 - x0)))
  const cell = (x1 - x0) / w
  const far = 1e6
  const dist = new Float32Array(w * h)
  for (let j = 0; j < h; j++) {
    const z = z0 + ((j + 0.5) / h) * (z1 - z0)
    for (let i = 0; i < w; i++) {
      const x = x0 + (i + 0.5) * cell
      let solid = isLand(x, z)
      if (!solid) for (const [ox, oz, r] of obstacles) if ((x - ox) * (x - ox) + (z - oz) * (z - oz) < r * r) { solid = true; break }
      dist[j * w + i] = solid ? 0 : far
    }
  }
  // ระยะแบบ chamfer สองรอบ (หน่วยเป็นช่อง)
  const D = Math.SQRT2
  const at = (i: number, j: number) => (i < 0 || j < 0 || i >= w || j >= h ? far : dist[j * w + i])
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i
    dist[k] = Math.min(dist[k], at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + D, at(i + 1, j - 1) + D)
  }
  for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) {
    const k = j * w + i
    dist[k] = Math.min(dist[k], at(i + 1, j) + 1, at(i, j + 1) + 1, at(i + 1, j + 1) + D, at(i - 1, j + 1) + D)
  }
  const data = new Uint8Array(w * h)
  for (let k = 0; k < data.length; k++) data[k] = Math.round((Math.min(SHORE_RANGE, Math.max(0, dist[k] - 0.5) * cell) / SHORE_RANGE) * 255)
  const texture = new THREE.DataTexture(data, w, h, THREE.RedFormat)
  texture.magFilter = texture.minFilter = THREE.LinearFilter
  texture.needsUpdate = true
  let wet = 0
  for (let k = 0; k < data.length; k++) if (data[k] > 0) wet++
  return { texture, box, wet: wet / data.length }
}

const NOISE = /* glsl */ `
float wHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y); }
float wNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x), mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), f.x), f.y);
}`

export interface WaterMaterial {
  material: THREE.MeshLambertMaterial
  uTime: { value: number }
  /** วงกระเพื่อม + ฟองใต้น้ำตก: จุดตกกระทบ (x, z) รัศมี (0 = ปิด) */
  setRing(x: number, z: number, radius: number): void
  /** ใช้ระยะจากขอบวงกลมแทนแผนที่ตลิ่ง (บ่อกลม) */
  setRadial(x: number, z: number, radius: number): void
}

/** วัสดุผิวน้ำ: ไม่ใส่ mask และไม่ตั้ง radial = น้ำลึกทั้งผืน (ไม่มีฟองตลิ่ง) */
export function waterMaterial(style: WaterStyle = WATER_STYLE.canal, mask?: ShoreMask, uTime: { value: number } = { value: 0 }): WaterMaterial {
  const uniforms = {
    uTime,
    uShallow: { value: new THREE.Color(style.shallow) },
    uDeep: { value: new THREE.Color(style.deep) },
    uFoam: { value: new THREE.Color(style.foam) },
    uFlow: { value: new THREE.Vector2(style.flow[0], style.flow[1]) },
    uMilky: { value: style.milky },
    uMask: { value: mask?.texture ?? null },
    uMaskBox: { value: mask ? new THREE.Vector4(mask.box[0], mask.box[1], 1 / (mask.box[2] - mask.box[0]), 1 / (mask.box[3] - mask.box[1])) : new THREE.Vector4(0, 0, 1, 1) },
    uRadial: { value: new THREE.Vector3(0, 0, 0) },
    uRing: { value: new THREE.Vector3(0, 0, 0) },
  }
  const material = new THREE.MeshLambertMaterial({ color: 0xffffff })
  ;(material as unknown as { defines: Record<string, string> }).defines = mask ? { WATER_MASK: '' } : {}
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = 'varying vec3 vWaterPos;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWaterPos = (modelMatrix * vec4(position, 1.0)).xyz;')
    shader.fragmentShader =
      /* glsl */ `varying vec3 vWaterPos;
uniform float uTime; uniform vec3 uShallow; uniform vec3 uDeep; uniform vec3 uFoam; uniform vec2 uFlow; uniform float uMilky;
uniform sampler2D uMask; uniform vec4 uMaskBox; uniform vec3 uRadial; uniform vec3 uRing;
${NOISE}
` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        vec2 wp = vWaterPos.xz;
        float shore = ${SHORE_RANGE.toFixed(1)};
        #ifdef WATER_MASK
          shore = texture2D(uMask, clamp((wp - uMaskBox.xy) * uMaskBox.zw, 0.0, 1.0)).r * ${SHORE_RANGE.toFixed(1)};
        #endif
        if (uRadial.z > 0.0) shore = max(0.0, uRadial.z - length(wp - uRadial.xy));
        // คลื่นเล็กสองชั้นเลื่อนตามทิศน้ำไหล
        vec2 drift = uFlow * uTime;
        float n1 = wNoise(wp * 0.9 - drift * 0.9 + vec2(uTime * 0.07, 0.0));
        float n2 = wNoise(wp * 1.7 - drift * 1.4 + vec2(3.7, uTime * 0.11));
        float swell = n1 * 0.6 + n2 * 0.4;
        float depth = smoothstep(0.0, 3.2, shore + (swell - 0.5) * 0.8);
        vec3 col = mix(uShallow, uDeep, depth);
        // พื้นทรายและหินใต้น้ำตรงตื้น
        float pebble = smoothstep(0.6, 0.78, wNoise(wp * 2.3 + (swell - 0.5) * 0.3));
        vec3 bed = mix(vec3(0.88, 0.82, 0.62), vec3(0.48, 0.52, 0.52), pebble);
        col = mix(col, bed, (1.0 - smoothstep(0.0, 1.5, shore)) * 0.5 * (1.0 - uMilky));
        // เส้นแสงระยิบ (จุดที่คลื่นสองชั้นตัดกัน)
        float web = 1.0 - smoothstep(0.0, 0.07, abs(n1 - n2));
        col += vec3(0.20, 0.27, 0.25) * web * (0.35 + 0.65 * (1.0 - depth)) * (1.0 - 0.6 * uMilky);
        col *= 0.92 + 0.16 * swell;
        // เงาท้องฟ้าจาง ๆ ตามมุมมอง
        vec3 wView = normalize(cameraPosition - vWaterPos);
        col = mix(col, vec3(0.80, 0.92, 1.0), pow(1.0 - clamp(wView.y, 0.0, 1.0), 3.0) * 0.45);
        // ประกายแดด
        float glint = wNoise(wp * 6.0 - drift * 3.0 + uTime * 0.6) * wNoise(wp * 4.3 + vec2(-uTime * 0.5, uTime * 0.3));
        col += vec3(1.0, 0.98, 0.9) * smoothstep(0.56, 0.7, glint) * 0.55;
        // ฟองขาวนุ่มตามแนวตลิ่ง + ระลอกซัดเข้าฝั่ง
        float foam = 1.0 - smoothstep(0.08, 0.3 + 0.22 * n1, shore);
        float lap = 0.5 + 0.5 * sin(shore * 7.0 - uTime * 1.6 + n2 * 4.0);
        foam = max(foam, (1.0 - smoothstep(0.45, 1.1, shore)) * smoothstep(0.78, 0.96, lap) * 0.55);
        // วงกระเพื่อมและฟองใต้น้ำตก
        if (uRing.z > 0.0) {
          float rd = length(wp - uRing.xy);
          float fade = 1.0 - smoothstep(0.0, uRing.z, rd);
          col += vec3(0.45) * smoothstep(0.72, 1.0, sin(rd * 5.0 - uTime * 4.0 + n2 * 1.5)) * fade;
          foam = max(foam, (1.0 - smoothstep(uRing.z * 0.08, uRing.z * 0.3, rd)) * (0.55 + 0.45 * n2));
        }
        col = mix(col, uFoam, clamp(foam, 0.0, 1.0) * 0.9);
        col = mix(col, mix(uShallow, vec3(1.0), 0.5), uMilky * 0.45);
        diffuseColor.rgb = col;`,
      )
  }
  return {
    material,
    uTime,
    setRing: (x, z, radius) => void uniforms.uRing.value.set(x, z, radius),
    setRadial: (x, z, radius) => void uniforms.uRadial.value.set(x, z, radius),
  }
}

export interface ArtWater extends WaterMaterial {
  mesh: THREE.Mesh
  /** time เป็นวินาที; tide −1..1 ขยับระดับน้ำ (สัญญาเดียวกับ render/water.ts) */
  update(time: number, tide: number): void
  time(): number
  dispose(): void
}

/** ผืนน้ำสี่เหลี่ยมจัตุรัสทั้งโซน (แทน createWater ของ render/water.ts ในฉากฝั่งงานภาพ) */
export function createArtWater(root: THREE.Object3D, size: number, style: WaterStyle = WATER_STYLE.canal, mask?: ShoreMask): ArtWater {
  const w = waterMaterial(style, mask)
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), w.material)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = LIGHT.water.base
  mesh.receiveShadow = true
  mesh.name = 'water'
  root.add(mesh)
  return {
    ...w,
    mesh,
    update(time, tide) {
      w.uTime.value = time
      mesh.position.y = LIGHT.water.base + tide * LIGHT.water.amplitude + LIGHT.water.ripple * Math.sin(time * 2)
    },
    time: () => w.uTime.value,
    dispose() {
      mesh.geometry.dispose()
      w.material.dispose()
      mask?.texture.dispose()
    },
  }
}

/** ผิวน้ำวงกลม (บ่อน้ำอุ่น บ่อเล็ก) ระดับคงที่ y */
export function createPool(root: THREE.Object3D, x: number, y: number, z: number, radius: number, style: WaterStyle, uTime: { value: number }): { mesh: THREE.Mesh; dispose(): void } {
  const w = waterMaterial(style, undefined, uTime)
  w.setRadial(x, z, radius)
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 24), w.material)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set(x, y, z)
  mesh.receiveShadow = true
  mesh.name = 'pool'
  root.add(mesh)
  return { mesh, dispose: () => { mesh.geometry.dispose(); w.material.dispose() } }
}

// ---------- น้ำตก ----------

export interface FallSpec {
  /** กึ่งกลางขอบบนของสายน้ำ */
  x: number
  y: number
  z: number
  width: number
  height: number
  /** ปลายล่างยื่นออกมาทาง +Z ของตัวเองเท่านี้ */
  lean?: number
  rotY?: number
}

/** สายน้ำตกโปร่งแสงไหลลงต่อเนื่อง (UV เลื่อน) — ทุกสายรวมเป็น mesh เดียว */
export function createFalls(specs: readonly FallSpec[], uTime: { value: number }): THREE.Mesh {
  const pos: number[] = []
  const uv: number[] = []
  const size: number[] = []
  const index: number[] = []
  const v = new THREE.Vector3()
  const ROWS = 6
  for (const s of specs) {
    const base = pos.length / 3
    const cos = Math.cos(s.rotY ?? 0)
    const sin = Math.sin(s.rotY ?? 0)
    for (let r = 0; r <= ROWS; r++) {
      const t = r / ROWS
      for (const side of [0, 1]) {
        // โค้งออกเล็กน้อยแล้วทิ้งตัวลง
        v.set((side - 0.5) * s.width * (1 + t * 0.12), -t * s.height, (s.lean ?? 0.5) * (1 - (1 - t) * (1 - t)))
        pos.push(s.x + v.x * cos + v.z * sin, s.y + v.y, s.z - v.x * sin + v.z * cos)
        uv.push(side, t)
        size.push(s.width, s.height)
      }
    }
    for (let r = 0; r < ROWS; r++) {
      const a = base + r * 2
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 2))
  geometry.setIndex(index)
  const material = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uLight: { value: 1 } }]),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
    vertexShader: /* glsl */ `
      attribute vec2 aSize; varying vec2 vUv; varying vec2 vSize;
      #include <fog_pars_vertex>
      void main() {
        vUv = uv; vSize = aSize;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uLight; varying vec2 vUv; varying vec2 vSize;
      #include <fog_pars_fragment>
      ${NOISE}
      void main() {
        float along = vUv.y * vSize.y;
        float s1 = wNoise(vec2(vUv.x * vSize.x * 2.6, along * 0.55 - uTime * 2.4));
        float s2 = wNoise(vec2(vUv.x * vSize.x * 6.5 + 5.0, along * 1.2 - uTime * 3.6));
        float streak = s1 * 0.6 + s2 * 0.4;
        vec3 col = mix(vec3(0.50, 0.84, 0.94), vec3(1.0), smoothstep(0.42, 0.78, streak));
        float alpha = 0.58 + 0.34 * streak;
        // ฟองขาวที่ขอบบนและฐาน
        float lip = 1.0 - smoothstep(0.0, 0.07, vUv.y);
        float base = smoothstep(0.78, 1.0, vUv.y) * (0.6 + 0.4 * s2);
        col = mix(col, vec3(1.0), max(lip, base));
        alpha = max(alpha, max(lip, base) * 0.95);
        alpha *= smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        gl_FragColor = vec4(col * uLight, alpha);
        #include <fog_fragment>
      }`,
  })
  material.uniforms.uTime = uTime
  const mesh = new THREE.Mesh(geometry, material)
  mesh.name = 'falls'
  mesh.renderOrder = 2
  return mesh
}

// ---------- ไอน้ำและละอองน้ำ ----------

export interface MistSpec {
  x: number
  y: number
  z: number
  /** รัศมีจุดปล่อย (ม.) */
  radius: number
  count: number
  /** steam = ไอน้ำลอยขึ้นช้า ๆ · spray = ละอองกระเด็นที่ฐานน้ำตก */
  kind: 'steam' | 'spray'
  /** ความสูงที่ลอย/กระเด็น (ม.) */
  rise?: number
}

/** งบรวมของข้อ 4: ไอน้ำ + ละอองทั้งโซนไม่เกิน 300 อนุภาค */
export const MIST_BUDGET = 300

/** ไอน้ำและละอองทั้งโซนเป็น Points เดียว เคลื่อนไหวใน vertex shader ทั้งหมด */
export function createMist(specs: readonly MistSpec[], uTime: { value: number }): THREE.Points {
  const total = specs.reduce((n, s) => n + s.count, 0)
  if (total > MIST_BUDGET) throw new RangeError(`mist ${total} > ${MIST_BUDGET}`)
  const pos = new Float32Array(total * 3)
  const seed = new Float32Array(total * 4)
  const amp = new Float32Array(total * 2)
  let k = 0
  let n = 1
  const rnd = () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
  for (const s of specs)
    for (let i = 0; i < s.count; i++, k++) {
      pos.set([s.x, s.y, s.z], k * 3)
      seed.set([rnd(), rnd(), Math.sqrt(rnd()), s.kind === 'spray' ? 1 : 0], k * 4)
      amp.set([s.radius, s.rise ?? (s.kind === 'spray' ? 1.2 : 2.2)], k * 2)
    }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4))
  geometry.setAttribute('aAmp', new THREE.BufferAttribute(amp, 2))
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4)
  const material = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 300 } },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uScale; attribute vec4 aSeed; attribute vec2 aAmp; varying float vAlpha;
      void main() {
        float spray = aSeed.w;
        float life = fract(aSeed.x + uTime * mix(0.16, 0.85, spray) * (0.7 + 0.6 * aSeed.y));
        float ang = aSeed.y * 6.2831853;
        vec2 dir = vec2(cos(ang), sin(ang));
        vec3 p = position;
        // ไอน้ำ: ลอยขึ้นช้า ๆ แผ่ออกและส่ายตามลม
        vec3 steam = vec3(dir.x * aAmp.x * aSeed.z * (1.0 + life * 0.5) + sin(uTime * 0.7 + aSeed.x * 20.0) * 0.18 * life, life * aAmp.y, dir.y * aAmp.x * aSeed.z * (1.0 + life * 0.5));
        // ละออง: กระเด็นออกเป็นโค้งแล้วตกลง
        vec3 burst = vec3(dir.x * aAmp.x * (0.3 + life * 1.1) * aSeed.z, (life - life * life) * 4.0 * aAmp.y * (0.4 + 0.6 * aSeed.z), dir.y * aAmp.x * (0.3 + life * 1.1) * aSeed.z + life * 0.5);
        p += mix(steam, burst, spray);
        vAlpha = mix(sin(life * 3.14159) * 0.34, (1.0 - life) * 0.75, spray);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = mix(mix(0.7, 1.7, life), 0.26, spray) * uScale / -mv.z;
      }`,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = (1.0 - smoothstep(0.2, 1.0, d)) * vAlpha;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vec3(1.0), a);
      }`,
  })
  material.uniforms.uTime = uTime
  const points = new THREE.Points(geometry, material)
  points.name = 'mist'
  points.renderOrder = 3
  points.userData.particles = total
  return points
}

/** วัสดุของลอยน้ำ (ใบบัว ดอกบัว): สีตาม vertex + ขยับขึ้นลงเอียงตามคลื่น */
export function floatingMaterial(uTime: { value: number }): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uTime
    shader.vertexShader =
      'uniform float uTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        /* glsl */ `#include <begin_vertex>
        vec4 wFloat = modelMatrix * vec4(position, 1.0);
        float wPhase = uTime * 1.5 + floor(wFloat.x * 0.7) * 1.3 + floor(wFloat.z * 0.7) * 2.1;
        transformed.y += sin(wPhase) * 0.035 + sin(uTime * 2.3 + wFloat.x * 2.0) * 0.012;
        transformed.x += sin(wPhase * 0.6) * 0.03;`,
      )
  }
  return material
}
