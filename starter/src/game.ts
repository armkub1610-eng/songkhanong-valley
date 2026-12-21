// ตัวเชื่อมทุกระบบ: sim (กติกา) ↔ render ↔ ui ↔ input (action map เดียว)
import * as THREE from 'three'
import * as assets from './assets/registry'
import { createFollowCamera } from './camera/followCamera'
import { CALENDAR, SEASONS } from './data/calendar'
import { RANCH_ENERGY, RANCH_GEAR, SPECIES, SUPPLIES, type House } from './data/animals'
import { BUILDS, BUILD_DAYS, BURNT, COOKWARE, DELIVERY_DAYS, GREENHOUSE_PLOTS, RECIPE, RECIPES } from './data/home'
import { CONTROLS, SWITCH_SHOW, TOOL_USE, TRAVEL } from './data/controls'
import { ENERGY, MONEY } from './data/energy'
import { CROP } from './data/crops'
import { LEGACY_PLOTS } from './data/farm'
import { TOOLS, type ToolId } from './data/hud'
import { BAG_SIZES, BASKET, ITEMS, START_KIT, baseItem, foodId, itemName } from './data/items'
import { FIXED_DT, PLAYER } from './data/player'
import { CONTENT } from './data/content'
import { FESTIVALS } from './data/festivals'
import { GIFT_REACTION, GIFT_REPEAT, PLAYER_NAME_DEFAULT, type Bubble, type Face } from './data/gifts'
import { SHIPPING, SHOPS, SHOP_STOCK, MEAL_ICON } from './data/shops'
import { BUILDING, VILLAGER, ZONES } from './data/town'
import { VISUAL, type Quality } from './data/visual'
import { WEATHER_NAME, type Weather } from './data/weather'
import { villagerByName } from './data/villagers'
import { createLoop } from './engine/loop'
import { createEngine } from './engine/renderer'
import { createActions } from './input/actions'
import { createPhysics } from './physics/physics'
import { createCrowd } from './render/crowd'
import { createHerd } from './render/herd'
import { createFieldRender, type FieldRender } from './render/fieldView'
import { createPlotView, type PlotView } from './render/plotView'
import { createSky } from './render/sky'
import { createAtmosphere } from './render/atmosphere'
import { iconUrl } from './art/icons'
import { portraitFor } from './art/portraits3d'
import { SOUND } from './data/sound'
import { TEXT_SPEED_NAME, type TextSpeed } from './data/voices'
import { createSound } from './ui/sound'
import { backButton, createTitle, renderCalendar, renderFacts, renderItemGrid, renderMenu, renderPeople, renderPerson, type PersonInfo } from './ui/screens'
import { renderPicks, renderRecipes, togglePick, type Pick } from './ui/kitchen'
import { actionRow, ageText, animalStatus, heartText, renderAnimals } from './ui/ranch'
import { createThumbs } from './render/thumbs'
import { buildZone } from './render/zoneView'
import { brushAnimal, capacity, collect, createRanch, feedHouse, incubate, isAdult, isAway, missingGear, occupancy, petAnimal, playWithDog, renameAnimal, resalePrice, sellAnimal, setOutside, useBreeding, useMedicine, type Animal, type Ranch } from './sim/animals'
import { advanceClock, dateOf, dayIndexOf, formatDate, formatTime, hourOf, type Clock } from './sim/clock'
import { tide } from './sim/daylight'
import { addEffort, addFatigue, collapse, condition, createVitals, sleep, spendForTool, type Wake } from './sim/energy'
import { FACE_BY_HEART, festivalLine, fill, giftLine, romanceLines } from './sim/content'
import { pickFrom, pickLine } from './sim/dialogue'
import { cellAt, cellCenter, cellId, cellOf, cellsAround, createField, migratePlotsToField, packField } from './sim/field'
import { giveGift, heartColor, isBirthday, talkBonus } from './sim/friendship'
import { needHint, plotNeed, sowPlot, useToolOnPlot } from './sim/farm'
import {
  addTool,
  basketCount,
  consumeHand,
  createInventory,
  cycleItem,
  cycleTool,
  emptyBasket,
  holdItem,
  holdTool,
  pickUp,
  removeTool,
  selectTool,
  stowHand,
  takeHand,
  type Inventory,
  type Stack,
} from './sim/inventory'
import { BUILD_ERROR_TEXT, canCook, cook, createHome, hasGreenhouse, hasKitchen, houseLevel, missingTools, nextBuild, pantry, readCookbook, startBuild, store, unstore } from './sim/home'
import { speedForStrength } from './sim/movement'
import { nextMorning, type MorningReport } from './sim/overnight'
import { createPlot, isGreenhousePlot, type PlotState } from './sim/plot'
import { hashSeed } from './sim/rng'
import { createGate, salinity, toggleGate } from './sim/salinity'
import { canEnter, villagersInside, villagersOutside, whereIs } from './sim/schedule'
import { boxValue, canShip, createShipping, pickupIfDue, putInBox } from './sim/shipping'
import { BUY_ERROR_TEXT, buy, buyForHome, buyForRanch, eat, isOpen, shopOffers, shopSign } from './sim/shop'
import { mapZones } from './sim/townMap'
import type { SaveV3 } from './sim/save'
import type { GameState } from './sim/state'
import { isWet, toolCostMultiplier, weatherOn } from './sim/weather'
import { exportSave, importSave, listSlots, readSlot, writeSlot, type SlotId } from './storage/saveStore'
import { createHud, type WheelOption } from './ui/hud'
import { el, type IconName } from './ui/icons'
import { createLabels, type WorldLabel } from './ui/labels'
import { renderMap } from './ui/map'
import { createDialogue, createPanel, createStickRing } from './ui/overlays'
import { loadSettings, saveSettings } from './ui/settings'
import { INTERIOR_PREFIX } from './world/town'
import { arrivalPoint, exitAt, standPoints, zoneKeyOf } from './world/travel'
import type { ZoneData, ZoneExit, ZoneMarker } from './world/types'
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
  /** สัตว์ในคอก (id ใน state.ranch) หรือ 'dog' = ข้าวตัง */
  | { kind: 'animal'; id: string; x: number; z: number }
  | { kind: 'spot'; id: string; x: number; z: number }

interface GroundItem {
  id: string
  stack: Stack
  obj: THREE.Object3D
  x: number
  z: number
}

const FARM_ZONE = ZONES.A.id
const NPC_LABEL_RANGE = 4
const RANGE = { plot: PLAYER.interactRange, npc: 1.85, item: 1.2, animal: 1.4, spot: 1.6 } as const
const TOOL_CLIP: Record<ToolId | 'sow', string> = { hoe: 'hoe', sow: 'sow', can: 'can', sickle: 'sickle', axe: 'axe', hammer: 'hammer', rod: 'rod' }
/** แปลงเดี่ยวนอกไร่ตาราง (ฉากทดลอง): หว่านรอบช่องเป้าที่ห่างไม่เกินนี้ */
const SOW_REACH = 1.6
/** ไร่ตาราง: ช่องเป้าคือช่องที่อยู่หน้าตัวละครระยะนี้ */
const FIELD_REACH = 0.85

export async function createGame(opts: GameOptions = {}) {
  const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
  const hudRoot = document.querySelector<HTMLElement>('#hud')!
  const engine = createEngine(canvas)
  const { scene, camera, renderer } = engine
  const physics = await createPhysics() // รอ Rapier ก่อนเริ่มลูป
  let zone = getZone(opts.zone ?? FARM_ZONE)

  const sky = createSky(scene)
  const air = createAtmosphere(scene, sky)
  let view = buildZone(zone, scene, physics)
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
    /** กระเป๋า เครื่องมือ ของในมือ ตะกร้า (sim/inventory) */
    inventory: createInventory(),
    /** กล่องส่งของ (sim/shipping) */
    shipping: createShipping(),
    /** ประตูน้ำของสวน (sim/salinity) */
    gate: createGate(),
    /** หีบเครื่องมือที่บ้าน */
    chest: [...START_KIT.chest] as string[],
    /** หญ้าแห้งในไซโล */
    hay: 0,
    ranch: createRanch(),
    home: createHome(),
    ground: [] as GroundItem[],
    /** ของที่วางทิ้งไว้ในโซนอื่น (กลับไปโซนนั้นแล้วยังอยู่จนถึงเช้า) */
    groundElsewhere: [] as { zone: string; stack: Stack; x: number; z: number }[],
    /** บทที่แต่ละคนพูดล่าสุด */
    talk: {} as Record<string, { day: number; line: string; face?: Face }>,
    /** วันล่าสุดที่ให้ของขวัญแต่ละคน */
    gifted: {} as Record<string, number>,
    /** ของที่เคยให้ → ระดับความชอบ */
    giftLog: {} as NonNullable<GameState['giftLog']>,
    /** จุดที่จะกลับไปยืนเมื่อออกจากอาคาร */
    returnTo: null as { zone: string; x: number; z: number; facing?: number } | null,
    target: null as Target | null,
    running: false,
  }
  /** ข้อมูลเซฟเดิมรุ่น 2 ที่ระบบยังไม่ได้ใช้ — เก็บไว้เขียนกลับทุกครั้งที่บันทึก */
  let v2Rest: Record<string, unknown> | undefined
  let lastReport: MorningReport | null = null
  const hour = () => hourOf(state.clock)
  const weatherToday = (): Weather => state.forcedWeather ?? weatherOn(state.weatherSeed, state.clock.dayIndex)
  /** ความเค็มของน้ำในร่องสวนตอนนี้ (‰) */
  const saltNow = () => salinity(state.gate, state.clock.dayIndex, state.clock.minute, weatherToday())
  let settings = loadSettings()
  const sound = createSound(() => settings)
  let walked = 0
  let groundSeq = 0
  /** ตัวนับการกระทำ (ใช้ตรวจว่าไม่มีการกดพลาดระหว่างเดินกับกดปุ่ม) */
  const counts = { use: 0, tapScene: 0, orbit: 0, zoom: 0 }

  const plotViews = new Map<string, PlotView>()
  let field: FieldRender | null = null
  // สถานะไร่อยู่ตลอดทั้งเกม ไม่ว่าผู้เล่นจะอยู่โซนไหน; ภาพสร้างเฉพาะของโซนที่ยืนอยู่
  for (const p of createField(state.weatherSeed)) state.plots.set(p.id, p)
  for (const p of GREENHOUSE_PLOTS) state.plots.set(p.id, createPlot(p.id))
  for (const p of zone.plots.filter((x) => !isGreenhousePlot(x.id))) state.plots.set(p.id, { ...createPlot(p.id, p.crop ?? null, p.stage ?? 0, p.tilled, p.wet), debris: p.debris ?? null })
  /** ภาพของช่องหนึ่งช่องตรงกับสถานะล่าสุด */
  const drawPlot = (p: PlotState) => {
    if (cellOf(p.id)) field?.sync(p)
    else plotViews.get(p.id)?.sync(p)
  }
  const plotAt = (id: string): { x: number; z: number } | null => {
    const c = cellOf(id)
    if (c) {
      const [x, z] = cellCenter(c.col, c.row)
      return { x, z }
    }
    return plotViews.get(id)?.position ?? null
  }
  const buildPlotViews = () => {
    field?.dispose()
    field = null
    if (zone.field) {
      field = createFieldRender(view.root)
      for (const p of state.plots.values()) field.sync(p)
    }
    plotViews.clear()
    zone.plots.forEach((p, i) => {
      const pv = createPlotView(p.id, p.at[0], p.at[1], i, view.root)
      pv.sync(state.plots.get(p.id)!)
      plotViews.set(p.id, pv)
    })
  }
  buildPlotViews()

  // คนที่คุยได้: วัตถุหมวด characters ในข้อมูลโซน + ชาวบ้านที่มาตามตารางประจำวัน (sim/schedule)
  type Npc = { id: string; name: string; obj: THREE.Object3D }
  const staticNpcs = (): Npc[] =>
    zone.objects
      .filter((o) => o.category === 'characters')
      .map((o) => ({ id: o.key, name: o.label ?? assets.nameOf('characters', o.id) ?? o.id, obj: view.objects.get(o.key)! }))
  const crowd = createCrowd(() => view.root)
  const npcLabels = new Map<string, WorldLabel>()
  let npcs: Npc[] = staticNpcs()
  let crowdStamp = ''
  const crowdKey = () => `${zone.id}|${state.clock.dayIndex}|${Math.floor(state.clock.minute / TRAVEL.crowdEveryMinutes)}|${weatherToday()}`
  const syncCrowd = () => {
    crowdStamp = crowdKey()
    const key = zoneKeyOf(zone.id)
    const { dayIndex, minute } = state.clock
    const list =
      zone.indoor && zone.building
        ? villagersInside(zone.building, dayIndex, minute, weatherToday())
        : key
          ? villagersOutside(key, dayIndex, minute, weatherToday())
          : []
    const at = standPoints(zone, list.map((v) => v.id))
    const r = crowd.sync(list.map((v) => ({ id: v.id, name: v.name, x: at.get(v.id)![0], z: at.get(v.id)![1] })))
    for (const id of r.removed) {
      labels.remove(`npc:${id}`)
      npcLabels.delete(id)
    }
    for (const m of r.added) npcLabels.set(m.id, labels.add(`npc:${m.id}`, m.name, new THREE.Vector3(), NPC_LABEL_RANGE))
    for (const m of crowd.members) npcLabels.get(m.id)?.position.set(m.obj.position.x, m.height + 0.35, m.obj.position.z)
    npcs = [...staticNpcs(), ...crowd.members]
  }

  // สัตว์ของผู้เล่น: อยู่ในคอกริมสวน (โซนที่มีไร่)
  const herd = createHerd(() => view.root)
  const syncHerd = () => {
    for (const m of herd.members) labels.remove(`animal:${m.id}`)
    herd.sync(zone.field ? state.ranch.animals : [])
    for (const m of herd.members) {
      const a = state.ranch.animals.find((x) => x.id === m.id)!
      labels.add(`animal:${m.id}`, `${a.name} · ${animalStatus(a)}`, new THREE.Vector3(m.obj.position.x, m.height + 0.3, m.obj.position.z), RANGE.animal)
    }
  }
  const setRanch = (next: Ranch) => {
    state.ranch = next
    syncHerd()
  }

  // จุดที่กดใช้ได้: markers ที่มี action + ประตูของอาคารที่เข้าได้
  type Spot = { key: string; at: [number, number]; action: NonNullable<ZoneMarker['action']>; building?: string }
  const spotsOf = (z: ZoneData): Spot[] => [
    ...(z.markers ?? []).filter((m) => m.action).map((m) => ({ key: m.key, at: m.at, action: m.action!, building: m.building })),
    ...z.objects.filter((o) => o.building && o.door).map((o) => ({ key: `door:${o.building}`, at: o.door!, action: 'enter' as const, building: o.building })),
  ]
  let spots = spotsOf(zone)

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

  const toolObjs = new Map<string, THREE.Object3D>()
  const hand = { scale: 0, lastUse: -1e9 }
  /** ท่าใช้เครื่องมือที่กำลังเล่น: rem นับถอยหลังจาก TOOL_USE.duration, apply ถูกเรียกครั้งเดียวที่ applyAt */
  let useAnim: { tool: ToolId | 'sow'; rem: number; start: number; apply: (() => void) | null } | null = null
  let auto: { x: number; z: number; stop: number; then: () => void; t: number } | null = null
  let simTime = 0

  const follow = createFollowCamera(camera)
  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)

  function teleport(x: number, z: number) {
    physics.teleportPlayer(x, z)
    curr.set(x, 0, z)
    prev.copy(curr)
    vel.set(0, 0)
    auto = null
  }

  // ---------- กระเป๋า / ของในมือ / เครื่องมือ ----------
  const inv = () => state.inventory
  /** ของที่ชูเหนือหัว: เฉพาะผลผลิตในมือ (เมล็ดและตะกร้าไม่ชู) */
  let lifted: { id: string; obj: THREE.Object3D } | null = null
  let itemWheel: number[] = []
  let toolWheel: number[] = []
  // ---- สลับแล้วต้องรู้ทันทีว่าถืออะไร (HARVEST_PLAN 3.0): ชูชิ้นใหม่เหนือหัว + ป้ายชื่อ และภาพจริงบนปุ่ม ----
  const ownThumbs = createThumbs()
  // ภาพไอคอนของชิ้น: ใช้ของ registry (ฝั่งกราฟิก) ก่อน; ชิ้นที่ยังเป็นกล่องชั่วคราวใช้ภาพเรนเดอร์ของเราแทน
  const thumbs = { get: (category: string, id: string) => assets.icon(category, id) || (category === 'seeds' && assets.icon('harvest', id)) || ownThumbs.get(category, id) }
  /** หมวดและ id ใน registry ของของชิ้นหนึ่ง */
  const assetOf = (itemId: string): [string, string] =>
    ITEMS[itemId]?.kind === 'crop' ? ['harvest', itemId] : ITEMS[itemId]?.kind === 'food' ? ['food', itemId.slice(5)] : ITEMS[itemId]?.kind === 'pantry' || ITEMS[itemId]?.kind === 'material' ? ['supplies', itemId] : ITEMS[itemId]?.kind === 'forage' ? ['forage', itemId] : ITEMS[itemId]?.kind === 'product' ? ['products', baseItem(itemId)] : itemId === BASKET.id ? ['gear', itemId] : ITEMS[itemId]?.kind === 'seed' ? ['seeds', itemId.replace('seed:', '')] : ['props', itemId]
  /** เบ็ดอยู่หมวด gear ใน registry เครื่องมืออื่นอยู่หมวด tools */
  const toolAsset = (id: string): [string, string] => (id === 'rod' ? ['gear', 'rod'] : ['tools', id])
  const pic = (src: string) => el('img', { src, alt: '', className: 'hud-pic' })
  const shortName = (itemId: string) => (ITEMS[itemId]?.kind === 'seed' ? 'เมล็ด' : itemName(itemId))
  let show: { kind: 'tool' | 'item'; id: string; label: string; obj: THREE.Object3D | null; t: number; at: THREE.Vector3 } | null = null
  let showHeld = false
  const endShow = () => {
    if (!show) return
    if (show.obj) {
      show.obj.removeFromParent()
      assets.dispose(show.obj.children[0])
      const halo = show.obj.children[1] as THREE.Mesh | undefined
      halo?.geometry.dispose()
      ;(halo?.material as THREE.Material | undefined)?.dispose()
    }
    labels.remove('show')
    show = null
  }
  /** เริ่มโชว์ชิ้นล่าสุด (สลับรัว = ตัดของเดิมทิ้งทันที) */
  const startShow = (kind: 'tool' | 'item', id: string | null, label: string) => {
    endShow()
    let obj: THREE.Object3D | null = null
    // ผลผลิตในมือชูเหนือหัวอยู่แล้ว (lifted) จึงโชว์เฉพาะป้ายชื่อ; มือเปล่าก็เช่นกัน
    if (id && !(kind === 'item' && ITEMS[id]?.kind === 'crop')) {
      // จัดให้ทุกชิ้นสูงเท่ากันและตั้งอยู่เหนือหัวพอดี (ชิ้นเล็กอย่างเคียวก็เห็นชัด)
      const model = kind === 'tool' ? assets.make(...toolAsset(id)) : assets.make(...assetOf(id))
      const box = new THREE.Box3().setFromObject(model)
      const size = box.getSize(new THREE.Vector3())
      const c = box.getCenter(new THREE.Vector3())
      const fit = SWITCH_SHOW.size / Math.max(size.x, size.y, size.z, 0.01)
      model.position.sub(c).multiplyScalar(fit)
      model.scale.multiplyScalar(fit)
      obj = new THREE.Group()
      obj.add(model)
      // แผ่นสว่างด้านหลัง: ให้อ่านรูปทรงออกบนฉากหลังทุกสี
      const halo = new THREE.Mesh(
        new THREE.CircleGeometry(SWITCH_SHOW.size * 0.66, 28),
        new THREE.MeshBasicMaterial({ color: SWITCH_SHOW.haloColor, transparent: true, opacity: SWITCH_SHOW.haloOpacity, depthWrite: false }),
      )
      halo.rotation.y = -SWITCH_SHOW.turn
      halo.position.set(0.3 * Math.sin(SWITCH_SHOW.turn), 0, -0.3 * Math.cos(SWITCH_SHOW.turn))
      obj.add(halo)
      obj.userData.showScale = 1
      obj.scale.setScalar(0.001)
      obj.position.set(0, playerHeight + SWITCH_SHOW.lift + SWITCH_SHOW.size / 2, 0)
      player.add(obj)
    }
    const at = new THREE.Vector3()
    labels.add('show', label, at)
    hud.wake() // ปุ่มกลับมาชัดให้เห็นภาพชิ้นใหม่บนปุ่มด้วย
    show = { kind, id: id ?? '', label, obj, t: 0, at }
  }
  const showTool = () => {
    const t = inv().handTool
    startShow('tool', t, t ? (TOOLS.find((x) => x.id === t)?.label ?? t) : 'ไม่มีเครื่องมือ')
  }
  const showItem = () => {
    const h = inv().handItem
    startShow('item', h?.id ?? null, h ? `${itemName(h.id)}${h.count > 1 ? ` ×${h.count}` : ''}` : 'มือเปล่า')
  }
  const iconOf = (id: string): IconName => (ITEMS[id]?.kind === 'seed' ? 'seed' : ITEMS[id]?.kind === 'basket' ? 'bag' : 'crop')
  const refreshInventoryHud = () => {
    const h = inv().handItem
    const want = h && ITEMS[h.id]?.kind === 'crop' ? h.id : null
    if (want !== (lifted?.id ?? null)) {
      if (lifted) assets.dispose(lifted.obj)
      lifted = null
      if (want) {
        const obj = assets.make('harvest', want)
        obj.position.set(0, playerHeight + 0.2, 0)
        player.add(obj)
        lifted = { id: want, obj }
      }
    }
    if (!h) hud.setItem('มือเปล่า', 'hand', '#9aa39c', 0)
    else hud.setItem(itemName(h.id), iconOf(h.id), ITEMS[h.id]?.color ?? '#e0b23c', h.id === BASKET.id ? basketCount(inv()) : h.count)
    hud.setThumb('item', h ? thumbs.get(...assetOf(h.id)) : null, h ? shortName(h.id) : 'ว่าง')
    hud.setCarrying(!!h)
    itemWheel = inv().items.map((st, i) => (st ? i : -1)).filter((i) => i >= 0)
    hud.setItemOptions(
      itemWheel.map<WheelOption>((i) => {
        const st = inv().items[i]!
        return { label: `${itemName(st.id)} ×${st.count}`, icon: iconOf(st.id), color: ITEMS[st.id]?.color }
      }),
    )
    const tool = inv().handTool as ToolId | null
    for (const [id, obj] of toolObjs) if (id !== tool) obj.visible = false
    hud.setTool(tool)
    hud.setThumb('tool', tool ? thumbs.get(...toolAsset(tool)) : null, tool ? (TOOLS.find((x) => x.id === tool)?.short ?? '') : 'ไม่มี')
    toolWheel = inv().tools.map((t, i) => (t ? i : -1)).filter((i) => i >= 0)
    hud.setToolOptions(
      toolWheel.map<WheelOption>((i) => {
        const t = inv().tools[i] as ToolId
        return { label: TOOLS.find((x) => x.id === t)?.label ?? t, icon: t }
      }),
    )
  }
  const setInventory = (next: Inventory) => {
    const toolChanged = next.handTool !== state.inventory.handTool
    state.inventory = next
    if (toolChanged) hand.scale = 0
    refreshInventoryHud()
    refreshTarget()
  }
  const handName = () => (inv().handItem ? itemName(inv().handItem!.id) : 'มือเปล่า')
  /** ปุ่มเก็บ: ของในมือเข้ากระเป๋า — คืน false ถ้ามือเปล่า */
  const stow = () => {
    const h = inv().handItem
    if (!h) return false
    const r = stowHand(inv())
    setInventory(r.inv)
    hud.toast(r.ok ? `เก็บ${itemName(h.id)}เข้ากระเป๋า` : 'กระเป๋าเต็ม ของยังอยู่ในมือ')
    return true
  }
  /** วางของในมือลงพื้นตรงหน้า (กดปุ่มเก็บค้างแล้วปล่อย) */
  const place = () => {
    const h = inv().handItem
    if (!h) return
    if (h.id === BASKET.id && basketCount(inv()) > 0) return hud.toast('เทของในตะกร้าลงกล่องส่งของก่อน')
    const t = takeHand(inv())
    const x = curr.x + Math.sin(heading) * 0.9
    const z = curr.z + Math.cos(heading) * 0.9
    dropOnGround(t.stack!, x, z)
    setInventory(t.inv)
    hud.toast(`วาง${itemName(h.id)}ลงพื้น`)
  }
  const dropOnGround = (stack: Stack, x: number, z: number) => {
    const obj = ['product', 'food', 'pantry', 'forage', 'material'].includes(ITEMS[stack.id]?.kind ?? '') ? assets.make(...assetOf(stack.id)) : ITEMS[stack.id]?.kind === 'crop' ? assets.make('harvest', stack.id) : assets.make(stack.id === BASKET.id ? 'gear' : 'seeds', stack.id.replace('seed:', ''))
    obj.position.set(x, 0.05, z)
    view.root.add(obj)
    state.ground.push({ id: `g${++groundSeq}`, stack, obj, x, z })
  }
  const nextItem = () => {
    setInventory(cycleItem(inv()))
    hud.toast(handName())
    showItem()
  }
  const pickItemSlot = (slot: number) => {
    setInventory(holdItem(inv(), slot))
    hud.toast(handName())
    showItem()
  }
  const nextTool = () => {
    setInventory(cycleTool(inv()))
    showTool()
  }
  const setTool = (tool: ToolId) => {
    setInventory(selectTool(inv(), tool))
    showTool()
  }
  const toolInHand = () => {
    const id = inv().handTool!
    let obj = toolObjs.get(id)
    if (!obj) {
      obj = assets.make(...toolAsset(id))
      assets.hold(player, obj)
      obj.userData.baseScale = obj.scale.x
      toolObjs.set(id, obj)
    }
    return obj
  }

  // ---------- เป้าตรงหน้า ----------
  const findTarget = (): Target | null => {
    let best: Target | null = null
    let bestD = Infinity
    const consider = (t: Target, range: number, bias = 0) => {
      const d = Math.hypot(t.x - curr.x, t.z - curr.z)
      if (d <= range && d - bias < bestD) {
        bestD = d - bias
        best = t
      }
    }
    // ลำดับความสำคัญ: ของบนพื้น → คนหรือจุดใช้งาน (เอาอันที่ใกล้กว่า) → แปลง
    for (const g of state.ground) consider({ kind: 'item', id: g.id, x: g.x, z: g.z }, RANGE.item)
    if (best) return best
    for (const n of npcs) consider({ kind: 'npc', id: n.id, x: n.obj.position.x, z: n.obj.position.z }, RANGE.npc, 0.3) // คนยืนชิดประตู/ป้าย ให้คุยกับคนก่อน
    for (const m of herd.members) consider({ kind: 'animal', id: m.id, x: m.obj.position.x, z: m.obj.position.z }, RANGE.animal)
    const dog = view.objects.get('dog')
    if (dog) consider({ kind: 'animal', id: 'dog', x: dog.position.x, z: dog.position.z }, RANGE.animal)
    for (const m of spots) consider({ kind: 'spot', id: m.key, x: m.at[0], z: m.at[1] }, RANGE.spot)
    if (best) return best
    for (const pv of plotViews.values()) consider({ kind: 'plot', id: pv.id, x: pv.position.x, z: pv.position.z }, RANGE.plot)
    if (best || !field) return best
    // ไร่ตาราง: ช่องหน้าตัวละคร (ยืนชิดขอบไร่หันออกนอกไร่ = ช่องที่ยืนอยู่)
    const c = cellAt(curr.x + Math.sin(heading) * FIELD_REACH, curr.z + Math.cos(heading) * FIELD_REACH) ?? cellAt(curr.x, curr.z)
    return c ? cellTarget(c.col, c.row) : null
  }
  const cellTarget = (col: number, row: number): Target => {
    const [x, z] = cellCenter(col, row)
    return { kind: 'plot', id: cellId(col, row), x, z }
  }
  const useIconFor = (t: Target | null): IconName => {
    if (!t) return 'hand'
    if (t.kind === 'npc') return 'talk'
    if (t.kind === 'item' || t.kind === 'spot' || t.kind === 'animal') return 'hand'
    // แปลง: แสดงเครื่องมือที่แปลงต้องการ (ถ้าไม่ตรงกับที่ถือ ผู้เล่นจะเห็นว่าต้องสลับเป็นอะไร)
    const need = plotNeed(state.plots.get(t.id)!)
    return need === 'sow' ? 'seed' : (need ?? (inv().handTool as ToolId | null) ?? 'hand')
  }
  const refreshTarget = () => {
    const t = modal() ? null : findTarget()
    state.target = t
    ring.visible = arrow.visible = !!t
    if (t) {
      const s = t.kind === 'plot' ? (field ? 0.72 : 1) : t.kind === 'spot' ? 1 : t.kind === 'npc' || t.kind === 'animal' ? 0.75 : 0.5
      ring.scale.setScalar(s)
      ring.position.set(t.x, 0.15, t.z)
      arrow.position.set(t.x, t.kind === 'npc' ? playerHeight + 0.45 : t.kind === 'plot' || t.kind === 'animal' ? 1.5 : 0.9, t.z)
    }
    const useIcon = useIconFor(t)
    hud.setUseIcon(useIcon)
    // ปุ่มใช้: ถ้าสิ่งที่จะทำคือใช้เครื่องมือหรือหว่านเมล็ด แสดงภาพจริงของชิ้นนั้น
    const h = inv().handItem
    hud.setThumb('use', TOOLS.some((x) => x.id === useIcon) ? thumbs.get(...toolAsset(useIcon)) : useIcon === 'seed' && h ? thumbs.get(...assetOf(h.id)) : null)
  }

  // ---------- การกระทำ ----------
  let title: { close(): void } | null = null
  const modal = () => !!title || dialogue.isOpen() || panel.isOpen()
  const startUse = (tool: ToolId | 'sow', apply: () => void) => {
    useAnim = {
      tool,
      rem: TOOL_USE.duration,
      start: simTime,
      apply: () => {
        sound.sfx(tool === 'sow' ? 'brush' : tool)
        const x = curr.x + Math.sin(heading) * FIELD_REACH
        const z = curr.z + Math.cos(heading) * FIELD_REACH
        if (tool === 'can') air.burst('splash', x, 0.3, z)
        else if (tool === 'hoe' || tool === 'hammer' || tool === 'axe') air.burst('dust', x, 0.2, z)
        apply()
      },
    }
    hand.lastUse = simTime
    vel.set(0, 0)
  }
  const faceTo = (x: number, z: number) => {
    heading = Math.atan2(x - curr.x, z - curr.z)
  }
  // ---------- คุย / ให้ของขวัญ / สีหน้า / ฟองอารมณ์ (CAST_AND_TOWN 5, 5.1) ----------
  const playerName = () => PLAYER_NAME_DEFAULT
  /** สั่งเปลี่ยนสีหน้าของโมเดล 3D ผ่าน registry (userData.face เป็นแผ่นหน้าของโมเดล ห้ามเขียนทับ) */
  let faced: THREE.Object3D | null = null
  const setFace = (obj: THREE.Object3D, face: Face) => {
    assets.setExpression(obj, face)
    faced = face === 'normal' ? null : obj
  }
  const lookOf = (def: (typeof VILLAGER)[string], face: Face) => {
    const p = portraitFor(def.id, face)
    return {
      face,
      portrait: p?.url,
      fullBody: p ? !p.bust : false,
      voice: def.id,
      heart: def.candidate ? heartColor(state.hearts[def.id] ?? 0) : undefined,
    }
  }
  let emote: { bubble: Bubble; t: number; group: THREE.Group } | null = null
  const clearEmote = () => {
    if (emote) assets.disposeEmote(emote.group)
    emote = null
  }
  /** ฟองอารมณ์ 3D เหนือหัวจาก registry (burst = หัวใจลอยตอนชอบมาก) */
  const showEmote = (obj: THREE.Object3D, bubble: Bubble) => {
    clearEmote()
    emote = { bubble, t: 0, group: assets.emote(obj, bubble === 'surprise' ? 'exclaim' : bubble, bubble === 'heart') }
  }
  const festivalToday = () => {
    const d = dateOf(state.clock.dayIndex)
    return FESTIVALS.find((f) => f.season === d.season && f.day === d.day) ?? null
  }
  const talkTo = (def: (typeof VILLAGER)[string], obj: THREE.Object3D) => {
    const today = state.clock.dayIndex
    const seen = state.talk[def.id]
    const first = seen?.day !== today
    let line = first ? '' : seen!.line
    let face: Face = first ? 'normal' : (seen!.face ?? 'normal')
    if (first) {
      const f = talkBonus({ points: state.hearts, gifted: state.gifted }, def.id, true) // คุยครั้งแรกของวัน
      state.hearts = f.points
      // ลำดับเลือกบท: (ฉากเนื้อเรื่อง/หัวใจ — เฟส 9) → วันเกิด → เทศกาลวันนี้ → ฤดู × ระดับหัวใจ (คู่จีบ) → อากาศ/ที่ทำงาน/ทั่วไป
      // คุยครั้งแรกในชีวิตได้บทเดิมของเกมต้นฉบับเสมอ; บทจาก docs/content เท่านั้น ไม่มีบทก็ข้ามไปชุดถัดไป
      const fest = festivalToday()
      const romance = CONTENT.romance[def.id]
      if (seen) {
        if (romance && isBirthday(def.id, today)) {
          line = romance.birthday
          face = FACE_BY_HEART[heartColor(state.hearts[def.id] ?? 0)]
        }
        else if (fest) line = festivalLine(CONTENT, fest.id, def.id) ?? ''
        if (!line && romance) {
          const pick = pickFrom(romanceLines(CONTENT, def.id, dateOf(today).season, heartColor(state.hearts[def.id] ?? 0)), def.id, today, state.weatherSeed, seen.line)
          if (pick) {
            line = pick.text
            face = pick.face
          }
        }
      }
      if (!line) {
        const activity = whereIs(def, today, state.clock.minute, weatherToday()).activity
        line = pickLine(def.id, { dayIndex: today, weather: weatherToday(), activity, met: !!seen, lastLine: seen?.line, seed: state.weatherSeed })
      }
      state.talk[def.id] = { day: today, line, face }
    }
    setFace(obj, face)
    dialogue.open(def.name, def.role, [fill(line, playerName())], lookOf(def, face))
    hud.setModal(true)
  }
  /** กล่องยืนยันก่อนให้ของ */
  const askGift = (def: (typeof VILLAGER)[string], obj: THREE.Object3D, itemId: string) => {
    panel.open(
      `ให้${itemName(itemId)}กับ${def.name}?`,
      (body) => {
        const yes = el('button', { type: 'button', textContent: 'ให้', testid: 'gift-yes' })
        yes.addEventListener('click', () => {
          panel.close()
          doGift(def, obj, itemId)
        })
        const talk = el('button', { type: 'button', textContent: 'แค่คุย', testid: 'gift-talk' })
        talk.addEventListener('click', () => {
          panel.close()
          talkTo(def, obj)
        })
        body.append(el('div', { className: 'gift-actions' }, [yes, talk]))
      },
      true,
    )
    hud.setModal(true)
  }
  const doGift = (def: (typeof VILLAGER)[string], obj: THREE.Object3D, itemId: string) => {
    const r = giveGift({ points: state.hearts, gifted: state.gifted }, def.id, baseItem(itemId), state.clock.dayIndex)
    state.hearts = r.friendship.points
    state.gifted = r.friendship.gifted
    if (r.taken) setInventory(consumeHand(inv()))
    if (r.taken && r.level) state.giftLog[def.id] = { ...state.giftLog[def.id], [baseItem(itemId)]: r.level }
    setFace(obj, r.face)
    showEmote(obj, r.bubble)
    if (r.pose) assets.animate(obj, r.pose, 0)
    if (r.taken) sound.sfx(r.delta < 0 ? 'cancel' : 'confirm')
    lastGift = { to: def.id, item: itemId, level: r.level, delta: r.delta, face: r.face, bubble: r.bubble, birthday: r.birthday }
    // บทตอบรับ: ให้ซ้ำ = บทตามเอกสาร; คู่จีบ = docs/content/romance, คนอื่น = docs/content/gifts.json; ไม่มีบท → แจ้งผลสั้น ๆ ไม่แต่งบทแทน
    const text = !r.taken ? GIFT_REPEAT.line : (giftLine(CONTENT, def.id, r.level!) ?? '')
    if (text) {
      dialogue.open(def.name, def.role, [fill(text, playerName())], lookOf(def, r.face))
      hud.setModal(true)
    } else hud.toast(`ให้${itemName(itemId)}กับ${def.name}แล้ว · ${GIFT_REACTION[r.level!].label}`)
    refreshTarget()
  }
  let lastGift: { to: string; item: string; level: string | null; delta: number; face: Face; bubble: Bubble; birthday: boolean } | null = null
  const actOn = (t: Target) => {
    if (t.kind === 'npc') {
      const npc = npcs.find((n) => n.id === t.id)!
      faceTo(t.x, t.z)
      const def = VILLAGER[npc.id]
      if (def) {
        // มือถือของที่ให้เป็นของขวัญได้ (ผลผลิต ดอกไม้) → ถามก่อนว่าจะให้ไหม กันกดพลาด
        const h = inv().handItem
        const kind = h ? ITEMS[h.id]?.kind : undefined
        if (h && (kind === 'crop' || kind === 'flower' || kind === 'product' || kind === 'food' || kind === 'forage')) askGift(def, npc.obj, h.id)
        else talkTo(def, npc.obj)
        refreshTarget()
        return
      } else {
        const v = villagerByName(npc.name)
        dialogue.open(npc.name, v?.role ?? '', [v?.line ?? '…'])
      }
      hud.setModal(true)
      refreshTarget()
      return
    }
    if (t.kind === 'item') {
      const i = state.ground.findIndex((g) => g.id === t.id)
      const g = state.ground[i]
      const r = pickUp(inv(), g.stack.id, g.stack.count)
      if (r.left === g.stack.count) return hud.toast('มือและกระเป๋าเต็ม')
      if (r.left > 0) g.stack = { id: g.stack.id, count: r.left }
      else {
        state.ground.splice(i, 1)
        assets.dispose(g.obj)
      }
      setInventory(r.inv)
      sound.sfx('click')
      return
    }
    if (t.kind === 'animal') {
      faceTo(t.x, t.z)
      return t.id === 'dog' ? playDog() : tendAnimal(t.id)
    }
    if (t.kind === 'spot') return useSpot(t.id)
    const p = state.plots.get(t.id)!
    const need = plotNeed(p)
    if (!need) return hud.toast('กำลังโต รอให้สุกก่อน')
    const cost = toolCostMultiplier(weatherToday())
    const setPlot = (id: string, next: PlotState) => {
      state.plots.set(id, next)
      drawPlot(next)
    }
    if (need === 'sow') {
      // หว่าน: ต้องถือเมล็ดไว้ในมือ — หว่านทีเดียวได้ทุกช่องที่ไถแล้วในระยะ 3×3 รอบช่องเป้า (ใช้เมล็ดช่องละ 1)
      const h = inv().handItem
      const def = h ? ITEMS[h.id] : undefined
      if (!h || def?.kind !== 'seed' || !def.crop) return hud.toast(needHint('sow'))
      const crop = def.crop
      const season = dateOf(state.clock.dayIndex).season
      const first = sowPlot(p, crop, season)
      if (!first.ok) return hud.toast(first.message)
      faceTo(t.x, t.z)
      const spend = spendForTool(state.vitals, 'sow', cost)
      state.vitals = spend.vitals
      if (spend.strained && !spend.collapsed) hud.toast('หมดแรงแล้ว ฝืนทำจะล้าสะสม')
      startUse('sow', () => {
        if (spend.collapsed) pendingCollapse = true
        const around = cellOf(t.id)
          ? cellsAround(t.id)
          : [...plotViews.values()]
              .filter((pv) => Math.abs(pv.position.x - t.x) <= SOW_REACH && Math.abs(pv.position.z - t.z) <= SOW_REACH)
              .sort((a, b) => Math.hypot(a.position.x - t.x, a.position.z - t.z) - Math.hypot(b.position.x - t.x, b.position.z - t.z))
              .map((pv) => pv.id)
        let sown = 0
        for (const id of around) {
          if (!inv().handItem || inv().handItem!.id !== h.id) break
          const r = sowPlot(state.plots.get(id)!, crop, season)
          if (!r.ok) continue
          setPlot(id, r.plot)
          setInventory(consumeHand(inv()))
          sown++
        }
        hud.toast(sown > 1 ? `ปลูก${CROP[crop].name} ${sown} ช่อง` : first.message)
        refreshTarget()
      })
      return
    }
    if (inv().handTool !== need) return hud.toast(needHint(need))
    // เก็บผล: ต้องมีที่รับ (มือ/กระเป๋า/ตะกร้า) ก่อนลงเคียว (หญ้าเข้าไซโล ต้นเหี่ยวตัดทิ้งได้เลย)
    const yields = need === 'sickle' && p.crop && !p.withered && CROP[p.crop]?.kind !== 'fodder'
    if (yields && pickUp(inv(), p.crop!).left > 0) return hud.toast('มือและกระเป๋าเต็ม เก็บของหรือใส่กล่องส่งของก่อน')
    faceTo(t.x, t.z)
    const tool = need
    // หักพลังตามเครื่องมือ (ฝน/หมอกเปลืองขึ้น); พลังหมดแล้วฝืน = ความล้าสะสม ถึง 100 หมดสติ
    const spend = spendForTool(state.vitals, tool, cost)
    state.vitals = spend.vitals
    if (spend.strained && !spend.collapsed) hud.toast('หมดแรงแล้ว ฝืนทำจะล้าสะสม')
    startUse(tool, () => {
      if (spend.collapsed) pendingCollapse = true
      const salt = saltNow()
      const r = useToolOnPlot(state.plots.get(t.id)!, tool, salt)
      setPlot(t.id, r.plot)
      let message = r.message
      if (tool === 'can' && r.ok && r.plot.crop && salt > (CROP[r.plot.crop]?.saltLimit ?? 99))
        message = `รดแล้ว แต่น้ำเค็ม ${salt}‰ เกินที่${CROP[r.plot.crop].name}ทนได้ วันนี้จะไม่โต` // บอกเหตุผลให้ผู้เล่นรู้ในเกม
      if (r.hay) {
        state.hay += r.hay
        message += ` (ไซโล ${state.hay})`
      }
      if (r.item === 'wood') {
        state.home = { ...state.home, wood: state.home.wood + (r.itemCount ?? 1) }
        message += ` · กองไม้ ${state.home.wood}`
      } else if (r.item) {
        air.burst('sparkle', t.x, 0.6, t.z)
        const got = pickUp(inv(), r.item, r.itemCount ?? 1)
        setInventory(got.inv)
        if (got.where === 'bag') message += ' · เก็บเข้ากระเป๋า'
        else if (got.where === 'basket') message += ` · ใส่ตะกร้า (${basketCount(got.inv)}/${BASKET.capacity})`
        else if (got.where === 'none') message += ' · มือและกระเป๋าเต็ม ของหล่นหาย'
      }
      hud.toast(message)
      refreshTarget()
    })
  }
  // ---------- สัตว์เลี้ยง ----------
  const animalIcon = (a: Animal) => thumbs.get('animals', SPECIES[a.kind].asset[isAdult(a) ? 'adult' : 'baby'])
  const playDog = () => {
    if (state.ranch.dog.played) return hud.toast('วันนี้เล่นกับข้าวตังแล้ว')
    setRanch(playWithDog(state.ranch))
    sound.sfx('confirm')
    hud.toast(`เล่นกับข้าวตัง · ${heartText(state.ranch.dog.heart)}`)
  }
  /** งานที่ใช้แรง (รีดนม ตัดขน แปรง) */
  const ranchEffort = () => {
    const s = addEffort(state.vitals, RANCH_ENERGY)
    state.vitals = s.vitals
    if (s.collapsed) pendingCollapse = true
    refreshStatus()
  }
  /** กดใช้กับสัตว์: ทำสิ่งที่ควรทำที่สุดให้เลย (เก็บผลผลิต → ลูบ → แปรง) ไม่มีอะไรทำแล้วหรือป่วย = เปิดการ์ด */
  const tendAnimal = (id: string) => {
    const a = state.ranch.animals.find((x) => x.id === id)
    if (!a) return
    if (a.sickDays > 0) return openAnimal(id)
    if (a.ready) {
      const gear = missingGear(state.ranch, a)
      if (!gear) {
        const got = collect(state.ranch, id)!
        const r = pickUp(inv(), got.item, 1)
        if (r.left) return hud.toast('มือและกระเป๋าเต็ม')
        setRanch(got.ranch)
        setInventory(r.inv)
        if (a.kind !== 'hen') ranchEffort()
        sound.sfx('confirm')
        return hud.toast(`ได้${itemName(got.item)}จาก${a.name}`)
      }
      if (a.petted) return hud.toast(`ต้องมี${RANCH_GEAR[gear].name}ก่อน ซื้อได้ที่อู่ช่างบูรณ์`)
    }
    if (!a.petted) {
      setRanch(petAnimal(state.ranch, id))
      sound.sfx('confirm')
      return hud.toast(`ลูบ${a.name} · ${heartText(state.ranch.animals.find((x) => x.id === id)!.heart)}`)
    }
    if (state.ranch.gear.brush && !a.brushed && a.kind !== 'hen') {
      setRanch(brushAnimal(state.ranch, id))
      ranchEffort()
      sound.sfx('confirm')
      return hud.toast(`แปรงขนให้${a.name} · ${heartText(state.ranch.animals.find((x) => x.id === id)!.heart)}`)
    }
    openAnimal(id)
  }
  /** การ์ดรายตัว; atPen = เปิดจากคอก (ทำงานได้) ไม่ใช่จากเมนู (ดูอย่างเดียว) */
  const openAnimal = (id: string, atPen = true, confirmSell = false) => {
    const a = state.ranch.animals.find((x) => x.id === id)
    if (!a) return openRanch(atPen)
    panel.open(a.name, (body) => {
      body.append(backButton(() => openRanch(atPen), '‹ คอก'))
      renderFacts(body, [
        { icon: animalIcon(a), label: SPECIES[a.kind].name, value: ageText(a) },
        { icon: iconUrl('happy'), label: 'หัวใจ', value: heartText(a.heart), testid: 'animal-heart' },
        { icon: iconUrl('hay') || iconUrl('farm'), label: 'วันนี้', value: animalStatus(a), testid: 'animal-status' },
      ])
      if (!atPen || isAway(a)) return
      const act = (next: Ranch | null, ok: string, no: string) => {
        if (!next) return hud.toast(no)
        setRanch(next)
        sound.sfx('confirm')
        hud.toast(ok)
        openAnimal(id)
      }
      const name = el('input', { type: 'text', maxLength: 16, value: a.name, testid: 'animal-name' })
      name.setAttribute('aria-label', 'ชื่อสัตว์')
      name.addEventListener('change', () => {
        setRanch(renameAnimal(state.ranch, id, name.value))
        openAnimal(id)
      })
      body.append(el('label', {}, ['ชื่อ', name]))
      const s = state.ranch.supplies
      const buttons = []
      if (a.sickDays > 0) buttons.push({ id: 'animal-cure', label: `ใช้ยา (มี ${s.medicine})`, run: () => act(useMedicine(state.ranch, id), `${a.name}หายป่วยแล้ว`, 'ไม่มียาสัตว์ ซื้อได้ที่ร้านในทุ่งลมใต้') })
      if ((a.kind === 'cow' || a.kind === 'sheep') && isAdult(a) && a.pregnant === null)
        buttons.push({ id: 'animal-breed', label: `ผสมพันธุ์ (ยา ${s.breeding})`, run: () => act(useBreeding(state.ranch, id), `${a.name}ตั้งท้องแล้ว`, s.breeding ? 'ยังผสมไม่ได้: ป่วยอยู่หรือคอกเต็ม' : 'ไม่มียาบำรุงแม่พันธุ์ ซื้อได้ที่คอกบัวผัน') })
      if (resalePrice(a) > 0)
        buttons.push({
          id: 'animal-sell',
          label: confirmSell ? `ยืนยันขาย${a.name}` : `ขายคืน ${resalePrice(a)} ฿`,
          run: () => {
            if (!confirmSell) return openAnimal(id, true, true)
            const r = sellAnimal(state.ranch, id)
            if (!r) return hud.toast('ตัวที่ป่วยหรือตั้งท้องขายไม่ได้')
            state.money += r.paid
            setRanch(r.ranch)
            refreshStatus()
            hud.toast(`ขาย${a.name}แล้ว ได้ ${r.paid} ฿`)
            openRanch()
          },
        })
      body.append(actionRow(buttons))
    })
    hud.setModal(true)
  }
  /** สมุดคอก: ให้อาหาร ปล่อย/ต้อนกลับ ตู้ฟัก และรายชื่อสัตว์ */
  const openRanch = (atPen = true) => {
    const r = state.ranch
    panel.open('คอกสัตว์', (body) => {
      if (!atPen) body.append(backButton(openMenu))
      const of = (h: House) => r.animals.filter((a) => SPECIES[a.kind].house === h && !isAway(a))
      const barn = [...of('barn'), ...of('stable')]
      renderFacts(body, [
        { icon: thumbs.get('gear', SUPPLIES.chickenfeed.icon), label: SUPPLIES.chickenfeed.name, value: String(r.supplies.chickenfeed), testid: 'stock-chickenfeed' },
        { icon: thumbs.get('gear', SUPPLIES.hay.icon), label: SUPPLIES.hay.name, value: String(state.hay), testid: 'stock-hay' },
      ])
      body.append(el('p', { textContent: `เล้า ${occupancy(r, 'coop')}/${capacity(r, 'coop')} · โรงนา ${occupancy(r, 'barn')}/${capacity(r, 'barn')}${r.incubator.length ? ` · ฟักไข่อยู่ ${r.incubator.length} ฟอง` : ''}`, testid: 'ranch-room' }))
      if (atPen) {
        const buttons = []
        if (r.animals.length)
          buttons.push({
            id: 'ranch-feed',
            label: 'ให้อาหารทุกตัว',
            run: () => {
              const hens = feedHouse(state.ranch, 'coop', state.ranch.supplies.chickenfeed)
              const cows = feedHouse(hens.ranch, 'barn', state.hay)
              const horse = feedHouse(cows.ranch, 'stable', state.hay - cows.used)
              state.hay -= cows.used + horse.used
              const next = { ...horse.ranch, supplies: { ...horse.ranch.supplies, chickenfeed: horse.ranch.supplies.chickenfeed - hens.used } }
              setRanch(next)
              const fed = hens.used + cows.used + horse.used
              const hungry = next.animals.filter((a) => !a.fed && !isAway(a)).length
              hud.toast(hungry ? `ให้อาหาร ${fed} ตัว · อาหารไม่พออีก ${hungry} ตัว` : fed ? `ให้อาหารครบ ${fed} ตัว` : 'กินกันครบแล้ว')
              if (fed) sound.sfx('confirm')
              openRanch()
            },
          })
        const flock = (house: House, list: Animal[], label: string) => {
          if (!list.length) return
          const out = list.some((a) => a.outside)
          buttons.push({
            id: `ranch-out-${house}`,
            label: out ? `ต้อน${label}เข้าคอก` : `ปล่อย${label}กินหญ้า`,
            run: () => {
              if (!out && isWet(weatherToday())) return hud.toast('ฝนตก ปล่อยออกไปจะป่วย')
              const next = setOutside(state.ranch, house, !out)
              setRanch(house === 'barn' ? setOutside(next, 'stable', !out) : next)
              openRanch()
            },
          })
        }
        flock('coop', of('coop'), 'ไก่')
        flock('barn', barn, barn.every((a) => a.kind === 'horse') ? 'ม้า' : 'วัว แกะ ม้า')
        if (inv().handItem && baseItem(inv().handItem!.id) === 'egg')
          buttons.push({
            id: 'ranch-incubate',
            label: 'ฟักไข่ในมือ',
            run: () => {
              const next = incubate(state.ranch)
              if (!next) return hud.toast('เล้าเต็ม ฟักเพิ่มไม่ได้')
              setInventory(consumeHand(inv()))
              setRanch(next)
              hud.toast('วางไข่ในตู้ฟักแล้ว อีก 3 วันเป็นลูกเจี๊ยบ')
              openRanch()
            },
          })
        body.append(actionRow(buttons))
      }
      renderAnimals(body, r.animals, animalIcon, (id) => openAnimal(id, atPen))
    })
    hud.setModal(true)
  }
  /** จุดที่กดใช้ได้ในโซน: ที่นอน กล่องส่งของ ร้าน */
  const useSpot = (key: string) => {
    const spot = spots.find((m) => m.key === key)
    const action = spot?.action
    if (action === 'enter' && spot?.building) return enterBuilding(spot.building)
    if (action === 'exit') return leaveBuilding()
    if (action === 'counter') return useCounter()
    if (action === 'sleep') return openBed()
    if (action === 'shop') return openShop('grocery')
    if (action === 'chest') return openChest()
    if (action === 'ranch') return openRanch()
    if (action === 'cook') return openKitchen()
    if (action === 'storage') return openStorage()
    if (action === 'gate') {
      // ประตูน้ำ: เปิดให้น้ำไหลตามน้ำขึ้นลง / ปิดเพื่อกักน้ำที่มีอยู่
      state.gate = toggleGate(state.gate)
      refreshStatus()
      return hud.toast(`${state.gate.open ? 'เปิดประตูน้ำ' : 'ปิดประตูน้ำ กักน้ำไว้'} · น้ำในร่องสวนเค็ม ${saltNow()}‰`)
    }
    if (action === 'ship') {
      const h = inv().handItem
      if (h?.id === BASKET.id && basketCount(inv()) > 0) {
        const out = emptyBasket(inv())
        state.shipping = putInBox(state.shipping, out.stacks)
        setInventory(out.inv)
        return hud.toast(`เทตะกร้าลงกล่องส่งของ ${out.stacks.reduce((n, st) => n + st.count, 0)} ชิ้น`)
      }
      if (h && canShip(h.id)) {
        const t = takeHand(inv())
        state.shipping = putInBox(state.shipping, [t.stack!])
        setInventory(t.inv)
        return hud.toast(`ใส่${itemName(h.id)} ×${h.count} ลงกล่องส่งของ`)
      }
      if (h && h.id !== BASKET.id) return hud.toast(`${itemName(h.id)}ส่งขายไม่ได้`)
      openBox()
    }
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
    // แปลง: นับเฉพาะการแตะที่แผ่นดินของช่อง (ต้นพืช/เศษซากสูง ๆ จะได้ไม่บังคนที่ยืนอยู่ข้างหลัง)
    const test = (obj: THREE.Object3D, t: Target) => {
      const hits = raycaster.intersectObject(obj, true)
      const h = t.kind === 'plot' ? hits.find((x) => x.object.userData.plotId) : hits[0]
      if (h && h.distance < hitD) {
        hitD = h.distance
        hit = t
      }
    }
    for (const n of npcs) test(n.obj, { kind: 'npc', id: n.id, x: n.obj.position.x, z: n.obj.position.z })
    for (const m of herd.members) test(m.obj, { kind: 'animal', id: m.id, x: m.obj.position.x, z: m.obj.position.z })
    const dog = view.objects.get('dog')
    if (dog) test(dog, { kind: 'animal', id: 'dog', x: dog.position.x, z: dog.position.z })
    for (const g of state.ground) test(g.obj, { kind: 'item', id: g.id, x: g.x, z: g.z })
    for (const pv of plotViews.values()) test(pv.group, { kind: 'plot', id: pv.id, x: pv.position.x, z: pv.position.z })
    // ไร่ตาราง: จุดที่แตะบนพื้นตรงกับช่องไหน (ของที่อยู่ใกล้กล้องกว่ามาก่อน)
    if (field) {
      const p = raycaster.ray.intersectPlane(groundPlane, new THREE.Vector3())
      const c = p && p.distanceTo(camera.position) < hitD ? cellAt(p.x, p.z) : null
      if (c) hit = cellTarget(c.col, c.row)
    }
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
  /** หน้ากระเป๋า: แถบเครื่องมือ/แถบของ แตะเลือก → ถือ / วางลงพื้น / รายละเอียด; ช่องล็อกบอกวิธีปลดล็อก */
  type BagPick = { row: 'tool' | 'item'; slot: number } | null
  const openBag = (pick: BagPick = null) => {
    const size = BAG_SIZES[inv().size]
    panel.open(
      `กระเป๋า · ${size.name}`,
      (body) => {
        const slot = (testid: string, kids: (Node | string)[], opts: { hand?: boolean; locked?: boolean; selected?: boolean }, onTap: () => void) => {
          const b = el('button', { type: 'button', className: 'hud-slot', testid }, kids)
          if (opts.hand) b.dataset.hand = '1'
          if (opts.locked) b.dataset.locked = '1'
          if (opts.selected) b.dataset.selected = '1'
          b.addEventListener('click', onTap)
          return b
        }
        const locked = () => hud.toast('ซื้อกระเป๋าใบใหญ่ขึ้นได้ที่ร้านของชำ')
        const toolKids = (t: string | null): (Node | string)[] =>
          t ? [pic(thumbs.get(...toolAsset(t))), el('small', { textContent: TOOLS.find((x) => x.id === t)?.label ?? t })] : [el('small', { textContent: 'ว่าง' })]
        const tools = el('div', { className: 'hud-panel-row' })
        tools.append(slot('bag-tool-hand', toolKids(inv().handTool), { hand: true }, () => openBag(null)))
        inv().tools.forEach((t, i) =>
          tools.append(slot(`bag-tool-${i}`, toolKids(t), { selected: pick?.row === 'tool' && pick.slot === i }, () => openBag(t ? { row: 'tool', slot: i } : null))),
        )
        for (let i = inv().tools.length; i < BAG_SIZES.large.tools; i++) tools.append(slot(`bag-lock-tool-${i}`, [el('small', { textContent: 'ล็อก' })], { locked: true }, locked))
        const itemKids = (st: Stack | null): (Node | string)[] =>
          st ? [pic(thumbs.get(...assetOf(st.id))), el('small', { textContent: `×${st.id === BASKET.id ? basketCount(inv()) : st.count}` })] : [el('small', { textContent: 'ว่าง' })]
        const items = el('div', { className: 'hud-panel-row' })
        items.append(slot('bag-item-hand', itemKids(inv().handItem), { hand: true }, () => openBag(null)))
        inv().items.forEach((st, i) =>
          items.append(slot(`bag-item-${i}`, itemKids(st), { selected: pick?.row === 'item' && pick.slot === i }, () => openBag(st ? { row: 'item', slot: i } : null))),
        )
        for (let i = inv().items.length; i < BAG_SIZES.large.items; i++) items.append(slot(`bag-lock-item-${i}`, [el('small', { textContent: 'ล็อก' })], { locked: true }, locked))
        body.append(el('h3', { textContent: 'เครื่องมือ · ช่องแรกคือในมือ' }), tools, el('h3', { textContent: 'ของ · ช่องแรกคือในมือ' }), items)
        if (pick) {
          const id = pick.row === 'tool' ? inv().tools[pick.slot]! : inv().items[pick.slot]!.id
          const def = ITEMS[id]
          const detail =
            pick.row === 'tool'
              ? (TOOLS.find((x) => x.id === id)?.label ?? id)
              : `${itemName(id)} ×${inv().items[pick.slot]!.count}${def?.sell ? ` · ขายได้ชิ้นละ ${def.sell} ฿` : ' · ส่งขายไม่ได้'}`
          const hold = el('button', { type: 'button', textContent: 'ถือ', testid: 'bag-act-hold' })
          hold.addEventListener('click', () => {
            setInventory(pick.row === 'tool' ? holdTool(inv(), pick.slot) : holdItem(inv(), pick.slot))
            openBag(null)
          })
          const row = el('div', { className: 'hud-panel-row' }, [el('span', { textContent: detail, testid: 'bag-detail' }), hold])
          if (pick.row === 'item') {
            const drop = el('button', { type: 'button', textContent: 'วางลงพื้น', testid: 'bag-act-drop' })
            drop.addEventListener('click', () => {
              // ขึ้นมือก่อนแล้ววางลงพื้นตรงหน้า (ของในมือเดิมกลับเข้าช่องนั้น) — ไม่มีการทำลายของ
              setInventory(holdItem(inv(), pick.slot))
              panel.close()
              place()
            })
            row.append(drop)
          }
          if (pick.row === 'item' && def?.kind === 'food') {
            const bite = el('button', { type: 'button', textContent: 'กิน', testid: 'bag-act-eat' })
            bite.addEventListener('click', () => {
              const st = inv().items[pick.slot]!
              setInventory({ ...inv(), items: inv().items.map((x, i) => (i !== pick.slot ? x : st.count > 1 ? { ...st, count: st.count - 1 } : null)) })
              eatFood(id)
            })
            row.append(bite)
          }
          body.append(row)
        }
        const h = inv().handItem
        if (h && ITEMS[h.id]?.kind === 'food') {
          const bite = el('button', { type: 'button', textContent: `กิน${itemName(h.id)}ในมือ`, testid: 'bag-eat-hand' })
          bite.addEventListener('click', () => {
            setInventory(consumeHand(inv()))
            eatFood(h.id)
          })
          body.append(el('div', { className: 'hud-panel-row' }, [bite]))
        }
      },
      true,
    )
  }
  const eatFood = (itemId: string) => {
    const f = RECIPE[itemId.slice(5)] ?? BURNT
    state.vitals = eat(state.vitals, f.energy, f.fatigue)
    refreshStatus()
    sound.sfx('confirm')
    hud.toast(`กิน${f.name}แล้ว · พลัง ${Math.round(state.vitals.energy)}/${state.vitals.energyMax}`)
    openBag()
  }
  // ---------- บ้าน: เข้าออก ครัว ตู้เก็บของ ต่อเติม ----------
  const homeDoor = () => {
    const m = (getZone(FARM_ZONE).markers ?? []).find((x) => x.key === 'home')!
    return { zone: FARM_ZONE, x: m.at[0], z: m.at[1] }
  }
  const enterHome = (room: 'home' | 'greenhouse') => {
    panel.close()
    if (!zone.indoor) state.returnTo = homeDoor()
    loadZone(`${INTERIOR_PREFIX}${room === 'home' ? `home${houseLevel(state.home)}` : room}`)
  }
  const ingredientName = (id: string) => (id === 'fish' ? 'ปลา' : itemName(id))
  const doCook = (picked: string[], after: () => void) => {
    const r = cook(state.home, inv(), picked)
    if (!r.ok) return hud.toast(r.error === 'tools' ? `ยังขาด${r.tools!.map((t) => COOKWARE[t].name).join(' ')} สั่งได้ที่ร้านของชำ` : r.error === 'kitchen' ? 'ต้องต่อเติมบ้าน 1 ก่อน' : 'วัตถุดิบไม่ครบ')
    const got = pickUp(r.inv, foodId(r.dish), 1)
    state.home = got.left ? store(r.home, { id: foodId(r.dish), count: 1 }) : r.home
    setInventory(got.inv)
    sound.sfx(r.dish === BURNT.id ? 'cancel' : 'confirm')
    hud.toast(`${r.dish === BURNT.id ? 'ไม่ตรงสูตรไหนเลย ได้' : r.learned ? 'ค้นพบสูตรใหม่: ' : 'ทำเสร็จแล้ว: '}${itemName(foodId(r.dish))}${got.left ? ' · เก็บเข้าตู้' : ''}`)
    after()
  }
  const openKitchen = () => {
    if (!hasKitchen(state.home)) return hud.toast('ต้องต่อเติมบ้าน 1 ก่อน คุยกับช่างโต้งที่เนินไผ่')
    const have = pantry(state.home, inv())
    panel.open('ครัว', (body) => {
      body.append(
        actionRow([
          { id: 'kitchen-try', label: 'ทดลองสูตร', run: () => openTry([]) },
          { id: 'kitchen-storage', label: 'ตู้เก็บของ', run: openStorage },
        ]),
      )
      renderRecipes(
        body,
        state.home.recipes.map((id) => {
          const recipe = RECIPE[id]
          const tools = missingTools(state.home, recipe)
          return {
            recipe,
            icon: thumbs.get('food', id),
            needs: recipe.needs.map((n) => `${ingredientName(n)} ${have[n] ?? 0}`).join(' · '),
            blocked: canCook(state.home, inv(), recipe) ? null : tools.length ? `ขาด${tools.map((t) => COOKWARE[t].name).join(' ')}` : 'วัตถุดิบไม่ครบ',
          }
        }),
        RECIPES.length,
        (r) => doCook(r.needs, openKitchen),
      )
    })
    hud.setModal(true)
  }
  const openTry = (picked: string[]) => {
    const have = pantry(state.home, inv())
    panel.open('ทดลองสูตร', (body) => {
      body.append(backButton(openKitchen, '‹ ครัว'), el('p', { textContent: picked.length ? `เลือก: ${picked.map(ingredientName).join(' + ')}` : 'แตะเลือกวัตถุดิบ 1–4 อย่าง ไม่ตรงสูตรจะได้อาหารพัง' }))
      renderPicks(body, Object.entries(have).map(([id, count]): Pick => ({ id, name: ingredientName(id), icon: thumbs.get(...assetOf(id)), count })), picked, 'try', 'ยังไม่มีวัตถุดิบในตู้หรือกระเป๋า', (id) => openTry(togglePick(picked, id)))
      if (picked.length) body.append(actionRow([{ id: 'try-cook', label: 'ลงมือทำ', run: () => doCook(picked, () => openTry([])) }]))
    })
    hud.setModal(true)
  }
  /** ตู้เย็นและตู้เก็บของ: แตะเพื่อย้ายทั้งกอง */
  const openStorage = () => {
    if (!hasKitchen(state.home)) return hud.toast('ต้องต่อเติมบ้าน 1 ก่อน')
    const toPick = (st: Stack): Pick => ({ id: st.id, name: itemName(st.id), icon: thumbs.get(...assetOf(st.id)), count: st.count })
    panel.open('ตู้เก็บของ', (body) => {
      body.append(backButton(openKitchen, '‹ ครัว'), el('h3', { textContent: 'ในตู้ (แตะเพื่อหยิบ)' }))
      renderPicks(body, state.home.storage.map(toPick), [], 'take', 'ตู้ว่าง', (id) => {
        const st = state.home.storage.find((x) => x.id === id)!
        const r = pickUp(inv(), id, st.count)
        if (r.left === st.count) return hud.toast('มือและกระเป๋าเต็ม')
        state.home = unstore(state.home, id, st.count - r.left)
        setInventory(r.inv)
        openStorage()
      })
      body.append(el('h3', { textContent: 'ในกระเป๋า (แตะเพื่อเก็บเข้าตู้)' }))
      const bag = inv().items.filter((st): st is Stack => !!st && st.id !== BASKET.id)
      const hand = inv().handItem && inv().handItem!.id !== BASKET.id ? [inv().handItem!] : []
      const all = [...hand, ...bag].reduce<Stack[]>((list, st) => (list.some((x) => x.id === st.id) ? list.map((x) => (x.id === st.id ? { ...x, count: x.count + st.count } : x)) : [...list, { ...st }]), [])
      renderPicks(body, all.map(toPick), [], 'put', 'ไม่มีของในกระเป๋า', (id) => {
        state.home = store(state.home, all.find((x) => x.id === id)!)
        const now = inv()
        setInventory({ ...now, handItem: now.handItem?.id === id ? null : now.handItem, items: now.items.map((st) => (st?.id === id ? null : st)) })
        openStorage()
      })
    })
    hud.setModal(true)
  }
  /** ช่างโต้ง: ต่อเติมตามลำดับ อย่างละ 3 วัน */
  const openBuild = () => {
    const h = state.home
    panel.open('ต่อเติมกับช่างโต้ง', (body) => {
      body.append(backButton(() => openShop('carpenter'), '‹ ร้าน'), el('p', { textContent: `เงิน ${state.money} ฿ · กองไม้ ${h.wood} ท่อน`, testid: 'build-stock' }))
      const next = nextBuild(h)
      for (const b of BUILDS) {
        const done = h.built.includes(b.id)
        const working = h.job?.id === b.id
        const kids: (Node | string)[] = [el('div', {}, [el('b', { textContent: b.name }), el('br'), el('small', { textContent: `${b.money} ฿ · ไม้ ${b.wood} · ${b.gives}` })])]
        if (done || working || b !== next) kids.push(el('small', { textContent: done ? 'เสร็จแล้ว' : working ? `อีก ${h.job!.done - state.clock.dayIndex} วันเสร็จ` : 'รอลำดับก่อนหน้า' }))
        else {
          const go = el('button', { type: 'button', textContent: 'สั่งทำ', testid: `build-${b.id}` })
          go.dataset.afford = state.money >= b.money && h.wood >= b.wood && !h.job ? '1' : '0'
          go.addEventListener('click', () => {
            const r = startBuild(state.home, state.money, state.clock.dayIndex)
            if (!r.ok) return hud.toast(BUILD_ERROR_TEXT[r.error])
            state.home = r.home
            state.money = r.money
            refreshStatus()
            sound.sfx('confirm')
            hud.toast(`ช่างโต้งเริ่มงาน${b.name}แล้ว อีก ${BUILD_DAYS} วันเสร็จ`)
            openBuild()
          })
          kids.push(go)
        }
        body.append(el('div', { className: 'hud-card', testid: `build-row-${b.id}` }, kids))
      }
    })
    hud.setModal(true)
  }
  /** หีบเครื่องมือที่บ้าน: เก็บเครื่องมือที่ไม่ได้พก (ช่องเครื่องมือในกระเป๋ามีจำกัด) */
  const openChest = () => {
    const label = (t: string) => TOOLS.find((x) => x.id === t)?.label ?? t
    panel.open('หีบเครื่องมือ', (body) => {
      body.append(el('h3', { textContent: 'ในหีบ (แตะเพื่อหยิบ)' }))
      const inChest = el('div', { className: 'hud-panel-row', testid: 'chest-list' })
      if (!state.chest.length) inChest.append(el('span', { textContent: 'หีบว่าง' }))
      state.chest.forEach((t) => {
        const b = el('button', { type: 'button', testid: `chest-take-${t}` }, [pic(thumbs.get(...toolAsset(t))), el('span', { textContent: label(t) })])
        b.addEventListener('click', () => {
          const r = addTool(inv(), t)
          if (!r.ok) return hud.toast('ช่องเครื่องมือเต็ม เก็บชิ้นอื่นใส่หีบก่อน')
          state.chest = state.chest.filter((x) => x !== t)
          setInventory(r.inv)
          openChest()
        })
        inChest.append(b)
      })
      body.append(inChest, el('h3', { textContent: 'ที่พกอยู่ (แตะเพื่อเก็บใส่หีบ)' }))
      const carried = el('div', { className: 'hud-panel-row' })
      for (const t of [inv().handTool, ...inv().tools].filter((x): x is string => !!x)) {
        const b = el('button', { type: 'button', testid: `chest-store-${t}` }, [pic(thumbs.get(...toolAsset(t))), el('span', { textContent: label(t) })])
        b.addEventListener('click', () => {
          const r = removeTool(inv(), t)
          if (!r.ok) return
          state.chest = [...state.chest, t]
          setInventory(r.inv)
          openChest()
        })
        carried.append(b)
      }
      body.append(carried)
    })
  }
  /** กล่องส่งของ: ดูของที่รอเก็บและสมุดของที่เคยส่ง */
  const openBox = () => {
    panel.open('กล่องส่งของ', (body) => {
      const box = state.shipping.box
      body.append(el('p', { textContent: `${SHIPPING.collector}มาเก็บ 17:00 ทุกวัน (เว้นวันเทศกาล) — ถือผลผลิตไว้ในมือแล้วกดใช้ที่กล่องเพื่อใส่` }))
      const list = el('div', { testid: 'box-list' })
      if (!box.length) list.append(el('p', { textContent: 'ยังไม่มีของในกล่อง' }))
      for (const b of box) list.append(el('p', {}, [pic(thumbs.get(...assetOf(b.id))), `${itemName(b.id)} ×${b.count} · ${b.count * (ITEMS[b.id]?.sell ?? 0)} ฿`]))
      body.append(list, el('p', { textContent: `รวม ${boxValue(state.shipping)} ฿`, testid: 'box-total' }))
      const log = Object.entries(state.shipping.shipped)
      body.append(el('h3', { textContent: 'สมุดของที่เคยส่ง' }))
      body.append(el('p', { textContent: log.length ? log.map(([id, n]) => `${itemName(id)} ${n}`).join(' · ') : 'ยังไม่เคยส่งของ', testid: 'box-log' }))
    })
  }
  /** ร้านของชำ: การ์ดสินค้า มีราคา จำนวนที่มี ปุ่ม +/− และปุ่มซื้อ (เงินไม่พอปุ่มจางพร้อมข้อความ) */
  const shopQty = new Map<string, number>()
  const openShop = (shopId: string) => {
    const shop = SHOPS[shopId]
    if (!isOpen(shop, state.clock.dayIndex, state.clock.minute)) return hud.toast(shopSign(shop))
    panel.open(`${shop.name} · ${shop.owner}`, (body) => {
      body.append(el('p', { textContent: `เงินของคุณ ${state.money} ฿ · ${shopSign(shop)}`, testid: 'shop-money' }))
      if (shopId === 'carpenter') body.append(actionRow([{ id: 'shop-build', label: 'ต่อเติมบ้านและฟาร์ม', run: openBuild }]))
      for (const offer of shopOffers(shopId, dateOf(state.clock.dayIndex).season, inv(), state.shipping.shipped, state.ranch, state.home)) {
        const qty = offer.single ? 1 : (shopQty.get(offer.id) ?? 1)
        const total = offer.price * qty
        const give = offer.give
        const have = 'item' in give ? countOfItem(give.item) : 'supply' in give ? (give.supply === 'hay' ? state.hay : state.ranch.supplies[give.supply]) : 'animal' in give ? state.ranch.animals.filter((a) => a.kind === give.animal).length : 'wood' in give ? state.home.wood : null
        const picture =
          'item' in give
            ? thumbs.get(...assetOf(give.item))
            : 'animal' in give
              ? thumbs.get('animals', SPECIES[give.animal].asset[SPECIES[give.animal].price === undefined ? 'baby' : 'adult'])
              : 'supply' in give
                ? thumbs.get('gear', SUPPLIES[give.supply].icon)
                : 'gear' in give
                  ? thumbs.get('gear', give.gear)
                  : 'wood' in give
                    ? thumbs.get('supplies', 'wood')
                    : 'cookware' in give
                      ? thumbs.get('cookware', give.cookware)
                      : iconUrl(MEAL_ICON[offer.id] ?? 'shop')
        const afford = state.money >= total
        const buyBtn = el('button', { type: 'button', testid: `buy-${offer.id}`, textContent: total === 0 ? 'รับเลี้ยง' : afford ? `ซื้อ ${total} ฿` : `เงินไม่พอ (${total} ฿)` })
        buyBtn.dataset.afford = afford ? '1' : '0' // ปุ่มจางเมื่อเงินไม่พอ แต่ยังกดได้เพื่อบอกเหตุผล
        buyBtn.addEventListener('click', () => {
          const mine = buyForRanch(offer, qty, state.ranch, state.hay, state.money)
          if (mine) {
            if (!mine.ok) return hud.toast(BUY_ERROR_TEXT[mine.error])
            state.money = mine.money
            state.hay = mine.hay
            setRanch(mine.ranch)
            refreshStatus()
            sound.sfx('confirm')
            shopQty.delete(offer.id)
            hud.toast('animal' in offer.give ? `${SPECIES[offer.give.animal].name}ไปรอที่คอกริมสวนแล้ว` : `ซื้อ${offer.name}${qty > 1 ? ` ×${qty}` : ''} แล้ว · ส่งไปที่คอกริมสวน`)
            return openShop(shopId)
          }
          const house = buyForHome(offer, qty, state.home, state.money, state.clock.dayIndex)
          if (house) {
            if (!house.ok) return hud.toast(BUY_ERROR_TEXT[house.error])
            state.money = house.money
            state.home = house.home
            refreshStatus()
            sound.sfx('confirm')
            shopQty.delete(offer.id)
            hud.toast('cookware' in offer.give ? `สั่ง${offer.name}แล้ว อีก ${DELIVERY_DAYS} วันมาส่งที่บ้าน` : `ซื้อไม้แล้ว · กองไม้ ${state.home.wood}`)
            return openShop(shopId)
          }
          const r = buy(offer, qty, inv(), state.money)
          if (!r.ok) return hud.toast(BUY_ERROR_TEXT[r.error!])
          state.money = r.money
          sound.sfx('confirm')
          setInventory(r.inv)
          shopQty.delete(offer.id)
          if (r.eaten) {
            // ของกินที่ร้าน: กินทันที
            state.vitals = eat(state.vitals, r.eaten.energy, r.eaten.fatigue)
            refreshStatus()
            hud.toast(`กิน${offer.name}แล้ว · พลัง ${Math.round(state.vitals.energy)}/${state.vitals.energyMax}`)
          } else hud.toast(`ซื้อ${offer.name}${qty > 1 ? ` ×${qty}` : ''} แล้ว`)
          openShop(shopId)
        })
        const controls = el('div', { className: 'hud-stepper' })
        if (!offer.single) {
          const step = (label: string, testid: string, d: number) => {
            const b = el('button', { type: 'button', textContent: label, testid })
            b.setAttribute('aria-label', d > 0 ? 'เพิ่มจำนวน' : 'ลดจำนวน')
            b.addEventListener('click', () => {
              shopQty.set(offer.id, Math.min(11, Math.max(1, qty + d)))
              openShop(shopId)
            })
            return b
          }
          controls.append(step('−', `qty-minus-${offer.id}`, -1), el('output', { textContent: String(qty), testid: `qty-${offer.id}` }), step('+', `qty-plus-${offer.id}`, 1))
        }
        controls.append(buyBtn)
        body.append(
          el('div', { className: 'hud-card', testid: `offer-${offer.id}` }, [
            pic(picture),
            el('div', {}, [el('b', { textContent: offer.name }), el('br'), el('small', { textContent: `${offer.price} ฿${have === null ? '' : ` · มีอยู่ ${have}`}` })]),
            controls,
          ]),
        )
      }
    })
  }
  // ---------- เปลี่ยนฉาก: เดินข้ามโซน เข้า/ออกอาคาร ----------
  const fade = el('div', { className: 'zone-fade' })
  fade.style.transitionDuration = `${TRAVEL.fadeMs}ms`
  document.body.append(fade)
  const loadZone = (id: string, at?: { x: number; z: number; facing?: number }) => {
    const next = getZone(id) // โยน error ถ้าไม่มีโซนนี้ ก่อนจะรื้อฉากเดิม
    fade.dataset.on = '1'
    // ของที่วางบนพื้นอยู่กับโซนเดิม
    for (const g of state.ground.splice(0)) {
      state.groundElsewhere.push({ zone: zone.id, stack: g.stack, x: g.x, z: g.z })
      g.obj.removeFromParent()
      assets.dispose(g.obj)
    }
    crowd.clear()
    herd.clear()
    npcLabels.clear()
    labels.clear()
    physics.clear()
    view.dispose()
    zone = next
    view = buildZone(zone, scene, physics)
    for (const l of view.labels) labels.add(l.key, l.text, l.position, l.range)
    buildPlotViews()
    spots = spotsOf(zone)
    syncCrowd()
    syncHerd()
    const mine = state.groundElsewhere.filter((g) => g.zone === zone.id)
    state.groundElsewhere = state.groundElsewhere.filter((g) => g.zone !== zone.id)
    for (const g of mine) dropOnGround(g.stack, g.x, g.z)
    const p = at ?? { x: zone.spawn.at[0], z: zone.spawn.at[1], facing: zone.spawn.facing ?? 0 }
    teleport(p.x, p.z)
    drawn.copy(curr)
    if (p.facing !== undefined) heading = (p.facing * Math.PI) / 180
    follow.yaw = heading + Math.PI // กล้องอยู่หลังตัวละคร
    useAnim = null
    hud.setZone(zone.name)
    refreshTarget()
    // ปล่อยจอมืดในเฟรมถัดไป (ให้ฉากใหม่วาดก่อน)
    requestAnimationFrame(() => requestAnimationFrame(() => delete fade.dataset.on))
  }
  /** เดินชนขอบโซนตรงช่องทางออก */
  const travel = (exit: ZoneExit) => {
    const from = zone.id
    let dest: ZoneData
    try {
      dest = getZone(exit.to)
    } catch {
      return hud.toast('ทางนี้ยังไปไม่ได้')
    }
    loadZone(dest.id, arrivalPoint(dest, from))
  }
  /** จุดหน้าประตูของอาคารในโซนกลางแจ้ง */
  const doorOf = (buildingId: string): { zone: string; x: number; z: number; facing?: number } => {
    const z = getZone(ZONES[BUILDING[buildingId].zone].id)
    const o = z.objects.find((x) => x.building === buildingId && x.door)
    if (o) return { zone: z.id, x: o.door![0], z: o.door![1], facing: (Math.atan2(o.door![0] - o.at[0], o.door![1] - o.at[1]) * 180) / Math.PI }
    const m = (z.markers ?? []).find((x) => x.building === buildingId)
    return m ? { zone: z.id, x: m.at[0], z: m.at[1] } : { zone: z.id, x: z.spawn.at[0], z: z.spawn.at[1] }
  }
  const enterBuilding = (buildingId: string, force = false) => {
    const b = BUILDING[buildingId]
    if (!b) return
    const check = canEnter(b, state.clock.dayIndex, state.clock.minute, weatherToday())
    if (!force && !check.ok) return hud.toast(check.reason) // ป้ายหน้าประตูบอกเวลาเปิด
    state.returnTo = doorOf(buildingId)
    loadZone(`${INTERIOR_PREFIX}${buildingId}`)
  }
  const leaveBuilding = () => {
    if (!zone.indoor) return
    const r = state.returnTo ?? (zone.building && BUILDING[zone.building] ? doorOf(zone.building) : homeDoor())
    state.returnTo = null
    loadZone(r.zone, r)
  }
  /** เคาน์เตอร์ในอาคาร: ร้านเปิดหน้าซื้อของ ที่อื่นบอกบริการของที่นี่ */
  const useCounter = () => {
    const id = zone.building
    if (!id) return
    if (SHOP_STOCK[id] && SHOPS[id]) return openShop(id)
    if (id === 'library') {
      const r = readCookbook(state.home, state.clock.dayIndex)
      if (r) {
        state.home = r.home
        sound.sfx('confirm')
        return hud.toast(`อ่านตำราอาหาร ได้สูตร${r.recipe.name} (${r.recipe.needs.map(ingredientName).join(' + ')})`)
      }
    }
    hud.toast(`${BUILDING[id].name} · ${BUILDING[id].services}`)
  }
  /** แผนที่: 5 โซน อาคาร เวลาเปิด และคนที่อยู่ตอนนี้ */
  const openMap = (selected = zoneKeyOf(zone.indoor ? (state.returnTo?.zone ?? '') : zone.id) ?? 'A') => {
    const here = zoneKeyOf(zone.indoor ? (state.returnTo?.zone ?? '') : zone.id)
    const on = getZone(here ? ZONES[here].id : zone.id)
    const at = zone.indoor && state.returnTo ? state.returnTo : { x: curr.x, z: curr.z }
    panel.open(
      'แผนที่ทรงคนอง',
      (body) =>
        renderMap(body, mapZones(here, state.clock.dayIndex, state.clock.minute, weatherToday()), selected, (key) => openMap(key), {
          image: assets.mapImage(),
          player: here ? { key: here, u: (at.x - (on.center?.[0] ?? 0)) / on.size[0] + 0.5, v: (at.z - (on.center?.[1] ?? 0)) / on.size[1] + 0.5 } : undefined,
        }),
    )
    hud.setModal(true)
  }
  const countOfItem = (id: string) =>
    (inv().handItem?.id === id ? inv().handItem!.count : 0) + inv().items.reduce((n, st) => n + (st?.id === id ? st.count : 0), 0)
  const applySettings = () => {
    hud.applySettings(settings)
    actions.setMirrored(settings.leftHanded)
    sound.applyVolume()
    saveSettings(settings)
  }
  // ---------- เมนูรวมและหน้าย่อย ----------
  const openMenu = () => {
    const today = state.clock.dayIndex
    panel.open('เมนู', (body) =>
      renderMenu(body, [
        { id: 'people', label: 'ชาวบ้าน', icon: iconUrl('person'), open: () => openPeople() },
        { id: 'farm', label: 'สรุปฟาร์ม', icon: iconUrl('farm'), open: openFarm },
        { id: 'animals', label: 'สัตว์เลี้ยง', icon: thumbs.get('animals', 'hen'), open: () => openRanch(false) },
        { id: 'shipped', label: 'ของที่ส่ง', icon: iconUrl('shop'), open: openShipped },
        { id: 'calendar', label: 'ปฏิทิน', icon: iconUrl(dateOf(today).season), open: () => openCalendar() },
        { id: 'forecast', label: 'พยากรณ์อากาศ', icon: iconUrl(weatherOn(state.weatherSeed, today + 1)), open: openForecast },
        { id: 'map', label: 'แผนที่', icon: iconUrl('map'), open: () => openMap() },
        { id: 'saves', label: 'บันทึก / โหลด', icon: iconUrl('save'), open: () => void openSaves() },
        { id: 'settings', label: 'ตั้งค่า', icon: iconUrl('settings'), open: openSettings },
      ]),
    )
  }
  const personInfo = (def: (typeof VILLAGER)[string]): PersonInfo => {
    const today = state.clock.dayIndex
    const points = state.hearts[def.id] ?? 0
    const talked = state.talk[def.id]
    return {
      id: def.id,
      name: def.name,
      role: def.role,
      met: !!talked || state.gifted[def.id] !== undefined || points > 0,
      heart: def.candidate ? heartColor(points) : undefined,
      points,
      place: whereIs(def, today, state.clock.minute, weatherToday()).place,
      talkedToday: talked?.day === today,
      giftedToday: state.gifted[def.id] === today,
      gifts: Object.entries(state.giftLog[def.id] ?? {}).map(([id, level]) => ({ name: itemName(id), level })),
    }
  }
  const openPeople = (id?: string) => {
    const def = id ? VILLAGER[id] : undefined
    panel.open(def ? def.name : 'สมุดชาวบ้าน', (body) => {
      if (def) {
        body.append(backButton(() => openPeople(), '‹ ทุกคน'))
        renderPerson(body, personInfo(def), portraitFor(def.id, 'normal')?.url)
      } else {
        body.append(backButton(openMenu))
        renderPeople(body, Object.values(VILLAGER).map(personInfo), (v) => portraitFor(v, 'normal', 128), openPeople)
      }
    })
  }
  const openCalendar = (season = dateOf(state.clock.dayIndex).season) => {
    const now = dateOf(state.clock.dayIndex)
    panel.open(`ปฏิทิน · ปี ${now.year}`, (body) => {
      body.append(backButton(openMenu))
      const first = dateOf(dayIndexOf(now.year, SEASONS.indexOf(season), 1))
      renderCalendar(body, { season, firstWeekday: first.weekday, today: season === now.season ? now.day : null, icon: iconUrl }, openCalendar)
    })
  }
  const openFarm = () => {
    const plots = [...state.plots.values()]
    const growing = new Map<string, { n: number; ripe: number }>()
    for (const p of plots) {
      if (!p.crop || p.withered) continue
      const g = growing.get(p.crop) ?? { n: 0, ripe: 0 }
      g.n++
      if (plotNeed(p) === 'sickle') g.ripe++
      growing.set(p.crop, g)
    }
    const dry = plots.filter((p) => plotNeed(p) === 'can').length
    panel.open('สรุปฟาร์ม', (body) => {
      body.append(backButton(openMenu))
      renderFacts(body, [
        { icon: iconUrl('energy'), label: 'พลัง', value: `${Math.round(state.vitals.energy)}/${state.vitals.energyMax}` },
        { icon: iconUrl('shop'), label: 'เงิน', value: `${state.money} ฿`, testid: 'farm-money' },
        { icon: iconUrl('rain'), label: 'ช่องที่ยังต้องรดน้ำ', value: `${dry} ช่อง`, testid: 'farm-dry' },
        { icon: iconUrl('hay') || iconUrl('farm'), label: 'หญ้าแห้งในไซโล', value: String(state.hay) },
        { icon: thumbs.get('supplies', 'wood'), label: 'กองไม้', value: `${state.home.wood} ท่อน` },
        ...(state.home.job ? [{ icon: iconUrl('farm'), label: BUILDS.find((b) => b.id === state.home.job!.id)!.name, value: `อีก ${state.home.job.done - state.clock.dayIndex} วันเสร็จ` }] : []),
      ])
      body.append(el('h3', { textContent: 'พืชในไร่' }))
      renderItemGrid(
        body,
        [...growing].map(([id, g]) => ({ icon: thumbs.get('harvest', id), name: CROP[id].name, note: `${g.n} ช่อง${g.ripe ? ` · สุก ${g.ripe}` : ''}` })),
        'ยังไม่ได้ปลูกอะไร',
      )
    })
  }
  const openShipped = () => {
    const log = Object.entries(state.shipping.shipped)
    panel.open('ของที่ส่ง', (body) => {
      body.append(backButton(openMenu))
      body.append(el('p', { textContent: `ส่งแล้ว ${log.reduce((n, [, c]) => n + c, 0)} ชิ้น · ${log.length} ชนิด · รอเก็บในกล่อง ${boxValue(state.shipping)} ฿` }))
      renderItemGrid(body, log.map(([id, n]) => ({ icon: thumbs.get(...assetOf(id)), name: itemName(id), note: `ส่งแล้ว ${n} ชิ้น` })), 'ยังไม่เคยส่งของ')
    })
  }
  const openForecast = () => {
    const today = state.clock.dayIndex
    const tomorrow = weatherOn(state.weatherSeed, today + 1)
    const d = dateOf(today + 1)
    const fest = FESTIVALS.find((f) => f.season === d.season && f.day === d.day)
    panel.open('พยากรณ์อากาศ', (body) => {
      body.append(backButton(openMenu))
      renderFacts(body, [
        { icon: iconUrl(weatherToday()), label: 'วันนี้', value: WEATHER_NAME[weatherToday()] },
        { icon: iconUrl(tomorrow), label: 'พรุ่งนี้', value: WEATHER_NAME[tomorrow], testid: 'forecast-tomorrow' },
        ...(fest ? [{ icon: iconUrl('happy'), label: 'เทศกาลพรุ่งนี้', value: fest.name }] : []),
      ])
    })
  }
  const openSettings = () => {
    panel.open('ตั้งค่า', (body) => {
      body.append(backButton(openMenu))
      const check = (label: string, testid: string, key: 'leftHanded' | 'vibrate' | 'voice' | 'hardAnimals') => {
        const input = el('input', { type: 'checkbox', checked: settings[key], testid })
        input.addEventListener('change', () => {
          settings = { ...settings, [key]: input.checked }
          applySettings()
        })
        return el('label', {}, [input, label])
      }
      const range = (label: string, testid: string, key: 'buttonScale' | 'buttonOpacity' | 'music' | 'sfx', min: number, max: number) => {
        const input = el('input', { type: 'range', min: String(min), max: String(max), step: '5', testid })
        input.value = String(Math.round(settings[key] * 100))
        input.addEventListener('input', () => {
          settings = { ...settings, [key]: Number(input.value) / 100 }
          applySettings()
        })
        return el('label', {}, [label, input])
      }
      const B = CONTROLS.buttons
      const speed = el('select', { testid: 'set-text' }, Object.entries(TEXT_SPEED_NAME).map(([value, textContent]) => el('option', { value, textContent })))
      speed.value = settings.textSpeed
      speed.addEventListener('change', () => {
        settings = { ...settings, textSpeed: speed.value as TextSpeed }
        applySettings()
      })
      body.append(
        range('เพลง', 'set-music', 'music', 0, 100),
        range('เสียงประกอบ', 'set-sfx', 'sfx', 0, 100),
        check('เสียงพูดตอนตัวหนังสือไหล', 'set-voice', 'voice'),
        el('label', {}, ['ความเร็วตัวหนังสือ', speed]),
        check('สลับมือ (ปุ่มอยู่ซ้าย จอยอยู่ขวา)', 'set-hand', 'leftHanded'),
        range('ขนาดปุ่ม', 'set-scale', 'buttonScale', B.scaleMin * 100, B.scaleMax * 100),
        range('ความชัดของปุ่ม', 'set-opacity', 'buttonOpacity', 40, 100),
        check('สั่นเบา ๆ เมื่อกดปุ่ม', 'set-vibrate', 'vibrate'),
        check('โหมดยาก: สัตว์ป่วยเกิน 4 วันแล้วตาย', 'set-hard', 'hardAnimals'),
      )
    })
  }

  // ---------- UI ----------
  const refreshStatus = () => {
    hud.setClock(formatTime(state.clock.minute), hour(), tide(hour()) > 0, saltNow())
    hud.setDate(formatDate(state.clock.dayIndex))
    hud.setWeather(WEATHER_NAME[weatherToday()], iconUrl(weatherToday()))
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
    inventory: structuredClone(state.inventory),
    shipping: structuredClone(state.shipping),
    gate: { ...state.gate },
    chest: [...state.chest],
    hay: state.hay,
    ranch: structuredClone(state.ranch),
    home: structuredClone(state.home),
    plots: [...state.plots.values()].map((p) => ({ ...p })),
    // เซฟระหว่างอยู่ในอาคาร: จำตำแหน่งหน้าประตู
    player: zone.indoor && state.returnTo ? { zone: state.returnTo.zone, x: state.returnTo.x, z: state.returnTo.z } : { zone: zone.id, x: curr.x, z: curr.z },
    hearts: { ...state.hearts },
    talk: Object.fromEntries(Object.entries(state.talk).map(([id, t]) => [id, { day: t.day, line: t.line }])),
    gifted: { ...state.gifted },
    giftLog: structuredClone(state.giftLog),
  })
  const applyGameState = (g: GameState, movePlayer: boolean) => {
    for (const item of state.ground.splice(0)) {
      item.obj.removeFromParent()
      assets.dispose(item.obj)
    }
    state.groundElsewhere = []
    state.talk = structuredClone(g.talk ?? {})
    state.gifted = { ...(g.gifted ?? {}) }
    state.giftLog = structuredClone(g.giftLog ?? {})
    state.clock = { ...g.clock }
    state.weatherSeed = g.weatherSeed
    state.forcedWeather = null
    state.vitals = { ...g.vitals }
    state.money = g.money
    state.shipping = structuredClone(g.shipping)
    state.gate = { ...g.gate }
    state.chest = [...g.chest]
    state.hay = g.hay
    state.ranch = structuredClone(g.ranch)
    state.home = structuredClone(g.home)
    for (const p of GREENHOUSE_PLOTS) state.plots.set(p.id, createPlot(p.id))
    state.hearts = { ...g.hearts }
    // ไร่ตาราง: เซฟเก็บเฉพาะช่องที่เปลี่ยน ช่องอื่นสร้างจาก seed; เซฟรุ่นแปลงตายตัว (p1–p18) ถูกย้ายเข้าผืนข้างบ้าน
    const moved = migratePlotsToField(g.plots.filter((p) => cellOf(p.id) || LEGACY_PLOTS.some((l) => l.id === p.id)), LEGACY_PLOTS, g.weatherSeed)
    for (const p of [...moved.field, ...g.plots.filter((x) => plotViews.has(x.id) || isGreenhousePlot(x.id))]) {
      state.plots.set(p.id, { ...p })
      drawPlot(p)
    }
    if (movePlayer) {
      // โหลดเซฟ: ไปยังโซนที่บันทึกไว้ (เซฟจากฉากภายในหรือโซนที่ไม่มีแล้ว → กลับสวน)
      let target = g.player.zone
      try {
        if (target.startsWith(INTERIOR_PREFIX)) throw new Error('indoor')
        getZone(target)
      } catch {
        target = FARM_ZONE
      }
      state.returnTo = null
      if (target !== zone.id) loadZone(target, target === g.player.zone ? { x: g.player.x, z: g.player.z } : undefined)
      else teleport(g.player.x, g.player.z)
    }
    useAnim = null
    auto = null
    hand.scale = 0
    setInventory(structuredClone(g.inventory))
    syncHerd()
    refreshStatus()
  }
  /** สถานะสำหรับเขียนไฟล์เซฟ: ไร่เก็บเฉพาะช่องที่ต่างจากวันแรก */
  const toSaveState = (): GameState => {
    const g = toGameState()
    return { ...g, plots: [...packField(g.plots.filter((p) => cellOf(p.id)), g.weatherSeed), ...g.plots.filter((p) => !cellOf(p.id))] }
  }
  const autosave = () => {
    writeSlot('auto', toSaveState(), v2Rest).catch((err) => console.warn('บันทึกอัตโนมัติไม่สำเร็จ', err))
  }

  // ---------- จบวัน: นอน / หมดสติ ----------
  let pendingCollapse = false
  const endDay = (wake: Wake, reason: 'sleep' | 'collapse') => {
    const { state: next, report } = nextMorning(toGameState(), wake, state.forcedWeather, settings.hardAnimals)
    const names = new Map([...state.ranch.animals, ...next.ranch.animals].map((a) => [a.id, a.name]))
    applyGameState(next, false)
    lastReport = report
    sound.sfx('bell', 0.6) // ระฆังวัด 06:00
    if (reason === 'collapse') enterBuilding('clinic', true) // ตื่นที่คลินิก
    autosave() // autosave ตอนเช้า
    const grew = report.grown.length ? ` · พืชโต ${report.grown.length} แปลง` : ''
    const lost = report.damaged.length ? ` · พายุทำพืชเสียหาย ${report.damaged.length} แปลง` : ''
    const wilt = report.wilted.length ? ` · พืชเหี่ยว ${report.wilted.length} ช่อง (ตัดทิ้งด้วยเคียว)` : ''
    const sold = report.shipped ? ` · ${SHIPPING.collector}เก็บของไปแล้ว ได้ ${report.shipped} ฿` : ''
    const n = report.animals
    const work = report.home.finished ? ` · ${BUILDS.find((b) => b.id === report.home.finished)!.name}เสร็จแล้ว` : ''
    const parcel = report.home.delivered.length ? ` · ของมาส่ง: ${report.home.delivered.map((id) => COOKWARE[id].name).join(' ')}` : ''
    const who = (ids: string[], text: string) => (ids.length ? ` · ${ids.map((id) => names.get(id)).join(', ')} ${text}` : '')
    const herdNews =
      who(n.born, 'เกิดใหม่') + who(n.grown, 'โตเต็มวัยแล้ว') + who(n.sick, 'ป่วย') + who(n.taken, 'ถูกรับไปรักษา 3 วัน') + who(n.returned, 'กลับมาจากคอกรักษา') + who(n.died, 'ตายแล้ว') + (n.horseReturned ? ' · บัวผันมารับลมใต้คืน เพราะหิวหลายวัน' : '')
    hud.toast(
      reason === 'collapse'
        ? `หมดสติ… ตื่นที่คลินิก เสียค่ารักษา ${report.fee} ฿`
        : `${formatDate(report.dayIndex)} · ${WEATHER_NAME[report.weather]}${grew}${wilt}${lost}${sold}${work}${parcel}${herdNews}`,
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
      await writeSlot(slot, toSaveState(), v2Rest)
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
      if (!zone.indoor)
        body.append(
          actionRow([
            { id: 'home-enter', label: 'เข้าบ้าน', run: () => enterHome('home') },
            ...(hasKitchen(state.home) ? [{ id: 'home-cook', label: 'ทำอาหาร', run: openKitchen }] : []),
            ...(hasGreenhouse(state.home) ? [{ id: 'home-greenhouse', label: 'ไปเรือนกระจก', run: () => enterHome('greenhouse') }] : []),
          ]),
        )
    })
  }
  const closeTitle = () => {
    title?.close()
    title = null
    onModalChange()
  }
  /** หน้าเริ่มเกม: เล่นต่อจากเซฟล่าสุด / เริ่มใหม่ / เลือกเซฟ (ข้ามเมื่อมีพารามิเตอร์ดีบัก) */
  const showTitle = async () => {
    const saves = (await listSlots()).flatMap((s) => (s.save ? [s.save] : []))
    const latest = saves.sort((a, b) => b.savedAt.localeCompare(a.savedAt))[0]
    title = createTitle(hudRoot, 'ทรงคนอง Valley', {
      latest: latest ? formatDate(latest.state.clock.dayIndex) : null,
      onContinue: () => loadSave(latest),
      onNew: closeTitle,
      onSaves: () => void openSaves(),
    })
    onModalChange()
  }
  const loadSave = (save: SaveV3) => {
    if (title) closeTitle()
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
        const blob = new Blob([exportSave({ version: 3, savedAt: new Date().toISOString(), state: toSaveState(), ...(v2Rest ? { v2: v2Rest } : {}) })], { type: 'application/json' })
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
  const dialogue = createDialogue(hudRoot, onModalChange, { speed: () => settings.textSpeed, onLetter: (id) => sound.blip(id) })
  // เสียงกดปุ่มของทุกปุ่ม/ช่องในหน้าจอ
  hudRoot.addEventListener('click', (e) => (e.target as Element).closest?.('.hud-panel button') && sound.sfx('click'))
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
        if (inv().handItem) {
          if (!active) place() // กดค้างแล้วปล่อย = วางลงพื้น
        } else state.running = active
      },
      onToolNext: nextTool,
      onToolPick: (i) => {
        setInventory(holdTool(inv(), toolWheel[i]))
        showTool()
      },
      onItemNext: nextItem,
      onItemPick: (i) => pickItemSlot(itemWheel[i]),
      onBag: openBag,
      onMap: () => openMap(),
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
    toolSelect: (i) => TOOLS[i] && setTool(TOOLS[i].id),
    itemNext: nextItem,
    openBag: () => (panel.isOpen() ? panel.close() : openBag()),
    openMap: () => (panel.isOpen() ? panel.close() : openMap()),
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
        drawPlot(state.plots.get(id)!)
      }
  syncCrowd()
  hud.setZone(zone.name)
  refreshStatus()
  setQuality(opts.quality ?? 'mid')
  applySettings()
  refreshInventoryHud()

  if (location.search === '' || new URLSearchParams(location.search).get('title') === '1')
    await showTitle().catch((err) => console.warn('เปิดหน้าเริ่มเกมไม่สำเร็จ', err))

  // ---- ลูป ----
  let frames = 0
  let statsAt = -1
  let strength = 0
  const loop = createLoop({
    fixed(dt) {
      // เวลาเดินเฉพาะตอนไม่ได้เปิดเมนู/บทสนทนา และหยุดเมื่ออยู่ในอาคาร (HARVEST_PLAN 8.1)
      if (!modal() && !zone.indoor) {
        const before = state.clock.minute
        const tick = advanceClock(state.clock, dt, opts.fast ? CALENDAR.fastMultiplier : 1)
        state.clock = tick.clock
        // 17:00 ชิดมาเก็บของในกล่อง จ่ายเงินทันที
        const pickup = pickupIfDue(state.shipping, state.clock.dayIndex, before, state.clock.minute)
        if (pickup.shipping !== state.shipping) {
          state.shipping = pickup.shipping
          state.money += pickup.paid
          if (pickup.paid > 0) sound.sfx('confirm')
          if (pickup.paid > 0) hud.toast(`${SHIPPING.collector}มาเก็บของแล้ว ได้ ${pickup.paid} ฿`)
        }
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
      if (!zone.indoor && view.onPath(curr.x, curr.z)) {
        tx *= PLAYER.pathBoost
        tz *= PLAYER.pathBoost
      }
      const k = 1 - Math.exp(-dt / PLAYER.accelTime)
      vel.x += (tx - vel.x) * k
      vel.y += (tz - vel.y) * k
      if (vel.lengthSq() < 1e-5) vel.set(0, 0)
      prev.copy(curr)
      const p = physics.movePlayer(vel.x, vel.y)
      curr.set(p.x, p.y, p.z)
      if (!zone.indoor && zone.exits.length) {
        const exit = exitAt(zone, curr.x, curr.z, vel.x, vel.y)
        if (exit) travel(exit)
      }
      speed = prev.distanceTo(curr) / dt
      walked += speed * dt
      if (walked > SOUND.stride) {
        walked = 0
        sound.sfx('step', SOUND.stepVolume)
      }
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
        : lifted
          ? 'hold'
          : running
            ? 'run'
            : speed > 0.25
              ? 'walk'
              : 'idle'
      assets.animate(player, clip, useAnim ? simTime - useAnim.start : time)

      // เครื่องมือในมือ: ขยายเข้าตอนใช้ ค้างไว้ถ้าใช้ต่อเนื่อง หดออกเมื่อหยุดใช้เกิน linger หรือเริ่มวิ่ง
      const toolId = inv().handTool
      const usingTool = !!useAnim && useAnim.tool !== 'sow'
      const wantTool = !!toolId && (usingTool || (simTime - hand.lastUse < TOOL_USE.linger && !running && !lifted && !useAnim))
      hand.scale = Math.min(1, Math.max(0, hand.scale + (wantTool ? dt / TOOL_USE.showTime : -dt / TOOL_USE.hideTime)))
      if (toolId && (hand.scale > 0 || toolObjs.has(toolId))) {
        const obj = hand.scale > 0 ? toolInHand() : toolObjs.get(toolId)!
        obj.visible = hand.scale > 0
        obj.scale.setScalar((obj.userData.baseScale as number) * Math.max(0.001, hand.scale))
      }

      if (show) assets.poseUpperBody(player, 'show', show.t) // ท่ายกแขนชูโชว์ของฝั่งกราฟิก
      if (emote && !(showHeld && emote.t > 0.3) && !assets.updateEmote(emote.group, (emote.t += dt))) clearEmote()
      // ปิดกล่องบทพูดแล้ว และฟองอารมณ์หมดเวลา → สีหน้ากลับเป็นปกติ
      if (faced && !dialogue.isOpen() && !emote) setFace(faced, 'normal')

      // โชว์ชิ้นที่เพิ่งสลับ: ขึ้น → ค้าง → หาย (เดินต่อได้ระหว่างโชว์)
      if (show) {
        const S = SWITCH_SHOW
        // ดีบัก: ค้างไว้กลางช่วงโชว์เพื่อถ่ายภาพ (เกมจริงเดินเวลาตามปกติ)
        show.t = showHeld ? Math.min(show.t + dt, S.up + S.hold / 2) : show.t + dt
        const k = show.t < S.up ? show.t / S.up : show.t < S.up + S.hold ? 1 : 1 - (show.t - S.up - S.hold) / S.down
        if (k <= 0) endShow()
        else {
          if (show.obj) {
            show.obj.scale.setScalar(Math.max(0.001, (show.obj.userData.showScale as number) * k))
            // หันด้านเฉียงเข้ากล้องตลอด (ไม่หมุน จะได้ไม่มีจังหวะที่เห็นแต่สันบาง ๆ)
            show.obj.rotation.y = follow.yaw - player.rotation.y + S.turn
          }
          show.at.set(drawn.x, playerHeight + S.lift + (show.obj ? S.size + S.labelLift : lifted ? 0.75 : 0.1), drawn.z)
        }
      }

      for (const f of view.facers) f.rotation.y = Math.atan2(drawn.x - f.position.x, drawn.z - f.position.z)
      for (let i = 0; i < view.animated.length; i++) {
        const a = view.animated[i]
        a.position.y = 0
        assets.animate(a, 'idle', time + i * 1.3)
      }
      if (crowdStamp !== crowdKey()) syncCrowd() // ชาวบ้านมา/ไปตามตารางเวลา
      crowd.update(time, drawn.x, drawn.z)
      herd.update(time, drawn.x, drawn.z)
      view.gates.update(dt, drawn.x, drawn.z)
      for (const pv of plotViews.values()) pv.sway(time)
      field?.update(drawn.x, drawn.z)
      for (const g of state.ground) g.obj.rotation.y = time * 0.8
      if (speed > 0.05 || (frames & 7) === 0) refreshTarget()
      arrow.position.y += Math.sin(time * 5) * 0.004
      arrow.rotation.y = time * 2

      follow.update(dt, drawn, physics)
      refreshStatus()
      sky.update(hour(), camera.position)
      sky.sun.target.position.copy(drawn)
      sky.sun.position.add(drawn)
      const now = { hour: hour(), season: dateOf(state.clock.dayIndex).season, weather: weatherToday(), indoor: !!zone.indoor }
      air.update(now, time, camera.position, drawn)
      sound.update({ ...now, shop: !!zone.building && !!SHOP_STOCK[zone.building], festival: !!festivalToday() })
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
    sound.pause(document.hidden)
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
        zoneName: zone.name,
        zoneSource: zoneSource(zone.id),
        indoor: !!zone.indoor,
        building: zone.building ?? null,
        returnTo: state.returnTo,
        npcs: npcs.map((m) => ({ id: m.id, name: m.name, x: m.obj.position.x, z: m.obj.position.z })),
        spots: spots.map((m) => ({ key: m.key, action: m.action, x: m.at[0], z: m.at[1], building: m.building ?? null })),
        talk: structuredClone(state.talk),
        friendship: { ...state.hearts },
        gifted: { ...state.gifted },
        lastGift,
        emote: emote?.bubble ?? null,
        faces: Object.fromEntries(npcs.map((m) => [m.id, (m.obj.userData.expression as string | undefined) ?? 'normal'])),
        content: { problems: CONTENT.problems.length, missing: CONTENT.missing },
        hour: hour(),
        clock: { ...state.clock, time: formatTime(state.clock.minute), ...dateOf(state.clock.dayIndex) },
        weather: weatherToday(),
        wetWeather: isWet(weatherToday()),
        vitals: { ...state.vitals, condition: condition(state.vitals) },
        money: state.money,
        salinity: saltNow(),
        gate: { ...state.gate },
        chest: [...state.chest],
        hay: state.hay,
        ranch: structuredClone(state.ranch),
        home: structuredClone(state.home),
        herd: herd.members.map((m) => ({ id: m.id, x: m.obj.position.x, z: m.obj.position.z })),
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
        air: air.active(),
        sound: sound.state(),
        light: { day: sky.day, sun: sky.sun.intensity, hemi: sky.hemi.intensity },
        water: { time: view.scenery.waterTime(), level: view.scenery.waterLevel() },
        quality: engine.quality,
        pixelRatio: renderer.getPixelRatio(),
        shadows: renderer.shadowMap.enabled,
        tool: inv().handTool,
        handItem: inv().handItem,
        inventory: structuredClone(state.inventory),
        shipping: structuredClone(state.shipping),
        /** ผลผลิตที่ชูเหนือหัวอยู่ (null = ไม่ได้ยกอะไร) */
        carried: lifted?.id ?? null,
        ground: state.ground.map((g) => ({ id: g.id, item: g.stack.id, count: g.stack.count, x: g.x, z: g.z })),
        target: state.target,
        using: useAnim?.tool ?? null,
        /** ชิ้นที่กำลังชูโชว์หลังสลับ */
        showing: show ? { kind: show.kind, id: show.id, label: show.label, t: show.t, hasObject: !!show.obj } : null,
        toolInHand: hand.scale,
        autoWalk: !!auto,
        dialogue: dialogue.isOpen(),
        panel: panel.isOpen(),
        settings,
        counts: { ...counts },
        plots: [...state.plots.values()].map((p) => ({ ...p, rebuilds: plotViews.get(p.id)?.rebuilds ?? 0 })),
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
      const all = [
        ...view.labels.map((l) => ({ key: l.key, dom: l.key, position: l.position })),
        ...[...npcLabels].map(([id, l]) => ({ key: id, dom: `npc:${id}`, position: l.position })),
      ]
      return all.map((l) => {
        const node = document.querySelector<HTMLElement>(`[data-label="${l.dom}"]`)!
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
    plotAt,
    fieldStats: () => field?.stats() ?? null,
    /** ---- ดีบัก/เทสต์เฟส 5 ---- */
    gotoZone(id: string, x?: number, z?: number) {
      state.returnTo = null
      loadZone(id, x !== undefined && z !== undefined ? { x, z } : undefined)
    },
    enterBuilding: (id: string, force = true) => enterBuilding(id, force),
    leaveBuilding,
    /** หมดสติทันที (ทางเดียวกับล้าถึง 100) */
    collapseNow: () => passOut(),
    /** ตั้งแต้มมิตรภาพตรง ๆ (เฉพาะเทสต์/ดีบัก) */
    setFriendship(id: string, points: number) {
      state.hearts = { ...state.hearts, [id]: points }
    },
    /** ค้างท่าโชว์หลังสลับไว้กลางช่วง (สำหรับถ่ายภาพ) */
    holdShow(on: boolean) {
      showHeld = on
    },
    setDay(dayIndex: number) {
      state.clock = { ...state.clock, dayIndex }
      refreshStatus()
    },
    setHour,
    setQuality,
    setTool,
    /** ตั้งประตูน้ำตรง ๆ (เฉพาะเทสต์/ดีบัก) */
    setGate(open: boolean, flushed = open) {
      state.gate = { ...state.gate, open, flushed }
      refreshStatus()
    },
    /** ตั้งกระเป๋าตรง ๆ (เฉพาะเทสต์/ดีบัก) */
    setInventory: (next: Inventory) => setInventory(structuredClone(next)),
    /** ---- ดีบัก/เทสต์เฟส 2 ---- */
    sleepNow: () => endDay(sleep(state.vitals, state.clock.minute, CALENDAR.wakeMinute), 'sleep'),
    setVitals(energy: number, fatigue: number) {
      state.vitals = { ...state.vitals, energy, fatigue }
    },
    /** ตั้งคอกตรง ๆ (เฉพาะเทสต์/ดีบัก) */
    setRanch: (next: Ranch) => setRanch(structuredClone(next)),
    openShop: (id: string) => openShop(id),
    /** ตั้งบ้านตรง ๆ (เฉพาะเทสต์/ดีบัก) */
    setHome(patch: Partial<GameState['home']>) {
      state.home = { ...state.home, ...structuredClone(patch) }
    },
    openKitchen: () => openKitchen(),
    enterHome,
    setMoney(amount: number) {
      state.money = amount
    },
    gameState: toGameState,
    saveSlot: (slot: SlotId) => writeSlot(slot, toSaveState(), v2Rest),
    loadSlot: async (slot: SlotId) => {
      const info = await readSlot(slot)
      if (info.save) loadSave(info.save)
      return info
    },
    /** ตั้งสถานะแปลงตรง ๆ (เฉพาะเทสต์/ดีบัก) */
    setPlot(id: string, patch: Partial<PlotState>) {
      // ตั้ง stage โดยไม่ระบุ growth: ให้ประมาณวันโตจากระยะใหม่
      const p = { ...state.plots.get(id)!, ...('stage' in patch && !('growth' in patch) ? { growth: undefined } : {}), ...patch }
      state.plots.set(id, p)
      drawPlot(p)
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
