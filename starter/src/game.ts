// ตัวเชื่อมทุกระบบ: sim (กติกา) ↔ render ↔ ui
import * as THREE from 'three'
import * as assets from './assets/registry'
import { createFollowCamera } from './camera/followCamera'
import { FIXED_DT, PLAYER } from './data/player'
import { VISUAL, type Quality } from './data/visual'
import { createLoop } from './engine/loop'
import { createEngine } from './engine/renderer'
import { createInput } from './input/input'
import { createPhysics } from './physics/physics'
import { createPlotView, CROP_STAGES, type PlotView } from './render/plotView'
import { createAtmosphere } from './art/atmosphere'
import { createWater } from './art/water'
import { buildZone } from './render/zoneView'
import { tide } from './sim/tide'
import { createPlot, toggleTilled, toggleWet, type PlotState } from './sim/plot'
import { formatDate, START } from './data/start'
import { isHighTide } from './sim/tide'
import { createHud, TOOLS, type ToolId } from './ui/hud'
import { createLabels } from './ui/labels'
import { getZone } from './world/zones'

export interface GameOptions {
  zone?: string
  hour?: number
  quality?: Quality
  /** แสดงแผงทดสอบในเมนู (เวลา ตัวเลขเฟรม) */
  debug?: boolean
}

const STAGE_TH = ['ต้นกล้า', 'โต 1', 'โต 2', 'สุก']

export async function createGame(opts: GameOptions = {}) {
  const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
  const engine = createEngine(canvas)
  const { scene, camera, renderer } = engine
  const physics = await createPhysics() // รอ Rapier ก่อนเริ่มลูป
  const zone = getZone(opts.zone ?? 'z01-farm')

  const sky = createAtmosphere(scene)
  const water = createWater(scene)
  const view = buildZone(zone, scene, physics)
  const labels = createLabels(document.querySelector<HTMLElement>('#labels')!)
  for (const l of view.labels) labels.add(l.key, l.text, l.position, l.range)

  // ---- สถานะเกม (เฟส 0) ----
  const state = {
    hour: opts.hour ?? START.hour,
    cash: START.cash,
    energy: START.energy,
    tool: 'can' as ToolId,
    plots: new Map<string, PlotState>(),
    selected: null as string | null,
  }
  const plotViews = new Map<string, PlotView>()
  zone.plots.forEach((p, i) => {
    state.plots.set(p.id, createPlot(p.id, p.crop ?? null, p.stage ?? 0))
    const pv = createPlotView(p.id, p.at[0], p.at[1], i, view.root)
    pv.sync(state.plots.get(p.id)!)
    plotViews.set(p.id, pv)
    labels.add(`plot:${p.id}`, '', new THREE.Vector3(p.at[0], 1.32, p.at[1]), PLAYER.interactRange)
  })

  const plotText = (p: PlotState) => {
    const name = p.crop ? (assets.nameOf('flowers', p.crop) ?? p.crop) : p.tilled ? 'ดินพรวนแล้ว' : 'ดินว่าง'
    const stage = p.crop ? ` · ${STAGE_TH[Math.min(p.stage, CROP_STAGES.length - 1)]}` : ''
    return `${name}${stage} · ${p.wet ? 'ดินเปียก' : 'ดินแห้ง'}`
  }
  const refreshPlot = (id: string) => {
    const p = state.plots.get(id)!
    plotViews.get(id)!.sync(p)
    labels.setText(`plot:${id}`, plotText(p))
  }
  for (const id of state.plots.keys()) refreshPlot(id)

  // วงเลือกแปลง
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.66, 32),
    new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.95, depthWrite: false }),
  )
  ring.rotation.x = -Math.PI / 2
  ring.visible = false
  ring.renderOrder = 2
  scene.add(ring)

  // ---- ผู้เล่น ----
  const player = assets.make('characters', 'playera', { accessory: 'hat' })
  scene.add(player)
  physics.teleportPlayer(zone.spawn.at[0], zone.spawn.at[1])
  const prev = new THREE.Vector3(zone.spawn.at[0], 0, zone.spawn.at[1])
  const curr = prev.clone()
  const drawn = prev.clone()
  const vel = new THREE.Vector2()
  let heading = ((zone.spawn.facing ?? 0) * Math.PI) / 180
  let speed = 0

  const follow = createFollowCamera(camera)
  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()

  const selectPlot = (id: string | null) => {
    if (state.selected === id) return
    if (state.selected)
      document.querySelector<HTMLElement>(`[data-label="plot:${state.selected}"]`)?.removeAttribute('data-selected')
    state.selected = id
    ring.visible = id !== null
    if (id) {
      const pv = plotViews.get(id)!
      ring.position.set(pv.position.x, 0.13, pv.position.z)
      document.querySelector<HTMLElement>(`[data-label="plot:${id}"]`)?.setAttribute('data-selected', '1')
    }
    updatePlotHud()
  }
  /** ข้อความปุ่มทำงานตามเครื่องมือที่ถือและแปลงที่เลือก ('' = ทำอะไรไม่ได้) */
  const actionText = () => {
    const p = state.selected ? state.plots.get(state.selected)! : null
    if (!p) return ''
    if (state.tool === 'hoe') return p.crop ? '' : p.tilled ? 'กลบดิน' : 'พรวนดิน'
    if (state.tool === 'can') return p.wet ? 'ซับน้ำออก' : 'รดน้ำ'
    return ''
  }
  const updatePlotHud = () => hud.setAction(actionText())
  const act = () => {
    if (!actionText()) return
    if (state.tool === 'hoe') tillSelected()
    else if (state.tool === 'can') waterSelected()
  }
  const setTool = (tool: ToolId) => {
    state.tool = tool
    hud.setTool(tool)
    updatePlotHud()
  }
  const updateStatus = () =>
    hud.setStatus({
      zone: zone.name,
      cash: state.cash,
      date: formatDate(START.year, START.season, START.day),
      hour: state.hour,
      highTide: isHighTide(state.hour),
      salinity: START.salinity,
      energy: state.energy,
      maxEnergy: START.maxEnergy,
      hint: START.hint,
    })
  const waterSelected = () => {
    if (!state.selected) return
    state.plots.set(state.selected, toggleWet(state.plots.get(state.selected)!))
    refreshPlot(state.selected)
    updatePlotHud()
  }
  const tillSelected = () => {
    if (!state.selected) return
    state.plots.set(state.selected, toggleTilled(state.plots.get(state.selected)!))
    refreshPlot(state.selected)
    updatePlotHud()
  }
  const setHour = (h: number) => {
    state.hour = Math.min(24, Math.max(0, h))
    hud.setHour(state.hour)
    updateStatus()
  }
  const setQuality = (q: Quality) => {
    engine.setQuality(q)
    hud.setQuality(q)
  }

  const hud = createHud(
    document.querySelector<HTMLElement>('#hud')!,
    {
      onHour: setHour,
      onQuality: setQuality,
      onResetCamera: () => follow.reset(),
      onZoom: (f) => follow.zoomBy(f),
      onAct: act,
      onTool: setTool,
    },
    opts.debug ?? false,
  )
  setTool(state.tool)
  window.addEventListener('keydown', (e) => {
    const tool = TOOLS.find((t) => e.code === `Digit${t.key}`)
    if (tool) setTool(tool.id)
  })
  setHour(state.hour)
  setQuality(opts.quality ?? 'mid')
  updatePlotHud()

  let manualPick = 0 // เวลาที่ผู้เล่นแตะเลือกแปลงเอง (กันการเลือกอัตโนมัติทับทันที)
  const input = createInput(canvas, {
    onInteract: act,
    onTill: tillSelected,
    onResetCamera: () => follow.reset(),
    onOrbit: (dx, dy) => follow.rotate(-dx * 0.006, dy * 0.005),
    onZoom: (f) => follow.zoomBy(f),
    onTap(x, y) {
      const r = canvas.getBoundingClientRect()
      ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1)
      raycaster.setFromCamera(ndc, camera)
      for (const pv of plotViews.values()) {
        if (raycaster.intersectObject(pv.group, true).length) {
          selectPlot(pv.id)
          manualPick = performance.now()
          return
        }
      }
    },
  })

  // ---- ลูป ----
  let simTime = 0
  const loop = createLoop({
    fixed(dt) {
      // เดินตามมุมกล้อง + เร่ง/ผ่อนแบบ exponential
      const fx = -Math.sin(follow.yaw)
      const fz = -Math.cos(follow.yaw)
      const mx = input.state.moveX
      const my = input.state.moveY
      const top = input.state.run ? PLAYER.runSpeed : PLAYER.walkSpeed
      const tx = (fx * my - fz * mx) * top
      const tz = (fz * my + fx * mx) * top
      const k = 1 - Math.exp(-dt / PLAYER.accelTime)
      vel.x += (tx - vel.x) * k
      vel.y += (tz - vel.y) * k
      if (vel.lengthSq() < 1e-5) vel.set(0, 0)
      prev.copy(curr)
      const p = physics.movePlayer(vel.x, vel.y)
      curr.set(p.x, p.y, p.z)
      speed = prev.distanceTo(curr) / dt
      if (speed > 0.25) {
        const want = Math.atan2(curr.x - prev.x, curr.z - prev.z)
        let diff = want - heading
        diff = Math.atan2(Math.sin(diff), Math.cos(diff))
        heading += diff * (1 - Math.exp(-dt / PLAYER.turnTime))
      }
      simTime += dt
    },
    frame(alpha, dt, time) {
      drawn.lerpVectors(prev, curr, alpha)
      player.position.copy(drawn)
      player.rotation.y = heading
      assets.animate(player, speed > 3.2 ? 'run' : speed > 0.25 ? 'walk' : 'idle', time)
      for (const a of view.animated) assets.animate(a, 'idle', time)
      // ชาวบ้านหันหน้าตามผู้เล่น (แบบต้นฉบับ)
      for (const c of view.characters) c.rotation.y = Math.atan2(drawn.x - c.position.x, drawn.z - c.position.z)
      for (const pv of plotViews.values()) pv.sway(time)

      // เลือกแปลงที่ใกล้ที่สุดในระยะ
      if (performance.now() - manualPick > 1500 || speed > 0.25) {
        let best: string | null = null
        let bestD: number = PLAYER.interactRange
        for (const pv of plotViews.values()) {
          const dd = Math.hypot(pv.position.x - drawn.x, pv.position.z - drawn.z)
          if (dd < bestD) {
            bestD = dd
            best = pv.id
          }
        }
        if (speed > 0.25 || best) selectPlot(best)
      }

      follow.update(dt, drawn, physics)
      const zoomPercent = Math.round((VISUAL.camera.zoom / follow.zoom) * 100)
      if (zoomPercent !== shownZoom) hud.setZoom((shownZoom = zoomPercent))
      sky.update(state.hour, drawn, camera.position)
      water.update(time, tide(state.hour))
      renderer.render(scene, camera)
      labels.update(camera, engine.width, engine.height, drawn)
      frames++
      if (time - statsAt > 0.5) {
        statsAt = time
        hud.setStats(
          `${Math.round(loop.fps())} fps · ${renderer.info.render.calls} draw · ${renderer.info.render.triangles} tri · pr ${renderer.getPixelRatio()}`,
        )
      }
    },
  })
  let shownZoom = 0
  let frames = 0
  let statsAt = -1
  engine.onResize(() => labels.update(camera, engine.width, engine.height))

  return {
    start: () => loop.start(),
    loop,
    engine,
    /** ข้อมูลสำหรับเทสต์/ดีบัก */
    snapshot() {
      return {
        zone: zone.id,
        hour: state.hour,
        player: { x: curr.x, y: curr.y, z: curr.z, speed, heading },
        camera: {
          x: camera.position.x,
          y: camera.position.y,
          z: camera.position.z,
          yaw: follow.yaw,
          pitch: follow.pitch,
          zoom: follow.zoom,
          distance: follow.distance,
          occluded: follow.occluded,
        },
        light: { day: sky.day, sun: sky.sun.intensity, hemi: sky.hemi.intensity },
        water: { time: water.time(), level: water.mesh.position.y },
        quality: engine.quality,
        pixelRatio: renderer.getPixelRatio(),
        shadows: renderer.shadowMap.enabled,
        selected: state.selected,
        tool: state.tool,
        action: actionText(),
        plots: [...state.plots.values()].map((p) => ({ ...p, rebuilds: plotViews.get(p.id)!.rebuilds })),
        render: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, frames },
        fps: loop.fps(),
        simTime,
        fixedDt: FIXED_DT,
        missingAssets: assets.missingAssets(),
        assetModules: assets.loadedModules(),
      }
    },
    setHour,
    setQuality,
    teleport(x: number, z: number) {
      physics.teleportPlayer(x, z)
      curr.set(x, 0, z)
      prev.copy(curr)
      vel.set(0, 0)
    },
    setCamera(yaw: number, pitch: number, zoom: number) {
      follow.yaw = yaw
      follow.pitch = pitch
      follow.zoom = zoom
    },
    /** ตำแหน่งป้ายใน DOM เทียบกับตำแหน่งที่คำนวณใหม่จากกล้องปัจจุบัน */
    labelCheck() {
      const v = new THREE.Vector3()
      return view.labels.map((l) => {
        const el = document.querySelector<HTMLElement>(`[data-label="${l.key}"]`)!
        v.copy(l.position).project(camera)
        return {
          key: l.key,
          text: el.textContent,
          visible: el.style.display !== 'none',
          domX: Number(el.dataset.x),
          domY: Number(el.dataset.y),
          wantX: (v.x * 0.5 + 0.5) * engine.width,
          wantY: (-v.y * 0.5 + 0.5) * engine.height,
        }
      })
    },
    objects() {
      return Object.fromEntries(
        zone.objects.map((o) => [o.key, { x: o.at[0], z: o.at[1], rot: o.rot ?? 0, size: assets.sizeOf(view.objects.get(o.key)!) }]),
      )
    },
    selectPlot,
    setTool,
    act,
    releaseInput: input.releaseAll,
  }
}

export type Game = Awaited<ReturnType<typeof createGame>>
