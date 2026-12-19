// ตัวเชื่อมทุกระบบ: sim (กติกา) ↔ render ↔ ui ↔ input (action map เดียว)
import * as THREE from 'three'
import * as assets from './assets/registry'
import { createFollowCamera } from './camera/followCamera'
import { CALENDAR } from './data/calendar'
import { CONTROLS, TOOL_USE } from './data/controls'
import { ENERGY, MONEY } from './data/energy'
import { CROP_NAME, SEED_CROPS, TOOL_NAME } from './data/farm'
import { HUD_DEFAULTS, TOOLS, type ToolId } from './data/hud'
import { FIXED_DT, PLAYER } from './data/player'
import { VISUAL, type Quality } from './data/visual'
import { WEATHER_NAME, type Weather } from './data/weather'
import { villagerByName } from './data/villagers'
import { createLoop } from './engine/loop'
import { createEngine } from './engine/renderer'
import { createActions } from './input/actions'
import { createPhysics } from './physics/physics'
import { createPlotView, type PlotView } from './render/plotView'
import { createSky } from './render/sky'
import { buildZone } from './render/zoneView'
import { advanceClock, dateOf, dayIndexOf, formatDate, formatTime, hourOf, type Clock } from './sim/clock'
import { tide } from './sim/daylight'
import { addFatigue, collapse, condition, createVitals, sleep, spendForTool, type Wake } from './sim/energy'
import { neededTool, useToolOnPlot } from './sim/farm'
import { speedForStrength } from './sim/movement'
import { nextMorning, type MorningReport } from './sim/overnight'
import { createPlot, type PlotState } from './sim/plot'
import { hashSeed } from './sim/rng'
import type { SaveV3 } from './sim/save'
import type { GameState } from './sim/state'
import { isWet, toolCostMultiplier, weatherOn } from './sim/weather'
import { exportSave, importSave, listSlots, readSlot, writeSlot, type SlotId } from './storage/saveStore'
import { createHud, type WheelOption } from './ui/hud'
import { el, type IconName } from './ui/icons'
import { createLabels } from './ui/labels'
import { createDialogue, createPanel, createStickRing } from './ui/overlays'
import { loadSettings, saveSettings } from './ui/settings'
import { getZone, zoneSource } from './world/zones'

export interface GameOptions {
  zone?: string
  hour?: number
  quality?: Quality
  /** แสดงแผงทดสอบ (เวลา คุณภาพภาพ fps) */
  debug?: boolean
  /** วัน (1–30) ฤดู (0–3) ปี ของวันเริ่ม — สำหรับดีบัก/เทสต์ */
  day?: number
  season?: number
  year?: number
  money?: number
  /** บังคับอากาศของวันนี้ */
  weather?: Weather
  /** เร่งเวลา (1 วัน ≈ 14 วินาทีจริง) */
  fast?: boolean
}

type Target =
  | { kind: 'plot'; id: string; x: number; z: number }
  | { kind: 'npc'; id: string; x: number; z: number }
  | { kind: 'item'; id: string; x: number; z: number }
  | { kind: 'spot'; id: string; x: number; z: number }

interface GroundItem {
  id: string
  crop: string
  obj: THREE.Object3D
  x: number
  z: number
}

const RANGE = { plot: PLAYER.interactRange, npc: 1.85, item: 1.2, spot: 1.6 } as const
const CROP_COLOR: Record<string, string> = { chili: '#e2452f', eggplant: '#7a3fb0', lemongrass: '#7fb24a' }
const TOOL_CLIP: Record<ToolId, string> = { hoe: 'hoe', seed: 'hold', can: 'can', sickle: 'sickle' }

export async function createGame(opts: GameOptions = {}) {
  const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
  const hudRoot = document.querySelector<HTMLElement>('#hud')!
  const engine = createEngine(canvas)
  const { scene, camera, renderer } = engine
  const physics = await createPhysics() // รอ Rapier ก่อนเริ่มลูป
  const zone = getZone(opts.zone ?? 'z01-farm')

  const sky = createSky(scene)
  const view = buildZone(zone, scene, physics)
  const labels = createLabels(document.querySelector<HTMLElement>('#labels')!)
  for (const l of view.labels) labels.add(l.key, l.text, l.position, l.range)

  // ---- สถานะเกม ----
  const state = {
    clock: {
      dayIndex: dayIndexOf(opts.year ?? 1, opts.season ?? 0, opts.day ?? 1),
      minute: opts.hour !== undefined ? opts.hour * 60 : CALENDAR.wakeMinute,
    } as Clock,
    weatherSeed: hashSeed('new-game', Date.now()),
    /** อากาศที่บังคับไว้เฉพาะวันนี้ (ดีบัก) */
    forcedWeather: (opts.weather ?? null) as Weather | null,
    vitals: createVitals(),
    money: opts.money ?? MONEY.start,
    hearts: {} as Record<string, number>,
    plots: new Map<string, PlotState>(),
    tool: 'can' as ToolId,
    seed: SEED_CROPS[0] as string,
    /** ผลผลิตในกระเป๋า (นับจำนวน — ช่องกระเป๋าจริงมาในเฟส 3) */
    bag: {} as Record<string, number>,
    /** ของที่ยกอยู่เหนือหัว */
    carried: null as { crop: string; obj: THREE.Object3D } | null,
    ground: [] as GroundItem[],
    target: null as Target | null,
    running: false,
  }
  /** ข้อมูลเซฟเดิมรุ่น 2 ที่ระบบยังไม่ได้ใช้ — เก็บไว้เขียนกลับทุกครั้งที่บันทึก */
  let v2Rest: Record<string, unknown> | undefined
  let lastReport: MorningReport | null = null
  const hour = () => hourOf(state.clock)
  const weatherToday = (): Weather => state.forcedWeather ?? weatherOn(state.weatherSeed, state.clock.dayIndex)
  let settings = loadSettings()
  let groundSeq = 0
  /** ตัวนับการกระทำ (ใช้ตรวจว่าไม่มีการกดพลาดระหว่างเดินกับกดปุ่ม) */
  const counts = { use: 0, tapScene: 0, orbit: 0, zoom: 0 }

  const plotViews = new Map<string, PlotView>()
  const plotNumber = new Map<string, number>()
  zone.plots.forEach((p, i) => {
    state.plots.set(p.id, createPlot(p.id, p.crop ?? null, p.stage ?? 0, p.tilled, p.wet))
    plotNumber.set(p.id, i + 1)
    const pv = createPlotView(p.id, p.at[0], p.at[1], i, view.root)
    pv.sync(state.plots.get(p.id)!)
    plotViews.set(p.id, pv)
  })

  // ชาวบ้านที่คุยได้: วัตถุหมวด characters ในโซน
  const npcs = zone.objects
    .filter((o) => o.category === 'characters')
    .map((o) => ({ id: o.key, name: o.label ?? assets.nameOf('characters', o.id) ?? o.id, obj: view.objects.get(o.key)! }))

  // จุดที่กดใช้ได้ (เช่น ที่นอน) จาก markers ของโซน
  const spots = (zone.markers ?? []).filter((m) => m.action)

  // ---- คำใบ้สิ่งที่ทำได้ตรงหน้า: วงเรือง + ลูกศรเล็กเหนือหัว (แทนป้ายปุ่ม) ----
  const R = VISUAL.selectRing
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(R.inner, R.outer, 40),
    new THREE.MeshBasicMaterial({ color: R.color, side: THREE.DoubleSide, depthWrite: false }),
  )
  ring.rotation.x = -Math.PI / 2
  ring.visible = false
  ring.renderOrder = 2
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 4), new THREE.MeshBasicMaterial({ color: R.color }))
  arrow.rotation.x = Math.PI
  arrow.visible = false
  scene.add(ring, arrow)

  // ---- ผู้เล่น (มือเปล่าเป็นท่าปกติ เครื่องมือโผล่เฉพาะตอนใช้) ----
  const player = assets.make('characters', 'playera')
  scene.add(player)
  const playerHeight = assets.sizeOf(player).height
  physics.teleportPlayer(zone.spawn.at[0], zone.spawn.at[1])
  const prev = new THREE.Vector3(zone.spawn.at[0], 0, zone.spawn.at[1])
  const curr = prev.clone()
  const drawn = prev.clone()
  const vel = new THREE.Vector2()
  let heading = ((zone.spawn.facing ?? 0) * Math.PI) / 180
  let speed = 0

  const toolObjs = new Map<ToolId, THREE.Object3D>()
  const hand = { scale: 0, lastUse: -1e9 }
  /** ท่าใช้เครื่องมือที่กำลังเล่น: rem นับถอยหลังจาก TOOL_USE.duration, apply ถูกเรียกครั้งเดียวที่ applyAt */
  let useAnim: { tool: ToolId; rem: number; start: number; apply: (() => void) | null } | null = null
  let auto: { x: number; z: number; stop: number; then: () => void; t: number } | null = null
  let simTime = 0

  const follow = createFollowCamera(camera)
  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()

  function teleport(x: number, z: number) {
    physics.teleportPlayer(x, z)
    curr.set(x, 0, z)
    prev.copy(curr)
    vel.set(0, 0)
    auto = null
  }

  // ---------- ของในมือ / กระเป๋า ----------
  const itemSlots = () => [
    ...SEED_CROPS.map((c) => ({ kind: 'seed' as const, crop: c as string })),
    ...Object.keys(state.bag)
      .filter((c) => state.bag[c] > 0)
      .map((c) => ({ kind: 'crop' as const, crop: c })),
  ]
  const refreshItemHud = () => {
    const c = state.carried
    if (c) hud.setItem(CROP_NAME[c.crop] ?? c.crop, 'crop', CROP_COLOR[c.crop] ?? '#e0b23c')
    else hud.setItem(`เมล็ด${CROP_NAME[state.seed] ?? state.seed}`, 'seed', CROP_COLOR[state.seed] ?? '#3f9b4b')
    hud.setCarrying(!!c)
    hud.setItemOptions(
      itemSlots().map<WheelOption>((s) => ({
        label: s.kind === 'seed' ? `เมล็ด${CROP_NAME[s.crop]}` : `${CROP_NAME[s.crop] ?? s.crop} ×${state.bag[s.crop]}`,
        icon: s.kind === 'seed' ? 'seed' : 'crop',
        color: CROP_COLOR[s.crop],
      })),
    )
  }
  const lift = (crop: string) => {
    const obj = assets.make('harvest', crop)
    obj.position.set(0, playerHeight + 0.2, 0)
    player.add(obj)
    state.carried = { crop, obj }
    refreshItemHud()
  }
  const dropCarried = () => {
    const c = state.carried
    if (!c) return null
    assets.dispose(c.obj)
    state.carried = null
    return c.crop
  }
  const stow = () => {
    const crop = dropCarried()
    if (!crop) return false
    state.bag[crop] = (state.bag[crop] ?? 0) + 1
    hud.toast(`เก็บ${CROP_NAME[crop] ?? crop}เข้ากระเป๋า`)
    refreshItemHud()
    return true
  }
  /** วางของที่ยกอยู่ลงพื้นตรงหน้า (กดปุ่มเก็บค้างแล้วปล่อย) */
  const place = () => {
    const crop = dropCarried()
    if (!crop) return
    const x = curr.x + Math.sin(heading) * 0.9
    const z = curr.z + Math.cos(heading) * 0.9
    const obj = assets.make('harvest', crop)
    obj.position.set(x, 0.05, z)
    view.root.add(obj)
    state.ground.push({ id: `g${++groundSeq}`, crop, obj, x, z })
    hud.toast(`วาง${CROP_NAME[crop] ?? crop}ลงพื้น`)
    refreshItemHud()
  }
  const pickItem = (index: number) => {
    const slot = itemSlots()[index]
    if (!slot) return
    if (state.carried) stow()
    if (slot.kind === 'seed') {
      state.seed = slot.crop
      hud.toast(`เมล็ด${CROP_NAME[slot.crop] ?? slot.crop}`)
    } else if (state.bag[slot.crop] > 0) {
      state.bag[slot.crop]--
      lift(slot.crop)
      hud.toast(`ถือ${CROP_NAME[slot.crop] ?? slot.crop}`)
    }
    refreshItemHud()
  }
  const nextItem = () => {
    const slots = itemSlots()
    const cur = state.carried
      ? slots.findIndex((s) => s.kind === 'crop' && s.crop === state.carried!.crop)
      : slots.findIndex((s) => s.kind === 'seed' && s.crop === state.seed)
    // ของที่ยกอยู่และหมดจากกระเป๋าแล้วจะไม่อยู่ในรายการ → เริ่มจากเมล็ดแรก
    pickItem(cur < 0 ? 0 : (cur + 1) % slots.length)
  }

  // ---------- เครื่องมือ ----------
  const setTool = (tool: ToolId) => {
    if (state.tool !== tool) {
      const old = toolObjs.get(state.tool)
      if (old) old.visible = false
      hand.scale = 0
    }
    state.tool = tool
    hud.setTool(tool)
    refreshTarget()
  }
  const nextTool = () => setTool(TOOLS[(TOOLS.findIndex((t) => t.id === state.tool) + 1) % TOOLS.length].id)
  const toolInHand = () => {
    let obj = toolObjs.get(state.tool)
    if (!obj) {
      obj = assets.make('tools', state.tool)
      assets.hold(player, obj)
      obj.userData.baseScale = obj.scale.x
      toolObjs.set(state.tool, obj)
    }
    return obj
  }

  // ---------- เป้าตรงหน้า ----------
  const findTarget = (): Target | null => {
    let best: Target | null = null
    let bestD = Infinity
    const consider = (t: Target, range: number) => {
      const d = Math.hypot(t.x - curr.x, t.z - curr.z)
      if (d <= range && d < bestD) {
        bestD = d
        best = t
      }
    }
    // ลำดับความสำคัญ: ของบนพื้น → คน → แปลง (ของที่วางบนแปลงต้องหยิบได้ก่อน)
    for (const g of state.ground) consider({ kind: 'item', id: g.id, x: g.x, z: g.z }, RANGE.item)
    if (best) return best
    for (const n of npcs) consider({ kind: 'npc', id: n.id, x: n.obj.position.x, z: n.obj.position.z }, RANGE.npc)
    if (best) return best
    for (const m of spots) consider({ kind: 'spot', id: m.key, x: m.at[0], z: m.at[1] }, RANGE.spot)
    if (best) return best
    for (const pv of plotViews.values()) consider({ kind: 'plot', id: pv.id, x: pv.position.x, z: pv.position.z }, RANGE.plot)
    return best
  }
  const useIconFor = (t: Target | null): IconName => {
    if (!t) return 'hand'
    if (t.kind === 'npc') return 'talk'
    if (t.kind === 'item' || t.kind === 'spot') return 'hand'
    // แปลง: แสดงเครื่องมือที่แปลงต้องการ (ถ้าไม่ตรงกับที่ถือ ผู้เล่นจะเห็นว่าต้องสลับเป็นอะไร)
    return neededTool(state.plots.get(t.id)!) ?? state.tool
  }
  const refreshTarget = () => {
    const t = modal() ? null : findTarget()
    state.target = t
    ring.visible = arrow.visible = !!t
    if (t) {
      const s = t.kind === 'plot' || t.kind === 'spot' ? 1 : t.kind === 'npc' ? 0.75 : 0.5
      ring.scale.setScalar(s)
      ring.position.set(t.x, 0.15, t.z)
      arrow.position.set(t.x, t.kind === 'npc' ? playerHeight + 0.45 : t.kind === 'plot' ? 1.5 : 0.9, t.z)
    }
    hud.setUseIcon(useIconFor(t))
  }

  // ---------- การกระทำ ----------
  const modal = () => dialogue.isOpen() || panel.isOpen()
  const startUse = (tool: ToolId, apply: () => void) => {
    useAnim = { tool, rem: TOOL_USE.duration, start: simTime, apply }
    hand.lastUse = simTime
    vel.set(0, 0)
  }
  const faceTo = (x: number, z: number) => {
    heading = Math.atan2(x - curr.x, z - curr.z)
  }
  const actOn = (t: Target) => {
    if (t.kind === 'npc') {
      const npc = npcs.find((n) => n.id === t.id)!
      const v = villagerByName(npc.name)
      faceTo(t.x, t.z)
      dialogue.open(npc.name, v?.role ?? '', [v?.line ?? '…'])
      hud.setModal(true)
      refreshTarget()
      return
    }
    if (t.kind === 'item') {
      if (state.carried) return hud.toast('มือไม่ว่าง เก็บของในมือก่อน')
      const i = state.ground.findIndex((g) => g.id === t.id)
      const [g] = state.ground.splice(i, 1)
      assets.dispose(g.obj)
      lift(g.crop)
      refreshTarget()
      return
    }
    if (t.kind === 'spot') return openBed()
    if (state.carried) return hud.toast('มือไม่ว่าง กดปุ่มเก็บเพื่อใส่กระเป๋าก่อน')
    const p = state.plots.get(t.id)!
    const need = neededTool(p)
    if (!need) return hud.toast('กำลังโต รอให้สุกก่อน')
    if (need !== state.tool) return hud.toast(`ลองใช้${TOOL_NAME[need]}`)
    faceTo(t.x, t.z)
    const tool = state.tool
    // หักพลังตามเครื่องมือ (ฝน/หมอกเปลืองขึ้น); พลังหมดแล้วฝืน = ความล้าสะสม ถึง 100 หมดสติ
    const spend = spendForTool(state.vitals, tool, toolCostMultiplier(weatherToday()))
    state.vitals = spend.vitals
    if (spend.strained && !spend.collapsed) hud.toast('หมดแรงแล้ว ฝืนทำจะล้าสะสม')
    startUse(tool, () => {
      if (spend.collapsed) pendingCollapse = true
      const r = useToolOnPlot(state.plots.get(t.id)!, tool, state.seed)
      state.plots.set(t.id, r.plot)
      plotViews.get(t.id)!.sync(r.plot)
      hud.toast(r.message)
      if (r.harvested) lift(r.harvested)
      refreshTarget()
    })
  }
  const use = () => {
    counts.use++
    if (dialogue.isOpen()) {
      dialogue.advance()
      return
    }
    if (panel.isOpen() || useAnim) return
    auto = null
    const t = findTarget()
    if (t) actOn(t)
  }
  /** แตะสิ่งในฉากโดยตรง: ถ้าอยู่ไกลให้เดินไปหาก่อนแล้วใช้ */
  const tapScene = (x: number, y: number) => {
    counts.tapScene++
    if (dialogue.isOpen()) {
      dialogue.advance()
      return
    }
    if (panel.isOpen() || useAnim) return
    ndc.set((x / engine.width) * 2 - 1, -(y / engine.height) * 2 + 1)
    raycaster.setFromCamera(ndc, camera)
    let hit: Target | null = null
    let hitD = Infinity
    const test = (obj: THREE.Object3D, t: Target) => {
      const h = raycaster.intersectObject(obj, true)[0]
      if (h && h.distance < hitD) {
        hitD = h.distance
        hit = t
      }
    }
    for (const n of npcs) test(n.obj, { kind: 'npc', id: n.id, x: n.obj.position.x, z: n.obj.position.z })
    for (const g of state.ground) test(g.obj, { kind: 'item', id: g.id, x: g.x, z: g.z })
    for (const pv of plotViews.values()) test(pv.group, { kind: 'plot', id: pv.id, x: pv.position.x, z: pv.position.z })
    const t = hit as Target | null
    if (!t) return
    const range = RANGE[t.kind]
    if (Math.hypot(t.x - curr.x, t.z - curr.z) <= range) return actOn(t)
    auto = { x: t.x, z: t.z, stop: range * 0.8, then: () => actOn(t), t: 0 }
  }
  const cancel = () => {
    if (dialogue.isOpen()) dialogue.close()
    else if (panel.isOpen()) panel.close()
    else auto = null
  }

  // ---------- เมนู ----------
  const openBag = () => {
    panel.open('กระเป๋า', (body) => {
      const tools = el('div', { className: 'hud-panel-row' })
      for (const t of TOOLS) {
        const b = el('button', { type: 'button', textContent: t.label, testid: `bag-tool-${t.id}` })
        b.setAttribute('aria-pressed', String(t.id === state.tool))
        b.addEventListener('click', () => {
          setTool(t.id)
          openBag()
        })
        tools.append(b)
      }
      const items = el('div', { className: 'hud-panel-row' })
      itemSlots().forEach((s, i) => {
        const selected = s.kind === 'seed' ? !state.carried && s.crop === state.seed : state.carried?.crop === s.crop
        const b = el('button', {
          type: 'button',
          testid: `bag-item-${s.kind}-${s.crop}`,
          textContent: s.kind === 'seed' ? `เมล็ด${CROP_NAME[s.crop]}` : `${CROP_NAME[s.crop] ?? s.crop} ×${state.bag[s.crop]}`,
        })
        b.setAttribute('aria-pressed', String(selected))
        b.addEventListener('click', () => {
          pickItem(i)
          openBag()
        })
        items.append(b)
      })
      body.append(el('h3', { textContent: 'เครื่องมือ' }), tools, el('h3', { textContent: 'ของ (แตะเพื่อถือ)' }), items)
    })
  }
  const applySettings = () => {
    hud.applySettings(settings)
    actions.setMirrored(settings.leftHanded)
    saveSettings(settings)
  }
  const openMenu = () => {
    panel.open('เมนู · ตั้งค่า', (body) => {
      const check = (label: string, testid: string, key: 'leftHanded' | 'vibrate') => {
        const input = el('input', { type: 'checkbox', checked: settings[key], testid })
        input.addEventListener('change', () => {
          settings = { ...settings, [key]: input.checked }
          applySettings()
        })
        return el('label', {}, [input, label])
      }
      const range = (label: string, testid: string, key: 'buttonScale' | 'buttonOpacity', min: number, max: number) => {
        const input = el('input', { type: 'range', min: String(min), max: String(max), step: '5', testid })
        input.value = String(Math.round(settings[key] * 100))
        input.addEventListener('input', () => {
          settings = { ...settings, [key]: Number(input.value) / 100 }
          applySettings()
        })
        return el('label', {}, [label, input])
      }
      const B = CONTROLS.buttons
      body.append(
        check('สลับมือ (ปุ่มอยู่ซ้าย จอยอยู่ขวา)', 'set-hand', 'leftHanded'),
        range('ขนาดปุ่ม', 'set-scale', 'buttonScale', B.scaleMin * 100, B.scaleMax * 100),
        range('ความชัดของปุ่ม', 'set-opacity', 'buttonOpacity', 40, 100),
        check('สั่นเบา ๆ เมื่อกดปุ่ม', 'set-vibrate', 'vibrate'),
      )
      const saves = el('button', { type: 'button', textContent: 'บันทึก / โหลดเกม', testid: 'menu-saves' })
      saves.addEventListener('click', () => void openSaves())
      body.append(saves)
    })
  }

  // ---------- UI ----------
  const refreshStatus = () => {
    hud.setClock(formatTime(state.clock.minute), hour(), tide(hour()) > 0)
    hud.setDate(formatDate(state.clock.dayIndex))
    hud.setWeather(WEATHER_NAME[weatherToday()])
    hud.setMoney(state.money)
    hud.setEnergy(state.vitals.energy, state.vitals.energyMax)
  }
  /** ตั้งเวลาของวันนี้ (แผงทดสอบ/ดีบัก) */
  const setHour = (h: number) => {
    state.clock = { ...state.clock, minute: Math.min(24, Math.max(0, h)) * 60 }
    refreshStatus()
  }

  // ---------- สถานะ ↔ เซฟ ----------
  const toGameState = (): GameState => ({
    clock: { ...state.clock },
    weatherSeed: state.weatherSeed,
    vitals: { ...state.vitals },
    money: state.money,
    tool: state.tool,
    seed: state.seed,
    // ของที่ยกอยู่นับรวมเข้ากระเป๋าในเซฟ
    bag: state.carried ? { ...state.bag, [state.carried.crop]: (state.bag[state.carried.crop] ?? 0) + 1 } : { ...state.bag },
    plots: [...state.plots.values()].map((p) => ({ ...p })),
    player: { zone: zone.id, x: curr.x, z: curr.z },
    hearts: { ...state.hearts },
  })
  const applyGameState = (g: GameState, movePlayer: boolean) => {
    dropCarried()
    for (const item of state.ground.splice(0)) assets.dispose(item.obj)
    state.clock = { ...g.clock }
    state.weatherSeed = g.weatherSeed
    state.forcedWeather = null
    state.vitals = { ...g.vitals }
    state.money = g.money
    state.seed = g.seed
    state.bag = { ...g.bag }
    state.hearts = { ...g.hearts }
    for (const p of g.plots) {
      if (!state.plots.has(p.id)) continue
      state.plots.set(p.id, { ...p })
      plotViews.get(p.id)!.sync(p)
    }
    if (movePlayer) teleport(g.player.x, g.player.z)
    useAnim = null
    auto = null
    setTool(g.tool)
    refreshItemHud()
    refreshStatus()
  }
  const autosave = () => {
    writeSlot('auto', toGameState(), v2Rest).catch((err) => console.warn('บันทึกอัตโนมัติไม่สำเร็จ', err))
  }

  // ---------- จบวัน: นอน / หมดสติ ----------
  let pendingCollapse = false
  const endDay = (wake: Wake, reason: 'sleep' | 'collapse') => {
    const { state: next, report } = nextMorning(toGameState(), wake)
    applyGameState(next, reason === 'collapse')
    lastReport = report
    autosave() // autosave ตอนเช้า
    const grew = report.grown.length ? ` · พืชโต ${report.grown.length} แปลง` : ''
    const lost = report.damaged.length ? ` · พายุทำพืชเสียหาย ${report.damaged.length} แปลง` : ''
    hud.toast(
      reason === 'collapse'
        ? `หมดสติ… ตื่นที่คลินิก เสียค่ารักษา ${report.fee} ฿`
        : `${formatDate(report.dayIndex)} · ${WEATHER_NAME[report.weather]}${grew}${lost}`,
    )
  }
  const passOut = () => {
    pendingCollapse = false
    if (dialogue.isOpen()) dialogue.close()
    if (panel.isOpen()) panel.close()
    endDay(collapse(state.vitals, state.money), 'collapse')
  }
  const goToSleep = async (slot?: SlotId) => {
    panel.close()
    endDay(sleep(state.vitals, state.clock.minute, CALENDAR.wakeMinute), 'sleep')
    if (slot) {
      await writeSlot(slot, toGameState(), v2Rest)
      hud.toast(`บันทึกช่อง ${slot} แล้ว · ${formatDate(state.clock.dayIndex)}`)
    }
  }
  /** สมุดบันทึกข้างเตียง: บันทึกแล้วนอน หรือนอนเลย */
  const openBed = () => {
    panel.open('สมุดบันทึกข้างเตียง', (body) => {
      body.append(el('p', { textContent: `${formatDate(state.clock.dayIndex)} · ${formatTime(state.clock.minute)} — นอนแล้วจะข้ามไปเช้าวันถัดไป` }))
      const row = el('div', { className: 'hud-panel-row' })
      for (const slot of [1, 2, 3] as const) {
        const b = el('button', { type: 'button', textContent: `บันทึกช่อง ${slot} แล้วนอน`, testid: `bed-save-${slot}` })
        b.addEventListener('click', () => void goToSleep(slot))
        row.append(b)
      }
      const b = el('button', { type: 'button', textContent: 'นอนโดยไม่บันทึก', testid: 'bed-sleep' })
      b.addEventListener('click', () => void goToSleep())
      row.append(b)
      body.append(row)
    })
  }
  const loadSave = (save: SaveV3) => {
    v2Rest = save.v2
    applyGameState(save.state, true)
    hud.toast(`โหลดแล้ว · ${formatDate(state.clock.dayIndex)}`)
  }
  /** หน้าบันทึก/โหลด: ช่องอัตโนมัติ + 3 ช่อง, ส่งออก/นำเข้าไฟล์เซฟ */
  const openSaves = async () => {
    const slots = await listSlots()
    panel.open('บันทึก / โหลดเกม', (body) => {
      for (const info of slots) {
        const name = info.slot === 'auto' ? 'อัตโนมัติ' : `ช่อง ${info.slot}`
        const what = info.error
          ? `อ่านไม่ได้: ${info.error}`
          : info.save
            ? `${formatDate(info.save.state.clock.dayIndex)} · ${info.save.state.money} ฿${info.legacy ? ' · ย้ายจากเกมเดิม' : ''}`
            : 'ว่าง'
        const row = el('div', { className: 'hud-panel-row', testid: `slot-${info.slot}` }, [el('span', { textContent: `${name} · ${what}` })])
        if (info.save) {
          const load = el('button', { type: 'button', textContent: 'โหลด', testid: `load-${info.slot}` })
          load.addEventListener('click', () => {
            panel.close()
            loadSave(info.save!)
          })
          row.append(load)
        }
        body.append(row)
      }
      const file = el('input', { type: 'file', accept: '.json,application/json', testid: 'import-file' })
      file.addEventListener('change', async () => {
        const f = file.files?.[0]
        if (!f) return
        try {
          const save = importSave(await f.text())
          panel.close()
          loadSave(save)
        } catch (err) {
          hud.toast(err instanceof Error ? err.message : 'ไฟล์เซฟใช้ไม่ได้')
        }
      })
      const out = el('button', { type: 'button', textContent: 'ส่งออกไฟล์เซฟ', testid: 'export-file' })
      out.addEventListener('click', () => {
        const blob = new Blob([exportSave({ version: 3, savedAt: new Date().toISOString(), state: toGameState(), ...(v2Rest ? { v2: v2Rest } : {}) })], { type: 'application/json' })
        const a = el('a', { href: URL.createObjectURL(blob), download: 'songkhanong-save.json' })
        a.click()
        URL.revokeObjectURL(a.href)
      })
      body.append(el('h3', { textContent: 'ไฟล์เซฟ' }), el('div', { className: 'hud-panel-row' }, [out, el('label', {}, ['นำเข้า', file])]))
    })
  }
  const setQuality = (q: Quality) => {
    engine.setQuality(q)
    hud.setQuality(q)
  }
  const onModalChange = () => {
    hud.setModal(modal())
    refreshTarget()
  }
  const dialogue = createDialogue(hudRoot, onModalChange)
  const panel = createPanel(hudRoot, onModalChange)
  const stickRing = createStickRing(hudRoot)
  const hud = createHud(
    hudRoot,
    {
      onUse: use,
      onStow: () => {
        if (modal()) cancel()
        else if (!stow()) auto = null
      },
      onStowHold(active) {
        if (state.carried) {
          if (!active) place() // กดค้างแล้วปล่อย = วางลงพื้น
        } else state.running = active
      },
      onToolNext: nextTool,
      onToolPick: setTool,
      onItemNext: nextItem,
      onItemPick: pickItem,
      onBag: openBag,
      onMap: () => hud.toast(HUD_DEFAULTS.mapNotReady),
      onMenu: openMenu,
      onHour: setHour,
      onQuality: setQuality,
    },
    opts.debug ?? false,
  )

  const actions = createActions(canvas, {
    use,
    tapScene,
    stow: () => {
      if (modal()) cancel()
      else stow()
    },
    run: (on) => (state.running = on),
    toolNext: nextTool,
    toolSelect: (i) => setTool(TOOLS[i].id),
    itemNext: nextItem,
    openBag: () => (panel.isOpen() ? panel.close() : openBag()),
    openMap: () => hud.toast(HUD_DEFAULTS.mapNotReady),
    openMenu: () => (modal() ? cancel() : openMenu()),
    orbit: (dx, dy) => {
      counts.orbit++
      follow.rotate(-dx * CONTROLS.orbitPerPx, dy * CONTROLS.orbitPerPx)
    },
    zoom: (f) => {
      counts.zoom++
      follow.zoomBy(f)
    },
    cameraReset: () => follow.reset(),
    cameraBehind: () => {
      follow.yaw = heading + Math.PI // กล้องกลับไปอยู่หลังตัวละคร
      follow.tilt = 0
    },
    stickRing: (active, x, y, ax, ay) => stickRing.set(active, x, y, ax, ay),
    inputKind: () => hud.wake(),
  })

  // วันฝน/หมอกลง: ดินที่ปลูกไว้เปียกเองตั้งแต่เช้า (ไม่ต้องรดน้ำ)
  if (isWet(weatherToday()))
    for (const [id, p] of state.plots)
      if (p.crop && !p.wet) {
        state.plots.set(id, { ...p, wet: true })
        plotViews.get(id)!.sync(state.plots.get(id)!)
      }
  hud.setZone(zone.name)
  refreshStatus()
  setQuality(opts.quality ?? 'mid')
  applySettings()
  setTool(state.tool)
  refreshItemHud()

  // ---- ลูป ----
  let frames = 0
  let statsAt = -1
  let strength = 0
  const loop = createLoop({
    fixed(dt) {
      // เวลาเดินเฉพาะตอนไม่ได้เปิดเมนู/บทสนทนา (ในอาคารจะหยุดเวลาเมื่อมีฉากภายในในเฟส 5)
      if (!modal()) {
        const tick = advanceClock(state.clock, dt, opts.fast ? CALENDAR.fastMultiplier : 1)
        state.clock = tick.clock
        if (tick.lateHours) {
          const late = addFatigue(state.vitals, ENERGY.lateHourFatigue * tick.lateHours) // ดึกแล้วยังไม่นอน: ล้าทุกชั่วโมง
          state.vitals = late.vitals
          if (late.collapsed) pendingCollapse = true
        }
        if (tick.collapsed) pendingCollapse = true // 05:00 ล้มหลับ
        if (pendingCollapse && !useAnim) passOut()
      }
      // ทิศเดินตามมุมกล้อง; ระหว่างคุย/เปิดเมนู/เล่นท่าใช้เครื่องมือ ห้ามเดิน
      let mx = actions.state.moveX
      let my = actions.state.moveY
      const blocked = modal() || !!useAnim
      strength = blocked ? 0 : Math.min(1, Math.hypot(mx, my))
      let tx = 0
      let tz = 0
      if (strength >= CONTROLS.walkFrom) {
        auto = null
        const fx = -Math.sin(follow.yaw)
        const fz = -Math.cos(follow.yaw)
        const top = speedForStrength(state.running ? 1 : strength)
        mx /= strength
        my /= strength
        tx = (fx * my - fz * mx) * top
        tz = (fz * my + fx * mx) * top
      } else if (auto && !blocked) {
        // เดินไปหาเป้าที่แตะ
        const dx = auto.x - curr.x
        const dz = auto.z - curr.z
        const dist = Math.hypot(dx, dz)
        auto.t += dt
        if (dist <= auto.stop) {
          const then = auto.then
          auto = null
          then()
        } else if (auto.t > CONTROLS.autoWalkTimeout) auto = null
        else {
          tx = (dx / dist) * PLAYER.walkSpeed
          tz = (dz / dist) * PLAYER.walkSpeed
        }
      }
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
      // ท่าใช้เครื่องมือ: ผลเกิดเมื่อเหลือเวลา applyAt แล้วจบท่า
      if (useAnim) {
        useAnim.rem -= dt
        if (useAnim.apply && useAnim.rem <= TOOL_USE.applyAt) {
          const apply = useAnim.apply
          useAnim.apply = null
          apply()
        }
        if (useAnim.rem <= 0) {
          hand.lastUse = simTime
          useAnim = null
        }
      }
      simTime += dt
    },
    frame(alpha, dt, time) {
      actions.update(dt)
      dialogue.update(dt)
      drawn.lerpVectors(prev, curr, alpha)
      player.position.copy(drawn)
      player.rotation.y = heading
      const running = speed > (PLAYER.walkSpeed + PLAYER.runSpeed) / 2
      const clip = useAnim
        ? TOOL_CLIP[useAnim.tool]
        : state.carried
          ? 'hold'
          : running
            ? 'run'
            : speed > 0.25
              ? 'walk'
              : 'idle'
      assets.animate(player, clip, useAnim ? simTime - useAnim.start : time)

      // เครื่องมือในมือ: ขยายเข้าตอนใช้ ค้างไว้ถ้าใช้ต่อเนื่อง หดออกเมื่อหยุดใช้เกิน linger หรือเริ่มวิ่ง
      const wantTool = !!useAnim || (simTime - hand.lastUse < TOOL_USE.linger && !running && !state.carried)
      hand.scale = Math.min(1, Math.max(0, hand.scale + (wantTool ? dt / TOOL_USE.showTime : -dt / TOOL_USE.hideTime)))
      if (hand.scale > 0 || toolObjs.has(state.tool)) {
        const obj = hand.scale > 0 ? toolInHand() : toolObjs.get(state.tool)!
        obj.visible = hand.scale > 0
        obj.scale.setScalar((obj.userData.baseScale as number) * Math.max(0.001, hand.scale))
      }

      for (const f of view.facers) f.rotation.y = Math.atan2(drawn.x - f.position.x, drawn.z - f.position.z)
      for (let i = 0; i < view.animated.length; i++) {
        const a = view.animated[i]
        a.position.y = 0
        assets.animate(a, 'idle', time + i * 1.3)
      }
      for (const pv of plotViews.values()) pv.sway(time)
      for (const g of state.ground) g.obj.rotation.y = time * 0.8
      if (speed > 0.05 || (frames & 7) === 0) refreshTarget()
      arrow.position.y += Math.sin(time * 5) * 0.004
      arrow.rotation.y = time * 2

      follow.update(dt, drawn, physics)
      refreshStatus()
      sky.update(hour(), camera.position)
      sky.sun.target.position.copy(drawn)
      sky.sun.position.add(drawn)
      view.scenery.update(time, tide(hour()))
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

  // หยุดเกมและปล่อยปุ่มที่ค้างเมื่อสลับแท็บ/หมุนจอ/มีสายเข้า
  const releaseAll = () => {
    actions.releaseAll()
    state.running = false
  }
  document.addEventListener('visibilitychange', () => {
    releaseAll()
    if (document.hidden) loop.stop()
    else loop.start()
  })
  window.addEventListener('orientationchange', releaseAll)
  screen.orientation?.addEventListener('change', releaseAll)

  return {
    start: () => loop.start(),
    loop,
    engine,
    /** ข้อมูลสำหรับเทสต์/ดีบัก */
    snapshot() {
      return {
        zone: zone.id,
        zoneSource: zoneSource(zone.id),
        hour: hour(),
        clock: { ...state.clock, time: formatTime(state.clock.minute), ...dateOf(state.clock.dayIndex) },
        weather: weatherToday(),
        wetWeather: isWet(weatherToday()),
        vitals: { ...state.vitals, condition: condition(state.vitals) },
        money: state.money,
        lastReport,
        player: { x: curr.x, y: curr.y, z: curr.z, speed, heading, strength, running: state.running },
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
        seed: state.seed,
        bag: { ...state.bag },
        carried: state.carried?.crop ?? null,
        ground: state.ground.map((g) => ({ id: g.id, crop: g.crop, x: g.x, z: g.z })),
        target: state.target,
        using: useAnim?.tool ?? null,
        toolInHand: hand.scale,
        autoWalk: !!auto,
        dialogue: dialogue.isOpen(),
        panel: panel.isOpen(),
        settings,
        counts: { ...counts },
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
        const node = document.querySelector<HTMLElement>(`[data-label="${l.key}"]`)!
        v.copy(l.position).project(camera)
        return {
          key: l.key,
          text: node.textContent,
          visible: node.style.display !== 'none',
          domX: Number(node.dataset.x),
          domY: Number(node.dataset.y),
          wantX: (v.x * 0.5 + 0.5) * engine.width,
          wantY: (-v.y * 0.5 + 0.5) * engine.height,
        }
      })
    },
    /** พิกัดจอของจุดในโลก (ใช้ให้เทสต์แตะวัตถุในฉาก) */
    project(x: number, y: number, z: number) {
      const v = new THREE.Vector3(x, y, z).project(camera)
      return { x: (v.x * 0.5 + 0.5) * engine.width, y: (-v.y * 0.5 + 0.5) * engine.height }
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
    /** ---- ดีบัก/เทสต์เฟส 2 ---- */
    sleepNow: () => endDay(sleep(state.vitals, state.clock.minute, CALENDAR.wakeMinute), 'sleep'),
    setVitals(energy: number, fatigue: number) {
      state.vitals = { ...state.vitals, energy, fatigue }
    },
    setMoney(amount: number) {
      state.money = amount
    },
    gameState: toGameState,
    saveSlot: (slot: SlotId) => writeSlot(slot, toGameState(), v2Rest),
    loadSlot: async (slot: SlotId) => {
      const info = await readSlot(slot)
      if (info.save) loadSave(info.save)
      return info
    },
    /** ตั้งสถานะแปลงตรง ๆ (เฉพาะเทสต์/ดีบัก) */
    setPlot(id: string, patch: Partial<PlotState>) {
      const p = { ...state.plots.get(id)!, ...patch }
      state.plots.set(id, p)
      plotViews.get(id)!.sync(p)
      refreshTarget()
    },
    teleport(x: number, z: number) {
      teleport(x, z)
      refreshTarget()
    },
    zoomBy: (factor: number) => follow.zoomBy(factor),
    setCamera(yaw: number, tilt: number, zoom: number) {
      follow.yaw = yaw
      follow.tilt = tilt
      follow.zoom = zoom
    },
    releaseInput: releaseAll,
  }
}

export type Game = Awaited<ReturnType<typeof createGame>>
