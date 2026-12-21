// sprite sheet ที่ถ่ายไว้แล้ว (src/assets/sprites/<id>.webp + <id>.json) และตัวช่วยแสดงเป็นแผ่นภาพหันเข้ากล้อง
// ฝั่งระบบเรียกผ่าน assets.sprites — ถ่ายใหม่ด้วย: node src/art/tools/bake-sprites.mjs (ดู art/sprites/sets.ts)
//
// ทิศ (แถวของ sheet ตัวละคร): 0 = หันหน้าเข้ากล้อง · 2 = หันไปทางซ้ายของจอ · 4 = หันหลังให้กล้อง · 6 = หันไปทางขวาของจอ
import * as THREE from 'three'
import type { SheetClip, SheetMeta } from './bake'

export type { SheetClip, SheetMeta } from './bake'

const urls = import.meta.glob('../../assets/sprites/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const metas = import.meta.glob('../../assets/sprites/*.json', { eager: true, import: 'default' }) as Record<string, SheetMeta>
const idOf = (path: string) => path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.'))
const SHEETS: Record<string, { url: string; meta: SheetMeta }> = {}
for (const [path, meta] of Object.entries(metas)) {
  const url = urls[path.replace(/\.json$/, '.webp')]
  if (url) SHEETS[idOf(path)] = { url, meta }
}

/** id ของ sheet ที่มีไฟล์แล้ว */
export const sheetIds = (): string[] => Object.keys(SHEETS)
export const sheet = (id: string): { url: string; meta: SheetMeta } | undefined => SHEETS[id]

const textures = new Map<string, THREE.Texture>()
/** texture ของ sheet (โหลดครั้งเดียว ใช้ร่วมกัน) — ต้องมี DOM */
export function sheetTexture(id: string): THREE.Texture | undefined {
  const s = SHEETS[id]
  if (!s) return undefined
  let t = textures.get(id)
  if (!t) {
    t = new THREE.TextureLoader().load(s.url)
    t.colorSpace = THREE.SRGBColorSpace
    // sprite พิกเซล: ห้ามเกลี่ยสี
    t.magFilter = THREE.NearestFilter
    t.minFilter = THREE.NearestFilter
    t.generateMipmaps = false
    textures.set(id, t)
  }
  return t
}

/** คอลัมน์ของเฟรมที่เวลา t (วินาทีนับจากเริ่มท่า; ท่าที่ fps = 0 ใช้ t เป็นเลขเฟรม เช่น ระยะโตของพืช) */
export function frameColumn(clip: SheetClip, t: number): number {
  if (clip.fps <= 0 || clip.frames <= 1) return clip.col + Math.min(clip.frames - 1, Math.max(0, Math.floor(t)))
  const f = Math.floor(t * clip.fps)
  return clip.col + (clip.loop ? ((f % clip.frames) + clip.frames) % clip.frames : Math.min(clip.frames - 1, Math.max(0, f)))
}

/** กรอบ uv [u0, v0, กว้าง, สูง] ของช่อง (คอลัมน์, แถว) */
export function cellRect(meta: SheetMeta, col: number, row: number): [number, number, number, number] {
  return [col / meta.cols, 1 - (row + 1) / meta.rows, 1 / meta.cols, 1 / meta.rows]
}

/**
 * เลือกแถวทิศจากทิศที่ตัวละครหัน (faceX, faceZ บนพื้นโลก) และตำแหน่งกล้องเทียบกับตัวละคร (camX, camZ = กล้อง − ตัวละคร)
 */
export function directionRow(faceX: number, faceZ: number, camX: number, camZ: number, directions = 8): number {
  const len = Math.hypot(camX, camZ) || 1
  const cx = camX / len
  const cz = camZ / len
  // ขวาของจอ = เวกเตอร์ "เข้าหากล้อง" หมุน 90° รอบแกน y
  const rx = cz
  const rz = -cx
  const angle = Math.atan2(-(faceX * rx + faceZ * rz), faceX * cx + faceZ * cz)
  return ((Math.round((angle / (Math.PI * 2)) * directions) % directions) + directions) % directions
}

/** ระยะ (ม.) ที่ดันความลึกของแผ่นภาพเข้าหากล้อง */
const DEPTH_BIAS = 0.45

export interface Billboard {
  object: THREE.Sprite
  meta: SheetMeta
  /** ตั้งท่า ทิศ (แถว) และเวลาของท่า */
  set(clip: string, row: number, t: number): void
  dispose(): void
}

/** เงาวงรีขอบแข็งใต้ sprite (LOOK_GATE ข้อ 0: ไม่มีเงาไล่แสง) กว้าง × ลึก เมตร */
export function spriteShadow(width: number, depth: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3a2614, transparent: true, opacity: 0.32, depthWrite: false }))
  mesh.scale.set(width, 1, depth)
  return mesh
}

/** แผ่นภาพตัวเดียวหันเข้ากล้อง (ตัวละคร สัตว์) — จุดกำเนิดอยู่ที่เท้า · scale = LOOK_CAMERA.indoor.actorScale เมื่ออยู่ในบ้าน */
export function createBillboard(id: string, scale = 1): Billboard | undefined {
  const s = SHEETS[id]
  const shared = sheetTexture(id)
  if (!s || !shared) return undefined
  const map = shared.clone()
  map.repeat.set(1 / s.meta.cols, 1 / s.meta.rows)
  const material = new THREE.SpriteMaterial({ map, alphaTest: 0.5, transparent: false })
  material.onBeforeCompile = (shader) => {
    // alpha 0.5 = ป้ายบอก pixel pass ว่าเป็น sprite (ไม่ผสมสี เพราะวัสดุไม่โปร่งใส)
    shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', '#include <fog_fragment>\n gl_FragColor.a = 0.5;')
    shader.vertexShader = shader.vertexShader.replace(
      'gl_Position = projectionMatrix * mvPosition;',
      `gl_Position = projectionMatrix * mvPosition;
       vec4 lifted = projectionMatrix * (mvPosition + vec4(0.0, 0.0, ${DEPTH_BIAS.toFixed(2)}, 0.0));
       gl_Position.z = lifted.z / lifted.w * gl_Position.w;`,
    )
  }
  const object = new THREE.Sprite(material)
  object.center.set(0.5, s.meta.feet)
  object.scale.set(s.meta.span * scale, s.meta.span * scale, 1)
  object.name = `sprite:${id}`
  const board: Billboard = {
    object,
    meta: s.meta,
    set(clip, row, t) {
      const c = s.meta.clips[clip] ?? s.meta.clips.idle ?? Object.values(s.meta.clips)[0]
      const [u, v] = cellRect(s.meta, frameColumn(c, t), c.row ?? row % s.meta.rows)
      map.offset.set(u, v)
    },
    dispose() {
      material.dispose()
      map.dispose()
    },
  }
  board.set('idle', 0, 0)
  return board
}

/** แสงของแผ่นภาพแบบ instanced (ไม่รับแสงฉาก: ฝั่งระบบตั้งสีตามเวลา เช่น กลางคืนให้หม่นลง) */
export const spriteLight = { value: new THREE.Color(0xffffff) }

/** เรขาคณิตแผ่นภาพสำหรับ InstancedMesh: กว้าง 1 สูง 1 จุดกำเนิดที่เท้า */
export function billboardGeometry(feet: number): THREE.PlaneGeometry {
  return new THREE.PlaneGeometry(1, 1).translate(0, 0.5 - feet, 0)
}

/**
 * วัสดุแผ่นภาพแบบ instanced (พืชและเศษซากทั้งไร่ = 1 draw call): หันเข้ากล้องใน vertex shader
 * ต่อ instance: instanceMatrix (ตำแหน่ง + ขนาด) และ attribute aRect (กรอบ uv จาก cellRect)
 */
export function billboardMaterial(map: THREE.Texture, span: number): THREE.ShaderMaterial {
  const material = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uSpan: { value: span } }]),
    fog: true,
    vertexShader: /* glsl */ `
      attribute vec4 aRect; uniform float uSpan; varying vec2 vUv;
      #include <fog_pars_vertex>
      void main() {
        vUv = aRect.xy + uv * aRect.zw;
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        mvPosition.xy += position.xy * uSpan * length(instanceMatrix[0].xyz);
        gl_Position = projectionMatrix * mvPosition;
        // ส่วนล่างของรูปอยู่ใต้ระดับเท้า: ดันเฉพาะความลึกเข้าหากล้อง ไม่ให้พื้นตัดรูป
        vec4 lifted = projectionMatrix * (mvPosition + vec4(0.0, 0.0, ${DEPTH_BIAS.toFixed(2)}, 0.0));
        gl_Position.z = lifted.z / lifted.w * gl_Position.w;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform vec3 uLight; varying vec2 vUv;
      #include <fog_pars_fragment>
      void main() {
        vec4 c = texture2D(uMap, vUv);
        if (c.a < 0.5) discard;
        gl_FragColor = vec4(c.rgb * uLight, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
        gl_FragColor.a = 0.5; // ป้ายบอก pixel pass ว่าเป็น sprite
      }`,
  })
  material.uniforms.uMap = { value: map }
  material.uniforms.uLight = spriteLight
  return material
}
