// หน้าตรวจฉากโซน — เปิดด้วย ?review=zone&id=D
//   view=concept  มุมสูงแบบเดียวกับภาพแบบ art2d/inbox/E-zone-*.png (ค่าตั้งต้น)
//   view=player   กล้องเกม (หลังผู้เล่น มุมเงยและระยะซูมปกติ) ที่ตำแหน่ง x,z หันตาม yaw (องศา)
//   view=top      มองตรงจากด้านบน (ตรวจผังและ collider)
//   cam=x,y,z&look=x,y,z  กำหนดกล้องเอง · time=10 ชั่วโมงในเกม · colliders=1 วาดกล่องชนและเขตน้ำ · people=0 ไม่วางผู้เล่น
import * as THREE from 'three'
import * as assets from '../../assets/registry'
import { VISUAL } from '../../data/visual'
import { createEngine } from '../../engine/renderer'
import { createSky } from '../../render/sky'
import { FX, applySkyLook, createFx, createVeil, skyLook, type Fx, type FxKind, type SkyPhase, type SkySeason, type SkyWeather } from '../fx'
import { ZONE_SCENES, type ZoneScene } from '../zones'

declare global {
  interface Window {
    __zone?: { ready: boolean; stats: { calls: number; triangles: number; scenery: number; buildings: number } }
  }
}

const numbers = (text: string | null): number[] | null => (text ? text.split(',').map(Number) : null)

/** ห้องภายใน (หมวด rooms) ห่อเป็นฉากโซนชั่วคราวเพื่อใช้หน้าตรวจเดียวกัน: ?review=zone&room=grocery */
function roomScene(roomId: string): ZoneScene {
  let solids: { at: [number, number]; half: [number, number]; rot: number }[] = []
  return {
    id: `in:${roomId}`,
    name: `ห้อง ${assets.nameOf('rooms', roomId) ?? roomId}`,
    size: [10, 8],
    spawn: [0, 2.2],
    lots: [],
    doors: {},
    water: [],
    get colliders() {
      return solids.map((s) => ({ at: [s.at[0], 0.6, s.at[1]] as [number, number, number], half: [s.half[0], 0.6, s.half[1]] as [number, number, number], rot: s.rot }))
    },
    ground: { at: [0, -0.5, 0], half: [5, 0.5, 4] },
    exits: [],
    markers: [],
    hangouts: {},
    plaza: [0, 0],
    build(root) {
      const room = assets.make('rooms', roomId)
      solids = room.userData.solids
      root.add(room)
      let triangles = 0
      room.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.isMesh) triangles += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3
      })
      return { update() {}, waterTime: () => 0, waterLevel: () => 0, dispose: () => assets.dispose(room), triangles: () => triangles }
    },
    conceptCamera: { at: [0, 8.5, 9.5], look: [0, 0.6, -1] },
  }
}

export function startZoneReview(): void {
  const q = new URLSearchParams(location.search)
  const id = (q.get('id') ?? 'D').toUpperCase()
  const roomId = q.get('room')
  const def = roomId ? roomScene(roomId) : ZONE_SCENES[id]
  if (!def) throw new RangeError(`ไม่พบฉากโซน ${id}`)
  const view = q.get('view') ?? 'concept'
  const hour = Number(q.get('time') ?? 10)

  const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
  const engine = createEngine(canvas)
  const { scene, camera, renderer } = engine
  const sky = createSky(scene)
  const root = new THREE.Group()
  scene.add(root)
  const scenery = def.build(root)

  let buildingTriangles = 0
  for (const lot of def.lots) {
    const obj = assets.make('buildings', lot.asset)
    obj.position.set(lot.at[0], 0, lot.at[1])
    obj.rotation.y = (lot.rot * Math.PI) / 180
    scene.add(obj)
    obj.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.isMesh) buildingTriangles += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3
    })
  }

  const px = Number(q.get('x') ?? def.spawn[0])
  const pz = Number(q.get('z') ?? def.spawn[1])
  const yaw = (Number(q.get('yaw') ?? 0) * Math.PI) / 180
  if (q.get('people') !== '0') {
    const player = assets.make('characters', 'playera')
    player.position.set(px, 0, pz)
    player.rotation.y = Math.PI + yaw
    scene.add(player)
  }

  if (q.get('colliders') === '1') {
    const mat = new THREE.MeshBasicMaterial({ color: 0xff2bd6, wireframe: true })
    const waterMat = new THREE.MeshBasicMaterial({ color: 0x1a4bff, wireframe: true })
    for (const c of def.colliders) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(c.half[0] * 2, c.half[1] * 2, c.half[2] * 2), mat)
      m.position.set(...c.at)
      m.rotation.y = ((c.rot ?? 0) * Math.PI) / 180
      scene.add(m)
    }
    for (const w of def.water) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w.size[0], 0.6, w.size[1]), waterMat)
      m.position.set(w.at[0], 0.3, w.at[1])
      scene.add(m)
    }
    const bounds = new THREE.Mesh(new THREE.BoxGeometry(def.size[0], 0.2, def.size[1]), new THREE.MeshBasicMaterial({ color: 0xffe600, wireframe: true }))
    bounds.position.y = 0.1
    scene.add(bounds)
  }

  const cam = numbers(q.get('cam'))
  const look = numbers(q.get('look'))
  const fog = scene.fog as THREE.Fog | null
  const focus = new THREE.Vector3(px, 0, pz)
  const place = () => {
    if (cam && look) {
      camera.position.set(cam[0], cam[1], cam[2])
      camera.lookAt(look[0], look[1], look[2])
      focus.set(look[0], 0, look[2])
    } else if (view === 'player') {
      const pitch = Math.atan(VISUAL.camera.pitchSlope)
      const zoom = Number(q.get('zoom') ?? VISUAL.camera.zoom)
      const target = new THREE.Vector3(px, 1.97, pz)
      camera.position.copy(target).add(new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(zoom))
      camera.lookAt(target)
    } else if (view === 'top') {
      const half = Math.tan(THREE.MathUtils.degToRad(VISUAL.camera.fov / 2))
      const distance = Math.max((def.size[1] + 8) / (2 * half), (def.size[0] + 8) / (2 * half * (engine.width / engine.height)))
      camera.position.set(0, distance, 0.01)
      camera.lookAt(0, 0, 0)
      focus.set(0, 0, 0)
    } else {
      camera.position.set(...def.conceptCamera.at)
      camera.lookAt(...def.conceptCamera.look)
      focus.set(def.conceptCamera.look[0], 0, def.conceptCamera.look[2] + 8)
    }
    camera.updateMatrixWorld()
  }
  if (view !== 'player' || cam) {
    if (fog) {
      fog.near = 60
      fog.far = 420
    }
    camera.far = 500
    camera.updateProjectionMatrix()
    // มุมสูงเห็นทั้งโซน: ขยายกรอบเงาให้คลุม
    const s = sky.sun.shadow
    Object.assign(s.camera, { left: -44, right: 44, top: 44, bottom: -44, far: 140 })
    s.mapSize.set(2048, 2048)
    s.camera.updateProjectionMatrix()
  }

  document.querySelector<HTMLElement>('#hud')?.setAttribute('hidden', '')
  const boot = document.querySelector<HTMLElement>('#boot')
  if (boot) boot.hidden = true
  const banner = document.createElement('div')
  banner.className = 'world-label'
  banner.style.transform = 'translate(8px, 8px)'
  if (q.get('banner') !== '0') document.querySelector<HTMLElement>('#labels')!.append(banner)

  // เอฟเฟกต์อากาศ/ท้องฟ้า: ?weather=rain&season=autumn&phase=dusk และ ?fx=hearts,smoke (วางข้างผู้เล่น) · ?ft= เวลาคงที่ของเอฟเฟกต์
  const weather = q.get('weather') as SkyWeather | null
  const skyState = weather ? skyLook((q.get('season') ?? 'summer') as SkySeason, (q.get('phase') ?? 'noon') as SkyPhase, weather) : null
  const wanted = [...(skyState?.fx ?? []), ...((q.get('fx') ?? '').split(',').filter((k) => (FX as readonly string[]).includes(k)) as FxKind[])]
  const effects: Fx[] = wanted.map((k) => createFx(k))
  for (const e of effects) scene.add(e.object)
  const veil = createVeil()
  if (skyState) scene.add(veil.object)
  const fxTime = q.has('ft') ? Number(q.get('ft')) : null
  const fxAt = new THREE.Vector3()
  const sunBase = sky.sun.intensity
  const AREA = ['rain', 'storm', 'fog', 'leaves', 'fireflies']

  let frames = 0
  const wide = view !== 'player' || !!cam
  const frame = (ms: number) => {
    place()
    scenery.update(ms / 1000, 0)
    sky.update(hour, camera.position)
    const k = wide ? 3 : 1
    sky.sun.position.set(focus.x + VISUAL.sun.position[0] * k, VISUAL.sun.position[1] * k, focus.z + VISUAL.sun.position[2] * k)
    sky.sun.target.position.copy(focus)
    sky.sun.target.updateMatrixWorld()
    if (skyState) {
      applySkyLook(scene, sky.sun, skyState, sunBase)
      veil.apply(skyState, camera.position)
    }
    for (const e of effects) e.update(fxTime ?? ms / 1000, AREA.includes(e.kind) ? focus : fxAt.set(px + 1.2, e.kind === 'fireworks' ? 0 : 1, pz))
    renderer.render(scene, camera)
    if (++frames === 3) {
      const stats = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, scenery: scenery.triangles(), buildings: buildingTriangles }
      banner.textContent = `โซน ${id} ${def.name} · ${view} · ${stats.calls} draw / ${stats.triangles.toLocaleString()} สามเหลี่ยมที่วาด (งบ 150 / 150,000) · ฉาก ${stats.scenery.toLocaleString()} + อาคาร ${stats.buildings.toLocaleString()}`
      window.__zone = { ready: true, stats }
      document.documentElement.dataset.ready = '1'
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
