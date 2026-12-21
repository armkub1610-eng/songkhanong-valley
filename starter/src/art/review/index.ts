// ฉากตรวจชิ้นงาน — เปิดด้วย ?review=assets (START_PROMPT ข้อ E)
// วางชิ้นงานเรียงแถวข้างตัวละครผู้เล่น ใช้ renderer แสง หมอก ท้องฟ้า และมุมกล้องชุดเดียวกับเกม
// แล้วถ่ายภาพด้วย Playwright ที่จอ 844×390 เก็บใน docs/shots/review/
//
// พารามิเตอร์ URL:
//   cat=flowers            หมวดตาม docs/ASSETS.md (ค่าตั้งต้น flowers)
//   ids=chili,eggplant     เลือกเฉพาะบาง id (ไม่ใส่ = ทั้งหมวด แบ่งหน้า)
//   opt=stage:ripe,level:2 ตัวเลือกที่ส่งให้ทุกชิ้น
//   per=6&page=0           จำนวนชิ้นต่อหน้า และเลขหน้า
//   time=9.5               ชั่วโมงในเกม (แสง)
//   clip=walk&t=0.25       ท่าทาง และเวลาคงที่ของท่า (วินาที) สำหรับถ่ายหลายเฟรม
//   yaw=0.6&zoom=6         หมุนชิ้นงานทุกชิ้นบนแท่น (เรเดียน; 3.14 = หันหลัง) และระยะกล้อง (ไม่ใส่ = พอดีแถว)
//   player=0               ไม่วางตัวละครผู้เล่น (ใช้เมื่อชิ้นที่ตรวจคือตัวละครเอง)
//   hold=tools/hoe         ให้ตัวละครทุกตัวในแถวถือชิ้นนี้ในมือ (ใช้คู่กับ clip=hoe ฯลฯ)
//   carry=flowers/bouquet  ให้ตัวละครทุกตัวชูชิ้นนี้เหนือหัว (ใช้คู่กับ clip=carry)
import * as THREE from 'three'
import * as assets from '../../assets/registry'
import { VISUAL } from '../../data/visual'
import { createEngine } from '../../engine/renderer'
import { createSky } from '../../render/sky'
import { contactShadow } from '../contactShadow'
import { grassTexture } from '../grass'
import { triangleCount } from '../kit'

const GAP = 0.8
const GROUND_SIZE = 60

export interface ReviewItem {
  category: string
  id: string
  name: string
  source: 'art' | 'legacy' | 'models' | 'placeholder'
  size: { width: number; depth: number; height: number }
  triangles: number
}

declare global {
  interface Window {
    __review?: { ready: boolean; items: ReviewItem[]; pages: number; setTime(t: number | null): void }
  }
}

function parseOptions(text: string | null): Record<string, string | number> {
  const out: Record<string, string | number> = {}
  for (const pair of (text ?? '').split(',').filter(Boolean)) {
    const [key, value] = pair.split(':')
    out[key] = Number.isFinite(Number(value)) ? Number(value) : value
  }
  return out
}

const smoothstep = (x: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function startReview(): void {
  assets.showPlaceholderLabels(true) // ฉากตรวจต้องเห็นว่าชิ้นไหนยังเป็นกล่องชั่วคราว (ฉากเล่นจริงไม่แสดงป้าย)
  const q = new URLSearchParams(location.search)
  if (q.get('review') === 'farm') {
    void import('./farm').then((m) => m.startFarmReview())
    return
  }
  if (q.get('review') === 'zone') {
    void import('./zone').then((m) => m.startZoneReview())
    return
  }
  if (q.get('review') === 'audio') {
    void import('./audio').then((m) => m.startAudioReview())
    return
  }
  if (q.get('review') === 'sprites') {
    void import('./sprites').then((m) => m.startSpriteReview())
    return
  }
  if (q.get('review') === 'look') {
    void import('./look').then((m) => m.startLookReview())
    return
  }
  if (q.get('review') === 'icons') {
    void import('./icons').then((m) => m.startIconReview())
    return
  }
  const category = q.get('cat') ?? 'flowers'
  const options = parseOptions(q.get('opt'))
  const per = Math.max(1, Number(q.get('per') ?? 6))
  const page = Math.max(0, Number(q.get('page') ?? 0))
  const hour = Number(q.get('time') ?? 9.5)
  const clip = q.get('clip') ?? 'idle'
  const upper = q.get('upper')
  let fixedTime: number | null = q.has('t') ? Number(q.get('t')) : null
  const yaw = Number(q.get('yaw') ?? 0)
  const withPlayer = q.get('player') !== '0'

  const all = q.get('ids')?.split(',').filter(Boolean) ?? assets.list(category)
  const ids = q.has('ids') ? all : all.slice(page * per, page * per + per)

  const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
  const engine = createEngine(canvas)
  const { scene, camera, renderer } = engine
  const sky = createSky(scene)

  const grass = grassTexture()
  grass.repeat.set(GROUND_SIZE / 4, GROUND_SIZE / 4)
  const ground = new THREE.Mesh(new THREE.BoxGeometry(GROUND_SIZE, 1, GROUND_SIZE), new THREE.MeshLambertMaterial({ map: grass }))
  ground.position.y = -0.5
  ground.receiveShadow = true
  scene.add(ground)

  // ---- วางแถว: ผู้เล่นซ้ายสุด แล้วชิ้นงานเรียงไปทางขวา ----
  const row: { obj: THREE.Object3D; label: string; item?: ReviewItem }[] = []
  if (withPlayer) row.push({ obj: assets.make('characters', 'playera'), label: 'ผู้เล่น' })
  for (const id of ids) {
    const obj = assets.make(category, id, options)
    // face=<สีหน้า> ใช้กับทุกตัว; face=all เรียงสีหน้า 6 แบบตามลำดับชิ้นในแถว
    // emote=<ฟอง>|all ใส่ฟองอารมณ์เหนือหัว (ค้างที่วินาที 0.6); burst=1 เพิ่มหัวใจลอย
    const emoteParam = q.get('emote')
    if (emoteParam && category === 'characters') {
      const kind = emoteParam === 'all' ? assets.EMOTES[row.length % assets.EMOTES.length] : (emoteParam as assets.Emote)
      assets.updateEmote(assets.emote(obj, kind, q.get('burst') === '1'), Number(q.get('et') ?? 0.6))
    }
    const faceParam = q.get('face')
    if (faceParam) assets.setExpression(obj, faceParam === 'all' ? assets.EXPRESSIONS[row.length % assets.EXPRESSIONS.length] : (faceParam as assets.Expression))
    const source = assets.isPlaceholder(obj) ? 'placeholder' : assets.isArt(obj) ? 'art' : assets.isLegacy(obj) ? 'legacy' : 'models'
    const name = assets.nameOf(category, id) ?? id
    const item: ReviewItem = { category, id, name, source, size: { ...assets.sizeOf(obj) }, triangles: triangleCount(obj) }
    row.push({ obj, label: `${name} · ${id}`, item })
  }
  // ของในมือ/ของชูเหนือหัวของตัวละครในแถว
  for (const [param, attach] of [['hold', assets.hold], ['carry', assets.carry]] as const) {
    // หลายชิ้นคั่นด้วยจุลภาค: แจกวนให้ตัวละครทีละตัว (เช่น carry=tools/hoe,tools/can) ตัวเลือก opt ใช้กับของในมือด้วยถ้าเป็นเครื่องมือ
    const specs = (q.get(param) ?? '').split(',').map((s) => s.split('/')).filter((s) => s.length === 2)
    if (!specs.length) continue
    const people = row.filter((entry) => entry.obj.userData.kind === 'character')
    people.forEach((entry, i) => {
      const [cat, id] = specs[i % specs.length]
      attach(entry.obj, assets.make(cat, id, cat === 'tools' || cat === 'gear' ? options : {}))
      if (param === 'carry') entry.label = ` ↑ `
    })
  }
  let cursor = 0
  for (const [i, entry] of row.entries()) {
    const width = Math.max(0.5, assets.sizeOf(entry.obj).width)
    cursor += i === 0 ? 0 : width / 2
    entry.obj.position.set(cursor, 0, 0)
    entry.obj.rotation.y = -yaw
    cursor += width / 2 + GAP
    scene.add(entry.obj)
    const shadow = contactShadow(width * 1.3, Math.max(0.5, assets.sizeOf(entry.obj).depth) * 1.3)
    shadow.position.set(entry.obj.position.x, 0.02, 0)
    scene.add(shadow)
  }
  const left = row[0].obj.position.x - Math.max(0.5, assets.sizeOf(row[0].obj).width) / 2
  const right = cursor - GAP
  const rowWidth = right - left
  const centerX = (left + right) / 2
  // ความสูงรวมของที่ชูเหนือหัว (วัดจากกล่องล้อมจริงหลังติดของแล้ว)
  const tallest = Math.max(...row.map((e) => Math.max(assets.sizeOf(e.obj).height, new THREE.Box3().setFromObject(e.obj).max.y)))

  // ---- กล้องแบบเกม: มุมเงย atan(0.315) เป้าสูงตามระยะซูม ----
  const C = VISUAL.camera
  const aspect = () => engine.width / engine.height
  const fitZoom = () => {
    const halfH = Math.tan(THREE.MathUtils.degToRad(C.fov / 2))
    const forWidth = (rowWidth + 1.2) / (2 * halfH * aspect())
    const forHeight = (tallest + 1.4) / (2 * halfH)
    return Math.max(C.zoomMin, Math.max(forWidth, forHeight))
  }
  const focus = new THREE.Vector3()
  const dir = new THREE.Vector3()
  const placeCamera = () => {
    const zoom = q.has('zoom') ? Number(q.get('zoom')) : fitZoom()
    const pitch = Math.atan(C.pitchSlope)
    focus.set(centerX, Math.min(1.06 + 0.91 * smoothstep(zoom, C.zoomMin, C.zoom), tallest * 0.62 + 0.3), 0)
    dir.set(0, Math.sin(pitch), Math.cos(pitch))
    camera.position.copy(focus).addScaledVector(dir, zoom)
    camera.lookAt(focus)
    camera.updateMatrixWorld()
  }

  // ---- ป้ายชื่อใต้ชิ้นงาน ----
  const layer = document.querySelector<HTMLElement>('#labels')!
  const tags = row.map((entry) => {
    const el = document.createElement('div')
    el.className = 'world-label'
    el.style.fontSize = '11px'
    el.dataset.review = entry.item?.id ?? 'player'
    el.textContent = entry.item?.source === 'placeholder' ? `${entry.label} (ยังไม่มี)` : entry.label
    layer.append(el)
    return el
  })
  const banner = document.createElement('div')
  banner.className = 'world-label'
  banner.dataset.review = 'banner'
  banner.style.transform = 'translate(8px, 8px)'
  const pages = Math.max(1, Math.ceil(all.length / per))
  const optionText = Object.entries(options).map(([k, v]) => `${k}=${v}`).join(' ')
  banner.textContent = `ฉากตรวจ · ${category}${q.has('ids') ? '' : ` · หน้า ${page + 1}/${pages}`}${optionText ? ` · ${optionText}` : ''}${clip !== 'idle' ? ` · ${clip}` : ''}`
  layer.append(banner)
  const v = new THREE.Vector3()
  const placeTags = () => {
    row.forEach((entry, i) => {
      v.set(entry.obj.position.x, -0.05, 0).project(camera)
      const x = (v.x * 0.5 + 0.5) * engine.width
      const y = (-v.y * 0.5 + 0.5) * engine.height
      tags[i].style.transform = `translate(-50%, 0) translate(${x.toFixed(1)}px, ${(y + 4).toFixed(1)}px)`
    })
  }

  document.querySelector<HTMLElement>('#hud')?.setAttribute('hidden', '')
  const boot = document.querySelector<HTMLElement>('#boot')
  if (boot) boot.hidden = true

  const start = performance.now()
  // ชิ้นที่จุดกำเนิดไม่ได้อยู่ที่ฐาน (เช่น เครื่องมือ จุดกำเนิดอยู่ที่จุดจับ) ให้ยกขึ้นมาตั้งบนพื้น
  const lift = row.map((entry) => Math.max(0, -new THREE.Box3().setFromObject(entry.obj).min.y))
  const frame = () => {
    const t = fixedTime ?? (performance.now() - start) / 1000
    for (const [i, entry] of row.entries()) {
      entry.obj.position.y = lift[i]
      assets.animate(entry.obj, clip, t)
      // upper=show|carry: ทับท่อนบนหลังท่าเดิน (ตรวจว่าชูโชว์ระหว่างเดินได้)
      if (upper === 'show' || upper === 'carry') assets.poseUpperBody(entry.obj, upper, t)
    }
    placeCamera()
    sky.update(hour, camera.position)
    sky.sun.position.set(centerX - 12, 14, 9)
    sky.sun.target.position.set(centerX, 0, 0)
    sky.sun.target.updateMatrixWorld()
    renderer.render(scene, camera)
    placeTags()
    requestAnimationFrame(frame)
  }
  frame()

  window.__review = {
    ready: true,
    items: row.flatMap((e) => (e.item ? [e.item] : [])),
    pages,
    setTime(t) {
      fixedTime = t
    },
  }
  document.documentElement.dataset.ready = '1'
}
