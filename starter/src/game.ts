// ตัวเชื่อมทุกระบบ: sim (กติกา) ↔ render ↔ ui
import * as THREE from 'three'
import * as assets from './assets/registry'
import { createFollowCamera } from './camera/followCamera'
import { HUD_DEFAULTS, TOOLS, type ToolId } from './data/hud'
import { FIXED_DT, PLAYER } from './data/player'
import { VISUAL, type Quality } from './data/visual'
import { createLoop } from './engine/loop'
import { createEngine } from './engine/renderer'
import { createInput } from './input/input'
import { createPhysics } from './physics/physics'
import { createPlotView, CROP_STAGES, type PlotView } from './render/plotView'
import { createSky } from './render/sky'
import { buildZone } from './render/zoneView'
import { tide } from './sim/daylight'
import { createPlot, toggleTilled, toggleWet, type PlotState } from './sim/plot'
import { createHud } from './ui/hud'
import { createLabels } from './ui/labels'
import { getZone, zoneSource } from './world/zones'

export interface GameOptions {
  zone?: string
  hour?: number
  quality?: Quality
  /** แสดงแผงทดสอบ (เวลา คุณภาพภาพ fps) */
  debug?: boolean
}

const STAGE_TH = ['ต้นกล้า', 'โต 1', 'โต 2', 'สุก']

export async function createGame(opts: GameOptions = {}) {
  const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
  const engine = createEngine(canvas)
  const { scene, camera, renderer } = engine
  const physics = await createPhysics() // รอ Rapier ก่อนเริ่มลูป
  const zone = getZone(opts.zone ?? 'z01-farm')

  const sky = createSky(scene)
  const view = buildZone(zone, scene, physics)
  const labels = createLabels(document.querySelector<HTMLElement>('#labels')!)
  for (const l of view.labels) labels.add(l.key, l.text, l.position, l.range)

  // ---- สถานะเกม (เฟส 0) ----
  const state = {
    hour: opts.hour ?? 7,
    plots: new Map<string, PlotState>(),
    selected: null as string | null,
    tool: 'can' as ToolId,
  }
  const plotViews = new Map<string, PlotView>()
  const plotNumber = new Map<string, number>()
  zone.plots.forEach((p, i) => {
    state.plots.set(p.id, createPlot(p.id, p.crop ?? null, p.stage ?? 0, p.tilled, p.wet))
    plotNumber.set(p.id, i + 1)
    const pv = createPlotView(p.id, p.at[0], p.at[1], i, view.root)
    plotViews.set(p.id, pv)
    labels.add(`plot:${p.id}`, '', new THREE.Vector3(p.at[0], 1.32, p.at[1]))
  })

  const plotText = (p: PlotState) => {
    const name = p.crop ? (assets.nameOf('flowers', p.crop) ?? p.crop) : p.tilled ? 'ดินพรวนแล้ว' : 'ดินว่าง'
    const stage = p.crop ? ` · ${STAGE_TH[Math.min(p.stage, CROP_STAGES.length - 1)]}` : ''
    return `แปลง ${plotNumber.get(p.id)} · ${name}${stage} · ${p.wet ? 'ดินเปียก' : 'ดินแห้ง'}`
  }
  const refreshPlot = (id: string) => {
    const p = state.plots.get(id)!
    plotViews.get(id)!.sync(p)
    labels.setText(`plot:${id}`, plotText(p))
  }
  for (const id of state.plots.keys()) refreshPlot(id)

  // วงเลือกแปลง
  const R = VISUAL.selectRing
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(R.inner, R.outer, 40),
    new THREE.MeshBasicMaterial({ color: R.color, side: THREE.DoubleSide, depthWrite: false }),
  )
  ring.rotation.x = -Math.PI / 2
  ring.visible = false
  ring.renderOrder = 2
  scene.add(ring)

  // ---- ผู้เล่น ----
  const player = assets.make('characters', 'playera')
  scene.add(player)
  const can = assets.make('tools', 'can')
  assets.hold(player, can)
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

  /** สิ่งที่เครื่องมือปัจจุบันทำได้กับแปลงที่เลือก ('' = ทำไม่ได้) */
  const actionText = (): string => {
    const p = state.selected ? state.plots.get(state.selected) : null
    if (!p) return ''
    if (state.tool === 'can') return p.wet ? 'E · ทำให้ดินแห้ง' : 'E · รดน้ำ'
    if (state.tool === 'hoe') return p.crop ? '' : p.tilled ? 'E · กลบดิน' : 'E · พรวนดิน'
    return ''
  }
  const updateActionHud = () => hud.setAction(actionText())

  const selectPlot = (id: string | null) => {
    if (state.selected === id) return
    if (state.selected)
      document.querySelector<HTMLElement>(`[data-label="plot:${state.selected}"]`)?.removeAttribute('data-selected')
    state.selected = id
    ring.visible = id !== null
    if (id) {
      const pv = plotViews.get(id)!
      ring.position.set(pv.position.x, 0.15, pv.position.z)
      document.querySelector<HTMLElement>(`[data-label="plot:${id}"]`)?.setAttribute('data-selected', '1')
    }
    updateActionHud()
  }
  const useTool = () => {
    const id = state.selected
    if (!id || actionText() === '') {
      if (id && (state.tool === 'seed' || state.tool === 'sickle')) hud.toast(HUD_DEFAULTS.notReady)
      return
    }
    const p = state.plots.get(id)!
    state.plots.set(id, state.tool === 'can' ? toggleWet(p) : toggleTilled(p))
    refreshPlot(id)
    updateActionHud()
  }
  const setTool = (tool: ToolId) => {
    state.tool = tool
    can.visible = tool === 'can'
    hud.setTool(tool)
    updateActionHud()
  }
  const setHour = (h: number) => {
    state.hour = Math.min(24, Math.max(0, h))
    hud.setHour(state.hour, tide(state.hour) > 0)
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
      onTool: setTool,
      onAction: useTool,
      onMenu: () => hud.toast(HUD_DEFAULTS.notReady),
    },
    opts.debug ?? false,
  )
  hud.setZone(zone.name)
  setHour(state.hour)
  setQuality(opts.quality ?? 'mid')
  setTool(state.tool)

  let manualPick = 0 // เวลาที่ผู้เล่นแตะเลือกแปลงเอง (กันการเลือกอัตโนมัติทับทันที)
  const input = createInput(canvas, {
    onInteract: useTool,
    onToolKey: (i) => setTool(TOOLS[i].id),
    onResetCamera: () => follow.reset(),
    onOrbit: (dx, dy) => follow.rotate(-dx * 0.005, dy * 0.005),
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
  let frames = 0
  let statsAt = -1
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
      assets.animate(player, speed > 4.6 ? 'run' : speed > 0.25 ? 'walk' : 'idle', time)
      for (const f of view.facers) f.rotation.y = Math.atan2(drawn.x - f.position.x, drawn.z - f.position.z)
      for (let i = 0; i < view.animated.length; i++) {
        const a = view.animated[i]
        a.position.y = 0
        assets.animate(a, 'idle', time + i * 1.3)
      }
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
      hud.setZoom(follow.zoomPercent())
      sky.update(state.hour, camera.position)
      sky.sun.target.position.copy(drawn)
      sky.sun.position.add(drawn)
      view.scenery.update(time, tide(state.hour))
      renderer.render(scene, camera)
      labels.update(camera, engine.width, engine.height, drawn)
      frames++
      if (opts.debug && time - statsAt > 0.5) {
        statsAt = time
        hud.setStats(
          `${Math.round(loop.fps())} fps · ${renderer.info.render.calls} draw · ${renderer.info.render.triangles} tri · pr ${renderer.getPixelRatio()}`,
        )
      }
    },
  })
  engine.onResize(() => labels.update(camera, engine.width, engine.height, drawn))

  return {
    start: () => loop.start(),
    loop,
    engine,
    /** ข้อมูลสำหรับเทสต์/ดีบัก */
    snapshot() {
      return {
        zone: zone.id,
        zoneSource: zoneSource(zone.id),
        hour: state.hour,
        player: { x: curr.x, y: curr.y, z: curr.z, speed, heading },
        camera: {
          x: camera.position.x,
          y: camera.position.y,
          z: camera.position.z,
          yaw: follow.yaw,
          tilt: follow.tilt,
          pitch: follow.pitch,
          zoom: follow.zoom,
          distance: follow.distance,
          occluded: follow.occluded,
        },
        light: { day: sky.day, sun: sky.sun.intensity, hemi: sky.hemi.intensity },
        water: { time: view.scenery.waterTime(), level: view.scenery.waterLevel() },
        quality: engine.quality,
        pixelRatio: renderer.getPixelRatio(),
        shadows: renderer.shadowMap.enabled,
        tool: state.tool,
        action: actionText(),
        selected: state.selected,
        plots: [...state.plots.values()].map((p) => ({ ...p, rebuilds: plotViews.get(p.id)!.rebuilds })),
        render: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, frames },
        fps: loop.fps(),
        simTime,
        fixedDt: FIXED_DT,
        missingAssets: assets.missingAssets(),
        assetModules: assets.loadedModules(),
        legacyPlayer: assets.isLegacy(player),
      }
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
        zone.objects.map((o) => [
          o.key,
          { x: o.at[0], z: o.at[1], rot: o.rot ?? 0, size: assets.sizeOf(view.objects.get(o.key)!) },
        ]),
      )
    },
    zoneData: () => zone,
    setHour,
    setQuality,
    setTool,
    teleport(x: number, z: number) {
      physics.teleportPlayer(x, z)
      curr.set(x, 0, z)
      prev.copy(curr)
      vel.set(0, 0)
    },
    setCamera(yaw: number, tilt: number, zoom: number) {
      follow.yaw = yaw
      follow.tilt = tilt
      follow.zoom = zoom
    },
    selectPlot,
    releaseInput: input.releaseAll,
  }
}

export type Game = Awaited<ReturnType<typeof createGame>>
