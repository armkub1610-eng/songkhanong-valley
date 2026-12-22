// ตัวเชื่อมทุกระบบ: sim (กติกา) ↔ render ↔ ui ↔ input (action map เดียว)
import * as THREE from 'three'
import * as assets from './assets/registry'
import { createFollowCamera } from './camera/followCamera'
import { CALENDAR, SEASONS } from './data/calendar'
import { POND, RANCH_ENERGY, RANCH_GEAR, SPECIES, SUPPLIES, type House } from './data/animals'
import { ALL_BUILDS, EXTRA_BUILDS, BUILD_DAYS, BURNT, COOKWARE, DELIVERY_DAYS, GREENHOUSE_PLOTS, RECIPE, RECIPES } from './data/home'
import { STUMP, CHARGE_SECONDS, FISH, FISH_SIZE, FISH_SPOTS, MACHINE_COST, MACHINES, MINE, MINE_NAME, ORES, PATTERN, UPGRADE_DAYS, WATER_NAME, type LevelTool, type Machine, type MineId } from './data/gather'
import { CONTROLS, FARM_AIM, SWITCH_SHOW, TOOL_HIT, TOOL_USE, TRAVEL } from './data/controls'
import { ENERGY } from './data/energy'
import { CROP } from './data/crops'
import { TOOLS, type ToolId } from './data/hud'
import { BAG_SIZES, BASKET, ITEMS, baseItem, foodId, itemName } from './data/items'
import { FIXED_DT, PLAYER } from './data/player'
import { CONTENT } from './data/content'
import { FESTIVALS } from './data/festivals'
import { JEWELRY, GIFT_REACTION, GIFT_REPEAT, GIFT_WRAP, PLAYER_NAME_DEFAULT, type Bubble, type Face } from './data/gifts'
import { sceneOf } from './farm2d/scenes'
import { SHIPPING, SHOPS, SHOP_DISPLAY, SHOP_STOCK, MEAL_ICON } from './data/shops'
import { BUILDING, VILLAGER, ZONES, type ZoneKey } from './data/town'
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
import { createFarm2d, type Actor, type Farm2d, type FarmFrame } from './farm2d/view'
import { ZOOM_NAME, clampLevel, createWheelStep } from './farm2d/view/zoom'
import type { Burst, HitBurst } from './farm2d/view/life'
import { LOOK2D } from './data/look2d'
import { createPlotView, type PlotView } from './render/plotView'
import { createSky } from './render/sky'
import { createAtmosphere } from './render/atmosphere'
import { iconUrl } from './art/icons'
import { artV3, barArt, seasonArt, weatherArt } from './ui/artV3'
import { portraitFor } from './art/portraits3d'
import { SOUND } from './data/sound'
import { TEXT_SPEED_NAME, type TextSpeed } from './data/voices'
import { createSound } from './ui/sound'
import { fullscreenButton } from './ui/fullscreen'
import { closenessMark, backButton, createTitle, renderCalendar, renderFacts, renderItemGrid, renderMenu, renderPeople, renderPerson, type PersonInfo } from './ui/screens'
import { renderCards, renderReel, type Card } from './ui/gather'
import { renderPicks, renderRecipes, togglePick, type Pick } from './ui/kitchen'
import { actionRow, ageText, animalStatus, heartText, renderAnimals } from './ui/ranch'
import { createThumbs } from './render/thumbs'
import { buildZone } from './render/zoneView'
import { brushAnimal, addFish, capacity, collect, feedFish, feedHouse, incubate, isAdult, isAway, missingGear, occupancy, petAnimal, playWithDog, renameAnimal, resalePrice, sellAnimal, setOutside, useBreeding, useMedicine, type Animal, type Ranch } from './sim/animals'
import { GREENHOUSE_STORM, RIDE, SMELT } from './data/workshop'
import { canRide, greenhouseBroken, repairGreenhouse, REPAIR_ERROR_TEXT, RIDE_ERROR_TEXT, rideSpeed, smelt, SMELT_ERROR_TEXT } from './sim/workshop'
import { enterPoint, followStep, whistleShown, whistleText, whoComes, WHISTLE, type Companion, type Follower } from './sim/whistle'
import { advanceClock, dateOf, dayIndexOf, formatDate, formatTime, hourOf, type Clock } from './sim/clock'
import { tide } from './sim/daylight'
import { addEffort, addFatigue, collapse, condition, fatigueLevel, sleep, spendForTool, type Wake } from './sim/energy'
import { FACE_BY_HEART, festivalLine, fill, giftLine, romanceLines, type ScriptLine } from './sim/content'
import { pickFrom, pickLine } from './sim/dialogue'
import { approach, centerPull, createPress, fieldPace, dirHeading, sameCell, snapDir, stepAim, type Aim } from './sim/aim'
import { cellAt, cellCenter, cellId, cellOf, ringAround, createField, fieldFromSave, moatRects, packField } from './sim/field'
import { canGive, friendPrices, giftLevel, giveGift, heartColor, isBirthday, talkBonus } from './sim/friendship'
import { CHILD_ILL_TEXT, PAIR_KEY, type CareKind } from './data/story'
import { CANDIDATES } from './sim/content'
import { childName, callDoctor, canCare, careForChild, childIll, doctorFee, DOCTOR, illText, pairKeyOffers, propose, PROPOSE_ERROR_TEXT, spouseLine, type FamilyNight } from './sim/family'
import { CATEGORY_NAME, currentGate, epilogue, gateOpensOn, inspectGate, makePromise, nextClue, readBook, repairGate, takeClue, talkGate, totalScore, verdictScene, type Category } from './sim/story'
import { GATE_PLAN, EVALUATION, STORY } from './data/story'
import { seedLuck } from './sim/lotus'
import { canSow } from './sim/crops'
import { needHint, pickable, plotNeed, sowPlot, useToolOnPlot } from './sim/farm'
import {
  addTool,
  basketCount,
  consumeHand,
  cycleItem,
  hasTool,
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
import { BUILD_ERROR_TEXT, canCook, cook, hasGreenhouse, hasKitchen, houseLevel, missingTools, nextBuild, pantry, readCookbook, startBuild, store, unstore } from './sim/home'
import { fishItem, logFish, rollCatch, type Catch } from './sim/fishing'
import { forageLeft, takeForage } from './sim/forage'
import { descend, mineLayout, mineSeed, rockDrop, rockHits, startFloors, type Rock } from './sim/mine'
import { areaCells, buyMachine, canCapacity, cardinal, countItem, takeItem, levelName, levelOf, MACHINE_ERROR_TEXT, patternOf, practice, process, refill, startUpgrade, UPGRADE_ERROR_TEXT, upgradeCost } from './sim/tools'
import { speedForStrength } from './sim/movement'
import { dropEgg, eggWait, springOpen, stepSoak, takeEggs, waterfallVolume, whoSoaks } from './sim/spring'
import { nextMorning, type MorningReport } from './sim/overnight'
import { createPlot, isGreenhousePlot, type PlotState } from './sim/plot'
import { createRng, hashSeed } from './sim/rng'
import { canEnter, villagersInside, villagersOutside, whereIs } from './sim/schedule'
import { boxValue, canShip, pickupIfDue, putInBox } from './sim/shipping'
import { displaySlots } from './farm2d/scenes/rooms'
import { BUY_ERROR_TEXT, buy, buyForHome, buyForRanch, eat, isOpen, shopOffers, shopSign, type Offer } from './sim/shop'
import { mapZones } from './sim/townMap'
import type { SaveV3 } from './sim/save'
import { createNewGame, GATES, type GameState } from './sim/state'
import { beginOpening, finishIntro, meetMayor, skipTutor, tutorAdvance, tutorStep, waiting } from './sim/opening'
import { record } from './sim/ledger'
import { planSummary } from './sim/routine'
import { GREETER, GREETER_PACE, MAYOR_LINES, PROMISE_PAGE, TUTOR, TUTOR_DAYS, WAIT_AT, type TutorGoal } from './data/opening'
import { createStoryScreens } from './systems/story'
import { createChoice, createIntro } from './ui/intro'
import { isWet, toolCostMultiplier, weatherOn } from './sim/weather'
import { exportSave, importSave, listSlots, readSlot, writeSlot, type SlotId } from './storage/saveStore'
import { createHud, type SlotView } from './ui/hud'
import { isSeed, pickSlot, slotStack, thirdChoice, toolSlots } from './sim/toolbar'
import { el, type IconName } from './ui/icons'
import { createLabels, type WorldLabel } from './ui/labels'
import type { Ctx } from './systems/ctx'
import { createDailyScreens } from './systems/daily'
import { createFestivalScreens, FESTIVAL_SPOT } from './systems/festival'
import { festivalNow } from './sim/festival'
import { createWineScreens } from './systems/wine'
import { createLotusScreens } from './systems/lotus'
import { createFamilyScreens } from './systems/family'
import { rivalCouples, type SceneHit } from './sim/romance'
import { RIVALS } from './data/romance'
import { craftJewelry, finishScene, sceneNow } from './sim/social'
import { createWorkshopScreens, digCellNear, digFind, digSpots } from './systems/workshop'
import { barrelState, hasCellar, wineOf } from './sim/wine'
import { dressZone } from './world/fair'
import { setCellar } from './world/farm2dZone'
import { renderMap } from './ui/map'
import { createMinimap, mapArt, type MapExit } from './ui/minimap'
import { createDialogue, createPanel, createStickRing } from './ui/overlays'
import { loadSettings, saveSettings } from './ui/settings'
import { CLUE_AT, INTERIOR_PREFIX, MINE_PREFIX, mineZoneId, SPOT_ACTION } from './world/town'
import { EDGE_ARROW, routeTo, arrivalPoint, exitAt, exitLine, zoneKeyOf } from './world/travel'
import { alongPath, exitPoint, lanePath, routePoints } from './world/routes'
import { onFlatPath } from './world/pens'
import type { ZoneData, ZoneExit, ZoneMarker } from './world/types'
import { reachable } from './world/reach'
import { getZone, zoneSource, useFlatFarm } from './world/zones'
import { BUMP, DOOR_KIND, REFILL_SECONDS, TRANSITION, ZONE_BANNER, type DoorKind } from './data/transition'
import { createTapQueue, createSequence, type Step } from './engine/sequence'
import { LIGHT } from './data/light'
import { LOOK_V3 } from './data/look'
import { SEASON_NAME, WEEKDAY_FULL } from './data/calendar'
import { VILLAGERS } from './data/town'
import { closeness, heartOf } from './sim/friendship'
import { cleanName, DOG_NAME_DEFAULT, farmTitle, type Profile } from './sim/profile'
import { completion } from './sim/summary'
import { createNaming } from './ui/naming'
import './ui/fonts'
import { animate, isSprite, skin, updateActors } from './render/actor'
import { pixelate, pixelateImages, pixelFace } from './ui/pixelArt'
import { zoneBounds } from './world/geometry'
import { createDoorway, type Doorway } from './render/doorway'
import { createCurtain, type Shade } from './ui/curtain'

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
  /** หินในเหมือง */
  | { kind: 'rock'; id: string; x: number; z: number }

interface GroundItem {
  id: string
  stack: Stack
  obj: THREE.Object3D
  x: number
  z: number
  /** ของป่าที่ขึ้นเอง ("โซน:จุด") */
  forage?: string
}
/** ข้อความเมื่อเครื่องมือโดนหลายช่อง */
const TOOL_DONE: Record<ToolId, string> = { hoe: 'พรวนดิน', can: 'รดน้ำ', sickle: 'เก็บเกี่ยว', axe: 'ฟัน', hammer: 'ทุบ', rod: 'ตก' }

const FARM_ZONE = ZONES.A.id
const NPC_LABEL_RANGE = 4
const RANGE = { plot: PLAYER.interactRange, npc: 1.85, item: 1.2, animal: 1.4, spot: 1.6, rock: 1.5 } as const
const TOOL_CLIP: Record<ToolId | 'sow', string> = { hoe: 'hoe', sow: 'sow', can: 'can', sickle: 'sickle', axe: 'axe', hammer: 'hammer', rod: 'rod' }
/** แปลงเดี่ยวนอกไร่ตาราง (ฉากทดลอง): หว่านรอบช่องเป้าที่ห่างไม่เกินนี้ */
const SOW_REACH = 1.6
/** ไร่ตาราง: ช่องเป้าคือช่องที่อยู่หน้าตัวละครระยะนี้ */
const FIELD_REACH = FARM_AIM.reach

export async function createGame(opts: GameOptions = {}) {
  const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
  const hudRoot = document.querySelector<HTMLElement>('#hud')!
  const engine = createEngine(canvas)
  pixelateImages(hudRoot)
  const { scene, camera, renderer } = engine
  const physics = await createPhysics() // รอ Rapier ก่อนเริ่มลูป
  // ตัววาด 2D ของฟาร์ม: โซนที่มี flat ใช้ตัวนี้แทนฉาก 3D (เปิดไม่ได้ = กลับไปฉากเดิม)
  let flat: Farm2d | null = null
  if (getZone(FARM_ZONE).flat)
    try {
      flat = await createFarm2d(canvas.parentElement!, document.querySelector('#labels'))
      flat.resize(engine.width, engine.height)
    } catch (e) {
      console.warn('ตัววาด 2D เปิดไม่ได้ ใช้ฉากเดิม', e)
      useFlatFarm(false)
    }
  let zone = getZone(opts.zone ?? FARM_ZONE)

  const sky = createSky(scene)
  const air = createAtmosphere(scene, sky)
  let view = buildZone(zone, scene, physics)
  const labels = createLabels(document.querySelector<HTMLElement>('#labels')!)
  for (const l of view.labels) if (l.key !== 'counter' || !SHOP_STOCK[zone.building ?? '']) labels.add(l.key, l.text, l.position, l.range) // ในร้านไม่ให้ป้ายเคาน์เตอร์บังเจ้าของ

  // ---- สถานะเกม ----
  // ค่าเริ่มเกมใหม่มาจาก sim/state ที่เดียว (ตัวจำลองและเทสต์ใช้ชุดเดียวกัน)
  const fresh = createNewGame([], FARM_ZONE, 0, 0, hashSeed('new-game', Date.now()))
  let purse = opts.money ?? fresh.money
  const state = {
    clock: {
      dayIndex: dayIndexOf(opts.year ?? 1, opts.season ?? 0, opts.day ?? 1),
      minute: opts.hour !== undefined ? opts.hour * 60 : CALENDAR.wakeMinute,
    } as Clock,
    weatherSeed: fresh.weatherSeed,
    /** อากาศที่บังคับไว้เฉพาะวันนี้ (ดีบัก) */
    forcedWeather: (opts.weather ?? null) as Weather | null,
    vitals: fresh.vitals,
    /** เปลี่ยนเงินเมื่อไหร่ จดลงบัญชีของฤดูให้เอง (โหลดเซฟตั้ง purse ตรง ๆ ไม่ผ่านบัญชี) */
    get money(): number {
      return purse
    },
    set money(v: number) {
      this.life.ledger = record(this.life.ledger, this.clock.dayIndex, v - purse)
      purse = v
    },
    hearts: {} as Record<string, number>,
    plots: new Map<string, PlotState>(),
    /** กระเป๋า เครื่องมือ ของในมือ ตะกร้า (sim/inventory) */
    inventory: fresh.inventory,
    /** กล่องส่งของ (sim/shipping) */
    shipping: fresh.shipping,
    /** ประตูน้ำ 5 บานที่ซ่อมแล้ว (เนื้อเรื่อง) */
    gate: fresh.gate,
    /** หีบเครื่องมือที่บ้าน */
    chest: fresh.chest,
    /** หญ้าแห้งในไซโล */
    hay: 0,
    ranch: fresh.ranch,
    home: fresh.home,
    gather: fresh.gather,
    life: fresh.life,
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
    profile: null as Profile | null,
    returnTo: null as { zone: string; x: number; z: number; facing?: number } | null,
    target: null as Target | null,
    running: false,
  }
  /** ข้อมูลเซฟเดิมรุ่น 2 ที่ระบบยังไม่ได้ใช้ — เก็บไว้เขียนกลับทุกครั้งที่บันทึก */
  let v2Rest: Record<string, unknown> | undefined
  let lastReport: MorningReport | null = null
  const hour = () => hourOf(state.clock)
  const weatherToday = (): Weather => state.forcedWeather ?? weatherOn(state.weatherSeed, state.clock.dayIndex)
  let settings = loadSettings()
  flat?.zoomTo(settings.zoom, false)
  /** ระยะภาพฉาก 2D (บีบนิ้ว ล้อเมาส์ แตะสองครั้ง ปุ่ม +/− ในตั้งค่า) จำไว้ในการตั้งค่า */
  const setZoom = (l: number, animate = true) => {
    if (!flat) return
    settings = { ...settings, zoom: flat.zoomTo(clampLevel(l), animate) }
    saveSettings(settings)
  }
  const wheelStep = createWheelStep()
  const sound = createSound(() => settings)
  let walked = 0
  /** ชั้นเหมืองที่อยู่ตอนนี้: หินที่เหลือ จำนวนครั้งที่ทุบแต่ละก้อน และครั้งที่ขุดปากหลุม */
  let mineRun: { rocks: Rock[]; hits: Record<string, number>; digs: number; /** ช่องพื้นที่ขุดแล้ว */ dug: Set<string> } | null = null
  let mineVisit = 0
  /** เปลี่ยนชั้นหลังท่าขุดจบ (เปลี่ยนฉากกลางท่าไม่ได้) */
  let descendTo: { mine: MineId; level: number } | null = null
  /** กำลังกดค้างชาร์จเครื่องมือ */
  let charge: { target: Target; tool: string; start: number; level: number } | null = null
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
    flat?.plot(p)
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
      field = zone.flat ? { sync: (p) => flat!.plot(p), update() {}, stats: () => ({ ...flat!.stats() }) as unknown as ReturnType<FieldRender['stats']>, dispose() {} } : createFieldRender(view.root)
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
  /** นายกเดินกลับเมืองหลังให้กุญแจ */
  let homeward: { id: string; path: [number, number][]; t: number; seconds: number } | null = null
  const waitingNow = () => (hour() < 20 ? waiting({ clock: state.clock, life: state.life } as GameState) : null)
  /** จุดยืนรอหน้าบ้าน (วัดจากประตูบ้านของฉากจริง) */
  const waitPoint = (): [number, number] => {
    const m = (getZone(FARM_ZONE).markers ?? []).find((x) => x.key === 'home')!
    return [m.at[0] + WAIT_AT[0], m.at[1] + WAIT_AT[1]]
  }
  const crowdKey = () => `${zone.id}|${state.clock.dayIndex}|${Math.floor(state.clock.minute / TRAVEL.crowdEveryMinutes)}|${weatherToday()}|${waitingNow()}|${homeward?.id}`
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
    // เปิดเกม: นายกหรือคนสอนยืนรอหน้าบ้าน (ไม่โผล่ซ้ำที่อื่นในเวลาเดียวกัน)
    const guest = waitingNow()
    const skip = [guest, homeward?.id]
    for (let i = list.length - 1; i >= 0; i--) if (skip.includes(list[i].id)) list.splice(i, 1)
    const at = routePoints(zone, list.map((v) => v.id), dayIndex, minute, weatherToday()) // กิจวัตร: ยืนที่จุดแวะหรือเดินตามถนน
    if (zone.id === FARM_ZONE)
      for (const [id, p] of [[guest, waitPoint()], [homeward?.id, homeward && alongPath(homeward.path, homeward.t)]] as const)
        if (id && p) {
          list.push(VILLAGER[id])
          at.set(id, p)
        }
    const r = crowd.sync(list.map((v) => ({ id: v.id, name: v.name, x: at.get(v.id)![0], z: at.get(v.id)![1], rest: zone.indoor ? 0 : undefined })))
    for (const id of r.removed) {
      labels.remove(`npc:${id}`)
      npcLabels.delete(id)
    }
    for (const m of r.added) npcLabels.set(m.id, labels.add(`npc:${m.id}`, m.name, new THREE.Vector3(), NPC_LABEL_RANGE))
    for (const m of crowd.members) npcLabels.get(m.id)?.position.set(m.obj.position.x, m.height + 0.35, m.obj.position.z)
    npcs = [...staticNpcs(), ...crowd.members]
  }

  // สัตว์ของผู้เล่น: อยู่ในคอกริมสวน (โซนที่มีไร่)
  const herd = createHerd(() => view.root, () => zone.pen)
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
    ...(z.markers ?? []).flatMap((m) => { const action = m.action ?? SPOT_ACTION[`${z.id}:${m.key.split(':')[0]}`]; return action ? [{ key: m.key, at: m.at, action, building: m.building }] : [] }),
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
  /** ผู้เล่นชาย (ART_DIRECTION_V2 5.1) */
  const PLAYER_MODEL = 'playerb'
  const actorTint = new THREE.Color()
  const WHITE = new THREE.Color(0xffffff)
  const player = assets.make('characters', PLAYER_MODEL)
  skin(player, PLAYER_MODEL)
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
  const press = createPress<Target>()
  /** ระยะที่เดินต่อเนื่องในไร่ตั้งแต่ออกตัวหรือใช้เครื่องมือล่าสุด (ช่อง) */
  let fieldWalk = 0
  let useAnim: { tool: ToolId | 'sow'; rem: number; start: number; apply: (() => void) | null; clip?: string; /** ปล่อยจากท่าชาร์จ: เริ่มที่จังหวะเงื้อเลย */ wound?: boolean } | null = null
  let auto: { x: number; z: number; stop: number; then: () => void; t: number } | null = null
  let simTime = 0

  /** ท่าใหม่ของฝั่งกราฟิก: ใช้เมื่อโมเดลประกาศชื่อท่าไว้ใน userData.clips ไม่งั้นใช้ท่าสำรอง */
  const clipOf = (want: string | undefined, fallback: string) => (want && (player.userData.clips as string[] | undefined)?.includes(want) ? want : fallback)
  const follow = createFollowCamera(camera, () => engine.grid.h)
  /** โซนหน้าตาใหม่ใช้กล้องล็อกมุมเฉียง โซนอื่นกล้องเดิม */
  const applyLook = () => {
    flat?.setActive(!!zone.flat)
    if (zone.flat) {
      flat!.setScene(zone.id)
      engine.setPixel(false)
      sky.showDome(true)
      air.setVeilScale(1)
      follow.setLock(null)
      follow.yaw = 0 // กล้อง 2D ไม่หมุน: ขึ้นบนจอ = ทิศเหนือเสมอ
      return
    }
    camera.updateProjectionMatrix()
    engine.setPixel(!!zone.look)
    sky.showDome(!zone.look)
    air.setVeilScale(zone.look ? 12 : 1)
    if (!zone.look) return follow.setLock(null)
    const b = zoneBounds(zone)
    const e = LOOK_V3.camera.edge
    const R = LOOK_V3.camera.room
    const box = (r: number) => ({ x0: R.shift - r, x1: R.shift + r, z0: R.shift - r, z1: R.shift + r })
    const out = { x0: b.x0 + e, x1: b.x1 - e, z0: b.z0 + e, z1: b.z1 - e }
    follow.setLock({
      levels: zone.indoor ? LOOK_V3.camera.indoor : LOOK_V3.camera.outdoor,
      // ในห้อง: มองกลางห้องเสมอ จะได้เห็นทั้งห้อง
      bounds: zone.indoor ? [box(R.near), box(0)] : [out, out],
      start: zone.indoor ? 1 : undefined,
      lead: zone.indoor ? 0 : LOOK_V3.camera.lead,
    })
  }
  applyLook()
  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)

  function teleport(x: number, z: number) {
    // เซฟจากผังเดิมอาจอยู่ในบ้านหรือน้ำของผังใหม่: ย้ายไปจุดเริ่มของโซน
    if (zone.flat && [...zone.water, ...(zone.blocks ?? [])].some((r) => Math.abs(x - r.at[0]) < r.size[0] / 2 + 0.2 && Math.abs(z - r.at[1]) < r.size[1] / 2 + 0.2)) [x, z] = zone.spawn.at
    flat?.snap()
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
  /** ท่าสั้นที่ไม่ใช่เครื่องมือ (ยกของ ยื่นของขวัญ ลูบสัตว์) — ภาพอย่างเดียว ไม่ล็อกการเดิน */
  let gesture: { clip: string; start: number; until: number } | null = null
  const act = (clip: string, seconds: number) => {
    gesture = { clip, start: simTime, until: simTime + seconds }
  }
  const fx = (kind: Exclude<Burst, HitBurst>, x: number, y: number, z: number) => (zone.flat ? flat!.burst(kind, x, z) : air.burst(kind, x, y, z))
  /** เศษกระเด็นตอนเครื่องมือลงช่อง (ฉาก 3D เดิมมีแค่น้ำกับฝุ่น) */
  const hit = (kind: Burst, x: number, z: number) => {
    if (zone.flat) flat!.burst(kind, x, z)
    else if (kind !== 'leaf') air.burst(kind === 'water' ? 'splash' : 'dust', x, 0.25, z)
  }
  /** แถบเครื่องมือ: ชิ้นที่เลือกไว้ช่องที่ 3 และมือที่เลือกล่าสุด (กรอบเรือง) */
  let third = 'axe'
  let activeHand: 'tool' | 'seed' | 'item' = 'tool'
  // ---- สลับแล้วต้องรู้ทันทีว่าถืออะไร (HARVEST_PLAN 3.0): ชูชิ้นใหม่เหนือหัว + ป้ายชื่อ และภาพจริงบนปุ่ม ----
  const ownThumbs = createThumbs()
  // ภาพไอคอนของชิ้น: ใช้ของ registry (ฝั่งกราฟิก) ก่อน; ชิ้นที่ยังเป็นกล่องชั่วคราวใช้ภาพเรนเดอร์ของเราแทน
  const thumbs = { get: (category: string, id: string, options?: { level: number }) => (options && category === 'tools' ? barArt(id, options.level) : '') || artV3(category, id) || assets.icon(category, id) || (category === 'seeds' && assets.icon('harvest', id)) || ownThumbs.get(category, id) }
  /** หมวดและ id ใน registry ของของชิ้นหนึ่ง */
  const assetOf = (itemId: string): [string, string] =>
    itemId === GIFT_WRAP.id ? ['tools', 'gift'] : itemId === JEWELRY.id ? ['ore', JEWELRY.ore] : ITEMS[itemId]?.kind === 'crop' || ITEMS[itemId]?.kind === 'flower' ? ['harvest', itemId] : ITEMS[itemId]?.kind === 'food' ? ['food', itemId.slice(5)] : ITEMS[itemId]?.kind === 'pantry' || ITEMS[itemId]?.kind === 'material' ? ['supplies', itemId] : ITEMS[itemId]?.kind === 'forage' ? ['forage', itemId] : ITEMS[itemId]?.kind === 'ore' ? ['ore', itemId] : ITEMS[itemId]?.kind === 'fish' ? ['fish', itemId.slice(5).replace(/-[ml]$/, '')] : ITEMS[itemId]?.kind === 'product' || ITEMS[itemId]?.kind === 'wine' ? ['products', baseItem(itemId)] : itemId === BASKET.id ? ['gear', itemId] : ITEMS[itemId]?.kind === 'seed' ? ['seeds', itemId.replace('seed:', '')] : ['props', itemId]
  /** เบ็ดอยู่หมวด gear ใน registry เครื่องมืออื่นอยู่หมวด tools */
  const toolAsset = (id: string): [string, string] => (id === 'rod' ? ['gear', 'rod'] : ['tools', id])
  const toolLook = (id: string) => ({ level: levelOf(state.gather, id) })
  const toolThumb = (id: string) => thumbs.get(...toolAsset(id), toolLook(id))
  /** วาดแถบ 5 ช่องใหม่ทั้งแถบจากกระเป๋า */
  const refreshToolbar = () => {
    third = thirdChoice(inv(), third)
    const active = activeHand !== 'tool' && slotStack(inv(), activeHand).held ? activeHand : 'tool'
    const tools = toolSlots(inv(), third).map((id): SlotView => {
      const t = TOOLS.find((x) => x.id === id)!
      const owned = hasTool(inv(), id)
      const held = inv().handTool === id
      return {
        kind: id,
        label: `${t.label}${owned ? '' : ' (ไม่ได้พก)'}${owned && id === 'can' ? ` น้ำ ${state.gather.water}/${canCapacity(state.gather)}` : ''}`,
        art: toolThumb(id),
        missing: !owned,
        held,
        selected: held && active === 'tool',
        water: owned && id === 'can' ? state.gather.water / canCapacity(state.gather) : undefined,
      }
    })
    const items = (['seed', 'item'] as const).map((kind): SlotView => {
      const { stack, held } = slotStack(inv(), kind)
      const name = kind === 'seed' ? 'เมล็ด' : 'ของในมือ'
      if (!stack) return { kind, label: `${name}: ไม่มี`, art: '', missing: true, held: false, selected: false }
      return {
        kind,
        label: itemName(stack.id),
        art: (kind === 'seed' && barArt('seeds')) || thumbs.get(...assetOf(stack.id)),
        tag: kind === 'seed' ? thumbs.get(...assetOf(stack.id)) : undefined,
        count: stack.id === BASKET.id ? basketCount(inv()) : stack.count,
        missing: false,
        held,
        selected: held && active === kind,
      }
    })
    hud.setSlots([...tools, ...items])
  }
  /** แตะช่องในแถบ */
  const tapSlot = (i: number) => {
    if (i < 3) {
      const id = toolSlots(inv(), third)[i] as ToolId
      if (!hasTool(inv(), id)) return hud.toast(`ไม่ได้พก${TOOLS.find((x) => x.id === id)!.label}`)
      activeHand = 'tool'
      return setTool(id)
    }
    const kind = i === 3 ? 'seed' : 'item'
    if (!slotStack(inv(), kind).stack) return hud.toast(kind === 'seed' ? 'ไม่มีเมล็ดในกระเป๋า' : 'ไม่มีของในกระเป๋า')
    setInventory(pickSlot(inv(), kind))
    activeHand = kind
    refreshToolbar()
    hud.toast(handName())
    showItem()
  }
  const pic = (src: string) => el('img', { src, alt: '', className: 'hud-pic' })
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
      const model = kind === 'tool' ? assets.make(...toolAsset(id), toolLook(id)) : assets.make(...assetOf(id))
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
        act('lift', 0.34)
      }
    }
    hud.setCarrying(!!h)
    const tool = inv().handTool as ToolId | null
    for (const [id, obj] of toolObjs) if (id !== tool) obj.visible = false
    refreshToolbar()
  }
  const setInventory = (next: Inventory) => {
    const toolChanged = next.handTool !== state.inventory.handTool
    const itemChanged = next.handItem?.id !== state.inventory.handItem?.id
    state.inventory = next
    if (toolChanged) {
      hand.scale = 0
      activeHand = 'tool'
    } else if (itemChanged && next.handItem) activeHand = isSeed(next.handItem) ? 'seed' : 'item'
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
    const obj = ['product', 'food', 'pantry', 'forage', 'material', 'ore', 'fish', 'wine'].includes(ITEMS[stack.id]?.kind ?? '') ? assets.make(...assetOf(stack.id)) : ITEMS[stack.id]?.kind === 'crop' ? assets.make('harvest', stack.id) : assets.make(stack.id === BASKET.id ? 'gear' : 'seeds', stack.id.replace('seed:', ''))
    obj.position.set(x, 0.05, z)
    view.root.add(obj)
    state.ground.push({ id: `g${++groundSeq}`, stack, obj, x, z })
  }
  const nextItem = () => {
    setInventory(cycleItem(inv()))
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
      obj = assets.make(...toolAsset(id), toolLook(id))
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
    for (const d of onDisplay()) consider({ kind: 'spot', id: `sell:${d.id}`, x: d.x, z: d.z }, 1.25, 0.4)
    if (mineRun) for (const r of mineRun.rocks) consider({ kind: 'rock', id: r.id, x: r.x, z: r.z }, RANGE.rock)
    if (best) return best
    for (const pv of plotViews.values()) consider({ kind: 'plot', id: pv.id, x: pv.position.x, z: pv.position.z }, RANGE.plot)
    if (best || !field) return best
    // ไร่ตาราง: ช่องหน้าตัวละคร (ยืนชิดขอบไร่หันออกนอกไร่ = ช่องที่ยืนอยู่)
    aim = stepAim(aim, curr.x, curr.z, heading)
    return aim.cell ? cellTarget(aim.cell.col, aim.cell.row) : null
  }
  /** ช่องที่เล็งอยู่ (จำข้ามเฟรม เป้าจะได้ไม่เด้ง) */
  let aim: Aim | null = null
  const farmHand = () => {
    const h = inv().handItem
    return FARM_AIM.tools.includes(inv().handTool ?? '') || (!!h && ITEMS[h.id]?.kind === 'seed')
  }
  /** กำลังทำไร่: ยืนบนช่องในไร่พร้อมเครื่องมือไร่หรือเมล็ด → เดินช้าลง หยุดทันที */
  const farming = () => !!field && farmHand() && !!cellAt(curr.x, curr.z)
  /** หว่านรอบตัว: เมล็ดในมือ + ช่องที่ยืนเป็นช่องกลาง → ช่องรอบ ๆ ที่หว่านได้ตอนนี้ (null = ไม่ได้อยู่ในไร่หรือไม่ได้ถือเมล็ด) */
  const sowRing = (t: Target | null): { centre: string; cells: string[] } | null => {
    const crop = ITEMS[inv().handItem?.id ?? '']?.kind === 'seed' ? ITEMS[inv().handItem!.id].crop : undefined
    if (!field || !crop || t?.kind !== 'plot' || !cellOf(t.id)) return null
    const at = cellAt(curr.x, curr.z)
    const centre = at ? cellId(at.col, at.row) : t.id
    const season = dateOf(state.clock.dayIndex).season
    return { centre, cells: ringAround(centre).filter((id) => sowPlot(state.plots.get(id)!, crop, season).ok) }
  }
  /** กดใช้แล้วจะหว่าน: เลือกเมล็ดอยู่และมีช่องให้หว่าน */
  const willSow = (t: Target | null) => {
    const ring = activeHand === 'seed' ? sowRing(t) : null
    return ring?.cells.length ? ring : null
  }
  const cellTarget = (col: number, row: number): Target => {
    const [x, z] = cellCenter(col, row)
    return { kind: 'plot', id: cellId(col, row), x, z }
  }
  const useIconFor = (t: Target | null): IconName => {
    if (!t) return 'hand'
    if (t.kind === 'npc') return 'talk'
    if (t.kind === 'rock') return 'hammer'
    if (t.kind === 'spot' && t.id === 'mine-down') return 'hoe'
    if (t.kind === 'item' || t.kind === 'spot' || t.kind === 'animal') return 'hand'
    // แปลง: แสดงเครื่องมือที่แปลงต้องการ (ถ้าไม่ตรงกับที่ถือ ผู้เล่นจะเห็นว่าต้องสลับเป็นอะไร)
    if (willSow(t)) return 'seed'
    if (pickable(state.plots.get(t.id)!)) return 'hand'
    const need = plotNeed(state.plots.get(t.id)!)
    return need === 'sow' ? 'seed' : (need ?? (inv().handTool as ToolId | null) ?? 'hand')
  }
  /** ป้ายราคาของชิ้นที่ยืนอยู่หน้าโต๊ะ (ร้านค้า) */
  let tagOf = ''
  const priceTag = (t: Target | null) => {
    const id = t?.kind === 'spot' && t.id.startsWith('sell:') ? t.id : ''
    if (id === tagOf) return
    labels.remove('price')
    tagOf = id
    const d = id && onDisplay().find((x) => `sell:${x.id}` === id)
    if (d) labels.add('price', d.offer ? `${d.offer.name.replace(/ \(.*\)$/, '')} · ${d.offer.price.toLocaleString('en-US')}` : `${itemName(d.id)} · ยังไม่ขาย`, new THREE.Vector3(d.x, 1.6, d.z), 3)
  }
  const refreshTarget = () => {
    const t = modal() || seq.busy() || soaking ? null : (charge?.target ?? press.target(findTarget))
    state.target = t
    priceTag(t)
    ring.visible = arrow.visible = !!t
    if (t) {
      const s = t.kind === 'plot' ? (field ? 0.72 : 1) : t.kind === 'spot' ? 1 : t.kind === 'npc' || t.kind === 'animal' ? 0.75 : 0.5
      ring.scale.setScalar(s)
      ring.position.set(t.x, 0.15, t.z)
      const sow = willSow(t)
      if (sow) {
        const c = cellOf(sow.centre)!
        const [x, z] = cellCenter(c.col, c.row)
        ring.position.set(x, 0.15, z)
        ring.scale.setScalar(1.9)
      }
      if (charge) {
        // ชาร์จอยู่: วงครอบพื้นที่ที่จะโดน
        const [across, forward] = patternOf(charge.tool, charge.level)
        const [dx, dz] = cardinal(heading)
        ring.scale.setScalar(Math.max(across, forward) * 0.62 + 0.1)
        ring.position.set(t.x + (dx * (forward - 1)) / 2, 0.15, t.z + (dz * (forward - 1)) / 2)
      }
      arrow.position.set(t.x, t.kind === 'npc' ? playerHeight + 0.45 : t.kind === 'plot' || t.kind === 'animal' ? 1.5 : 0.9, t.z)
    }
    const useIcon = useIconFor(t)
    hud.setUseIcon(useIcon)
    // ปุ่มใช้: ถ้าสิ่งที่จะทำคือใช้เครื่องมือหรือหว่านเมล็ด แสดงภาพจริงของชิ้นนั้น
    const h = inv().handItem
    hud.setUseArt(TOOLS.some((x) => x.id === useIcon) ? toolThumb(useIcon) : useIcon === 'seed' && h ? thumbs.get(...assetOf(h.id)) : null)
  }

  // ---------- การกระทำ ----------
  let title: { close(): void } | null = null
  const modal = () => !!title || dialogue.isOpen() || panel.isOpen()
  /** กำลังเปลี่ยนโซน/เข้าประตู: ปุ่มไม่ทำงาน เวลาในเกมหยุด */
  const seq = createSequence()
  const taps = createTapQueue(() => seq.busy())
  const curtain = createCurtain()
  /** ทิศที่ตัวละครเดินเองระหว่างเปลี่ยนฉาก */
  let walkDir: [number, number] | null = null
  const startUse = (tool: ToolId | 'sow', apply: () => void, target: Target | null = null) => {
    press.lock(target)
    useAnim = {
      tool,
      rem: TOOL_USE.duration,
      start: simTime,
      apply: () => {
        sound.sfx(tool === 'sow' ? 'brush' : tool)
        const x = target?.x ?? curr.x + Math.sin(heading) * FIELD_REACH
        const z = target?.z ?? curr.z + Math.cos(heading) * FIELD_REACH
        if (tool in TOOL_HIT) hit(TOOL_HIT[tool as keyof typeof TOOL_HIT], x, z)
        apply()
      },
    }
    hand.lastUse = simTime
    vel.set(0, 0)
  }
  /** กดใช้แต่ไม่มีอะไรให้ทำ: เหวี่ยงเครื่องมือเปล่า ๆ ไม่เสียแรง (กดแล้วต้องเห็นผลทุกครั้ง) */
  const whiff = () => {
    const tool = inv().handTool as ToolId | null
    if (!tool || lifted || zone.indoor || !['hoe', 'sickle', 'axe', 'hammer'].includes(tool)) return
    useAnim = { tool, rem: TOOL_USE.duration, start: simTime, apply: () => sound.sfx('brush', 0.4) }
    hand.lastUse = simTime
    vel.set(0, 0)
  }
  const faceTo = (x: number, z: number) => {
    heading = Math.atan2(x - curr.x, z - curr.z)
  }
  /** หันหาช่องในไร่: ช่องที่เล็งอยู่ = หันตรงทิศที่เล็ง (ไม่หันเฉียงจนเป้าถัดไปเปลี่ยน) */
  const faceCell = (t: Target) => {
    const c = cellOf(t.id)
    if (!c || !aim) return faceTo(t.x, t.z)
    if (sameCell(aim.cell, c)) heading = dirHeading(aim.dir)
    else {
      faceTo(t.x, t.z)
      const dir = snapDir(null, heading)
      heading = dirHeading(dir)
      aim = { dir, cell: c }
    }
  }
  // ---------- คุย / ให้ของขวัญ / สีหน้า / ฟองอารมณ์ (CAST_AND_TOWN 5, 5.1) ----------
  const playerName = () => state.profile?.player ?? PLAYER_NAME_DEFAULT
  const dogName = () => state.profile?.dog ?? DOG_NAME_DEFAULT
  const zoneTitle = () => (zone.id === FARM_ZONE ? farmTitle(state.profile) : zone.name)
  /** ชื่อที่ผู้เล่นตั้งบนป้ายในฉากและแถบสถานะ */
  const applyNames = () => {
    labels.setText('dog', dogName())
    hud.setZone(zoneTitle())
  }
  /** สั่งเปลี่ยนสีหน้าของโมเดล 3D ผ่าน registry (userData.face เป็นแผ่นหน้าของโมเดล ห้ามเขียนทับ) */
  let faced: THREE.Object3D | null = null
  const setFace = (obj: THREE.Object3D, face: Face) => {
    assets.setExpression(obj, face)
    faced = face === 'normal' ? null : obj
  }
  const lookOf = (def: (typeof VILLAGER)[string], face: Face) => {
    // รูปหน้าพิกเซลจาก 2d/ ก่อน; คนที่ยังไม่มีใช้รูปเดิมย่อเป็นพิกเซล
    const flat = pixelFace(def.id, face)
    const p = flat ? undefined : portraitFor(def.id, face)
    return {
      face,
      portrait: flat ?? p?.url,
      fullBody: p ? !p.bust : false,
      voice: def.id,
      heart: heartOf(state.hearts, def.id),
    }
  }
  let emote: { bubble: Bubble; t: number; group: THREE.Group; obj: THREE.Object3D } | null = null
  const clearEmote = () => {
    if (emote) assets.disposeEmote(emote.group)
    emote = null
  }
  /** ฟองอารมณ์ 3D เหนือหัวจาก registry (burst = หัวใจลอยตอนชอบมาก) */
  const showEmote = (obj: THREE.Object3D, bubble: Bubble) => {
    clearEmote()
    emote = { bubble, t: 0, obj, group: assets.emote(obj, bubble === 'surprise' ? 'exclaim' : bubble, bubble === 'heart') }
  }
  const festivalToday = () => {
    const d = dateOf(state.clock.dayIndex)
    return FESTIVALS.find((f) => f.season === d.season && f.day === d.day) ?? null
  }
  // ---------- เนื้อเรื่อง: ประตูน้ำ ขอแต่งงาน งานแต่ง ประเมิน 3 ปี บทส่งท้าย ----------
  // หน้าจอเท่านั้น: กติกาและข้อความเรื่องมาจาก sim/story, sim/family (บทเดิมของเกมต้นฉบับ) ไม่แต่งบทเพิ่ม
  const storyText = (text: string | null | undefined, kind = 'text'): HTMLElement[] => (text ? [el('p', { className: `story-${kind}`, textContent: fill(text, playerName()), testid: `story-${kind}` })] : [])
  const storyButton = (text: string, testid: string, tap: () => void) => {
    const b = el('button', { type: 'button', textContent: text, testid })
    b.addEventListener('click', tap)
    return b
  }
  const storyPanel = (title: string, build: (body: HTMLElement) => void) => {
    panel.open(title, build)
    hud.setModal(true)
  }
  // ---------- หน้าจอของระบบเสริม (src/systems): sim คืนสถานะใหม่ เกมรับทั้งชุด ----------
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
  const adopt = (g: GameState) => {
    state.vitals = { ...g.vitals }
    state.hearts = { ...g.hearts }
    state.hay = g.hay
    state.home = structuredClone(g.home)
    state.gather = structuredClone(g.gather)
    state.life = structuredClone(g.life)
    state.shipping = structuredClone(g.shipping)
    if (!same(g.ranch, state.ranch)) setRanch(structuredClone(g.ranch))
    if (!same(g.inventory, inv())) setInventory(structuredClone(g.inventory))
    state.money = g.money
    refreshStatus()
  }
  const ctx: Ctx = {
    content: CONTENT,
    state: () => toGameState(),
    adopt,
    open: (kind, title, build) =>
      storyPanel(title, (body) => {
        body.dataset.story = kind
        build(body)
      }),
    close: () => panel.close(),
    toast: (text) => hud.toast(text),
    good: () => sound.sfx('confirm'),
    bad: () => sound.sfx('cancel'),
    weather: () => weatherToday(),
    button: storyButton,
    text: (text) => storyText(text),
    note: (text, testid) => el('p', { textContent: text, ...(testid ? { testid } : {}) }),
    row: (buttons) => el('div', { className: 'gift-actions' }, buttons),
  }
  const daily = createDailyScreens(ctx)
  const fair = createFestivalScreens(ctx, () => playerName())
  const ores = createWorkshopScreens(ctx)
  const lotus = createLotusScreens(ctx)
  const story = createStoryScreens(ctx, { menu: () => openMenu(), gate: () => openGate(), verdict: () => openVerdict(), epilogue: () => openEpilogue(), ownsTool: (id) => ownsTool(id) })
  const family = createFamilyScreens(ctx)
  const cellar = createWineScreens(ctx, () => syncCellar())
  /** ห้องบ่มไวน์ในฟาร์มตามเซฟ: ภาพถังเปลี่ยนตามสถานะ (ตัวชนเปลี่ยนเมื่อเพิ่งสร้างเสร็จ) */
  let cellarKey = ''
  const syncCellar = (loading = false) => {
    const barrels = hasCellar(state.home) ? wineOf(state.home).barrels.map((_, i) => barrelState(state.home, i, state.clock.dayIndex).state) : null
    const want = barrels?.join() ?? ''
    if (want === cellarKey) return
    const grew = !want || !cellarKey
    cellarKey = want
    setCellar(barrels)
    if (loading || !zone.field) return
    if (grew) loadZone(zone.id, { x: curr.x, z: curr.z })
    else flat?.setScene(zone.id)
  }
  /** จุดร่วมงานเทศกาล: ขึ้นในโซนที่จัดเฉพาะช่วงเวลางาน */
  let fairKey = ''
  const syncFair = () => {
    // วันงาน: เวที เสาโคม และธงราวขึ้นทั้งวัน (ข้ามวันขณะอยู่ในโซน = สร้างโซนใหม่)
    if (dressZone(zone, state.clock.dayIndex)) loadZone(zone.id, { x: curr.x, z: curr.z }, true)
    const f = zone.indoor ? null : fair.spot(zoneKeyOf(zone.id))
    const key = `${zone.id}|${f?.name ?? ''}`
    if (key === fairKey) return
    fairKey = key
    spots = spotsOf(zone)
    labels.remove('festival')
    if (!f) return
    spots.push({ key: 'festival', at: [f.at[0], f.at[1]], action: 'festival', building: undefined })
    labels.add('festival', f.name, new THREE.Vector3(f.at[0], 1.2, f.at[1]), 9)
  }
  /** หน้าประตูน้ำ: ความคืบหน้า ขั้นของบานที่ทำอยู่ ตรวจจุด เลือกวิธีซ่อม */
  const openGate = (done?: { text: string | null; note: string | null }) => {
    const gs = toGameState()
    const g = currentGate(gs)
    const here = zone.indoor ? state.returnTo?.zone : zone.id
    storyPanel(`ประตูระบายน้ำโรงสี · ซ่อมแล้ว ${state.gate.repaired}/${GATES} บาน`, (body) => {
      body.dataset.story = 'gate'
      const actions = el('div', { className: 'gift-actions' })
      if (done) body.append(...storyText(done.text), ...storyText(done.note, 'note'))
      if (done || !g) {
        if (!done && state.gate.repaired < GATES) body.append(el('p', { textContent: `บานถัดไปเริ่มซ่อมได้ ${formatDate(gateOpensOn(state.gate.repaired))}`, testid: 'gate-wait' }))
        if (state.life.story.verdict) actions.append(storyButton('ผลประเมิน', 'story-verdict', openVerdict))
        if (!state.life.story.finished && epilogue(CONTENT, gs)) actions.append(storyButton('บทส่งท้าย', 'story-epilogue', openEpilogue))
      } else {
        const step = state.life.story.step
        const wood = GATE_PLAN[g.index].wood ?? 0
        body.append(el('h3', { textContent: `บานที่ ${g.index + 1} · ${g.story.place} · ${g.story.title}`, testid: 'gate-title' }))
        if (step === 0) body.append(el('p', { textContent: `ไปคุยกับ${VILLAGER[g.who]?.name ?? g.story.who}ก่อน`, testid: 'gate-who' }))
        else if (here !== g.zone) body.append(el('p', { textContent: `ต้องไปตรวจที่${getZone(g.zone).name}`, testid: 'gate-where' }))
        else if (step === 1)
          actions.append(storyButton(`ตรวจ${g.story.spot ?? 'ประตูระบายน้ำ'}`, 'gate-inspect', () => {
            const r = inspectGate(toGameState())
            if (r) state.life = structuredClone(r.state.life)
            openGate()
          }))
        else {
          body.append(...storyText(g.story.inspect))
          if (g.story.choices) g.story.choices.forEach((c, i) => actions.append(storyButton(c, `gate-choice-${i}`, () => fixGate(i as 0 | 1))))
          else actions.append(storyButton(`ซ่อมด้วยไม้ ${wood} ท่อน (มี ${state.home.wood})`, 'gate-repair', () => fixGate(0)))
        }
      }
      body.append(actions)
    })
  }
  const fixGate = (choice: 0 | 1) => {
    const before = toGameState()
    const r = repairGate(before, choice)
    if (!r) return
    if (!r.done) {
      sound.sfx('cancel')
      return hud.toast(before.home.wood < (GATE_PLAN[before.gate.repaired].wood ?? 0) ? 'ไม้ไม่พอ' : 'ยังไม่ใช่วิธีนี้ ลองใหม่ได้')
    }
    state.home = structuredClone(r.state.home)
    state.gate = { ...r.state.gate }
    state.life = structuredClone(r.state.life)
    sound.sfx('confirm')
    autosave()
    openGate({ text: r.text, note: r.note })
  }
  /** ยื่นกุญแจคู่: ต้องอยู่กันสองคน เงื่อนไขอื่นตรวจใน sim/family */
  const askPropose = (def: (typeof VILLAGER)[string], obj: THREE.Object3D) => {
    storyPanel(`ยื่น${PAIR_KEY.name}ให้${def.name}?`, (body) => {
      body.dataset.story = 'propose'
      body.append(el('div', { className: 'gift-actions' }, [
        storyButton(`ยื่น${PAIR_KEY.name}`, 'propose-yes', () => {
          panel.close()
          if (npcs.some((n) => n.id !== def.id && Math.hypot(n.obj.position.x - obj.position.x, n.obj.position.z - obj.position.z) < 5)) return hud.toast('ต้องอยู่กันสองคนก่อน')
          const r = propose(toGameState(), def.id)
          if (!r.ok) {
            sound.sfx('cancel')
            return hud.toast(PROPOSE_ERROR_TEXT[r.error])
          }
          setInventory(r.state.inventory)
          state.life = structuredClone(r.state.life)
          sound.sfx('confirm')
          autosave()
          hud.toast(`${def.name}รับ${PAIR_KEY.name}แล้ว · งานแต่งงาน ${formatDate(r.day)}`)
        }),
        storyButton('แค่คุย', 'propose-talk', () => {
          panel.close()
          talkTo(def, obj)
        }),
      ]))
    })
  }
  const openWedding = (w: NonNullable<FamilyNight['wedding']>, then?: () => void) =>
    storyPanel(w.title, (body) => {
      body.dataset.story = 'wedding'
      body.append(...storyText(w.text))
      if (w.guests.length) body.append(el('p', { className: 'story-guests', textContent: `แขกในงาน: ${w.guests.map((id) => VILLAGER[id].name).join(' · ')}`, testid: 'wedding-guests' }))
      if (then) body.append(el('div', { className: 'gift-actions' }, [storyButton('ต่อ', 'story-next', then)]))
    })
  /** ลูกไม่สบาย: ดูแลเอง (อย่างละครั้งต่อวัน ครบ 2 อย่างหายพรุ่งนี้) หรือตามหมอ · จบดีเสมอ */
  const T = CHILD_ILL_TEXT
  const lines = (text: string) => illText(toGameState(), text).split('\n').flatMap((t) => storyText(t))
  const openChildIll = (reply?: string) =>
    storyPanel(T.title, (body) => {
      body.dataset.story = 'child-ill'
      body.append(...(reply ? lines(reply) : [...lines(T.news), ...lines(T.ask)]))
      const g = toGameState()
      const ill = childIll(g)
      if (!ill) return
      const row = el('div', { className: 'gift-actions' })
      if (!ill.doctor)
        for (const kind of Object.keys(T.care) as CareKind[]) {
          const b = storyButton(T.care[kind].label, `child-care-${kind}`, () => {
            const next = careForChild(toGameState(), kind)
            if (!next) return
            state.life = structuredClone(next.life)
            sound.sfx('confirm')
            openChildIll(T.care[kind].reply)
          })
          b.disabled = !canCare(g, kind)
          row.append(b)
        }
      if (!ill.doctor) {
        const self = g.life.family.spouse === DOCTOR
        row.append(
          storyButton(illText(g, self ? T.doctorSelf.label : T.doctor.label), 'child-doctor', () => {
            const r = callDoctor(toGameState())
            if (!r.ok) return void openChildIll(T.noMoney)
            state.life = structuredClone(r.state.life)
            state.money = r.state.money
            hud.setMoney(state.money)
            sound.sfx('confirm')
            openChildIll(self ? T.doctorSelf.reply : T.doctor.reply)
          }),
        )
        if (doctorFee(g)) row.append(el('span', { className: 'story-note', textContent: `ค่าหมอ ${doctorFee(g)} เหรียญ` }))
      }
      row.append(storyButton(T.later, 'child-later', () => panel.close()))
      body.append(row)
    })
  const openChildWell = (by: NonNullable<FamilyNight['well']>) =>
    storyPanel(T.well.title, (body) => {
      body.dataset.story = 'child-well'
      body.append(...lines(T.well[by]))
      body.append(el('div', { className: 'gift-actions' }, [storyButton('ต่อ', 'story-next', () => panel.close())]))
    })
  /** ฉากประเมินเช้าวันแรกของปี 4: คะแนน 4 หมวด คำตัดสิน และเสียงของชาวบ้าน */
  const openVerdict = () => {
    const gs = toGameState()
    const scene = verdictScene(CONTENT, gs)
    const v = state.life.story.verdict
    if (!scene || !v) return
    storyPanel(scene.title, (body) => {
      body.dataset.story = 'verdict'
      body.dataset.pass = v.pass ? '1' : '0'
      body.append(...storyText(scene.text))
      renderFacts(body, [
        ...(Object.keys(CATEGORY_NAME) as Category[]).map((c) => ({ label: CATEGORY_NAME[c], value: `${v.scores[c]}/25`, testid: `score-${c}` })),
        { label: `รวม (ผ่านที่ ${EVALUATION.pass})`, value: `${totalScore(v)}/100`, testid: 'score-total' },
      ])
      for (const voice of scene.voices) body.append(el('p', { className: 'story-voice', testid: 'verdict-voice' }, [el('b', { textContent: VILLAGER[voice.id].name }), ` ${fill(voice.text, playerName())}`]))
      if (!state.life.story.finished && epilogue(CONTENT, gs)) body.append(el('div', { className: 'gift-actions' }, [storyButton('บทส่งท้าย', 'story-epilogue', openEpilogue)]))
    })
  }
  const openEpilogue = () => {
    const e = epilogue(CONTENT, toGameState())
    if (!e) return
    state.life = structuredClone(e.state.life)
    autosave()
    storyPanel(e.title, (body) => {
      body.dataset.story = 'epilogue'
      body.dataset.ending = String(e.index + 1)
      body.append(...storyText(e.text))
    })
  }
  const talkTo = (def: (typeof VILLAGER)[string], obj: THREE.Object3D) => {
    const today = state.clock.dayIndex
    if (def.id === GREETER && !state.life.opening.mayor) return greet(def, obj)
    const seen = state.talk[def.id]
    // คนเปิดเรื่องของประตูบานที่ทำอยู่: คุยทักทายของวันแล้ว คุยซ้ำ = เปิดหน้าประตูน้ำ
    const gate = currentGate(toGameState())
    if (gate?.who === def.id && state.life.story.step > 0 && seen?.day === today) return openGate()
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
        else if (state.life.family.spouse === def.id) line = spouseLine(CONTENT, toGameState()) ?? ''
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
    fair.meet(def.id, zoneKeyOf(zone.id))
    // คุยกับคนเปิดเรื่องครั้งแรก: บทเปิดเรื่องของประตูบานนั้นต่อท้าย (บานแรกไม่มีบท)
    const opened = talkGate(toGameState(), def.id)
    if (opened) state.life = structuredClone(opened.state.life)
    setFace(obj, face)
    const lesson = def.id === TUTOR ? tutorTalk() : null
    // เบาะแสของปู่และสมุดสีแดง: เปิดต่อจากบทคุย
    const clue = takeClue(toGameState(), def.id)
    if (clue) state.life = structuredClone(clue.state.life)
    const red = def.id === 'ploy' && zone.building === 'library' ? readBook(toGameState()) : null
    if (red) {
      state.life = structuredClone(red.state.life)
      state.hearts = { ...red.state.hearts }
    }
    afterTalk = () => {
      if (red) {
        story.showRedBook(red.text)
        if (clue) afterPanel = () => story.showClue(clue.text)
      } else if (clue) story.showClue(clue.text)
      else if (lesson?.ask) askTutor()
    }
    dialogue.open(def.name, def.role, [lesson?.hello, line, opened?.text, lesson?.now].filter((t): t is string => !!t).map((t) => fill(t, playerName())), lookOf(def, face))
    hud.setModal(true)
    if (def.id === 'saeng' && !ownsTool('rod')) giveRod()
  }
  // ---------- เปิดเกม: บทนำ นายกให้กุญแจ บทสอน 3 วัน · เบาะแสของปู่ · ฉากหัวใจ (docs/GAME_V5.md ข้อ 3–4) ----------
  /** เรื่องที่รอเปิดต่อเมื่อกล่องบทสนทนา / แผ่นปิด */
  let afterTalk: (() => void) | null = null
  let afterPanel: (() => void) | null = null
  const setLife = (g: GameState) => {
    state.life = structuredClone(g.life)
  }
  /** เกมใหม่หลังตั้งชื่อ */
  const startOpening = () => {
    setLife(beginOpening(toGameState()))
    playIntro()
  }
  const playIntro = () => {
    title?.close()
    title = createIntro(hudRoot, {
      pages: STORY.intro.map((t) => fill(t, playerName())),
      askAt: PROMISE_PAGE,
      promises: STORY.promises,
      onPromise: (which) => setLife(makePromise(toGameState(), which)),
      onDone: () => {
        setLife(finishIntro(toGameState()))
        closeTitle()
        syncCrowd()
        curtain.banner(farmTitle(state.profile), settings.reduceMotion)
        autosave()
      },
    })
    onModalChange()
  }
  /** นายกเฮเลนให้กุญแจ บอกเงื่อนไขสามปี แล้วเดินกลับเมืองเอง */
  const greet = (def: (typeof VILLAGER)[string], obj: THREE.Object3D) => {
    afterTalk = () => {
      setLife(meetMayor(toGameState()))
      const from = waitPoint()
      const path = lanePath('A', from, exitPoint(zone, 'D'))
      const length = path.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0)
      homeward = { id: def.id, path, t: 0, seconds: length / GREETER_PACE }
      sound.sfx('confirm')
      syncCrowd()
      autosave()
    }
    setFace(obj, 'smile')
    dialogue.open(def.name, def.role, MAYOR_LINES.map((t) => fill(t, playerName())), lookOf(def, 'smile'))
    hud.setModal(true)
  }
  /** ขยับนายกตามทางกลับทุกเฟรม ถึงทางออกแล้วหายไปอยู่ที่ทำงานตามปกติ */
  const walkHome = (dt: number, time: number) => {
    const w = homeward!
    w.t += dt / w.seconds
    const m = crowd.members.find((x) => x.id === w.id)
    if (w.t >= 1 || zone.id !== FARM_ZONE) {
      homeward = null
      return syncCrowd()
    }
    if (!m) return
    const [x, z] = alongPath(w.path, w.t)
    const [nx, nz] = alongPath(w.path, Math.min(1, w.t + 0.02))
    m.obj.position.set(x, 0, z)
    m.obj.rotation.y = Math.atan2(nx - x, nz - z)
    animate(m.obj, 'walk', time)
    npcLabels.get(m.id)?.position.set(x, m.height + 0.35, z)
  }
  /** คำสอนของลุงวอลเตอร์วันนี้: ทักก่อน แล้วบอกสิ่งที่ต้องทำต่อ */
  const tutorTalk = (): { hello?: string; now?: string; ask: boolean } | null => {
    const step = tutorStep(toGameState())
    if (!step) return null
    const done = tutorAdvance(toGameState(), 'talk')
    if (!done) return { now: step.text, ask: false }
    setLife(done.state)
    return { hello: step.goal === 'talk' ? step.text : undefined, now: done.next?.text, ask: step.goal === 'talk' && !!done.next }
  }
  const askTutor = () => {
    const pick = (run?: () => void) => () => {
      run?.()
      closeTitle()
    }
    title = createChoice(hudRoot, `ให้${VILLAGER[TUTOR].name}สอน ${TUTOR_DAYS} วันแรกไหม`, [
      { id: 'tutor-yes', text: 'เรียนด้วย', pick: pick() },
      { id: 'tutor-skip', text: 'ข้ามบทสอน', pick: pick(() => (setLife(skipTutor(toGameState())), syncCrowd())) },
    ])
    onModalChange()
  }
  /** ทำขั้นของบทสอนสำเร็จ: ลุงบอกขั้นต่อไป */
  const learn = (event?: TutorGoal) => {
    if (!tutorStep({ clock: state.clock, life: state.life } as GameState)) return
    const r = tutorAdvance(toGameState(), event)
    if (!r) return
    setLife(r.state)
    sound.sfx('confirm')
    hud.toast(r.next ? `${VILLAGER[TUTOR].name}: ${r.next.text}` : 'ทำบทสอนของวันนี้ครบแล้ว')
    syncCrowd()
  }
  /** ค้นหลังกรอบรูปในบ้าน (เบาะแสชิ้นแรก) */
  const searchHome = () => {
    const r = takeClue(toGameState(), null)
    if (!r) return
    setLife(r.state)
    sound.sfx('confirm')
    story.showClue(r.text)
    syncClue()
  }
  let clueSpot = false
  const syncClue = () => {
    const want = zone.building === 'home' && nextClue({ clock: state.clock, life: state.life } as GameState) === null
    if (want === clueSpot) return
    clueSpot = want
    spots = spotsOf(zone)
    labels.remove('clue')
    if (!want) return
    spots.push({ key: 'clue', at: CLUE_AT, action: 'clue', building: undefined })
    labels.add('clue', 'กรอบรูปของปู่', new THREE.Vector3(CLUE_AT[0], 1.2, CLUE_AT[1]), 4)
  }
  /** ฉากหัวใจ/ฉากคู่แข่ง: เล่นบททีละบรรทัด ให้เลือกคำตอบ แล้วจดผล */
  const playScene = (hit: SceneHit) => {
    const say = (lines: ScriptLine[], then: () => void) => {
      if (!lines.length) return then()
      const looks = lines.map((l) => {
        const def = VILLAGER[l.speaker]
        return def ? { ...lookOf(def, l.face), name: def.name, role: def.role } : { face: l.face, name: l.speaker === 'player' ? playerName() : '', role: '' }
      })
      afterTalk = then
      dialogue.open('', '', lines.map((l) => fill(l.text, playerName())), looks[0], looks)
      hud.setModal(true)
    }
    const end = (choice = 0) => {
      const g = finishScene(toGameState(), hit, choice)
      state.hearts = { ...g.hearts }
      setLife(g)
      autosave()
    }
    say(hit.event.script, () => {
      if (hit.kind === 'rival') return end()
      title = createChoice(hudRoot, VILLAGER[hit.id].name, hit.event.choices.map((c, i) => ({
        id: `scene-choice-${i}`,
        text: fill(c.text, playerName()),
        pick: () => {
          closeTitle()
          say(c.reply, () => end(i))
        },
      })))
      onModalChange()
    })
  }
  let lookedAt = 0
  /** ยืนนิ่งอยู่: ดูความคืบหน้าบทสอน กรอบรูปในบ้าน และฉากที่เกิดตรงนี้ */
  const lookAround = () => {
    syncClue()
    if (modal() || seq.busy() || useAnim || charge || soaking || zone.mine) return
    learn()
    if (Math.hypot(vel.x, vel.y) > 0.05 || homeward || waitingNow() === GREETER) return
    const doors = Object.fromEntries(spots.filter((s) => s.action === 'enter' && s.building).map((s) => [s.building!, s.at]))
    const hit = sceneNow(CONTENT, toGameState(), weatherToday(), { zone: zone.id, x: curr.x, z: curr.z, doors, inside: zone.building ?? null })
    if (hit) playScene(hit)
  }
  /** กล่องยืนยันก่อนให้ของ */
  const askGift = (def: (typeof VILLAGER)[string], obj: THREE.Object3D, itemId: string) => {
    if (!canGive(def.id, itemId)) {
      sound.sfx('cancel')
      return hud.toast(`${itemName(itemId)}ให้ได้เฉพาะผู้ใหญ่`)
    }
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
        const sweet = fair.sweetButton(def.id)
        body.append(el('div', { className: 'gift-actions' }, [yes, ...(sweet ? [sweet] : []), talk]))
      },
      true,
    )
    hud.setModal(true)
  }
  const doGift = (def: (typeof VILLAGER)[string], obj: THREE.Object3D, itemId: string) => {
    // มีกระดาษห่อและเขาชอบของชิ้นนี้ → ห่อให้เอง (ใช้กระดาษ 1 แผ่น)
    const wrapped = countItem(inv(), GIFT_WRAP.id) > 0 && ['loved', 'liked'].includes(giftLevel(def.id, itemId))
    const r = giveGift({ points: state.hearts, gifted: state.gifted }, def.id, itemId, state.clock.dayIndex, wrapped)
    state.hearts = r.friendship.points
    state.gifted = r.friendship.gifted
    if (r.taken) setInventory(wrapped ? takeItem(consumeHand(inv()), GIFT_WRAP.id, 1) : consumeHand(inv()))
    if (r.taken && r.level) state.giftLog[def.id] = { ...state.giftLog[def.id], [baseItem(itemId)]: r.level }
    setFace(obj, r.face)
    showEmote(obj, r.bubble)
    if (r.pose) assets.animate(obj, r.pose, 0)
    if (r.taken) sound.sfx(r.delta < 0 ? 'cancel' : 'confirm')
    act('gift', 0.9)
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
  const actOn = (t: Target, charged = 1) => {
    if (t.kind === 'npc') {
      const npc = npcs.find((n) => n.id === t.id)!
      faceTo(t.x, t.z)
      const def = VILLAGER[npc.id]
      if (def) {
        // มือถือของที่ให้เป็นของขวัญได้ (ผลผลิต ดอกไม้) → ถามก่อนว่าจะให้ไหม กันกดพลาด
        const h = inv().handItem
        const kind = h ? ITEMS[h.id]?.kind : undefined
        if (h?.id === PAIR_KEY.id && CANDIDATES.includes(def.id)) askPropose(def, npc.obj)
        else if (h && (kind === 'crop' || kind === 'flower' || kind === 'product' || kind === 'food' || kind === 'forage' || kind === 'fish' || kind === 'ore' || kind === 'gift' || kind === 'wine')) askGift(def, npc.obj, h.id)
        else if (!fair.askInvite(def.id, () => talkTo(def, npc.obj))) talkTo(def, npc.obj)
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
      if (g.forage) {
        state.gather = takeForage(state.gather, state.clock.dayIndex, g.forage)
        fx('sparkle', g.x, 0.5, g.z)
        hud.toast(`เก็บ${itemName(g.stack.id)}`)
      }
      return
    }
    if (t.kind === 'animal') {
      faceTo(t.x, t.z)
      return t.id === 'dog' ? playDog() : tendAnimal(t.id)
    }
    if (t.kind === 'spot' && t.id.startsWith('sell:')) return askBuy(t.id.slice(5))
    if (t.kind === 'spot') return useSpot(t.id)
    if (t.kind === 'rock') return hitRock(t)
    const p = state.plots.get(t.id)!
    const ring = willSow(t)
    const need = ring ? 'sow' : plotNeed(p)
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
      // ในไร่: หว่าน 3×3 รอบช่องที่ยืน เว้นช่องกลาง · เรือนกระจก: หว่านแปลงใกล้มือแบบเดิม
      const spot = ring ?? sowRing(t)
      if (spot && !spot.cells.length) return hud.toast(canSow(crop, season, false).reason ?? 'พรวนดินรอบตัวก่อน แล้วยืนช่องกลางหว่าน')
      const first = sowPlot(spot ? state.plots.get(spot.cells[0])! : p, crop, season)
      if (!first.ok) return hud.toast(first.message)
      faceCell(t)
      const spend = spendForTool(state.vitals, 'sow', cost)
      state.vitals = spend.vitals
      if (spend.strained && !spend.collapsed) hud.toast('หมดแรงแล้ว ฝืนทำจะล้าสะสม')
      startUse('sow', () => {
        if (spend.collapsed) pendingCollapse = true
        const around = spot
          ? spot.cells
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
      }, t)
      return
    }
    // ปุ่มแสดงเครื่องมือที่ช่องนี้ต้องใช้อยู่แล้ว: มีติดกระเป๋าก็หยิบมาใช้ให้เลย ของในมือไม่เปลี่ยน
    // ยกเว้นจอบ: ต้องถือเอง ไม่งั้นกดรดน้ำรัว ๆ แล้วพลาดไปขุดดิน
    // เก็บผลสุกด้วยมือเปล่า ไม่ต้องใช้เคียว ไม่เสียแรง (หญ้าเลี้ยงสัตว์และต้นเหี่ยวยังใช้เคียว)
    const byHand = pickable(p)
    if (!byHand && inv().handTool !== need && (need === 'hoe' || !inv().tools.includes(need))) {
      whiff()
      return hud.toast(needHint(need))
    }
    if (need === 'can' && state.gather.water <= 0) return canIsEmpty()
    const level = levelOf(state.gather, need)
    const early = useToolOnPlot(p, need, level)
    if (!early.ok) return hud.toast(early.message)
    // เก็บผล: ต้องมีที่รับ (มือ/กระเป๋า/ตะกร้า) ก่อนลงเคียว (หญ้าเข้าไซโล ต้นเหี่ยวตัดทิ้งได้เลย)
    const yields = need === 'sickle' && p.crop && !p.withered && CROP[p.crop]?.kind !== 'fodder'
    if (yields && pickUp(inv(), p.crop!).left > 0) return hud.toast('มือและกระเป๋าเต็ม เก็บของหรือใส่กล่องส่งของก่อน')
    faceCell(t)
    const tool = need
    // หักพลังตามเครื่องมือ (ฝน/หมอกเปลืองขึ้น); พลังหมดแล้วฝืน = ความล้าสะสม ถึง 100 หมดสติ
    let spend = byHand ? { vitals: state.vitals, strained: false, collapsed: false } : spendForTool(state.vitals, tool, cost)
    if (charged > 1 && !spend.collapsed) spend = addEffort(spend.vitals, (charged - 1) * cost) // ชาร์จระดับละ +1 (4.3)
    state.vitals = spend.vitals
    if (spend.strained && !spend.collapsed) hud.toast('หมดแรงแล้ว ฝืนทำจะล้าสะสม')
    const cells = byHand ? [t.id] : areaCells(t.id, cardinal(heading), patternOf(tool, charged))
    startUse(byHand ? 'sow' : tool, () => {
      if (spend.collapsed) pendingCollapse = true
      if (!byHand) state.gather = practice(state.gather, tool)
      // ช่องแรกคือเป้า ช่องอื่นในผังโดนเฉพาะช่องที่ต้องการเครื่องมือเดียวกัน
      let done = 0
      let message = ''
      for (const id of [t.id, ...cells.filter((c) => c !== t.id)]) {
        const now = state.plots.get(id)
        if (!now || plotNeed(now) !== tool || (tool === 'can' && state.gather.water <= 0)) continue
        const crop = now.crop
        if (id !== t.id && tool === 'sickle' && crop && !now.withered && CROP[crop]?.kind !== 'fodder' && pickUp(inv(), crop).left > 0) continue
        const text = useOn(id, tool, level, setPlot)
        if (id === t.id) message = text
        done++
        if (tool === 'can') state.gather = { ...state.gather, water: state.gather.water - 1 }
      }
      if (tool === 'can') refreshToolbar()
      hud.toast(done > 1 ? `${TOOL_DONE[tool]} ${done} ช่อง${tool === 'can' ? ` · น้ำเหลือ ${state.gather.water}` : ''}` : message)
      refreshTarget()
    }, t)
    if (charged > 1 && useAnim) useAnim.wound = true
  }
  /** ผลของเครื่องมือกับช่องเดียว: ดิน ของที่ได้ หญ้าแห้ง — คืนข้อความ */
  const useOn = (id: string, tool: ToolId, level: number, setPlot: (id: string, next: PlotState) => void): string => {
      const at = plotViews.get(id)?.position
      const cell = cellOf(id)
      const [px, pz] = cell ? cellCenter(cell.col, cell.row) : [at?.x ?? curr.x, at?.z ?? curr.z]
      const r = useToolOnPlot(state.plots.get(id)!, tool, level)
      setPlot(id, r.plot)
      let message = r.message
      if (tool === 'hoe' && r.ok && luckySeed('farm', id)) message = GOLDEN_TEXT
      if (r.hay) {
        state.hay += r.hay
        message += ` (ไซโล ${state.hay})`
      }
      if (r.item === 'wood') {
        state.home = { ...state.home, wood: state.home.wood + (r.itemCount ?? 1) }
        message += ` · กองไม้ ${state.home.wood}`
      } else if (r.item) {
        fx('sparkle', px, 0.6, pz)
        const got = pickUp(inv(), r.item, r.itemCount ?? 1)
        setInventory(got.inv)
        if (got.where === 'bag') message += ' · เก็บเข้ากระเป๋า'
        else if (got.where === 'basket') message += ` · ใส่ตะกร้า (${basketCount(got.inv)}/${BASKET.capacity})`
        else if (got.where === 'none') message += ' · มือและกระเป๋าเต็ม ของหล่นหาย'
      }
      return message
  }
  // ---------- เหมือง ตกปลา บ่อน้ำอุ่น ช่างบูรณ์ (เฟส 8) ----------
  const GOLDEN_TEXT = 'เจอเมล็ดแอปเปิลทอง! พลังสูงสุดเพิ่มขึ้น'
  /** ลุ้นเมล็ดคูนทองจากการไถ ขุด ตกปลา (กติกาใน sim/lotus.ts) */
  const luckySeed = (where: 'farm' | 'yard' | 'tide' | 'mouth', at: string | number, floor = 0): boolean => {
    const g = seedLuck(toGameState(), where, at, floor)
    if (!g) return false
    state.life = g.life
    state.vitals = g.vitals
    refreshStatus()
    return true
  }
  /** ออกแรงด้วยเครื่องมือนอกไร่ แล้วทำ apply ตอนท่าลง */
  const swing = (tool: LevelTool, x: number, z: number, apply: () => void) => {
    faceTo(x, z)
    const spend = spendForTool(state.vitals, tool, zone.indoor ? 1 : toolCostMultiplier(weatherToday()))
    state.vitals = spend.vitals
    if (spend.strained && !spend.collapsed) hud.toast('หมดแรงแล้ว ฝืนทำจะล้าสะสม')
    startUse(tool, () => {
      if (spend.collapsed) pendingCollapse = true
      state.gather = practice(state.gather, tool)
      refreshStatus()
      apply()
    })
  }
  /** ผ่าตอไม้ในป่าเมเปิล: จุดละครั้งต่อวัน (จดรวมกับของป่าที่เก็บแล้ว) */
  const chopStump = (key: string, at: readonly [number, number]) => {
    const id = `${zone.id}:${key}`
    const day = state.clock.dayIndex
    if (state.gather.forage.day === day && state.gather.forage.taken.includes(id)) return hud.toast('วันนี้ผ่าท่อนนี้ไปแล้ว พรุ่งนี้มาใหม่')
    if (!holding('axe')) return
    swing('axe', at[0], at[1] - 0.5, () => {
      state.gather = takeForage(state.gather, day, id)
      state.home = { ...state.home, wood: state.home.wood + STUMP.wood }
      hud.toast(`ได้ไม้ ${STUMP.wood} ท่อน · กองไม้ ${state.home.wood}`)
    })
  }
  const holding = (tool: LevelTool) => {
    if (inv().handTool === tool) return true
    hud.toast(needHint(tool))
    return false
  }
  const hitRock = (t: Target) => {
    const rock = mineRun?.rocks.find((r) => r.id === t.id)
    if (!rock || !zone.mine || !holding('hammer')) return
    const drop = rockDrop(zone.mine.id, rock, zone.mine.seed)
    if (drop && pickUp(inv(), drop, 1).left) return hud.toast('มือและกระเป๋าเต็ม')
    swing('hammer', t.x, t.z, () => {
      if (!mineRun) return
      const hits = (mineRun.hits[rock.id] = (mineRun.hits[rock.id] ?? 0) + 1)
      const left = rockHits(levelOf(state.gather, 'hammer')) - hits
      if (left > 0) return hud.toast(`หินยังไม่แตก (อีก ${left} ครั้ง)`)
      mineRun.rocks = mineRun.rocks.filter((r) => r !== rock)
      view.breakRock(rock.x, rock.z)
      if (drop) {
        setInventory(pickUp(inv(), drop, 1).inv)
        fx('sparkle', rock.x, 0.6, rock.z)
      }
      const golden = !!zone.mine && luckySeed(zone.mine.id, `${zone.mine.seed}:${rock.id}`, zone.mine.level)
      hud.toast(golden ? GOLDEN_TEXT : drop ? `ได้${itemName(drop)}` : 'ไม่มีแร่ในหินก้อนนี้')
      refreshTarget()
    })
  }
  const enterMine = (mine: MineId, level: number) => {
    panel.close()
    if (!zone.mine) {
      mineVisit++
      const cave = getZone(ZONES.H.id).markers!.find((x) => x.key === 'icecave')!
      state.returnTo = mine === 'yard' ? doorOf('mine') : { zone: ZONES.H.id, x: cave.at[0], z: cave.at[1] }
    }
    if (level > state.gather.mine[mine]) state.gather = { ...state.gather, mine: { ...state.gather.mine, [mine]: level } }
    loadZone(mineZoneId(mine, level, mineSeed(state.weatherSeed, state.clock.dayIndex, mineVisit, mine, level)))
  }
  const digDown = () => {
    if (!zone.mine || !holding('hoe')) return
    const { id: mine, level, seed } = zone.mine
    const pit = spots.find((s) => s.key === 'mine-down')!
    swing('hoe', pit.at[0], pit.at[1], () => {
      if (!mineRun) return
      if (++mineRun.digs < MINE.digs) return hud.toast(`ขุดปากหลุม (อีก ${MINE.digs - mineRun.digs} ครั้ง)`)
      const next = descend(level, seed)
      if (next > level + 1) hud.toast(`ตกลงไปถึงชั้น ${next}!`)
      descendTo = { mine, level: next }
    })
  }
  /** ถือจอบในเหมือง: ขุดช่องพื้นตรงหน้าหาของซ่อน (false = ไม่มีช่องให้ขุด) */
  const digHere = (): boolean => {
    const mine = zone.mine
    if (!mine || !mineRun) return false
    const cell = digCellNear(mine, curr.x + Math.sin(heading) * 0.6, curr.z + Math.cos(heading) * 0.6, 1.4)
    if (!cell) return false
    if (mineRun.dug.has(cell.join())) {
      hud.toast('ตรงนี้ขุดแล้ว')
      return true
    }
    swing('hoe', cell[0], cell[1], () => {
      if (!mineRun) return
      mineRun.dug.add(cell.join())
      const found = digFind(mine, cell)
      if (!found) return hud.toast('ไม่เจออะไร')
      const r = pickUp(inv(), found, 1)
      if (r.left) dropOnGround({ id: found, count: 1 }, cell[0], cell[1])
      else setInventory(r.inv)
      fx('sparkle', cell[0], 0.6, cell[1])
      hud.toast(`ขุดเจอ${itemName(found)}`)
    })
    return true
  }
  const openMineGate = (mine: MineId) => {
    if (mine === 'tide' && dateOf(state.clock.dayIndex).season !== 'winter') return hud.toast('น้ำท่วมปากถ้ำอยู่ เข้าได้เฉพาะฤดูหนาวตอนน้ำลด')
    const deepest = state.gather.mine[mine]
    panel.open(MINE_NAME[mine], (body) => {
      body.append(
        el('p', { textContent: `ลึกสุดที่เคยลง: ${deepest ? `ชั้น ${deepest}` : 'ยังไม่เคย'} · ค้อนทุบหิน จอบขุดปากหลุมลงชั้นถัดไป ในเหมืองเวลาหยุดเดิน` }),
        actionRow(startFloors(deepest).map((f) => ({ id: `mine-${f}`, label: `เริ่มชั้น ${f}`, run: () => enterMine(mine, f) }))),
      )
      const cave = mine === 'tide' ? lotus.caveButton() : null
      if (cave) body.append(ctx.row([cave]))
      if (mine === 'yard') body.append(actionRow([{ id: 'mine-ores', label: `ขายแร่ให้${VILLAGER.hin.name}`, run: () => ores.openOres(() => openMineGate(mine)) }]))
    })
    hud.setModal(true)
  }
  const ownsTool = (id: string) => inv().handTool === id || inv().tools.includes(id) || state.chest.includes(id) || state.gather.job?.tool === id
  /** แสงให้เบ็ดคันแรก */
  const giveRod = () => {
    const r = addTool(inv(), 'rod')
    if (r.ok) setInventory(r.inv)
    else state.chest = [...state.chest, 'rod']
    hud.toast(r.ok ? 'แสงให้เบ็ดตกปลา 1 คัน' : 'แสงให้เบ็ดตกปลา 1 คัน · ช่องเต็ม ฝากไว้ในหีบเครื่องมือที่บ้าน')
  }
  /** บ่อปลาของเรา: ตกปลา ปล่อยปลาในมือ หรือให้อาหาร (ปลาที่กินแล้วขยายพันธุ์เองตอนเช้า) */
  const openPond = () => {
    const { pond, supplies } = state.ranch
    const held = inv().handItem
    const fish = held && ITEMS[held.id]?.kind === 'fish' ? held : null
    panel.open('บ่อปลา', (body) => {
      renderFacts(body, [
        { icon: thumbs.get('fish', 'tilapia'), label: 'ปลาในบ่อ', value: `${pond.fish}/${POND.max} ตัว`, testid: 'pond-fish' },
        { icon: thumbs.get('gear', SUPPLIES.chickenfeed.icon), label: SUPPLIES.chickenfeed.name, value: String(supplies.chickenfeed), testid: 'pond-feedstock' },
      ])
      body.append(el('p', { testid: 'pond-note', textContent: pond.fed ? 'วันนี้ให้อาหารแล้ว' : `ให้อาหารวันที่มีปลา ${POND.minBreed} ตัวขึ้นไป เช้าวันรุ่งขึ้นปลาจะเพิ่ม` }))
      body.append(
        actionRow([
          { id: 'pond-cast', label: 'ตกปลา', run: () => (panel.close(), fishAt('pond')) },
          {
            id: 'pond-release',
            label: fish ? `ปล่อย${itemName(fish.id)}ลงบ่อ` : 'ปล่อยปลาลงบ่อ',
            run: () => {
              if (!fish) return hud.toast('ถือปลาไว้ในมือก่อน')
              if (state.ranch.pond.fish >= POND.max) return hud.toast('บ่อเต็มแล้ว')
              setInventory(consumeHand(inv()))
              setRanch(addFish(state.ranch))
              sound.sfx('water')
              hud.toast(`ปล่อย${itemName(fish.id)}แล้ว · ปลาในบ่อ ${state.ranch.pond.fish} ตัว`)
              openPond()
            },
          },
          {
            id: 'pond-feed',
            label: 'ให้อาหารปลา',
            run: () => {
              const r = state.ranch
              if (r.pond.fed) return hud.toast('วันนี้ให้อาหารแล้ว')
              if (!r.pond.fish) return hud.toast('ยังไม่มีปลาในบ่อ')
              if (r.supplies.chickenfeed < 1) return hud.toast('อาหารไก่หมด ซื้อได้ที่เล้าไบรอัน')
              setRanch(feedFish({ ...r, supplies: { ...r.supplies, chickenfeed: r.supplies.chickenfeed - 1 } }))
              sound.sfx('confirm')
              hud.toast('ให้อาหารปลาแล้ว')
              openPond()
            },
          },
        ]),
      )
    })
    hud.setModal(true)
  }
  const fishAt = (key: string) => {
    const water = FISH_SPOTS[`${zone.id}:${key}`]
    if (!water) return
    if (!ownsTool('rod')) return hud.toast('ต้องมีเบ็ดก่อน คุยกับแสง คนตกปลาที่ปากลำธาร')
    if (inv().handTool !== 'rod') {
      if (!inv().tools.includes('rod')) return hud.toast('ไม่ได้พกเบ็ดมา (อยู่ในหีบที่บ้านหรือฝากช่างไว้)')
      setTool('rod')
    }
    const spot = spots.find((s) => s.key === key)!
    const rng = createRng(hashSeed('fish', state.weatherSeed, state.clock.dayIndex, state.clock.minute, simTime))
    const got = rollCatch({ water, season: dateOf(state.clock.dayIndex).season, minute: state.clock.minute, weather: weatherToday() }, rng)
    swing('rod', spot.at[0], spot.at[1], () => {
      if (pendingCollapse) return
      panel.open('ปลากินเบ็ดแล้ว!', (body) => renderReel(body, levelOf(state.gather, 'rod'), (won) => showCatch(key, won ? got : null)))
      hud.setModal(true)
    })
  }
  const showCatch = (key: string, got: Catch | null) => {
    let title = 'ปลาหลุดไปแล้ว'
    let note = 'สาวสั้น ๆ แล้วผ่อนเมื่อใกล้ขอบสีส้ม'
    let icon = toolThumb('rod')
    if (got?.kind === 'junk') {
      title = `ได้${got.name}`
      note = 'ไม่มีราคา ทิ้งลงถังให้แล้ว'
    } else if (got) {
      const id = fishItem(got.id, got.size)
      const log = logFish(state.gather, got.id, got.size)
      state.gather = log.gather
      const r = pickUp(inv(), id, 1)
      setInventory(r.inv)
      title = `ได้${itemName(id)}`
      note = `${log.isNew ? 'ชนิดใหม่ในสมุดปลา · ' : ''}${r.left ? 'มือและกระเป๋าเต็ม ปล่อยกลับลงน้ำ' : `ขายได้ ${ITEMS[id].sell} เหรียญ`}`
      icon = thumbs.get('fish', got.id)
      if (FISH_SPOTS[`${zone.id}:${key}`] === 'mouth' && luckySeed('mouth', state.clock.minute)) note = GOLDEN_TEXT
    }
    sound.sfx(got ? 'confirm' : 'cancel')
    panel.open(title, (body) => {
      renderCards(body, [{ id: 'catch', icon, name: title, note }])
      body.append(
        actionRow([
          {
            id: 'fish-again',
            label: 'ตกอีกครั้ง',
            run: () => {
              panel.close()
              fishAt(key)
            },
          },
          { id: 'fish-stop', label: 'พอแล้ว', run: () => panel.close() },
        ]),
      )
    })
    hud.setModal(true)
  }
  const openFishBook = () => {
    panel.open('สมุดปลา', (body) => {
      const known = FISH.filter((f) => state.gather.fish[f.id])
      body.append(backButton(openMenu), el('p', { textContent: `จับได้แล้ว ${known.length}/${FISH.length} ชนิด`, testid: 'fish-count' }))
      renderCards(
        body,
        FISH.map((f): Card => {
          const got = state.gather.fish[f.id]
          const where = f.at.map((w) => WATER_NAME[w]).join(' ')
          return { id: `fish-${f.id}`, icon: thumbs.get('fish', f.id), dim: !got, name: got ? f.name : f.legend ? 'ปลาในตำนาน' : 'ยังไม่เคยจับ', note: got ? `${where} · ${got.count} ตัว · ใหญ่สุด: ${FISH_SIZE[got.best].name}` : where }
        }),
      )
    })
    hud.setModal(true)
  }
  /** กำลังแช่อยู่ในบ่อ (ตัวละครยังยืนที่ขอบบ่อในโค้ด วาดในน้ำอย่างเดียว) */
  let soaking: { t: number } | null = null
  const leaveSoak = (why = 'ขึ้นจากบ่อแล้ว') => {
    if (!soaking) return
    soaking = null
    refreshStatus()
    sound.sfx('water')
    if (zone.soakAt) fx('splash', zone.soakAt[0], 0.2, zone.soakAt[1])
    hud.toast(`${why} · พลัง ${Math.round(state.vitals.energy)}/${state.vitals.energyMax}`)
  }
  /** แช่ต่ออีก dt วินาที: เวลาเดินเร็ว พลังขึ้นเรื่อย ๆ จนเต็มแล้วก็แช่เล่นต่อได้ */
  const soakTick = (dt: number, push: number) => {
    if (!soaking) return
    if (seq.busy()) return void (soaking = null)
    if (modal()) return
    soaking.t += dt
    const before = state.clock.minute
    const tired = state.vitals.energy < state.vitals.energyMax || state.vitals.fatigue > 0
    const step = stepSoak(state.clock, state.vitals, dt)
    state.clock = step.clock
    state.vitals = step.vitals
    collectBox(before)
    refreshStatus()
    if (tired && state.vitals.energy >= state.vitals.energyMax && state.vitals.fatigue <= 0) hud.toast('พลังเต็มแล้ว สดชื่นสุด ๆ')
    if (step.closed) leaveSoak('บ่อปิดแล้ว')
    else if (soaking.t > 0.5 && push > 0.35) leaveSoak()
  }
  /** 17:00 คนเก็บของมารับของในกล่อง จ่ายเงินทันที (before = นาทีก่อนเวลาเดิน) */
  const collectBox = (before: number) => {
    const pickup = pickupIfDue(state.shipping, state.clock.dayIndex, before, state.clock.minute)
    if (pickup.shipping === state.shipping) return
    state.shipping = pickup.shipping
    state.money += pickup.paid
    if (pickup.paid > 0) sound.sfx('confirm')
    if (pickup.paid > 0) hud.toast(`${SHIPPING.collector}มาเก็บของแล้ว ได้ ${pickup.paid} เหรียญ`)
  }
  /** บ่อน้ำอุ่น (กติกาใน sim/spring.ts): ไข่สุกแล้ว = ตักขึ้น, ถือไข่ = โยนลงบ่อ, ไม่งั้นแช่ 30 นาที */
  const soak = () => {
    const eggs = takeEggs(state.life.spring, inv(), state.clock)
    if (eggs.taken) {
      state.life.spring = eggs.spring
      setInventory(eggs.inv)
      sound.sfx('water')
      return hud.toast(`ตักไข่ต้มขึ้นมา ${eggs.taken} ฟอง`)
    }
    const egg = dropEgg(state.life.spring, inv(), state.clock)
    if (egg) {
      state.life.spring = egg.spring
      setInventory(egg.inv)
      sound.sfx('water')
      return hud.toast(`โยนไข่ลงบ่อแล้ว · ฟองแรกสุกในอีก ${eggWait(egg.spring, state.clock)} นาที`)
    }
    if (!springOpen(state.clock.minute)) return hud.toast('บ่อน้ำอุ่นเปิด 06:00–24:00')
    if (zone.flat && zone.soakAt) {
      soaking = { t: 0 }
      auto = null
      vel.set(0, 0)
      sound.sfx('water')
      fx('splash', zone.soakAt[0], 0.2, zone.soakAt[1])
      const friends = whoSoaks(state.clock.dayIndex, state.clock.minute, weatherToday()).map((id) => VILLAGER[id].name)
      return hud.toast(`กำลังแช่น้ำอุ่น${friends.length ? `กับ${friends.join(' ')}` : ''} · โยกจอยหรือกดใช้เพื่อขึ้นจากบ่อ`)
    }
    const before = state.clock.minute
    const step = stepSoak(state.clock, state.vitals, 3)
    state.clock = step.clock
    state.vitals = step.vitals
    collectBox(before)
    sound.sfx('water')
    refreshStatus()
    hud.toast(`แช่น้ำอุ่น 30 นาที · พลัง ${Math.round(state.vitals.energy)}/${state.vitals.energyMax}`)
  }
  const openSmith = () => {
    const g = state.gather
    const label = (id: string) => TOOLS.find((t) => t.id === id)!.label
    const upgrades = TOOLS.filter((t) => ownsTool(t.id)).map((t): Card => {
      const tool = t.id as LevelTool
      const cost = upgradeCost(g, tool)
      const { level, skill } = g.tools[tool]
      const run = () => {
        const r = startUpgrade(state.gather, inv(), state.money, tool, state.clock.dayIndex)
        if (!r.ok) return hud.toast(UPGRADE_ERROR_TEXT[r.error])
        state.gather = r.gather
        state.money = r.money
        setInventory(r.inv)
        sound.sfx('hammer')
        hud.toast(`ฝาก${t.label}ไว้แล้ว อีก ${UPGRADE_DAYS} วันได้คืน`)
        openSmith()
      }
      const ready = !!cost && skill >= 100 && state.money >= cost.fee && countItem(inv(), cost.ore) > 0 && !g.job
      return {
        id: `up-${tool}`,
        icon: toolThumb(tool),
        name: `${t.label} · ${levelName(tool, level)}`,
        note: cost ? `ชำนาญ ${skill}% · ${ORES.find((o) => o.id === cost.ore)!.name} 1 (มี ${countItem(inv(), cost.ore)}) · ${cost.fee} เหรียญ` : 'ระดับสูงสุดแล้ว',
        button: cost && g.job?.tool !== tool ? { label: 'อัปเกรด', enabled: ready, run } : undefined,
      }
    })
    const machines = (Object.keys(MACHINES) as Machine[]).filter((m) => !g.machines.includes(m)).map((m): Card => {
      const run = () => {
        const r = buyMachine(state.gather, inv(), state.ranch, state.money, m)
        if (!r.ok) return hud.toast(MACHINE_ERROR_TEXT[r.error])
        state.gather = r.gather
        state.money = r.money
        setInventory(r.inv)
        refreshStatus()
        sound.sfx('confirm')
        hud.toast(`ได้${MACHINES[m].name}แล้ว ใช้ได้ที่คอกสัตว์`)
        openSmith()
      }
      return {
        id: `machine-${m}`,
        icon: thumbs.get(...assetOf(m)),
        name: MACHINES[m].name,
        note: `${MACHINE_COST.money} เหรียญ · แร่เกล็ดน้ำ 1 · ต้องขยาย${MACHINES[m].house === 'coop' ? 'เล้าไก่' : 'โรงนา'}ก่อน`,
        button: { label: 'สั่งทำ', enabled: state.money >= MACHINE_COST.money && countItem(inv(), MACHINE_COST.ore) > 0 && state.ranch.level[MACHINES[m].house] > 1, run },
      }
    })
    const smelting: Card = {
      id: 'smelt',
      icon: thumbs.get(...assetOf(SMELT.to)),
      name: `หลอม${itemName(SMELT.from)}เป็น${itemName(SMELT.to)}`,
      note: `${itemName(SMELT.from)} ${SMELT.count} (มี ${countItem(inv(), SMELT.from)}) · ${SMELT.fee} เหรียญ`,
      button: {
        label: 'หลอม',
        enabled: countItem(inv(), SMELT.from) >= SMELT.count && state.money >= SMELT.fee,
        run: () => {
          const r = smelt(inv(), state.money)
          if (!r.ok) return hud.toast(SMELT_ERROR_TEXT[r.error])
          state.money = r.money
          setInventory(r.inv)
          refreshStatus()
          sound.sfx('hammer')
          hud.toast(`ได้${itemName(SMELT.to)} 1 ก้อน`)
          openSmith()
        },
      },
    }
    const jewelry: Card = {
      id: 'jewelry',
      icon: thumbs.get(...assetOf(JEWELRY.id)),
      name: JEWELRY.name,
      note: `${itemName(JEWELRY.ore)} 1 (มี ${countItem(inv(), JEWELRY.ore)}) · ${JEWELRY.fee} เหรียญ · ให้เป็นของขวัญ`,
      button: {
        label: 'สั่งทำ',
        enabled: countItem(inv(), JEWELRY.ore) > 0 && state.money >= JEWELRY.fee,
        run: () => {
          const next = craftJewelry(toGameState())
          if (!next) return hud.toast('แร่หรือเงินไม่พอ หรือกระเป๋าเต็ม')
          ctx.adopt(next)
          sound.sfx('hammer')
          hud.toast(`ได้${JEWELRY.name}`)
          openSmith()
        },
      },
    }
    panel.open('โรงตีเหล็กแบรม · งานสั่งทำ', (body) => {
      const status = g.job ? `กำลังทำ${label(g.job.tool)} อีก ${g.job.done - state.clock.dayIndex} วัน` : `เงิน ${state.money} เหรียญ · ทำครั้งละชิ้น ชิ้นละ ${UPGRADE_DAYS} วัน`
      body.append(backButton(() => openShop('smith'), '‹ ร้าน'), el('p', { textContent: status, testid: 'smith-job' }))
      renderCards(body, [smelting, jewelry, ...upgrades, ...machines])
    })
    hud.setModal(true)
  }
  /** ของป่าของโซนนี้วันนี้: วางเป็นของบนพื้นที่กดเก็บได้ */
  const syncForage = () => {
    for (const g of state.ground.filter((x) => x.forage)) {
      g.obj.removeFromParent()
      assets.dispose(g.obj)
    }
    state.ground = state.ground.filter((x) => !x.forage)
    for (const spot of forageLeft(state.gather, zone.id, state.clock.dayIndex, state.weatherSeed, weatherToday())) {
      const f = { ...spot, at: zone.forage?.[Number(spot.key.split(':')[1])] ?? spot.at }
      dropOnGround({ id: f.item, count: 1 }, f.at[0], f.at[1])
      state.ground[state.ground.length - 1].forage = f.key
    }
  }
  /** น้ำที่ตักใส่บัวได้จากตรงนี้: จุดบนผิวน้ำที่ใกล้ที่สุด (null = ไม่มีน้ำใกล้) */
  const nearWater = (): [number, number] | null => {
    for (const r of [...zone.water, ...(field ? moatRects() : [])]) {
      const x = Math.min(r.at[0] + r.size[0] / 2, Math.max(r.at[0] - r.size[0] / 2, curr.x))
      const z = Math.min(r.at[1] + r.size[1] / 2, Math.max(r.at[1] - r.size[1] / 2, curr.z))
      if (Math.hypot(x - curr.x, z - curr.z) <= 1.4) return [x, z]
    }
    const bank = (zone.markers ?? []).find((m) => (m.action === 'fish' || m.action === 'gate' || m.action === 'soak' || m.action === 'tap') && Math.hypot(m.at[0] - curr.x, m.at[1] - curr.z) < (m.action === 'tap' ? RANGE.spot : 2.6))
    if (bank) return bank.action === 'tap' ? [bank.at[0], bank.at[1] - 0.4] : [bank.at[0], bank.at[1]]
    return zone.building === 'greenhouse' ? [curr.x + Math.sin(heading), curr.z + Math.cos(heading)] : null
  }
  /** บัวไม่มีน้ำ: เสียงหยด ไม่ใช้พลัง */
  const canIsEmpty = () => {
    sound.cue('canEmpty')
    useAnim = { tool: 'can', rem: TOOL_USE.duration, start: simTime, apply: null, clip: 'canEmpty' }
    vel.set(0, 0)
    hud.toast('บัวรดน้ำว่าง')
  }
  /** ถือบัวริมน้ำแล้วกดใช้ = เติมน้ำ (ถ้าไม่ได้เล็งช่องที่ต้องรดอยู่) */
  const tryRefill = (t: Target | null): boolean => {
    const g = state.gather
    if (inv().handTool !== 'can' || g.water >= canCapacity(g)) return false
    const water = nearWater()
    if (!water) return false
    if (t && t.kind !== 'plot' && t.kind !== 'spot') return false
    if (g.water > 0 && (zone.indoor || (t?.kind === 'plot' && plotNeed(state.plots.get(t.id)!) === 'can'))) return false
    if (Math.hypot(water[0] - curr.x, water[1] - curr.z) > 0.05) faceTo(...water)
    vel.set(0, 0)
    useAnim = {
      tool: 'can',
      rem: REFILL_SECONDS,
      start: simTime,
      clip: 'refill',
      apply: () => {
        state.gather = refill(state.gather)
        refreshToolbar()
        sound.cue('refill')
        fx('splash', curr.x + Math.sin(heading) * FIELD_REACH, 0.25, curr.z + Math.cos(heading) * FIELD_REACH)
        hud.toast(`เติมน้ำเต็มบัว ${state.gather.water}`)
      },
    }
    return true
  }
  // ---------- สัตว์เลี้ยง ----------
  const animalIcon = (a: Animal) => thumbs.get('animals', SPECIES[a.kind].asset[isAdult(a) ? 'adult' : 'baby'])
  const playDog = () => {
    if (state.ranch.dog.played) return hud.toast(`วันนี้เล่นกับ${dogName()}แล้ว`)
    setRanch(playWithDog(state.ranch))
    act('pet', 1.3)
    sound.sfx('confirm')
    hud.toast(`เล่นกับ${dogName()} · ${heartText(state.ranch.dog.heart)}`)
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
      if (a.petted) return hud.toast(`ต้องมี${RANCH_GEAR[gear].name}ก่อน ซื้อได้ที่โรงตีเหล็กแบรม`)
    }
    if (!a.petted) {
      setRanch(petAnimal(state.ranch, id))
      act('pet', 1.1)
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
      if (a.sickDays > 0) buttons.push({ id: 'animal-cure', label: `ใช้ยา (มี ${s.medicine})`, run: () => act(useMedicine(state.ranch, id), `${a.name}หายป่วยแล้ว`, 'ไม่มียาสัตว์ ซื้อได้ที่ร้านในทุ่งโคลเวอร์') })
      if ((a.kind === 'cow' || a.kind === 'sheep') && isAdult(a) && a.pregnant === null)
        buttons.push({ id: 'animal-breed', label: `ผสมพันธุ์ (ยา ${s.breeding})`, run: () => act(useBreeding(state.ranch, id), `${a.name}ตั้งท้องแล้ว`, s.breeding ? 'ยังผสมไม่ได้: ป่วยอยู่หรือคอกเต็ม' : 'ไม่มียาบำรุงแม่พันธุ์ ซื้อได้ที่คอกเดซี่') })
      if (resalePrice(a) > 0)
        buttons.push({
          id: 'animal-sell',
          label: confirmSell ? `ยืนยันขาย${a.name}` : `ขายคืน ${resalePrice(a)} เหรียญ`,
          run: () => {
            if (!confirmSell) return openAnimal(id, true, true)
            const r = sellAnimal(state.ranch, id)
            if (!r) return hud.toast('ตัวที่ป่วยหรือตั้งท้องขายไม่ได้')
            state.money += r.paid
            setRanch(r.ranch)
            refreshStatus()
            hud.toast(`ขาย${a.name}แล้ว ได้ ${r.paid} เหรียญ`)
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
        for (const m of state.gather.machines)
          buttons.push({
            id: `ranch-${m}`,
            label: MACHINES[m].name,
            run: () => {
              const r = process(inv(), m)
              if (!r.made) return hud.toast(`ถือหรือใส่${itemName(MACHINES[m].from)}ในกระเป๋ามาก่อน`)
              setInventory(r.inv)
              sound.sfx('confirm')
              hud.toast(`ได้${itemName(m)} ${r.made} ชิ้น`)
              openRanch()
            },
          })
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
    if (action === 'fish') return zone.id === FARM_ZONE && key === 'pond' ? openPond() : fishAt(key)
    if (action === 'soak') return soak()
    if (action === 'view') {
      // ส่องกล้องจากยอดเนิน: บอกว่าวันนี้ยังมีของป่ากับดอกไม้ให้เก็บที่ไหนบ้าง
      const left = (id: string) => forageLeft(state.gather, id, state.clock.dayIndex, state.weatherSeed, weatherToday())
      const seen = ([ZONES.B, ZONES.G, ZONES.H, ZONES.C, ZONES.E] as const).map((z) => [z.name, left(z.id)] as const)
      const text = seen.filter(([, f]) => f.length).map(([z, f]) => {
        const flowers = f.filter((x) => ITEMS[x.item]?.kind === 'flower').length
        const rest = f.length - flowers
        return `${z} ${[rest ? `ของป่า ${rest}` : '', flowers ? `ดอกไม้ ${flowers}` : ''].filter(Boolean).join(' ')}`
      })
      return hud.toast(text.length ? `วันนี้มี: ${text.join(' · ')}` : 'ส่องกล้องแล้ว วันนี้เก็บของป่าไปหมดแล้ว')
    }
    if (action === 'tap') return hud.toast(inv().handTool === 'can' ? 'น้ำเต็มบัวแล้ว' : 'ถือบัวรดน้ำมาเติมที่ก๊อกนี้ได้')
    if (action === 'clue') return searchHome()
    if (action === 'notice') return story.openNotice()
    if (action === 'chop') return chopStump(key, spot!.at)
    if (action === 'festival') return fair.open()
    if (action === 'cellar') return cellar.openCellar()
    if (action === 'barrel') return cellar.useBarrel(Number(key.split(':')[1]))
    if (action === 'radio') return daily.openRadio()
    if (action === 'mailbox') {
      learn('mail')
      return daily.openMailbox()
    }
    if (action === 'tideMine') return openMineGate('tide')
    if (action === 'mineUp') return leaveBuilding()
    if (action === 'mineDown') return digDown()
    if (action === 'storage') return openStorage()
    if (action === 'gate') return openGate()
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
  let useHeld = false
  /** การกดล่วงหน้าทำซ้ำด้วยเครื่องมือเดิมเท่านั้น (พรวนรัว ๆ ต้องไม่หว่านเมล็ดในมือเอง) */
  let pressedTool = ''
  /** ช่องนี้ลงมือด้วยของในมือได้ทันที และเป็นงานเดียวกับที่เพิ่งทำ */
  const readyFor = (t: Target | null): boolean => {
    if (t?.kind !== 'plot') return false
    const need = plotNeed(state.plots.get(t.id)!)
    if (need !== pressedTool) return false
    const h = inv().handItem
    return need === 'sow' ? !!h && ITEMS[h.id]?.kind === 'seed' : !!need && (need === inv().handTool || (need !== 'hoe' && inv().tools.includes(need)))
  }
  /** กดล่วงหน้าไว้: ลงมือที่ช่องแรกที่ทำได้ (ช่องเดิมถ้ายังไม่เสร็จ หรือช่องถัดไปที่เดินไปถึง) */
  const flushUse = () => {
    if (useAnim) return
    if (modal() || seq.busy()) return press.drop()
    if (!press.take(simTime, () => readyFor(findTarget()))) return
    const held = useHeld
    use()
    counts.use--
    if (!held) useEnd()
  }
  const use = () => {
    counts.use++
    if (dialogue.isOpen()) {
      dialogue.advance()
      return
    }
    useHeld = true
    if (panel.isOpen() || charge) return
    if (soaking) return leaveSoak()
    if (riding) dismount() // ใช้เครื่องมือหรือคุยต้องลงจากหลังม้าก่อน
    // กดระหว่างเหวี่ยง: จำไว้หนึ่งครั้ง ทำต่อเมื่อจบท่า
    if (useAnim) {
      if (field && farmHand()) {
        press.buffer(simTime + useAnim.rem + FARM_AIM.bufferWait)
        pressedTool = useAnim.tool
      }
      return
    }
    press.drop()
    auto = null
    const t = findTarget()
    if (tryRefill(t)) return
    const tool = inv().handTool
    if (tool === 'can' && state.gather.water <= 0 && !zone.indoor && (!t || (t.kind === 'plot' && plotNeed(state.plots.get(t.id)!) === 'can'))) return canIsEmpty()
    // เครื่องมือระดับทองแดงขึ้นไป: กดค้างเพื่อชาร์จ ปล่อยแล้วค่อยลงมือ
    if (t?.kind === 'plot' && !willSow(t) && tool && tool in PATTERN && levelOf(state.gather, tool) > 1 && cellOf(t.id) && plotNeed(state.plots.get(t.id)!) === tool) {
      faceTo(t.x, t.z)
      charge = { target: t, tool, start: simTime, level: 1 }
      return
    }
    if (tool === 'hoe' && t?.kind !== 'spot' && t?.kind !== 'item' && digHere()) return
    if (t) actOn(t)
    else whiff()
  }
  /** ปล่อยปุ่มใช้: ลงมือตามระดับที่ชาร์จได้ */
  const useEnd = () => {
    useHeld = false
    if (!charge) return
    const c = charge
    charge = null
    if (!modal()) actOn(c.target, c.level)
  }
  // ---------- นกหวีด: เรียกหมา (และม้าเมื่อมีแล้ว) มาหา เฉพาะนอกบ้าน ----------
  /** สัตว์ที่ถูกเรียกในโซนนี้ (เปลี่ยนโซน = ล้าง) */
  let called: Partial<Record<Companion, Follower>> = {}
  let lastWhistle = -Infinity
  const whistle = () => {
    if (simTime - lastWhistle < WHISTLE.cooldown) return
    lastWhistle = simTime
    const who = whoComes(!!zone.indoor, state.ranch)
    hud.toast(whistleText(who, dogName(), state.ranch.animals.find((a) => a.kind === 'horse')?.name ?? ''))
    if (!who.length) return
    sound.sfx('dog')
    who.forEach((w, i) => {
      if (called[w]) return void (called[w] = { ...called[w], moving: true })
      if (w === 'horse' && riding) return
      const here = w === 'dog' ? view.objects.get('dog') : herdHorse()?.obj
      called[w] = here ? { x: here.position.x, z: here.position.z, heading: here.rotation.y, moving: true } : enterPoint(drawn.x, drawn.z, heading, i)
    })
  }
  // ---------- ขี่ม้า: ปุ่มขึ้น/ลงเมื่ออยู่ใกล้ม้า ----------
  let riding = false
  /** ความสูงที่นั่งบนหลังม้า (0–1 ค่อย ๆ ขึ้นลง) */
  let seat = 0
  let rideMode = 'off'
  const herdHorse = () => herd.members.find((m) => m.asset === 'horse')
  const nearHorse = () => {
    const at = called.horse ?? herdHorse()?.obj.position
    return !!at && Math.hypot(at.x - curr.x, at.z - curr.z) < RIDE.reach
  }
  const canRideHere = () => !zone.indoor && !zone.mine
  const dismount = () => {
    riding = false
    called.horse = { x: drawn.x, z: drawn.z - 0.6, heading, moving: false }
  }
  const toggleRide = () => {
    if (riding) return dismount()
    if (!canRideHere() || !nearHorse() || soaking || useAnim) return
    const r = canRide(state.ranch)
    if (!r.ok) {
      sound.sfx('cancel')
      return hud.toast(RIDE_ERROR_TEXT[r.error])
    }
    riding = true
    auto = null
    delete called.horse
    sound.sfx('horse')
  }
  const syncRide = (dt: number) => {
    seat = Math.min(1, Math.max(0, seat + (riding ? dt : -dt) * 5))
    const mode = riding ? 'dismount' : canRideHere() && !soaking && nearHorse() ? 'mount' : 'off'
    if (mode !== rideMode) hud.setRide((rideMode = mode) as 'off' | 'mount' | 'dismount')
  }
  const stepCalled = (dt: number) => {
    syncRide(dt)
    for (const w of ['dog', 'horse'] as const) {
      const f = called[w]
      if (!f) continue
      called[w] = followStep(f, curr.x, curr.z, dt, w)
      const obj = w === 'dog' ? view.objects.get('dog') : undefined
      if (obj) obj.position.set(called[w]!.x, obj.position.y, called[w]!.z)
    }
  }
  // ---------- ส่งสถานะให้ตัววาด 2D ----------
  const CLIP_2D: Record<string, string> = { sow: 'harvest', hold: 'harvest', rod: 'fish', canEmpty: 'can', refill: 'can' }
  /** ระยะที่เดินสะสม: จังหวะก้าวตามระยะจริง เท้าไม่ไถล */
  let stride = 0
  /** กรอบช่องเป้า [กว้าง, สูง] เป็นช่อง: ชาร์จอยู่ = ครอบทุกช่องที่จะโดน */
  const targetBox = (): [number, number] => {
    if (!charge) return willSow(state.target) ? [3, 3] : [1, 1]
    const [across, forward] = patternOf(charge.tool, charge.level)
    return cardinal(heading)[0] ? [forward, across] : [across, forward]
  }
  const dip = { x: 0, z: 0, k: 0 }
  const flatFrame = (dt: number, time: number) => {
    const run = speed > (PLAYER.walkSpeed + PLAYER.runSpeed) / 2
    const walk = speed > 0.25 && !useAnim
    stride = walk ? stride + (speed * dt) / (run ? LOOK2D.stride.run : LOOK2D.stride.walk) : 0
    if (gesture && simTime >= gesture.until) gesture = null
    const shown = show?.obj ? show : null
    const held = lifted
      ? { key: `item:${lifted.id}`, url: () => String(thumbs.get(...assetOf(lifted!.id))), grow: gesture?.clip === 'lift' ? Math.min(1, (simTime - gesture.start) / 0.3) : 1 }
      : shown
        ? { key: `${shown.kind}:${shown.id}`, url: () => String(shown.kind === 'tool' ? toolThumb(shown.id) : thumbs.get(...assetOf(shown.id))), grow: Math.min(1, shown.t / SWITCH_SHOW.up) }
        : null
    let clip = 'idle'
    let t = time
    if (useAnim) {
      const c = useAnim.clip ?? TOOL_CLIP[useAnim.tool]
      clip = CLIP_2D[c] ?? c
      t = Math.max(simTime - useAnim.start, useAnim.wound ? TOOL_USE.windUp : 0)
    } else if (charge) {
      // เฟรมละระดับ: ท่าและสีหน้าเปลี่ยนตามแรงที่ชาร์จ
      clip = `charge-${charge.tool}`
      t = charge.level - 1
    } else if (gesture && !walk) {
      clip = gesture.clip
      t = simTime - gesture.start
    } else if (walk) {
      clip = held ? 'carrywalk' : run ? 'run' : 'walk'
      t = stride
    } else if (held) clip = 'carry'
    else if (condition(state.vitals) === 'spent') clip = 'tired'
    if (riding && !held) [clip, t] = ['idle', 0]
    const night = hour() >= 20 || hour() < 5
    const others: Actor[] = npcs.map((n) => ({ key: `npc:${n.id}`, asset: n.id, x: n.obj.position.x, z: n.obj.position.z, heading: n.obj.rotation.y, clip: (n.obj.userData.clip as string) ?? 'idle', t: (n.obj.userData.clipT as number) ?? time }))
    herd.members.forEach((m, i) => (riding || called.horse) && m.asset === 'horse' ? 0 : others.push({ key: `herd:${m.id}`, asset: m.asset, x: m.obj.position.x, z: m.obj.position.z, heading: m.obj.rotation.y, clip: night ? 'sleep' : Math.sin(time * 0.31 + i * 1.9) > 0.25 ? 'eat' : 'idle', t: time + i * 1.3 }))
    const dog = view.objects.get('dog')
    const dogRun = called.dog?.moving ? 'walk' : 'idle'
    if (dog) others.push({ key: 'dog', asset: 'dog', x: dog.position.x, z: dog.position.z, heading: called.dog ? called.dog.heading : Math.hypot(drawn.x - dog.position.x, drawn.z - dog.position.z) < 4 ? Math.atan2(drawn.x - dog.position.x, drawn.z - dog.position.z) : 0.5, clip: called.dog ? dogRun : night ? 'sleep' : 'idle', t: time * 2.4 })
    else if (called.dog) others.push({ key: 'call:dog', asset: 'dog', x: called.dog.x, z: called.dog.z, heading: called.dog.heading, clip: dogRun, t: time * 2.4 })
    if (called.horse) others.push({ key: 'call:horse', asset: 'horse', x: called.horse.x, z: called.horse.z, heading: called.horse.heading, clip: called.horse.moving ? 'walk' : 'idle', t: time * 1.6 })
    if (riding) others.push({ key: 'ride:horse', asset: 'horse', x: drawn.x, z: drawn.z + 0.02, heading, clip: walk ? 'walk' : 'idle', t: walk ? stride * RIDE.gait : time })
    if (soaking && zone.soakAt) [dip.x, dip.z] = zone.soakAt
    dip.k = Math.min(1, Math.max(0, dip.k + (soaking ? dt : -dt) * 2.5)) // กล้องเลื่อนไปหาบ่อ
    const tg = state.target
    const bag = inv().size
    flat!.update({
      time,
      dt,
      hour: hour(),
      season: SEASONS.indexOf(dateOf(state.clock.dayIndex).season),
      weather: weatherToday(),
      house: houseLevel(state.home),
      player: { key: 'player', asset: bag === 'small' ? 'player' : `player-${bag}`, x: drawn.x + (dip.x - drawn.x) * dip.k, z: drawn.z + (dip.z - drawn.z) * dip.k - seat * RIDE.seat, heading, clip, t, held: soaking ? null : held, shake: charge && charge.level > 1 ? charge.level : 0 },
      // วาดทับภาพบ่อ: ภาพบ่อเรียงตามตำแหน่งหน้าประตู จึงใช้จุดลงบ่อ (อยู่หน้าประตูเสมอ) แทนเลขตายตัว
      soak: soaking ? { x: dip.x, z: dip.z, front: zone.markers?.find((m) => m.action === 'soak')?.at[1] ?? dip.z } : null,
      others,
      items: onDisplay().map((d): FarmFrame['items'][number] => ({ key: `shop:${d.id}|0`, url: () => (d.offer ? offerPic(d.offer) : String(thumbs.get(...assetOf(d.id)))), x: d.x, z: d.z + 0.25, lift: 1, dim: !d.offer })).concat(state.ground.map((g) => ({ key: `item:${g.stack.id}|${g.id}`, url: () => String(thumbs.get(...assetOf(g.stack.id))), x: g.x, z: g.z, wild: !!g.forage }))),
      target: tg && ring.visible ? { x: ring.position.x, z: ring.position.z, kind: tg.kind, box: targetBox(), lift: tg.kind === 'npc' ? 74 : tg.kind === 'animal' ? 46 : tg.kind === 'spot' ? 40 : 28 } : null,
      bubble: emote ? { name: emote.bubble, x: emote.obj.position.x, z: emote.obj.position.z, t: emote.t } : null,
      talking: dialogue.isOpen(),
    })
    flat!.project(camera)
  }
  /** แตะสิ่งในฉากโดยตรง: ถ้าอยู่ไกลให้เดินไปหาก่อนแล้วใช้ */
  const tapScene = (x: number, y: number) => {
    counts.tapScene++
    if (dialogue.isOpen()) {
      dialogue.advance()
      return
    }
    if (panel.isOpen() || useAnim || soaking) return
    if (zone.flat) return tapFlat(x, y)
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
    goUse(hit as Target | null)
  }
  const goUse = (t: Target | null) => {
    if (!t) return
    const range = RANGE[t.kind]
    if (Math.hypot(t.x - curr.x, t.z - curr.z) <= range) return actOn(t)
    auto = { x: t.x, z: t.z, stop: range * 0.8, then: () => actOn(t), t: 0 }
  }
  /** แตะในฉาก 2D: ตัวที่อยู่หน้าสุดใต้จุดแตะก่อน แล้วค่อยช่องในไร่ */
  const tapFlat = (x: number, y: number) => {
    const p = flat!.ground(x, y)
    let hit: Target | null = null
    const test = (t: Target, half: number, tall: number) => {
      if (Math.abs(p.x - t.x) > half || p.z > t.z + 0.3 || p.z < t.z - tall) return
      if (!hit || t.z > hit.z) hit = t
    }
    for (const n of npcs) test({ kind: 'npc', id: n.id, x: n.obj.position.x, z: n.obj.position.z }, 0.55, 2)
    for (const m of herd.members) test({ kind: 'animal', id: m.id, x: m.obj.position.x, z: m.obj.position.z }, 0.8, 1.4)
    const dog = view.objects.get('dog')
    if (dog) test({ kind: 'animal', id: 'dog', x: dog.position.x, z: dog.position.z }, 0.6, 1)
    for (const g of state.ground) test({ kind: 'item', id: g.id, x: g.x, z: g.z }, 0.45, 0.7)
    // แตะของบนชั้นวางตรง ๆ: หยิบได้จากทางเดินกลาง ไม่ต้องอ้อมไปหลังชั้น
    const goods = onDisplay().find((d) => Math.abs(p.x - d.x) < 0.42 && Math.abs(p.z - d.z) < 0.38)
    if (goods && Math.hypot(goods.x - curr.x, goods.z - curr.z) < 2.6) return askBuy(goods.id)
    const c = hit ? null : cellAt(p.x, p.z)
    goUse(hit ?? (c ? cellTarget(c.col, c.row) : null))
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
          t ? [pic(toolThumb(t)), el('small', { textContent: TOOLS.find((x) => x.id === t)?.label ?? t })] : [el('small', { textContent: 'ว่าง' })]
        const tools = el('div', { className: 'bag-grid' })
        tools.append(slot('bag-tool-hand', toolKids(inv().handTool), { hand: true }, () => openBag(null)))
        inv().tools.forEach((t, i) =>
          tools.append(slot(`bag-tool-${i}`, toolKids(t), { selected: pick?.row === 'tool' && pick.slot === i }, () => openBag(t ? { row: 'tool', slot: i } : null))),
        )
        for (let i = inv().tools.length; i < BAG_SIZES.large.tools; i++) tools.append(slot(`bag-lock-tool-${i}`, [el('small', { textContent: 'ล็อก' })], { locked: true }, locked))
        const itemKids = (st: Stack | null): (Node | string)[] =>
          st ? [pic(thumbs.get(...assetOf(st.id))), el('small', { textContent: `×${st.id === BASKET.id ? basketCount(inv()) : st.count}` })] : [el('small', { textContent: 'ว่าง' })]
        const items = el('div', { className: 'bag-grid' })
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
              : `${itemName(id)} ×${inv().items[pick.slot]!.count}${def?.sell ? ` · ขายได้ชิ้นละ ${def.sell} เหรียญ` : ' · ส่งขายไม่ได้'}`
          const hold = el('button', { type: 'button', textContent: 'ถือ', testid: 'bag-act-hold' })
          hold.addEventListener('click', () => {
            setInventory(pick.row === 'tool' ? holdTool(inv(), pick.slot) : holdItem(inv(), pick.slot))
            openBag(null)
          })
          const row = el('div', { className: 'hud-panel-row bag-actions' }, [el('span', { textContent: detail, testid: 'bag-detail' }), hold])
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
    return { zone: FARM_ZONE, x: m.at[0], z: m.at[1], facing: 0 }
  }
  const enterHomeNow = (room: 'home' | 'greenhouse', quiet = false) => {
    panel.close()
    if (!zone.indoor) state.returnTo = homeDoor()
    loadZone(`${INTERIOR_PREFIX}${room === 'home' ? `home${houseLevel(state.home)}` : room}`, undefined, quiet)
  }
  const enterHome = (room: 'home' | 'greenhouse') => {
    panel.close()
    if (zone.indoor) return enterHomeNow(room)
    throughDoor('home', [0, -1], 'wood', () => enterHomeNow(room, true))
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
    if (!hasKitchen(state.home)) return hud.toast('ต้องต่อเติมบ้าน 1 ก่อน คุยกับช่างกัสที่ป่าเมเปิล')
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
  const toPick = (st: Stack): Pick => ({ id: st.id, name: itemName(st.id), icon: thumbs.get(...assetOf(st.id)), count: st.count })
  /** หยิบของที่ฝากไว้ (ตู้ในครัวและหีบหน้าบ้านใช้ที่เก็บเดียวกัน) */
  const takeStored = (id: string): boolean => {
    const st = state.home.storage.find((x) => x.id === id)!
    const r = pickUp(inv(), id, st.count)
    if (r.left === st.count) {
      hud.toast('มือและกระเป๋าเต็ม')
      return false
    }
    state.home = unstore(state.home, id, st.count - r.left)
    setInventory(r.inv)
    return true
  }
  const openStorage = () => {
    if (!hasKitchen(state.home)) return hud.toast('ต้องต่อเติมบ้าน 1 ก่อน')
    panel.open('ตู้เก็บของ', (body) => {
      body.append(backButton(openKitchen, '‹ ครัว'), el('h3', { textContent: 'ในตู้ (แตะเพื่อหยิบ)' }))
      renderPicks(body, state.home.storage.map(toPick), [], 'take', 'ตู้ว่าง', (id) => {
        if (takeStored(id)) openStorage()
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
    panel.open('ต่อเติมกับช่างกัส', (body) => {
      body.append(backButton(() => openShop('carpenter'), '‹ ร้าน'), el('p', { textContent: `เงิน ${state.money} เหรียญ · กองไม้ ${h.wood} ท่อน`, testid: 'build-stock' }))
      if (greenhouseBroken(h)) {
        const G = GREENHOUSE_STORM
        const go = el('button', { type: 'button', textContent: 'ซ่อม', testid: 'build-repair' })
        go.dataset.afford = state.money >= G.repairMoney && h.wood >= G.repairWood ? '1' : '0'
        go.addEventListener('click', () => {
          const r = repairGreenhouse(state.home, state.money)
          if (!r.ok) return hud.toast(REPAIR_ERROR_TEXT[r.error])
          state.home = r.home
          state.money = r.money
          refreshStatus()
          sound.sfx('hammer')
          hud.toast('ซ่อมเรือนกระจกเสร็จแล้ว')
          openBuild()
        })
        body.append(el('div', { className: 'hud-card' }, [el('div', {}, [el('b', { textContent: 'ซ่อมเรือนกระจก (พายุพัดพัง)' }), el('br'), el('small', { textContent: `${G.repairMoney} เหรียญ · ไม้ ${G.repairWood} · พืชในเรือนหยุดโตจนกว่าจะซ่อม` })]), go]))
      }
      const next = nextBuild(h)
      for (const b of ALL_BUILDS) {
        const extra = EXTRA_BUILDS.includes(b)
        const done = h.built.includes(b.id)
        const working = h.job?.id === b.id
        const kids: (Node | string)[] = [el('div', {}, [el('b', { textContent: b.name }), el('br'), el('small', { textContent: `${b.money} เหรียญ · ไม้ ${b.wood} · ${b.gives}` })])]
        if (done || working || (b !== next && !extra)) kids.push(el('small', { textContent: done ? 'เสร็จแล้ว' : working ? `อีก ${h.job!.done - state.clock.dayIndex} วันเสร็จ` : 'รอลำดับก่อนหน้า' }))
        else {
          const go = el('button', { type: 'button', textContent: 'สั่งทำ', testid: `build-${b.id}` })
          go.dataset.afford = state.money >= b.money && h.wood >= b.wood && !h.job ? '1' : '0'
          go.addEventListener('click', () => {
            const r = startBuild(state.home, state.money, state.clock.dayIndex, extra ? b : undefined)
            if (!r.ok) return hud.toast(BUILD_ERROR_TEXT[r.error])
            state.home = r.home
            state.money = r.money
            refreshStatus()
            sound.sfx('confirm')
            hud.toast(`ช่างกัสเริ่มงาน${b.name}แล้ว อีก ${BUILD_DAYS} วันเสร็จ`)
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
        const b = el('button', { type: 'button', testid: `chest-take-${t}` }, [pic(toolThumb(t)), el('span', { textContent: label(t) })])
        b.addEventListener('click', () => {
          const r = addTool(inv(), t)
          if (!r.ok) return hud.toast('ช่องเครื่องมือเต็ม เก็บชิ้นอื่นใส่หีบก่อน')
          state.chest = state.chest.filter((x) => x !== t)
          setInventory(r.inv)
          openChest()
        })
        inChest.append(b)
      })
      body.append(inChest)
      if (state.home.storage.length) {
        // ของที่ฝากไว้ (ย้ายมาจากพื้นตอนแผนที่เปลี่ยน หรือฝากจากตู้ในครัว)
        body.append(el('h3', { textContent: 'ของที่เก็บไว้ (แตะเพื่อหยิบ)' }))
        renderPicks(body, state.home.storage.map(toPick), [], 'chest-item', '', (id) => {
          if (takeStored(id)) openChest()
        })
      }
      body.append(el('h3', { textContent: 'ที่พกอยู่ (แตะเพื่อเก็บใส่หีบ)' }))
      const carried = el('div', { className: 'hud-panel-row' })
      for (const t of [inv().handTool, ...inv().tools].filter((x): x is string => !!x)) {
        const b = el('button', { type: 'button', testid: `chest-store-${t}` }, [pic(toolThumb(t)), el('span', { textContent: label(t) })])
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
      for (const b of box) list.append(el('p', {}, [pic(thumbs.get(...assetOf(b.id))), `${itemName(b.id)} ×${b.count} · ${b.count * (ITEMS[b.id]?.sell ?? 0)} เหรียญ`]))
      body.append(list, el('p', { textContent: `รวม ${boxValue(state.shipping)} เหรียญ`, testid: 'box-total' }))
      const log = Object.entries(state.shipping.shipped)
      body.append(el('h3', { textContent: 'สมุดของที่เคยส่ง' }))
      body.append(el('p', { textContent: log.length ? log.map(([id, n]) => `${itemName(id)} ${n}`).join(' · ') : 'ยังไม่เคยส่งของ', testid: 'box-log' }))
    })
  }
  /** ร้านของชำ: การ์ดสินค้า มีราคา จำนวนที่มี ปุ่ม +/− และปุ่มซื้อ (เงินไม่พอปุ่มจางพร้อมข้อความ) */
  const shopQty = new Map<string, number>()
  const offersOf = (shopId: string) =>
    friendPrices(shopOffers(shopId, dateOf(state.clock.dayIndex).season, inv(), state.shipping.shipped, state.ranch, state.home), shopId, state.hearts).concat(pairKeyOffers(shopId, state.hearts, state.life.family))
  /** ของที่วางโชว์บนโต๊ะในร้านนี้ (ของที่ถือกลับได้เท่านั้น; ของกิน สัตว์ และของที่ล้นโต๊ะซื้อที่เคาน์เตอร์) */
  type OnShelf = { id: string; offer?: Offer; x: number; z: number }
  const onDisplay = (): OnShelf[] => {
    const shopId = zone.indoor && zone.flat ? zone.building : undefined
    const slots = shopId ? displaySlots(shopId) : []
    if (!slots.length || !shopId || !SHOP_STOCK[shopId] || !isOpen(SHOPS[shopId], state.clock.dayIndex, state.clock.minute)) return []
    const offers = offersOf(shopId)
    return (SHOP_DISPLAY[shopId] ?? []).flatMap((id, n): OnShelf[] => {
      const offer = offers.find((o) => o.id === id || (id === 'bag' && o.id.startsWith('bag:')))
      if (!slots[n] || (!offer && !id.startsWith('seed:'))) return [] // ขายไปแล้ว: ช่องว่างไว้
      return [{ id: offer?.id ?? id, offer, x: slots[n][0], z: slots[n][1] }]
    })
  }
  const offerPic = (o: Offer): string => String('bag' in o.give ? thumbs.get('tools', 'bag') : 'item' in o.give ? thumbs.get(...assetOf(o.give.item)) : iconUrl('shop'))
  const offerNote = (o: Offer): string => {
    if ('bag' in o.give) return `ใส่เครื่องมือ ${BAG_SIZES[o.give.bag].tools} ช่อง ของอีก ${BAG_SIZES[o.give.bag].items} ช่องจ้ะ`
    if (o.id === BASKET.id) return `ใส่ผักได้ ${BASKET.capacity} ชิ้น เทลงกล่องส่งของทีเดียวเลยจ้ะ`
    const crop = 'item' in o.give ? ITEMS[o.give.item]?.crop : undefined
    return crop ? `ปลูกราว ${CROP[crop].growDays} วันก็เก็บได้จ้ะ` : 'ของดีเลยจ้ะ'
  }
  /** หยิบของบนโต๊ะ: เจ้าของร้านบอกราคา แล้วเลือกจ่ายหรือวางคืน */
  const askBuy = (id: string, qty = 1): void => {
    const shopId = zone.building!
    const owner = VILLAGER[BUILDING[shopId].residents[0]]
    const offer = onDisplay().find((d) => d.id === id)?.offer
    if (!offer) {
      const crop = CROP[ITEMS[id]?.crop ?? '']
      if (!crop) return
      const now = crop.seasons.includes(dateOf(state.clock.dayIndex).season)
      const line = now ? `เมล็ด${crop.name}ยังไม่เข้าร้านจ้ะ ส่งผักของฤดูนี้ให้ครบทุกชนิดก่อนนะ` : `เมล็ด${crop.name}ขายช่วง${crop.seasons.map((x) => `ฤดู${SEASON_NAME[x]}`).join('กับ')}จ้ะ ตอนนี้ปลูกไม่ขึ้นนะ`
      dialogue.open(owner.name, owner.role, [line], lookOf(owner, 'normal'))
      hud.setModal(true)
      return
    }
    const total = offer.price * qty
    const afford = state.money >= total
    panel.open(
      owner.name,
      (body) => {
        const line = `${offer.name}${qty > 1 ? ` ${qty} ชุด` : ''} ${total.toLocaleString('en-US')} เหรียญจ้ะ ${afford ? offerNote(offer) : 'เงินยังไม่พอนะ ไว้มาใหม่ได้จ้ะ'}`
        const face = pixelFace(owner.id, afford ? 'smile' : 'sad')
        body.append(
          el('div', { className: 'buy-talk' }, [...(face ? [el('img', { className: 'buy-face', src: face, alt: '' })] : []), el('p', { textContent: line, testid: 'buy-line' }), pic(offerPic(offer))]),
          el('p', { className: 'buy-money', textContent: `เงินของคุณ ${state.money.toLocaleString('en-US')} เหรียญ` }),
        )
        const row = el('div', { className: 'gift-actions' })
        const button = (label: string, testid: string, run: () => void) => {
          const b = el('button', { type: 'button', textContent: label, testid })
          b.addEventListener('click', run)
          row.append(b)
        }
        if (!offer.single && state.money >= offer.price) {
          button('−', 'buy-less', () => askBuy(id, Math.max(1, qty - 1)))
          button('+', 'buy-more', () => askBuy(id, Math.min(11, qty + 1)))
        }
        if (afford)
          button(`จ่าย ${total.toLocaleString('en-US')} เหรียญ`, 'buy-pay', () => {
            const done = buy(offer, qty, inv(), state.money)
            if (!done.ok) return hud.toast(BUY_ERROR_TEXT[done.error!])
            state.money = done.money
            setInventory(done.inv)
            refreshStatus()
            sound.sfx('confirm')
            panel.close()
            dialogue.open(owner.name, owner.role, [`รับมา ${total.toLocaleString('en-US')} เหรียญ ขอบใจมากจ้ะ`], lookOf(owner, 'smile'))
            hud.setModal(true)
            hud.toast(`ได้${offer.name}${qty > 1 ? ` ×${qty}` : ''}แล้ว`)
          })
        button('วางคืน', 'buy-back', () => panel.close())
        body.append(row)
      },
      true,
    )
    hud.setModal(true)
  }
  const openShop = (shopId: string) => {
    const shop = SHOPS[shopId]
    if (!isOpen(shop, state.clock.dayIndex, state.clock.minute)) return hud.toast(shopSign(shop))
    panel.open(`${shop.name} · ${shop.owner}`, (body) => {
      body.append(el('p', { textContent: `เงินของคุณ ${state.money} เหรียญ · ${shopSign(shop)}`, testid: 'shop-money' }))
      if (shopId === 'smith') body.append(actionRow([{ id: 'shop-smith', label: 'อัปเกรดเครื่องมือ · เครื่องแปรรูป', run: openSmith }]))
      if (shopId === 'carpenter') body.append(actionRow([{ id: 'shop-build', label: 'ต่อเติมบ้านและฟาร์ม', run: openBuild }]))
      // กระเป๋ากับตะกร้าขึ้นก่อน (เจ้าของเข้าร้านแล้วหาไม่เจอ 22 ธ.ค. 2026: อยู่ล่างสุดของรายการยาว)
      const upgrade = (id: string) => (id.startsWith('bag:') || id === BASKET.id ? 0 : 1)
      const offers = offersOf(shopId)
      offers.sort((a, b) => upgrade(a.id) - upgrade(b.id))
      const grid = el('div', { className: 'shop-grid' })
      body.append(grid)
      for (const offer of offers) {
        const qty = offer.single ? 1 : (shopQty.get(offer.id) ?? 1)
        const total = offer.price * qty
        const give = offer.give
        const have = 'item' in give ? countOfItem(give.item) : 'supply' in give ? (give.supply === 'hay' ? state.hay : state.ranch.supplies[give.supply]) : 'animal' in give ? state.ranch.animals.filter((a) => a.kind === give.animal).length : 'wood' in give ? state.home.wood : null
        const picture =
          'bag' in give
            ? String(thumbs.get('tools', 'bag'))
            : 'item' in give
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
        const buyBtn = el('button', { type: 'button', testid: `buy-${offer.id}`, textContent: total === 0 ? 'รับเลี้ยง' : afford ? `ซื้อ ${total} เหรียญ` : `เงินไม่พอ (${total} เหรียญ)` })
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
        grid.append(
          el('div', { className: 'hud-card', testid: `offer-${offer.id}` }, [
            pic(picture),
            el('div', {}, [el('b', { textContent: offer.name }), el('br'), el('small', { textContent: `${offer.price} เหรียญ${have === null ? '' : ` · มีอยู่ ${have}`}` })]),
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
  /** quiet = มีม่านปิดจออยู่แล้ว; view = มุมกล้อง (เรเดียน) ถ้าไม่ใช่ด้านหลังตัวละคร */
  const loadZone = (id: string, at?: { x: number; z: number; facing?: number; view?: number }, quiet = false) => {
    syncCellar(true)
    const next = getZone(id) // โยน error ถ้าไม่มีโซนนี้ ก่อนจะรื้อฉากเดิม
    dressZone(next, state.clock.dayIndex)
    if (!quiet) fade.dataset.on = '1'
    // ของที่วางบนพื้นอยู่กับโซนเดิม
    for (const g of state.ground.splice(0)) {
      if (!g.forage) state.groundElsewhere.push({ zone: zone.id, stack: g.stack, x: g.x, z: g.z })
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
    called = {}
    riding &&= !zone.indoor && !zone.mine && canRide(state.ranch).ok // ขี่ข้ามโซนได้ เข้าอาคารหรือเหมืองต้องลง
    hud.setWhistle(whistleShown(!!zone.indoor))
    view = buildZone(zone, scene, physics)
    for (const l of view.labels) if (l.key !== 'counter' || !SHOP_STOCK[zone.building ?? '']) labels.add(l.key, l.text, l.position, l.range) // ในร้านไม่ให้ป้ายเคาน์เตอร์บังเจ้าของ
    tagOf = ''
    buildPlotViews()
    spots = spotsOf(zone)
    fairKey = ''
    syncCrowd()
    syncHerd()
    const mine = state.groundElsewhere.filter((g) => g.zone === zone.id)
    state.groundElsewhere = state.groundElsewhere.filter((g) => g.zone !== zone.id)
    for (const g of mine) dropOnGround(g.stack, g.x, g.z)
    mineRun = zone.mine ? { rocks: mineLayout(zone.mine.level, zone.mine.seed).rocks, hits: {}, digs: 0, dug: new Set() } : null
    charge = null
    syncForage()
    const p = at ?? { x: zone.spawn.at[0], z: zone.spawn.at[1], facing: zone.spawn.facing ?? 0 }
    teleport(p.x, p.z)
    drawn.copy(curr)
    if (p.facing !== undefined) heading = (p.facing * Math.PI) / 180
    follow.yaw = at?.view ?? heading + Math.PI // กล้องอยู่หลังตัวละคร
    applyLook()
    useAnim = null
    soaking = null
    dip.k = 0
    press.release()
    auto = null
    bumped = true // จอยที่ยังค้างอยู่ไม่พาเดินกลับเข้าประตูเดิม
    applyNames()
    refreshTarget()
    // ปล่อยจอมืดในเฟรมถัดไป (ให้ฉากใหม่วาดก่อน)
    requestAnimationFrame(() => requestAnimationFrame(() => delete fade.dataset.on))
  }
  // ---- ม่านเปลี่ยนฉาก (data/transition) ----
  /** ตำแหน่งตัวละครบนจอ = จุดศูนย์กลางของวงกลม */
  const onScreen = (): [number, number] => {
    const p = new THREE.Vector3(drawn.x, drawn.y + playerHeight * 0.5, drawn.z).project(camera)
    return [((p.x + 1) / 2) * engine.width, ((1 - p.y) / 2) * engine.height]
  }
  const shade = (kind: Shade, k: number) => curtain.set(kind, k, ...onScreen())
  const play = (steps: Step[]) => {
    auto = null
    charge = null
    vel.set(0, 0)
    curtain.lock(true)
    seq.play([
      ...steps,
      {
        seconds: 0,
        start: () => {
          walkDir = null
          curtain.lock(false)
        },
      },
    ])
    refreshTarget()
  }
  /** โหมดลดการเคลื่อนไหว: จางออก โหลด จางเข้า */
  const plainFade = (kind: Shade, load: () => void, after?: () => void) =>
    play([
      { seconds: TRANSITION.plain, tick: (k) => shade(kind, k), end: load },
      { seconds: TRANSITION.settle },
      { seconds: TRANSITION.plain, tick: (k) => shade(kind, 1 - k), end: after },
    ])
  /** บานประตูในแนว dir จากตัวผู้เล่น */
  const doorway = (name: string, dir: [number, number], kind: DoorKind): Doorway =>
    zone.flat ? flat!.door(name) : createDoorway(view.root, name, curr.x, curr.z, dir[0], dir[1], kind, [...crowd.members, ...herd.members].map((m) => m.obj))
  /** เดินผ่านประตู: หันเข้า → บานเปิด → ก้าว → จางดำ → โหลด → บานปิดตามหลัง */
  const throughDoor = (name: string, dir: [number, number], kind: DoorKind, load: () => void, after?: () => void) => {
    if (seq.busy()) return
    const cue = () => sound.cue(kind === 'glass' ? 'doorGlass' : kind === 'slide' ? 'doorSlide' : 'doorWood')
    if (settings.reduceMotion) {
      cue()
      return plainFade('dark', load, after)
    }
    let door: Doorway | null = null
    const T = TRANSITION
    play([
      {
        seconds: T.turn,
        start: () => {
          heading = Math.atan2(dir[0], dir[1])
          door = doorway(name, dir, kind)
          door.set(0)
        },
      },
      { seconds: T.doorOpen, start: cue, tick: (k) => door!.set(k) },
      { seconds: T.step, start: () => (walkDir = dir) },
      {
        seconds: T.dark,
        tick: (k) => shade('dark', k),
        end: () => {
          walkDir = null
          door!.dispose()
          load()
          door = doorway(name, [-Math.sin(heading), -Math.cos(heading)], kind)
          door.set(1)
        },
      },
      { seconds: T.settle },
      {
        seconds: T.doorClose,
        start: () => sound.cue('doorClose'),
        tick: (k) => {
          door!.set(1 - k)
          shade('dark', 1 - k)
        },
        end: () => {
          door!.dispose()
          after?.()
        },
      },
    ])
  }
  /** ประตูล็อก: ลูกบิดสั่น 2 ครั้ง แล้วบอกเวลาเปิด */
  const lockedDoor = (name: string, dir: [number, number], kind: DoorKind, reason: string) => {
    sound.cue('locked')
    if (settings.reduceMotion) return hud.toast(reason)
    heading = Math.atan2(dir[0], dir[1])
    const door = doorway(name, dir, kind)
    let second = false
    play([
      {
        seconds: TRANSITION.rattle,
        tick: (k) => {
          door.rattle(k)
          if (k > 0.5 && !second) {
            second = true
            sound.cue('locked')
          }
        },
        end: () => {
          door.dispose()
          hud.toast(reason)
        },
      },
    ])
  }
  /** ทิศเข้าประตูของจุด (null = ไม่รู้ตำแหน่งบาน) */
  const doorDir = (key: string): [number, number] | null => {
    const spot = spots.find((s) => s.key === key)
    if (!spot) return null
    if (spot.action === 'exit') return [0, 1]
    const o = zone.objects.find((x) => x.building === spot.building && x.door)
    // ฉาก 2D: อาคารหันหน้าเข้าจอ ประตูอยู่เหนือจุดยืนเสมอ
    if (!o) return zone.flat && spot.action === 'enter' ? [0, -1] : null
    const d = Math.hypot(o.at[0] - spot.at[0], o.at[1] - spot.at[1]) || 1
    return [(o.at[0] - spot.at[0]) / d, (o.at[1] - spot.at[1]) / d]
  }
  let bumped = false
  let bumpTime = 0
  /** เดินชนประตูค้างไว้ = เข้า/ออกเลย ไม่ต้องกดใช้ (ปล่อยจอยก่อนถึงจะชนซ้ำได้) */
  const bumpDoor = (dt: number, tx: number, tz: number) => {
    const want = Math.hypot(tx, tz)
    if (strength < CONTROLS.walkFrom || want === 0) {
      bumped = false
      bumpTime = 0
      return
    }
    if (bumped || seq.busy()) return
    const hit = spots.find((s) => {
      if ((s.action !== 'enter' && s.action !== 'exit') || Math.hypot(s.at[0] - curr.x, s.at[1] - curr.z) > BUMP.range) return false
      const d = doorDir(s.key)
      return !!d && (d[0] * tx + d[1] * tz) / want > BUMP.facing
    })
    bumpTime = hit && speed < want * BUMP.slowed ? bumpTime + dt : 0
    if (!hit || bumpTime < BUMP.seconds) return
    bumped = true
    bumpTime = 0
    useSpot(hit.key)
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
    const at = arrivalPoint(dest, from)
    const load = () => loadZone(dest.id, at, true)
    const key = zoneKeyOf(dest.id)
    const sign = () => curtain.banner(key === 'A' ? farmTitle(state.profile) : key ? ZONE_BANNER[key] : dest.name, settings.reduceMotion)
    if (settings.reduceMotion) return plainFade('cream', load, sign)
    const out: [number, number] = exit.edge === 'west' ? [-1, 0] : exit.edge === 'east' ? [1, 0] : exit.edge === 'north' ? [0, -1] : [0, 1]
    const T = TRANSITION
    play([
      { seconds: T.walkOut, start: () => (walkDir = out) },
      {
        seconds: T.close,
        tick: (k) => shade('circle', k),
        end: () => {
          walkDir = null
          load()
        },
      },
      { seconds: T.settle, tick: () => shade('circle', 1) },
      {
        seconds: T.open,
        start: () => {
          walkDir = [Math.sin(heading), Math.cos(heading)]
          sign()
        },
        tick: (k) => shade('circle', 1 - k),
      },
    ])
  }
  /** จุดหน้าประตูของอาคารในโซนกลางแจ้ง */
  const doorOf = (buildingId: string): { zone: string; x: number; z: number; facing?: number } => {
    const z = getZone(ZONES[BUILDING[buildingId].zone].id)
    const o = z.objects.find((x) => x.building === buildingId && x.door)
    if (o) return { zone: z.id, x: o.door![0], z: o.door![1], facing: (Math.atan2(o.door![0] - o.at[0], o.door![1] - o.at[1]) * 180) / Math.PI }
    const m = (z.markers ?? []).find((x) => x.building === buildingId)
    return m ? { zone: z.id, x: m.at[0], z: m.at[1] } : { zone: z.id, x: z.spawn.at[0], z: z.spawn.at[1] }
  }
  /** เข้าอาคารทันที ไม่เล่นลำดับประตู (ล้มแล้วตื่นที่คลินิก / ดีบัก) */
  const enterNow = (buildingId: string, quiet = false) => {
    if (!BUILDING[buildingId]) return
    state.returnTo = doorOf(buildingId)
    loadZone(`${INTERIOR_PREFIX}${buildingId}`, undefined, quiet)
  }
  const enterBuilding = (buildingId: string, force = false) => {
    const b = BUILDING[buildingId]
    if (!b) return
    if (force) return enterNow(buildingId)
    const dir = doorDir(`door:${buildingId}`) ?? [Math.sin(heading), Math.cos(heading)]
    const kind = DOOR_KIND[b.kind]
    const check = canEnter(b, state.clock.dayIndex, state.clock.minute, weatherToday())
    if (!check.ok) return lockedDoor(buildingId, dir, kind, check.reason) // ป้ายหน้าประตูบอกเวลาเปิด
    throughDoor(buildingId, dir, kind, () => enterNow(buildingId, true), () => {
      // เจ้าของ/คนขายที่อยู่ข้างในหันมาทักด้วยฟองอารมณ์ (บทพูดรอฝั่งบท)
      const host = crowd.members.find((m) => b.residents.includes(m.id))
      if (host) showEmote(host.obj, 'note')
    })
  }
  /** เดินออกจากอาคารพร้อมลำดับประตู (เหมืองขึ้นปากถ้ำเลย ไม่มีบานประตู) */
  const leaveBuilding = () => {
    if (!zone.indoor) return
    if (zone.mine) return leaveNow()
    const b = zone.building ? BUILDING[zone.building] : undefined
    throughDoor(zone.building ?? 'home', [0, 1], b ? DOOR_KIND[b.kind] : 'wood', () => leaveNow(true))
  }
  const leaveNow = (quiet = false) => {
    if (!zone.indoor) return
    const r = state.returnTo ?? (zone.building && BUILDING[zone.building] ? doorOf(zone.building) : homeDoor())
    state.returnTo = null
    // ยืนหันออกจากประตู กล้องอยู่ฝั่งที่โล่ง (มองเข้าหาอาคาร) ไม่ติดผนังจนเห็นแต่หมวก
    loadZone(r.zone, 'facing' in r && typeof r.facing === 'number' ? { ...r, view: (r.facing * Math.PI) / 180 } : r, quiet)
  }
  /** เคาน์เตอร์ในอาคาร: ร้านเปิดหน้าซื้อของ ที่อื่นบอกบริการของที่นี่ */
  const useCounter = () => {
    const id = zone.building
    if (!id) return
    if (SHOP_STOCK[id] && SHOPS[id]) return openShop(id)
    if (id === 'mine') return openMineGate('yard')
    if (id === 'lotus') return lotus.open()
    if (id === 'hall') return story.openNotice()
    if (id === 'pier' && !ownsTool('rod')) return giveRod()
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
  /** "ออกทางไหน" ถึงโซนที่เลือก: ← เนินเมเปิล แล้ว … */
  const wayTo = (from: string, to: string) => {
    const steps = routeTo(from, to, getZone)
    if (!steps) return undefined
    return steps.length ? `ทางไป: ${steps.map((x) => `ออกทาง ${EDGE_ARROW[x.edge]} ${getZone(x.to).name}`).join(' แล้ว')}` : 'คุณอยู่ที่นี่'
  }
  /** ทางเชื่อมทั้งหมดของโลก คู่ละเส้น (จากทางออกจริงของทุกโซน) */
  const mapLinks = () =>
    (Object.keys(ZONES) as ZoneKey[]).flatMap((a) => getZone(ZONES[a].id).exits.flatMap((e): [ZoneKey, ZoneKey][] => { const b = zoneKeyOf(e.to); return b && a < b ? [[a, b]] : [] }))
  const openMap = (selected = zoneKeyOf(zone.indoor ? (state.returnTo?.zone ?? '') : zone.id) ?? 'A') => {
    learn('map')
    const here = zoneKeyOf(zone.indoor ? (state.returnTo?.zone ?? '') : zone.id)
    const on = getZone(here ? ZONES[here].id : zone.id)
    const at = zone.indoor && state.returnTo ? state.returnTo : { x: curr.x, z: curr.z }
    panel.open(
      'แผนที่ฮันนี่ฮิลล์',
      (body) =>
        renderMap(body, mapZones(here, state.clock.dayIndex, state.clock.minute, weatherToday()), selected, (key) => openMap(key), {
          art: (key) => mapArt(ZONES[key].id, Math.floor((state.clock.dayIndex % 120) / 30)),
          links: mapLinks(),
          way: here ? wayTo(ZONES[here].id, ZONES[selected].id) : undefined,
          player: here ? { key: here, u: (at.x - (on.center?.[0] ?? 0)) / on.size[0] + 0.5, v: (at.z - (on.center?.[1] ?? 0)) / on.size[1] + 0.5 } : undefined,
        }),
    )
    hud.setModal(true)
  }
  const countOfItem = (id: string) =>
    (inv().handItem?.id === id ? inv().handItem!.count : 0) + inv().items.reduce((n, st) => n + (st?.id === id ? st.count : 0), 0)
  const applySettings = () => {
    hud.applySettings(settings)
    minimap.setEnabled(settings.minimap)
    actions.setMirrored(settings.leftHanded)
    sound.applyVolume()
    saveSettings(settings)
  }
  // ---------- เมนูรวมและหน้าย่อย ----------
  const openMenu = () => {
    const today = state.clock.dayIndex
    panel.open('เมนู', (body) =>
      renderMenu(body, [
        { id: 'story', label: 'เรื่องของปู่', icon: iconUrl('happy'), open: story.openBook },
        { id: 'people', label: 'ชาวบ้าน', icon: iconUrl('person'), open: () => openPeople() },
        { id: 'farm', label: 'ข้อมูลฟาร์ม', icon: iconUrl('farm'), open: () => openFarm() },
        { id: 'animals', label: 'สัตว์เลี้ยง', icon: thumbs.get('animals', 'hen'), open: () => openRanch(false) },
        { id: 'fishbook', label: 'สมุดปลา', icon: thumbs.get('fish', 'tilapia'), open: openFishBook },
        { id: 'shipped', label: 'ของที่ส่ง', icon: iconUrl('shop'), open: openShipped },
        { id: 'tools', label: 'เครื่องมือ', icon: toolThumb('hoe'), open: story.openTools },
        { id: 'ledger', label: 'รายรับรายจ่าย', icon: iconUrl('shop'), open: story.openLedger },
        { id: 'spirits', label: 'ภูตที่จ้างไว้', icon: iconUrl('spring'), open: story.openSpirits },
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
    const pair = rivalCouples(state.life.romance, today, state.life.family.spouse).map((k) => RIVALS[k]).find((p) => p.includes(def.id))
    const wed = pair?.find((id) => id !== def.id)
    return {
      id: def.id,
      name: def.name,
      role: `${def.role}${wed ? ` · แต่งงานกับ${VILLAGER[wed].name}แล้ว` : ''}`,
      met: !!talked || state.gifted[def.id] !== undefined || points > 0,
      heart: heartOf(state.hearts, def.id),
      points,
      friendship: closeness(state.hearts, def.id),
      place: whereIs(def, today, state.clock.minute, weatherToday()).place,
      plan: planSummary(def, today, weatherToday()),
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
        renderPerson(body, personInfo(def), pixelFace(def.id) ?? portraitFor(def.id, 'normal')?.url)
      } else {
        body.append(backButton(openMenu))
        renderPeople(body, Object.values(VILLAGER).map(personInfo), (v) => {
          const flat = pixelFace(v)
          return flat ? { url: flat, bust: true } : portraitFor(v, 'normal', 128)
        }, openPeople)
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
  /** สมุดข้อมูลฟาร์ม 5 หน้า (ลูกศรซ้าย-ขวา): สวน · ของที่ส่ง · ปลา · หัวใจ · พืชในไร่ */
  const FARM_PAGES = ['สวนของเรา', 'ของที่ส่งขาย', 'ปลาที่จับได้', 'ความสนิทกับชาวบ้าน', 'พืชในไร่']
  const openFarm = (page = 0) => {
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
    panel.open(`${farmTitle(state.profile)} · สมบูรณ์ ${completion(state)}%`, (body) => {
      const turn = (step: number, text: string, testid: string) => {
        const b = el('button', { type: 'button', textContent: text, testid })
        b.setAttribute('aria-label', step < 0 ? 'หน้าก่อน' : 'หน้าถัดไป')
        b.addEventListener('click', () => openFarm((page + step + FARM_PAGES.length) % FARM_PAGES.length))
        return b
      }
      body.append(
        el('div', { className: 'farm-pager' }, [turn(-1, '‹', 'farm-prev'), el('b', { textContent: `${FARM_PAGES[page]} (${page + 1}/${FARM_PAGES.length})`, testid: 'farm-page' }), turn(1, '›', 'farm-next')]),
      )
      if (page === 0) {
        const r = state.ranch
        const count = (kind: Animal['kind']) => String(r.animals.filter((a) => a.kind === kind).length)
        const horses = r.animals.filter((a) => a.kind === 'horse').map((a) => a.name)
        const born = state.profile?.birthday
        const face = pixelFace('player') ?? ''
        body.append(el('div', { className: 'farm-owner' }, [el('img', { src: face, alt: '' }), el('div', {}, [el('b', { textContent: playerName(), testid: 'farm-player' }), el('br'), el('small', { textContent: born ? `เกิด ${SEASON_NAME[born.season]} ${born.day}` : 'ยังไม่ได้ตั้งวันเกิด' })])]))
        const facts = el('div', { className: 'farm-facts' })
        body.append(facts)
        renderFacts(facts, [
          { icon: iconUrl('shop'), label: 'เงิน', value: `${state.money} เหรียญ`, testid: 'farm-money' },
          { icon: iconUrl('farm'), label: 'ระดับบ้าน', value: String(houseLevel(state.home)) },
          { icon: iconUrl('spring'), label: 'เล่นมาแล้ว', value: `${state.clock.dayIndex + 1} วัน` },
          { icon: iconUrl('shop'), label: 'สูตรอาหาร', value: String(state.home.recipes.length) },
          { icon: thumbs.get('animals', 'hen'), label: 'ไก่', value: count('hen') },
          { icon: thumbs.get('animals', 'cow'), label: 'วัว', value: count('cow') },
          { icon: thumbs.get('animals', 'sheep'), label: 'แกะ', value: count('sheep') },
          { icon: thumbs.get('animals', 'horse'), label: 'ม้า', value: horses.join(' ') || 'ยังไม่มี' },
          { icon: thumbs.get('animals', 'dog'), label: 'หมา', value: dogName(), testid: 'farm-dog' },
          { icon: thumbs.get('fish', 'tilapia'), label: 'ปลาในบ่อ', value: String(r.pond.fish) },
          { icon: iconUrl('farm'), label: 'อาหารไก่', value: String(r.supplies.chickenfeed) },
          { icon: iconUrl('hay') || iconUrl('farm'), label: 'หญ้าแห้ง (วัว แกะ ม้า)', value: String(state.hay) },
          { icon: thumbs.get('supplies', 'wood'), label: 'ไม้', value: `${state.home.wood} ท่อน` },
          ...(state.home.job ? [{ icon: iconUrl('farm'), label: ALL_BUILDS.find((b) => b.id === state.home.job!.id)!.name, value: `อีก ${state.home.job.done - state.clock.dayIndex} วันเสร็จ` }] : []),
        ])
        return
      }
      if (page === 1) return renderItemGrid(body, Object.entries(state.shipping.shipped).map(([id, n]) => ({ icon: thumbs.get(...assetOf(id)), name: itemName(id), note: `ส่งแล้ว ${n} ชิ้น` })), 'ยังไม่เคยส่งของ')
      if (page === 2) return renderItemGrid(body, FISH.filter((f) => state.gather.fish[f.id]).map((f) => ({ icon: thumbs.get('fish', f.id), name: f.name, note: `จับได้ ${state.gather.fish[f.id].count} ตัว` })), 'ยังจับปลาไม่ได้')
      if (page === 3) {
        const known = VILLAGERS.filter((v) => state.talk[v.id]).sort((a, b) => closeness(state.hearts, b.id) - closeness(state.hearts, a.id))
        if (!known.length) return body.append(el('p', { textContent: 'ยังไม่ได้คุยกับใคร' }))
        const facts = el('div', { className: 'farm-facts' })
        body.append(facts)
        return renderFacts(facts, known.map((v) => ({ icon: pixelFace(v.id) ?? portraitFor(v.id, 'normal')?.url ?? iconUrl('person'), label: v.name, value: closenessMark({ heart: heartOf(state.hearts, v.id), friendship: closeness(state.hearts, v.id) }), testid: `friend-${v.id}` })))
      }
      renderFacts(body, [{ icon: iconUrl('rain'), label: 'ช่องที่ยังต้องรดน้ำ', value: `${dry} ช่อง`, testid: 'farm-dry' }])
      renderItemGrid(
        body,
        [...growing].map(([id, g]) => ({ icon: thumbs.get('harvest', id), name: CROP[id].name, note: `${g.n} ช่อง${g.ripe ? ` · สุก ${g.ripe}` : ''}` })),
        'ยังไม่ได้ปลูกอะไร',
      )
    }, false, 'farm')
  }
  const openShipped = () => {
    const log = Object.entries(state.shipping.shipped)
    panel.open('ของที่ส่ง', (body) => {
      body.append(backButton(openMenu))
      body.append(el('p', { textContent: `ส่งแล้ว ${log.reduce((n, [, c]) => n + c, 0)} ชิ้น · ${log.length} ชนิด · รอเก็บในกล่อง ${boxValue(state.shipping)} เหรียญ` }))
      renderItemGrid(body, log.map(([id, n]) => ({ icon: thumbs.get(...assetOf(id)), name: itemName(id), note: `ส่งแล้ว ${n} ชิ้น` })), 'ยังไม่เคยส่งของ')
    })
  }
  const openForecast = () => {
    const today = state.clock.dayIndex
    const tomorrow = weatherOn(state.weatherSeed, today + 1)
    panel.open('พยากรณ์อากาศ', (body) => {
      body.append(backButton(openMenu))
      renderFacts(body, [
        { icon: iconUrl(weatherToday()), label: 'วันนี้', value: WEATHER_NAME[weatherToday()] },
        { icon: iconUrl(tomorrow), label: 'พรุ่งนี้', value: WEATHER_NAME[tomorrow], testid: 'forecast-tomorrow' },
        { icon: iconUrl(weatherToday()), label: 'ระดับน้ำตอนนี้', value: tide(hour()) > 0 ? 'น้ำสูง' : 'น้ำต่ำ' },
      ])
      body.append(...story.tomorrowNews())
    })
  }
  const openSettings = () => {
    panel.open('ตั้งค่า', (body) => {
      body.append(backButton(() => (title ? panel.close() : openMenu()), title ? '‹ กลับ' : undefined))
      const check = (label: string, testid: string, key: 'leftHanded' | 'vibrate' | 'voice' | 'hardAnimals' | 'reduceMotion' | 'musicOn' | 'minimap') => {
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
      const full = fullscreenButton()
      if (full) body.append(full)
      body.append(
        check('เปิดเพลง', 'set-music-on', 'musicOn'),
        range('เพลง', 'set-music', 'music', 0, 100),
        range('เสียงประกอบ', 'set-sfx', 'sfx', 0, 100),
        check('เสียงพูดตอนตัวหนังสือไหล', 'set-voice', 'voice'),
        el('label', {}, ['ความเร็วตัวหนังสือ', speed]),
        check('แผนที่ย่อมุมขวาบน', 'set-minimap', 'minimap'),
        check('สลับมือ (ปุ่มอยู่ซ้าย จอยอยู่ขวา)', 'set-hand', 'leftHanded'),
        range('ขนาดปุ่ม', 'set-scale', 'buttonScale', B.scaleMin * 100, B.scaleMax * 100),
        range('ความชัดของปุ่ม', 'set-opacity', 'buttonOpacity', 40, 100),
        check('สั่นเบา ๆ เมื่อกดปุ่ม', 'set-vibrate', 'vibrate'),
        check('ลดการเคลื่อนไหว (เปลี่ยนฉากแบบจางธรรมดา)', 'set-motion', 'reduceMotion'),
        check('โหมดยาก: สัตว์ป่วยเกิน 4 วันแล้วตาย', 'set-hard', 'hardAnimals'),
      )
      if (flat) {
        // สำหรับคนที่บีบนิ้วไม่สะดวก: − ไกลขึ้น + ใกล้ขึ้น
        const value = el('span', { className: 'zoom-value', testid: 'set-zoom-value' })
        const minus = el('button', { type: 'button', className: 'zoom-step', textContent: '−', ariaLabel: 'ถอยภาพออก', testid: 'set-zoom-out' })
        const plus = el('button', { type: 'button', className: 'zoom-step', textContent: '+', ariaLabel: 'ขยายภาพเข้า', testid: 'set-zoom-in' })
        const show = () => {
          value.textContent = ZOOM_NAME[clampLevel(settings.zoom)]
          minus.disabled = settings.zoom <= -1
          plus.disabled = settings.zoom >= 1
        }
        minus.addEventListener('click', () => (setZoom(settings.zoom - 1), show()))
        plus.addEventListener('click', () => (setZoom(settings.zoom + 1), show()))
        show()
        body.append(el('div', { className: 'zoom-row' }, ['ระยะภาพ', el('span', { className: 'zoom-ctl' }, [minus, value, plus])]))
      }
    })
  }

  // ---------- UI ----------
  const refreshStatus = () => {
    hud.setClock(formatTime(state.clock.minute), hour(), tide(hour()) > 0)
    const d = dateOf(state.clock.dayIndex)
    hud.setDate(`${SEASON_NAME[d.season]} ${d.day}`, `วัน${WEEKDAY_FULL[d.weekday]}`, seasonArt(d.season))
    const h = hour()
    const icon = weatherToday() === 'sun' && (h >= 19 || h < 5.5) ? 'moon' : weatherToday()
    hud.setWeather(WEATHER_NAME[weatherToday()], weatherArt(icon) || iconUrl(weatherToday()))
    hud.setMoney(state.money)
    hud.setEnergy(state.vitals.energy, state.vitals.energyMax)
    hud.setFatigue(fatigueLevel(state.vitals))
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
    gather: structuredClone(state.gather),
    life: structuredClone(state.life),
    plots: [...state.plots.values()].map((p) => ({ ...p })),
    // เซฟระหว่างอยู่ในอาคาร: จำตำแหน่งหน้าประตู
    player: zone.indoor && state.returnTo ? { zone: state.returnTo.zone, x: state.returnTo.x, z: state.returnTo.z } : { zone: zone.id, x: curr.x, z: curr.z },
    hearts: { ...state.hearts },
    talk: Object.fromEntries(Object.entries(state.talk).map(([id, t]) => [id, { day: t.day, line: t.line }])),
    gifted: { ...state.gifted },
    giftLog: structuredClone(state.giftLog),
    ...(state.profile ? { profile: structuredClone(state.profile) } : {}),
    ground: [...state.groundElsewhere, ...state.ground.filter((x) => !x.forage).map((x) => ({ zone: zone.id, stack: x.stack, x: x.x, z: x.z }))].map((x) => ({ zone: x.zone, id: x.stack.id, count: x.stack.count, x: x.x, z: x.z })),
  })
  /** โซนของตำแหน่งในเซฟ ถ้ายังเดินถึงได้ในแผนที่ปัจจุบัน */
  const placeIn = (id: string, x: number, z: number): ZoneData | null => {
    if (id.startsWith(MINE_PREFIX)) return null // ชั้นเหมืองสร้างใหม่ทุกครั้งที่ลง
    try {
      const at = getZone(id)
      return reachable(at, x, z) ? at : null
    } catch {
      return null
    }
  }
  const applyGameState = (g: GameState, movePlayer: boolean) => {
    for (const item of state.ground.splice(0)) {
      item.obj.removeFromParent()
      assets.dispose(item.obj)
    }
    state.groundElsewhere = []
    const lost: Stack[] = []
    for (const { zone: at, id, count, x, z } of g.ground ?? []) {
      if (placeIn(at, x, z)) state.groundElsewhere.push({ zone: at, stack: { id, count }, x, z })
      else lost.push({ id, count })
    }
    state.talk = structuredClone(g.talk ?? {})
    state.gifted = { ...(g.gifted ?? {}) }
    state.giftLog = structuredClone(g.giftLog ?? {})
    state.profile = structuredClone(g.profile ?? null)
    state.clock = { ...g.clock }
    state.weatherSeed = g.weatherSeed
    state.forcedWeather = null
    state.vitals = { ...g.vitals }
    purse = g.money
    state.shipping = structuredClone(g.shipping)
    state.gate = { ...g.gate }
    state.chest = [...g.chest]
    state.hay = g.hay
    state.ranch = structuredClone(g.ranch)
    // ของบนพื้นในที่ที่แผนที่ใหม่ไปไม่ถึงแล้ว: ย้ายเข้าหีบ ไม่มีของหาย
    state.home = lost.reduce((h, st) => store(h, st), structuredClone(g.home))
    state.gather = structuredClone(g.gather)
    state.life = structuredClone(g.life)
    // ระดับเครื่องมืออาจเปลี่ยน: สร้างชิ้นในมือใหม่
    for (const obj of toolObjs.values()) {
      obj.removeFromParent()
      assets.dispose(obj)
    }
    toolObjs.clear()
    descendTo = charge = null
    for (const p of GREENHOUSE_PLOTS) state.plots.set(p.id, createPlot(p.id))
    state.hearts = { ...g.hearts }
    // ไร่ตาราง: เซฟเก็บเฉพาะช่องที่เปลี่ยน ช่องอื่นสร้างจาก seed; เซฟรุ่นแปลงตายตัว (p1–p18) ถูกย้ายเข้าผืนข้างบ้าน
    const moved = fieldFromSave(g.plots, g.weatherSeed)
    for (const p of [...moved.field, ...g.plots.filter((x) => plotViews.has(x.id) || isGreenhousePlot(x.id))]) {
      state.plots.set(p.id, { ...p })
      drawPlot(p)
    }
    if (movePlayer) {
      // โหลดเซฟ: ไปยังโซนที่บันทึกไว้ (เซฟจากฉากภายในหรือโซนที่ไม่มีแล้ว → กลับสวน)
      // ตำแหน่งที่แผนที่ใหม่เดินไปไม่ถึงแล้ว → ตื่นหน้าบ้าน
      const { zone: id, x, z } = g.player
      const to = !id.startsWith(INTERIOR_PREFIX) && placeIn(id, x, z) ? g.player : homeDoor()
      state.returnTo = null
      if (to.zone !== zone.id) loadZone(to.zone, { x: to.x, z: to.z })
      else teleport(to.x, to.z)
    }
    for (const it of state.groundElsewhere.filter((x) => x.zone === zone.id)) dropOnGround(it.stack, it.x, it.z)
    state.groundElsewhere = state.groundElsewhere.filter((x) => x.zone !== zone.id)
    if (lost.length) hud.toast('ย้ายของที่วางไว้บนพื้นเข้าหีบหน้าบ้านแล้ว')
    useAnim = null
    soaking = null
    dip.k = 0
    press.release()
    auto = null
    hand.scale = 0
    setInventory(structuredClone(g.inventory))
    applyNames()
    syncHerd()
    syncForage()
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
    const [ended, had, book] = [state.clock.dayIndex, state.money, state.life.ledger]
    const { state: next, report } = nextMorning(toGameState(), wake, state.forcedWeather, settings.hardAnimals, CONTENT.letters)
    const names = new Map([...state.ranch.animals, ...next.ranch.animals].map((a) => [a.id, a.name]))
    applyGameState(next, false)
    // บัญชีของคืนนี้: ค่าของที่ส่งเป็นของวันที่เพิ่งจบ ที่เหลือ (ค่ารักษา ของขวัญ) เป็นของเช้าวันใหม่
    state.life.ledger = record(record(book, ended, report.shipped), report.dayIndex, state.money - had - report.shipped)
    lastReport = report
    sound.sfx('bell', 0.6) // ระฆังวัด 06:00
    if (reason === 'collapse') enterBuilding('clinic', true) // ตื่นที่คลินิก
    autosave() // autosave ตอนเช้า
    const grew = report.grown.length ? ` · พืชโต ${report.grown.length} แปลง` : ''
    const lost = report.damaged.length ? ` · พายุทำพืชเสียหาย ${report.damaged.length} แปลง` : ''
    const wilt = report.wilted.length ? ` · พืชเหี่ยว ${report.wilted.length} ช่อง (ตัดทิ้งด้วยเคียว)` : ''
    const sold = report.shipped ? ` · ${SHIPPING.collector}เก็บของไปแล้ว ได้ ${report.shipped} เหรียญ` : ''
    const n = report.animals
    const forged = report.tool ? ` · ช่างแบรมส่ง${TOOLS.find((t) => t.id === report.tool!.tool)!.label}${levelName(report.tool.tool, report.tool.level)}คืนแล้ว` : ''
    const work = report.home.finished ? ` · ${ALL_BUILDS.find((b) => b.id === report.home.finished)!.name}เสร็จแล้ว` : ''
    const parcel = report.home.delivered.length ? ` · ของมาส่ง: ${report.home.delivered.map((id) => COOKWARE[id].name).join(' ')}` : ''
    const who = (ids: string[], text: string) => (ids.length ? ` · ${ids.map((id) => names.get(id)).join(', ')} ${text}` : '')
    const herdNews =
      who(n.born, 'เกิดใหม่') + who(n.grown, 'โตเต็มวัยแล้ว') + who(n.sick, 'ป่วย') + who(n.taken, 'ถูกรับไปรักษา 3 วัน') + who(n.returned, 'กลับมาจากคอกรักษา') + who(n.died, 'ตายแล้ว') + (n.horseReturned ? ' · เดซี่มารับวินดี้คืน เพราะหิวหลายวัน' : '')
    hud.toast(
      reason === 'collapse'
        ? `หมดสติ… ตื่นที่คลินิก เสียค่ารักษา ${report.fee} เหรียญ`
        : `${formatDate(report.dayIndex)} · ${WEATHER_NAME[report.weather]}${grew}${wilt}${lost}${sold}${forged}${work}${parcel}${herdNews}${report.greenhouseBroke ? ' · พายุพัดเรือนกระจกพัง ซ่อมกับช่างไม้ได้' : ''}${lotus.morningNote(report.spirits)}${family.morningNote(report.family)}${fair.morningNote()}${daily.morningNote()}`,
    )
    // ฉากของเช้านี้: งานแต่ง แล้วตามด้วยผลประเมิน (ถ้าตรงวัน)
    const wedding = report.family.wedding
    if (wedding) openWedding(wedding, report.verdict ? openVerdict : undefined)
    else if (report.verdict) openVerdict()
    else if (report.family.child === 'born') family.openChild()
    else if (report.family.child === 'ill') openChildIll()
    else if (report.family.child === 'well' && report.family.well) openChildWell(report.family.well)
    else if (childIll(toGameState())) hud.toast(illText(toGameState(), T.stillIll))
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
      if (childIll(toGameState())) body.append(actionRow([{ id: 'child-care', label: 'ดูแลลูก', run: () => openChildIll() }]))
      else if (family.hasChild()) body.append(actionRow([{ id: 'child-open', label: `เล่นกับ${childName(state.life.family.child)}`, run: () => family.openChild() }]))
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
    const saves = (await listSlots()).flatMap((s) => (s.save ? [{ slot: s.slot, save: s.save }] : []))
    const latest = saves.sort((a, b) => b.save.savedAt.localeCompare(a.save.savedAt))[0]
    const p = latest?.save.state.profile
    // ภาพหน้าเริ่มเกมของฝั่งกราฟิก (assets.ui) ย่อเป็นพิกเซลก่อนแสดง; ยังไม่มี = ป้ายไม้บนฉากฟาร์มจริง
    const ui = (assets as unknown as { ui?: { logo?: string; titleBackground?: string } }).ui
    const titleArt = ui && { logo: ui.logo && (await pixelate(ui.logo, 260)), backdrop: ui.titleBackground && (await pixelate(ui.titleBackground, 480)) }
    title?.close()
    title = createTitle(hudRoot, 'Honey Hill', {
      latest: latest ? `${p ? `${p.player} · ${farmTitle(p)} · ` : ''}${formatDate(latest.save.state.clock.dayIndex)}` : null,
      art: titleArt,
      onContinue: () => loadSave(latest.save, latest.slot),
      onNew: () => askNames(startOpening, () => void showTitle()),
      onSettings: openSettings,
      onSaves: () => void openSaves(),
    })
    onModalChange()
  }
  /** ตั้งชื่อ (เริ่มใหม่ หรือเซฟเก่าที่ยังไม่มีชื่อ) — เวลาในเกมหยุดจนกว่าจะเสร็จ */
  const askNames = (after: () => void, back?: () => void) => {
    title?.close()
    title = createNaming(
      hudRoot,
      (p) => {
        state.profile = p
        closeTitle()
        applyNames()
        after()
        if (!title) curtain.banner(farmTitle(p), settings.reduceMotion)
      },
      back,
    )
    onModalChange()
  }
  const loadSave = (save: SaveV3, slot?: SlotId) => {
    if (title) closeTitle()
    v2Rest = save.v2
    applyGameState(save.state, true)
    // เซฟก่อนมีระบบตั้งชื่อ: ถามครั้งเดียว แล้วจดชื่อกลับลงช่องเดิม
    if (!state.profile) return askNames(() => slot && void writeSlot(slot, toSaveState(), v2Rest).catch((err) => console.warn('จดชื่อลงเซฟไม่สำเร็จ', err)))
    hud.toast(`โหลดแล้ว · ${formatDate(state.clock.dayIndex)}`)
    if (!state.life.opening.intro) playIntro() // เซฟระหว่างบทนำ: เล่าต่อ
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
            ? `${formatDate(info.save.state.clock.dayIndex)} · ${info.save.state.money} เหรียญ${info.legacy ? ' · ย้ายจากเกมเดิม' : ''}`
            : 'ว่าง'
        const row = el('div', { className: 'hud-panel-row', testid: `slot-${info.slot}` }, [el('span', { textContent: `${name} · ${what}` })])
        if (info.save) {
          const load = el('button', { type: 'button', textContent: 'โหลด', testid: `load-${info.slot}` })
          load.addEventListener('click', () => {
            panel.close()
            loadSave(info.save!, info.slot)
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
    // เรื่องที่รอต่อจากบทคุยหรือแผ่นที่เพิ่งปิด
    if (modal()) return
    const next = afterTalk ?? afterPanel
    if (afterTalk) afterTalk = null
    else afterPanel = null
    next?.()
  }
  const dialogue = createDialogue(hudRoot, onModalChange, { speed: () => settings.textSpeed, onLetter: (id) => sound.blip(id) })
  // เสียงกดปุ่มของทุกปุ่ม/ช่องในหน้าจอ
  hudRoot.addEventListener('click', (e) => (e.target as Element).closest?.('.hud-panel button') && sound.sfx('click'))
  const panel = createPanel(hudRoot, onModalChange)
  const stickRing = createStickRing(hudRoot)
  /** ระหว่างเปลี่ยนฉากปุ่มไม่ทำงาน */
  const guard = <A extends unknown[]>(fn: (...a: A) => void) => (...a: A) => {
    if (!seq.busy()) fn(...a)
  }
  /** กระเป๋า แผนที่ เมนู: แตะระหว่างฉากไม่ว่าง (เดินผ่านประตู เปลี่ยนโซน) จำไว้แล้วเปิดทันทีที่ว่าง */
  const queued = (fn: () => void) => () => taps.run(fn)
  const hud = createHud(
    hudRoot,
    {
      onUse: guard(use),
      onUseEnd: useEnd,
      onStow: () => {
        if (modal()) cancel()
        else if (!stow()) auto = null
      },
      onStowHold(active) {
        if (inv().handItem) {
          if (!active && !seq.busy()) place() // กดค้างแล้วปล่อย = วางลงพื้น
        } else state.running = active
      },
      onSlot: guard(tapSlot),
      onBag: queued(() => !modal() && openBag()),
      onMap: queued(() => !modal() && openMap()),
      onWhistle: guard(() => !modal() && whistle()),
      onRide: guard(() => !modal() && toggleRide()),
      onMenu: queued(() => !modal() && openMenu()),
      onClockHold: guard(() => !modal() && openFarm()),
      onHour: setHour,
      onQuality: setQuality,
    },
    opts.debug ?? false,
  )
  hud.setWhistle(whistleShown(!!zone.indoor))
  const minimap = createMinimap(hudRoot, queued(() => !modal() && openMap()))
  let mapKey = ''
  /** วาดใหม่เมื่อเปลี่ยนโซนหรือข้ามวัน (ฤดูเปลี่ยนสี) */
  const syncMinimap = () => {
    const fest = festivalNow(state.clock.dayIndex, state.clock.minute)
    const now = `${zone.id}:${state.clock.dayIndex}:${fest?.phase}`
    if (mapKey === now) return
    mapKey = now
    const s = zone.flat && !zone.indoor ? (sceneOf(zone.id) ?? null) : null
    const exits = zone.exits.map((e): MapExit => {
      const line = exitLine(zone, e), mid = (e.span[0] + e.span[1]) / 2
      return { edge: e.edge, at: e.edge === 'north' || e.edge === 'south' ? [mid, line] : [line, mid] }
    })
    minimap.setZone(s, exits, ['spring', 'summer', 'autumn', 'winter'].indexOf(dateOf(state.clock.dayIndex).season), zoneTitle())
    // วันงาน: ดาวทองที่จุดจัดงาน ถ้าอยู่โซนอื่นขึ้นที่ทางออกที่ต้องไป
    let goal: readonly [number, number] | null = null
    if (fest && fest.phase !== 'over') {
      const target = ZONES[fest.rule.zone].id
      if (target === zone.id) goal = FESTIVAL_SPOT[fest.rule.zone]
      else {
        const first = zone.indoor ? undefined : routeTo(zone.id, target, getZone)?.[0]
        const i = first ? zone.exits.findIndex((e) => e.to === first.to && e.edge === first.edge) : -1
        if (i >= 0) goal = exits[i].at
      }
    }
    minimap.setGoal(goal)
  }

  const actions = createActions(canvas, {
    use: guard(use),
    useEnd,
    tapScene: guard(tapScene),
    stow: guard(() => {
      if (modal()) cancel()
      else stow()
    }),
    run: (on) => (state.running = on),
    toolNext: guard(nextTool),
    toolSelect: guard((i: number) => TOOLS[i] && setTool(TOOLS[i].id)),
    itemNext: guard(nextItem),
    openBag: queued(() => (panel.isOpen() ? panel.close() : openBag())),
    openMap: queued(() => (panel.isOpen() ? panel.close() : openMap())),
    openMenu: queued(() => (modal() ? cancel() : openMenu())),
    orbit: (dx, dy) => {
      counts.orbit++
      follow.rotate(-dx * CONTROLS.orbitPerPx, dy * CONTROLS.orbitPerPx)
    },
    zoom: (f) => {
      counts.zoom++
      if (zone.flat) flat!.pinch(f)
      else follow.zoomBy(f)
    },
    zoomEnd: () => {
      const l = zone.flat ? flat!.pinchEnd() : null
      if (l !== null) setZoom(l)
    },
    wheel: (f) => {
      counts.zoom++
      if (!zone.flat) return follow.zoomBy(f)
      const d = wheelStep(Math.log(f), performance.now())
      if (d) setZoom(flat!.zoomLevel() - d)
    },
    cameraReset: () => follow.reset(),
    cameraBehind: () => {
      // ฉาก 2D ไม่มีมุมกล้อง: แตะสองครั้ง = กลับระยะปกติ
      if (zone.flat) return setZoom(0)
      if (follow.locked()) return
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
  applyNames()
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
      if (zone.mine && !modal() && !useAnim) {
        if (pendingCollapse) passOut() // ในเหมืองเวลาหยุด แต่หมดแรงแล้วล้มได้
        else if (descendTo) {
          const d = descendTo
          descendTo = null
          enterMine(d.mine, d.level)
        }
      }
      if (charge) {
        if (modal()) charge = null
        else {
          const top = levelOf(state.gather, charge.tool)
          const lv = Math.min(top, 1 + Math.floor((simTime - charge.start) / CHARGE_SECONDS))
          if (lv !== charge.level) {
            charge.level = lv
            sound.sfx('click')
            hud.toast(`ชาร์จ ${lv}/${top} · ${patternOf(charge.tool, lv).join('×')} ช่อง`)
          }
        }
      }
      if (!modal() && !zone.indoor && !seq.busy()) {
        const before = state.clock.minute
        const tick = advanceClock(state.clock, dt, opts.fast ? CALENDAR.fastMultiplier : 1)
        state.clock = tick.clock
        collectBox(before)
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
      soakTick(dt, Math.hypot(mx, my))
      const blocked = modal() || !!useAnim || !!charge || !!soaking || seq.busy()
      strength = blocked ? 0 : Math.min(1, Math.hypot(mx, my))
      let tx = 0
      let tz = 0
      const slow = farming()
      if (strength >= CONTROLS.walkFrom) {
        auto = null
        const fx = -Math.sin(follow.yaw)
        const fz = -Math.cos(follow.yaw)
        const wish = speedForStrength(state.running ? 1 : strength)
        const top = slow ? fieldPace(fieldWalk, wish, FARM_AIM) : wish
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
          const pace = slow ? fieldPace(fieldWalk, PLAYER.walkSpeed, FARM_AIM) : PLAYER.walkSpeed
          tx = (dx / dist) * pace
          tz = (dz / dist) * pace
        }
      }
      if (walkDir) {
        tx = walkDir[0] * PLAYER.walkSpeed
        tz = walkDir[1] * PLAYER.walkSpeed
      }
      if (!slow && !zone.indoor && (zone.flat ? onFlatPath(zone, curr.x, curr.z) : view.onPath(curr.x, curr.z))) {
        tx *= PLAYER.pathBoost
        tz *= PLAYER.pathBoost
      }
      const ride = rideSpeed(riding)
      tx *= ride
      tz *= ride
      const time = slow && !tx && !tz ? FARM_AIM.stopTime : PLAYER.accelTime
      vel.set(approach(vel.x, tx, dt, time), approach(vel.y, tz, dt, time))
      if (vel.lengthSq() < 1e-5) vel.set(0, 0)
      const locked = useAnim && aim && press.target(() => null)
      // เฉพาะแถวที่ยืนอยู่หรือเหลื่อมไม่ถึงช่อง (แตะช่องไกล ๆ จากจอไม่ลากตัวไป)
      if (locked && cellOf(locked.id) && Math.abs(aim!.dir % 2 ? locked.z - curr.z : locked.x - curr.x) < 1) vel.set(...centerPull(aim!.dir, locked, curr.x, curr.z, dt))
      prev.copy(curr)
      const p = physics.movePlayer(vel.x, vel.y)
      curr.set(p.x, p.y, p.z)
      if (!zone.indoor && zone.exits.length && !seq.busy()) {
        const exit = exitAt(zone, curr.x, curr.z, vel.x, vel.y)
        if (exit) travel(exit)
      }
      speed = prev.distanceTo(curr) / dt
      // หยุด ใช้เครื่องมือ หรือออกจากไร่ = นับช่องใหม่
      fieldWalk = slow && !useAnim && !charge && (tx || tz) ? fieldWalk + speed * dt : 0
      bumpDoor(dt, tx, tz)
      walked += speed * dt
      if (walked > SOUND.stride) {
        walked = 0
        sound.sfx('step', SOUND.stepVolume)
      }
      // ฉาก 2D หันตามทิศที่โยกทันที แม้กำลังไถลไปตามรั้วหรือชนของอยู่
      const steer = zone.flat && Math.hypot(tx, tz) > 0.05
      if (steer || (speed > 0.25 && !useAnim)) {
        const want = steer ? Math.atan2(tx, tz) : Math.atan2(curr.x - prev.x, curr.z - prev.z)
        let diff = want - heading
        diff = Math.atan2(Math.sin(diff), Math.cos(diff))
        heading += diff * (steer ? 1 : 1 - Math.exp(-dt / PLAYER.turnTime))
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
          press.release()
        }
      }
      flushUse()
      stepCalled(dt)
      simTime += dt
    },
    frame(alpha, dt, time) {
      actions.update(dt)
      dialogue.update(dt)
      drawn.lerpVectors(prev, curr, alpha)
      player.position.copy(drawn)
      player.rotation.y = heading
      if (useAnim && show) endShow() // ลงมือแล้ว: เลิกชูโชว์ เครื่องมืออยู่ในมือที่เดียว
      const running = speed > (PLAYER.walkSpeed + PLAYER.runSpeed) / 2
      const clip = useAnim
        ? clipOf(useAnim.clip, TOOL_CLIP[useAnim.tool])
        : lifted
          ? 'hold'
          : walkDir
            ? 'walk'
          : running
            ? 'run'
            : speed > 0.25
              ? 'walk'
              : 'idle'
      animate(player, clip, useAnim ? simTime - useAnim.start : time)

      // เครื่องมือในมือ: ขยายเข้าตอนใช้ ค้างไว้ถ้าใช้ต่อเนื่อง หดออกเมื่อหยุดใช้เกิน linger หรือเริ่มวิ่ง
      const toolId = inv().handTool
      const usingTool = !!useAnim && useAnim.tool !== 'sow'
      const wantTool = !!toolId && (usingTool || (simTime - hand.lastUse < TOOL_USE.linger && !running && !lifted && !useAnim))
      hand.scale = Math.min(1, Math.max(0, hand.scale + (wantTool ? dt / TOOL_USE.showTime : -dt / TOOL_USE.hideTime)))
      if (toolId && (hand.scale > 0 || toolObjs.has(toolId))) {
        const obj = hand.scale > 0 ? toolInHand() : toolObjs.get(toolId)!
        obj.visible = hand.scale > 0 && !isSprite(player) // แผ่นภาพวาดเครื่องมือมาในท่าแล้ว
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
        animate(a, 'idle', time + i * 1.3)
      }
      syncFair()
      syncCellar()
      if (crowdStamp !== crowdKey()) syncCrowd() // ชาวบ้านมา/ไปตามตารางเวลา
      crowd.update(time, drawn.x, drawn.z)
      if (homeward) walkHome(dt, time)
      if (simTime - lookedAt > 0.4) {
        lookedAt = simTime
        lookAround()
      }
      herd.update(time, drawn.x, drawn.z)
      view.gates.update(dt, drawn.x, drawn.z)
      for (const pv of plotViews.values()) pv.sway(time)
      field?.update(drawn.x, drawn.z)
      for (const g of state.ground) g.obj.rotation.y = time * 0.8
      if (speed > 0.05 || (frames & 7) === 0) refreshTarget()
      arrow.position.y += Math.sin(time * 5) * 0.004
      arrow.rotation.y = time * 2

      syncMinimap()
      minimap.update(drawn.x, drawn.z, player.rotation.y, npcs.map((n) => n.obj.position))
      follow.talking = dialogue.isOpen()
      if (zone.flat) flatFrame(dt, time)
      else follow.update(dt, drawn, physics)
      // แสงรวมของแผ่นภาพ: เที่ยงวัน = ขาว กลางคืนหม่นและอมสีฟ้าตามแดดกับฟ้าของฉาก
      actorTint.copy(sky.sun.color).multiplyScalar(sky.sun.intensity / LIGHT.sunMax).lerp(WHITE, 0.45).multiplyScalar(0.35 + 0.65 * Math.min(1, sky.hemi.intensity / (LIGHT.hemiBase + LIGHT.hemiRange)))
      updateActors(!!zone.look, follow.yaw, actorTint)
      seq.update(dt)
      taps.flush()
      refreshStatus()
      sky.update(hour(), camera.position)
      sky.sun.target.position.copy(drawn)
      sky.sun.position.add(drawn)
      const now = { hour: hour(), season: dateOf(state.clock.dayIndex).season, weather: weatherToday(), indoor: !!zone.indoor }
      air.update(now, time, camera.position, drawn)
      if (follow.locked()) {
        // ภาพ 2D ไม่มีหมอกตามระยะ
        const fog = scene.fog as THREE.Fog
        fog.near = 900
        fog.far = 1000
        if (zone.indoor) (scene.background as THREE.Color).setHex(LOOK_V3.camera.outside)
      }
      const fall = zone.markers?.find((m) => m.key === 'waterfall')
      sound.waterfall(fall ? waterfallVolume(Math.hypot(drawn.x - fall.at[0], drawn.z - fall.at[1])) : 0)
      sound.update({ ...now, shop: !!zone.building && !!SHOP_STOCK[zone.building], festival: !!festivalToday() })
      view.scenery.update(time, tide(hour()))
      if (!zone.flat) engine.render()
      labels.update(camera, engine.width, engine.height, drawn)
      frames++
      if (opts.debug && time - statsAt > 0.5) {
        statsAt = time
        hud.setStats(
          `${Math.round(loop.fps())} fps · ${renderer.info.render.calls} draw · ${renderer.info.render.triangles} tri · ${engine.grid.w}×${engine.grid.h}`,
        )
      }
    },
  })
  engine.onResize(() => {
    flat?.resize(engine.width, engine.height)
    labels.update(camera, engine.width, engine.height, drawn)
  })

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
        riding,
        whistle: { shown: whistleShown(!!zone.indoor), called: Object.fromEntries(Object.entries(called).map(([k, f]) => [k, { x: f.x, z: f.z, moving: f.moving }])) },
        hour: hour(),
        clock: { ...state.clock, time: formatTime(state.clock.minute), ...dateOf(state.clock.dayIndex) },
        weather: weatherToday(),
        wetWeather: isWet(weatherToday()),
        vitals: { ...state.vitals, condition: condition(state.vitals) },
        money: state.money,
        gate: { ...state.gate },
        chest: [...state.chest],
        hay: state.hay,
        ranch: structuredClone(state.ranch),
        home: structuredClone(state.home),
        gather: structuredClone(state.gather),
        mine: zone.mine && mineRun ? { ...zone.mine, rocks: mineRun.rocks, digs: mineRun.digs } : null,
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
        soaking: !!soaking,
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
    /** ตัววาด 2D (ตรวจภาพ/วัดความเร็ว) */
    flat: () => (zone.flat ? flat : null),
    /** ---- ดีบัก/เทสต์เฟส 5 ---- */
    gotoZone(id: string, x?: number, z?: number) {
      state.returnTo = null
      loadZone(id, x !== undefined && z !== undefined ? { x, z } : undefined)
    },
    enterBuilding: (id: string, force = true) => enterBuilding(id, force),
    leaveBuilding: () => leaveNow(),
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
    /** ดีบัก/เทสต์: แก้สถานะเกมบางส่วนแล้วโหลดกลับ และเปิดหน้าจอเนื้อเรื่อง */
    patchState(patch: Partial<GameState>) {
      applyGameState({ ...toGameState(), ...structuredClone(patch) }, false)
      refreshStatus()
    },
    story: { begin: () => startOpening(), gate: () => openGate(), verdict: openVerdict, epilogue: openEpilogue, propose: (id: string) => askPropose(VILLAGER[id], npcs.find((n) => n.id === id)?.obj ?? player) },
    setDay(dayIndex: number) {
      state.clock = { ...state.clock, dayIndex }
      refreshStatus()
    },
    setHour,
    setQuality,
    setTool,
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
    enterHome: (room: 'home' | 'greenhouse') => enterHomeNow(room),
    inTransition: () => seq.busy(),
    useSpot: (key: string) => useSpot(key),
    setProfile: (p: Profile | null) => {
      state.profile = p && { ...p, player: cleanName(p.player) }
      applyNames()
    },
    openFarm: (page?: number) => openFarm(page),
    showTitle: () => showTitle(),
    setCan: (water: number) => {
      state.gather = { ...state.gather, water }
      refreshToolbar()
    },
    /** ตั้งเครื่องมือ/เหมือง/สมุดปลา (เฉพาะเทสต์/ดีบัก) */
    setGather(patch: Partial<GameState['gather']>) {
      state.gather = { ...state.gather, ...structuredClone(patch) }
      syncForage()
      refreshToolbar()
    },
    enterMine,
    digSpots: () => (zone.mine ? digSpots(zone.mine) : []),
    openSmith: () => openSmith(),
    give: (id: string, count = 1) => setInventory(pickUp(inv(), id, count).inv),
    useStart: () => use(),
    useEnd: () => useEnd(),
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
    /** facing: 0 = +Z (ลงล่างจอ), 1 = +X, 2 = −Z, 3 = −X — เทสต์ใช้เล็งช่องไร่ให้แน่นอน */
    teleport(x: number, z: number, facing?: number) {
      teleport(x, z)
      if (facing !== undefined) {
        heading = dirHeading(facing)
        aim = null
      }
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
