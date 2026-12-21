// ภาพพิกเซล 2D (กล่องอัปเดตสุดท้ายของ ART_DIRECTION_V2): วาดฉากลงภาพเล็ก → เส้นขอบเข้ม 1 พิกเซล →
// dithering เบา ๆ → ปัดสีเข้าพาเลตจาก 2d/ → ขยายด้วย nearest neighbor (CSS image-rendering)
import * as THREE from 'three'
import { LOOK_V3 } from '../data/look'
import { PIXEL_PALETTE } from '../data/pixelPalette'

const P = LOOK_V3.pixel

/** ขนาดภาพเล็กและจำนวนพิกเซลจอต่อ 1 เม็ด (จำนวนเต็มเสมอ เม็ดจึงเท่ากันทั้งจอ) */
export function pixelGrid(cssW: number, cssH: number, dpr: number, target: number): { w: number; h: number; block: number } {
  const [w, h] = [cssW * dpr, cssH * dpr]
  const block = Math.max(P.minBlock, Math.round(Math.min(w, h) / target))
  return { w: Math.max(1, Math.ceil(w / block)), h: Math.max(1, Math.ceil(h / block)), block }
}

const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
/** sRGB 0–1 → Oklab (ระยะห่างใกล้เคียงที่ตาเห็น) */
function oklab(r: number, g: number, b: number): [number, number, number] {
  const [R, G, B] = [linear(r), linear(g), linear(b)]
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B)
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B)
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
/** ตารางสี size³ (RGBA) → สีในพาเลตที่ใกล้ที่สุด ทำครั้งเดียวตอนเปิด */
export function paletteLut(palette: readonly number[], size: number, saturation = 1): Uint8Array<ArrayBuffer> {
  const colors = palette.map((c) => [c >> 16, (c >> 8) & 255, c & 255])
  const labs = colors.map(([r, g, b]) => oklab(r / 255, g / 255, b / 255))
  // เลือกสีจากพาเลตเดิม แล้วแสดงด้วยรุ่นที่หม่นลง
  const shown = colors.map(([r, g, b]) => {
    const grey = r * 0.299 + g * 0.587 + b * 0.114
    return [r, g, b].map((v) => Math.round(grey + (v - grey) * saturation))
  })
  const out = new Uint8Array(size ** 3 * 4)
  let i = 0
  for (let b = 0; b < size; b++)
    for (let g = 0; g < size; g++)
      for (let r = 0; r < size; r++, i += 4) {
        const p = oklab(r / (size - 1), g / (size - 1), b / (size - 1))
        let at = 0
        let best = Infinity
        for (let k = 0; k < labs.length; k++) {
          const q = labs[k]
          const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2
          if (d < best) {
            best = d
            at = k
          }
        }
        out.set(shown[at], i)
        out[i + 3] = 255
      }
  return out
}

export interface PixelView {
  resize(w: number, h: number): void
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void
}

export function createPixelView(renderer: THREE.WebGLRenderer): PixelView {
  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthTexture: new THREE.DepthTexture(1, 1),
  })
  const N = 32
  const lut = new THREE.Data3DTexture(paletteLut(PIXEL_PALETTE, N, P.saturation), N, N, N)
  lut.needsUpdate = true
  const material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      tColor: { value: target.texture },
      tDepth: { value: target.depthTexture },
      tLut: { value: lut },
      uNear: { value: 1 },
      uFar: { value: 2 },
      uStep: { value: P.edge },
      uInk: { value: P.ink },
      uDither: { value: P.dither },
    },
    vertexShader: /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      precision highp sampler3D;
      uniform sampler2D tColor, tDepth;
      uniform sampler3D tLut;
      uniform float uNear, uFar, uStep, uInk, uDither;
      out vec4 result;
      const float BAYER[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
      // ความลึกเป็นเมตรจากกล้อง
      float metres(float z) { return uNear * uFar / (uFar - z * (uFar - uNear)); }
      void main() {
        ivec2 p = ivec2(gl_FragCoord.xy), top = textureSize(tDepth, 0) - 1;
        vec3 c = clamp(texelFetch(tColor, p, 0).rgb, 0.0, 1.0);
        c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
        float d = texelFetch(tDepth, p, 0).r, far = d;
        far = max(far, texelFetch(tDepth, clamp(p + ivec2(1, 0), ivec2(0), top), 0).r);
        far = max(far, texelFetch(tDepth, clamp(p - ivec2(1, 0), ivec2(0), top), 0).r);
        far = max(far, texelFetch(tDepth, clamp(p + ivec2(0, 1), ivec2(0), top), 0).r);
        far = max(far, texelFetch(tDepth, clamp(p - ivec2(0, 1), ivec2(0), top), 0).r);
        if (metres(far) - metres(d) > uStep) c *= uInk;
        if (d < 1.0) c += (BAYER[(p.y & 3) * 4 + (p.x & 3)] / 15.0 - 0.5) * uDither;
        result = texelFetch(tLut, ivec3(clamp(c, 0.0, 1.0) * ${(N - 1).toFixed(1)} + 0.5), 0);
      }`,
  })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  return {
    resize: (w, h) => target.setSize(w, h),
    render(scene, camera) {
      material.uniforms.uNear.value = camera.near
      material.uniforms.uFar.value = camera.far
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      renderer.render(quad, flat)
    },
  }
}
