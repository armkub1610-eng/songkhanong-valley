// จำลองผู้เล่น 3 แบบ เล่น 3 ปีด้วยกติกาจริงของเกม (HARVEST_PLAN 13.6)
// ใช้ฟังก์ชันใน src/sim ตรง ๆ; ส่วนที่เป็นสมมติฐานของผู้เล่น (เวลา ความขยัน ลำดับซื้อของ) อยู่ใน PLAYERS
import { RANCH_GEAR, RANCH_PRICE, SPECIES, type AnimalKind } from '../../src/data/animals'
import { CALENDAR, SEASONS } from '../../src/data/calendar'
import { CROP, type CropDef } from '../../src/data/crops'
import { MINE, SOAK } from '../../src/data/gather'
import { BUILDS, GREENHOUSE_PLOTS, WOOD, type BuildId } from '../../src/data/home'
import { BAG_SIZES, ITEMS, SEEDS_PER_POUCH } from '../../src/data/items'
import { SHOPS, SHOP_STOCK } from '../../src/data/shops'
import type { ToolId } from '../../src/data/hud'
import { buyAnimal, collect, feedHouse, petAnimal, setOutside } from '../../src/sim/animals'
import { dateOf, isFestival } from '../../src/sim/clock'
import { isRipe } from '../../src/sim/crops'
import { eat, isOpen, shopOffers } from '../../src/sim/shop'
import { plotNeed, sowPlot, useToolOnPlot } from '../../src/sim/farm'
import { cellIndex, cellOf, createField } from '../../src/sim/field'
import { rollCatch, fishItem } from '../../src/sim/fishing'
import { forageOn } from '../../src/sim/forage'
import { nextBuild, startBuild } from '../../src/sim/home'
import { upgradeBag } from '../../src/sim/inventory'
import { descend, mineLayout, mineSeed, rockDrop, rockHits } from '../../src/sim/mine'
import { nextMorning } from '../../src/sim/overnight'
import { createPlot, type PlotState } from '../../src/sim/plot'
import { createRng, hashSeed } from '../../src/sim/rng'
import { putInBox } from '../../src/sim/shipping'
import { spendForTool, addEffort, sleep } from '../../src/sim/energy'
import { createNewGame, type GameState } from '../../src/sim/state'
import { levelOf, patternOf, practice, startUpgrade, upgradeCost, canCapacity } from '../../src/sim/tools'
import { isStormy, isWet, toolCostMultiplier, weatherOn } from '../../src/sim/weather'

export interface Player {
  id: 'chill' | 'normal' | 'diligent'
  name: string
  /** นาทีในเกมที่ลงมือทำงานต่อวัน และนาทีต่อการทำ 1 อย่าง (รวมเดิน) */
  work: number
  perAction: number
  /** จำนวนช่องที่อยากปลูก ต่อปี */
  cells: [number, number, number]
  /** โอกาสที่วันนั้นไม่ทำงานเลย */
  idle: number
  /** นาทีตกปลาต่อวัน / ชั้นเหมืองต่อวันเมื่อไม่ต้องรดน้ำ */
  fishing: number
  mining: number
  forage: boolean
  /** กินข้าวร้านเติมพลังได้กี่จานต่อวัน และใช้บ่อน้ำอุ่นไหม */
  meals: number
  soaks: number
  herd: Partial<Record<AnimalKind, number>>
  /** เลือกพืชที่คุ้มที่สุด (ไม่งั้นสุ่มจากที่ได้กำไร) */
  picksBest: boolean
}
export const PLAYERS: Player[] = [
  { id: 'chill', name: 'ชิล', work: 260, perAction: 2.6, cells: [18, 24, 30], idle: 0.08, fishing: 45, mining: 0, forage: true, meals: 0, soaks: 0, herd: { hen: 2, cow: 1 }, picksBest: false },
  { id: 'normal', name: 'ปกติ', work: 480, perAction: 2, cells: [30, 42, 54], idle: 0.02, fishing: 60, mining: 2, forage: true, meals: 1, soaks: 0, herd: { hen: 4, cow: 2 }, picksBest: true },
  { id: 'diligent', name: 'ขยัน', work: 800, perAction: 1.7, cells: [54, 90, 120], idle: 0, fishing: 90, mining: 5, forage: true, meals: 2, soaks: 2, herd: { hen: 8, cow: 5, sheep: 3 }, picksBest: true },
]

export interface Result {
  player: Player
  seed: number
  /** รายได้จากกล่องส่งของ 12 ฤดู */
  income: number[]
  /** เงินคงเหลือสิ้นฤดู */
  cash: number[]
  /** วันที่ (นับจาก 1) ของแต่ละเป้าหมาย */
  day: Partial<Record<'bag' | BuildId, number>>
  /** รายได้ตามแหล่ง */
  by: Record<'crop' | 'animal' | 'fish' | 'forage' | 'ore', number>
  end: GameState
  /** รายวัน (วัดอย่างเดียว): เงินก่อนนอน พลังที่เหลือ/เต็ม ความล้า เวลาที่เหลือ รายได้ที่ลงกล่อง ช่องที่ปลูก */
  daily: { money: number; energy: number; max: number; fatigue: number; time: number; earned: number; planted: number; worked: boolean; meals: number }[]
}

const SEED_SHOPS = Object.keys(SHOP_STOCK).filter((id) => SHOP_STOCK[id].some((s) => s.kind === 'seeds') && id !== 'florist')
const openToday = (shop: string, day: number): boolean => {
  for (let m = SHOPS[shop].open * 60; m < SHOPS[shop].close * 60; m += 60) if (isOpen(SHOPS[shop], day, m)) return true
  return false
}
/** จำนวนครั้งที่เก็บได้ก่อนหมดฤดู */
const crops = (c: CropDef, nights: number): number => (nights < c.growDays ? 0 : c.regrowDays ? 1 + Math.floor((nights - c.growDays) / c.regrowDays) : 1)

export function simulate(player: Player, seed: number, years = 3): Result {
  const rng = createRng(hashSeed('balance', player.id, seed))
  const field = createField(seed)
  const g0 = createNewGame([], 'z01-farm', 0, 6, seed)
  let g: GameState = { ...g0, plots: [...field, ...GREENHOUSE_PLOTS.map((p) => createPlot(p.id))] }
  const at = new Map(g.plots.map((p, i) => [p.id, i]))
  /** ช่องที่ใช้ปลูก: ผืนที่ถางแล้วก่อน แล้วขยายไปช่องใกล้ ๆ ที่ไม่ใช่ตอไม้หรือหินใหญ่ */
  const beds = field
    .filter((p) => p.debris !== 'stump' && p.debris !== 'boulder')
    .map((p) => ({ id: p.id, c: cellOf(p.id)! }))
    .sort((a, b) => Math.max(35 - a.c.col, a.c.row) - Math.max(35 - b.c.col, b.c.row) || cellIndex(a.c.col, a.c.row) - cellIndex(b.c.col, b.c.row))
    .map((x) => x.id)
  const seeds: Record<string, number> = { radish: SEEDS_PER_POUCH }
  const ore: Record<string, number> = {}
  const out: Result = { player, seed, income: [], cash: [], day: {}, by: { crop: 0, animal: 0, fish: 0, forage: 0, ore: 0 }, end: g, daily: [] }
  let season = 0
  let deepest = 1
  const total = years * CALENDAR.daysPerSeason * CALENDAR.seasonsPerYear

  for (let day = 0; day < total; day++) {
    const date = dateOf(day)
    const weather = weatherOn(seed, day)
    const mult = toolCostMultiplier(weather)
    const wet = isWet(weather)
    let time = player.work
    let meals = isFestival(day) ? 0 : player.meals
    let soaks = player.soaks
    const box: Record<string, number> = {}
    const ship = (id: string, n: number, by: keyof Result['by']) => {
      const sell = ITEMS[id]?.sell
      if (!sell || n <= 0) return
      box[id] = (box[id] ?? 0) + n
      out.by[by] += sell * n
    }
    /** ลงแรงหนึ่งครั้ง: false = หมดเวลาหรือหมดแรง */
    const act = (tool: ToolId | 'sow', charge = 1, m = mult): boolean => {
      if (time < player.perAction) return false
      const cost = (tool === 'sow' ? 1 : tool === 'axe' || tool === 'hammer' ? 3 : 2) * m * charge
      if (g.vitals.energy < cost) {
        if (meals > 0 && g.money >= 80) {
          meals--
          time -= 25
          g = { ...g, money: g.money - 80, vitals: eat(g.vitals, 40, 10) }
        } else if (soaks > 0) {
          soaks--
          time -= SOAK.minutes + 20
          g = { ...g, vitals: eat(g.vitals, SOAK.energy, SOAK.fatigue) }
        }
        if (g.vitals.energy < cost) return false
      }
      time -= player.perAction
      g = { ...g, vitals: addEffort(spendForTool(g.vitals, tool, m).vitals, cost - cost / charge).vitals }
      if (tool !== 'sow') g = { ...g, gather: practice(g.gather, tool) }
      return true
    }
    const plots = [...g.plots]
    const put = (p: PlotState) => (plots[at.get(p.id)!] = p)
    /** ใช้เครื่องมือกับหลายช่อง ชาร์จเท่าที่ระดับถึงและคุ้มกับช่องที่เหลือ */
    const sweep = (tool: 'hoe' | 'can' | 'sickle', ids: string[], done: (p: PlotState) => void) => {
      const queue = [...ids]
      let water = canCapacity(g.gather)
      while (queue.length) {
        let charge = 1
        for (let c = levelOf(g.gather, tool); c > 1; c--) {
          const [w, d] = patternOf(tool, c)
          if (w * d <= queue.length) {
            charge = c
            break
          }
        }
        const [w, d] = patternOf(tool, charge)
        if (tool === 'can' && water <= 0) {
          time -= player.perAction * 2
          water = canCapacity(g.gather)
        }
        if (!act(tool, charge)) return
        for (const id of queue.splice(0, tool === 'can' ? Math.min(w * d, water) : w * d)) {
          if (tool === 'can') water--
          done(plots[at.get(id)!])
        }
      }
    }

    if (!isStormy(weather) && rng.next() >= player.idle) {
      const active = plots.filter((p) => p.crop)
      // 1) เก็บผลและตัดต้นเหี่ยว
      sweep('sickle', active.filter((p) => isRipe(p) || p.withered).map((p) => p.id), (p) => {
        const r = useToolOnPlot(p, 'sickle')
        put(r.plot)
        if (r.item) ship(r.item, r.itemCount ?? 1, 'crop')
        if (r.hay) g = { ...g, hay: g.hay + r.hay }
      })
      // 2) สัตว์: ให้อาหาร ลูบ เก็บผลผลิต
      if (g.ranch.animals.length) {
        let ranch = setOutside(setOutside(g.ranch, 'barn', !wet), 'coop', false)
        const coop = feedHouse(ranch, 'coop', ranch.supplies.chickenfeed)
        ranch = { ...coop.ranch, supplies: { ...coop.ranch.supplies, chickenfeed: coop.ranch.supplies.chickenfeed - coop.used } }
        if (wet) {
          const barn = feedHouse(ranch, 'barn', g.hay)
          ranch = barn.ranch
          g = { ...g, hay: g.hay - barn.used }
        }
        for (const a of ranch.animals) {
          if (time < player.perAction) break
          time -= player.perAction * (a.ready ? 2 : 1)
          ranch = petAnimal(ranch, a.id)
          if (SPECIES[a.kind].product === 'milk' && !ranch.gear.pail) continue
          if (SPECIES[a.kind].product === 'wool' && !ranch.gear.shears) continue
          const got = collect(ranch, a.id)
          if (!got) continue
          ranch = got.ranch
          ship(got.item, 1, 'animal')
        }
        g = { ...g, ranch }
      }
      // 3) รดน้ำต้นที่กำลังโต (ในเรือนกระจกต้องรดแม้ฝนตก)
      const waterAll = () => sweep('can', plots.filter((p) => p.crop && plotNeed(p) === 'can').map((p) => p.id), (p) => put(useToolOnPlot(p, 'can').plot))
      waterAll()

      // 4) ซื้อของ
      const nights = CALENDAR.daysPerSeason - date.day
      const greenhouse = g.home.built.includes('greenhouse')
      const want = date.season === 'winter' ? 0 : player.cells[Math.min(2, date.year - 1)]
      const outdoor = beds.slice(0, want)
      const free = [...outdoor.filter((id) => !plots[at.get(id)!].crop), ...(greenhouse ? GREENHOUSE_PLOTS.map((p) => p.id).filter((id) => !plots[at.get(id)!].crop) : [])]
      let have = Object.entries(seeds).reduce((n, [id, k]) => n + (CROP[id].seasons.includes(date.season) ? k : 0), 0)
      if (!isFestival(day) && free.length > have) {
        const offers = SEED_SHOPS.filter((s) => openToday(s, day)).flatMap((s) => shopOffers(s, date.season, g.inventory, g.shipping.shipped))
        const choices = offers
          .flatMap((o) => {
            const c = 'item' in o.give && ITEMS[o.give.item]?.kind === 'seed' ? CROP[ITEMS[o.give.item].crop!] : null
            if (!c?.sell) return []
            const n = crops(c, nights)
            const profit = n * c.sell - o.price / SEEDS_PER_POUCH
            return profit > 0 ? [{ c, price: o.price, score: profit / (c.regrowDays ? nights : c.growDays) }] : []
          })
          .sort((a, b) => b.score - a.score)
        const keep = g.ranch.animals.length * 40
        while (free.length > have) {
          const ok = choices.filter((x) => x.price <= g.money - keep)
          if (!ok.length) break
          const x = player.picksBest ? ok[0] : ok[rng.int(ok.length)]
          g = { ...g, money: g.money - x.price }
          seeds[x.c.id] = (seeds[x.c.id] ?? 0) + SEEDS_PER_POUCH
          have += SEEDS_PER_POUCH
        }
      }
      // 5) ถาง ไถ หว่าน รดน้ำแปลงใหม่
      const jobs = free.slice(0, have)
      for (const id of jobs) {
        const p = plots[at.get(id)!]
        const need = plotNeed(p)
        if (!p.debris || !need || need === 'sow') continue
        if (!act(need)) break
        const r = useToolOnPlot(p, need, levelOf(g.gather, need))
        put(r.plot)
        if (r.item === 'wood') g = { ...g, home: { ...g.home, wood: g.home.wood + (r.itemCount ?? 1) } }
      }
      sweep('hoe', jobs.filter((id) => plotNeed(plots[at.get(id)!]) === 'hoe'), (p) => put(useToolOnPlot(p, 'hoe').plot))
      for (const id of jobs) {
        const p = plots[at.get(id)!]
        const s = Object.keys(seeds).find((k) => seeds[k] > 0 && sowPlot(p, k, date.season).ok)
        if (!s) continue
        if (!act('sow')) break
        put(sowPlot(p, s, date.season).plot)
        seeds[s]--
      }
      waterAll()

      // 6) เหมือง (วันฝนหรือฤดูหนาว): ลงทีละชั้น ทุบหินเท่าที่แรงเหลือ
      if (player.mining && (wet || date.season === 'winter')) {
        let level = Math.max(1, Math.min(25, Math.floor(deepest / MINE.shortcut) * MINE.shortcut))
        dig: for (let i = 0; i < player.mining; i++) {
          const s = mineSeed(seed, day, 0, 'yard', level)
          for (const rock of mineLayout(level, s).rocks) {
            for (let h = 0; h < rockHits(levelOf(g.gather, 'hammer')); h++) if (!act('hammer', 1, 1)) break dig
            const got = rockDrop('yard', rock, s)
            if (!got) continue
            if ((ore[got] ?? 0) < 3) ore[got] = (ore[got] ?? 0) + 1
            else ship(got, 1, 'ore')
          }
          level = descend(level, s)
          deepest = Math.max(deepest, level)
        }
      }
      // 7) ของป่า ตกปลา ด้วยเวลาที่เหลือ
      if (player.forage && time > 60 && day % 2 === 0) {
        time -= 45
        // ของป่ากระจายอยู่ 3 โซนที่เดินต่อกัน: น้ำพุร้อน ป่าเมเปิล ยอดเนิน
        for (const f of ['z05-nipa-forest', 'z04-forest', 'z06-mountain'].flatMap((z) => forageOn(z, day, seed, weather))) if (time > 0) ship(f.item, 1, 'forage'), (time -= player.perAction)
      }
      for (let m = Math.min(time, player.fishing); m >= 14; m -= 14) {
        if (!act('rod')) break
        const got = rollCatch({ water: 'canal', season: date.season, minute: 15 * 60, weather }, rng)
        if (got.kind === 'fish') ship(fishItem(got.id, got.size), 1, 'fish')
      }
      g = { ...g, plots }

      // 8) เป้าหมายใหญ่ ตามลำดับ: กระเป๋า → สัตว์ชุดแรก → ต่อเติม → สัตว์เพิ่ม
      if (!isFestival(day)) {
        const reserve = g.ranch.animals.length * 40 + (date.season === 'winter' ? 0 : 300)
        const spare = () => g.money - reserve
        const count = (k: AnimalKind) => g.ranch.animals.filter((a) => a.kind === k).length
        if (g.inventory.size === 'small') {
          if (spare() >= BAG_SIZES.medium.price && openToday('grocery', day)) {
            g = { ...g, money: g.money - BAG_SIZES.medium.price, inventory: upgradeBag(g.inventory, 'medium') }
            out.day.bag = day + 1
          }
        } else {
          const b = nextBuild(g.home)
          // ปีแรกเลี้ยงครึ่งเดียวก่อน ที่เหลือหลังได้บ้าน 2
          const share = g.home.built.includes('house2') ? 1 : 0.5
          const need = (Object.keys(player.herd) as AnimalKind[]).find((k) => count(k) < Math.ceil(player.herd[k]! * share))
          if (need) {
            const gear = need === 'cow' ? 'pail' : need === 'sheep' ? 'shears' : null
            const extra = gear && !g.ranch.gear[gear] ? RANCH_GEAR[gear].price : 0
            const r = spare() - extra >= SPECIES[need].price! && openToday(need === 'hen' ? 'coop' : 'ranch', day) ? buyAnimal(g.ranch, need, g.money - extra) : null
            if (r?.ok) g = { ...g, money: r.money, ranch: gear ? { ...r.ranch, gear: { ...r.ranch.gear, [gear]: true } } : r.ranch }
          }
          // เครื่องมือ: บัวกับจอบก่อน เมื่อมีแร่และชำนาญพอ
          if (player.mining && openToday('smith', day))
            for (const t of ['can', 'hoe', 'sickle', 'hammer'] as const) {
              const cost = upgradeCost(g.gather, t)
              if (!cost || !ore[cost.ore] || g.gather.job || spare() < cost.fee * 2) continue
              const inv = { ...g.inventory, handTool: t, tools: g.inventory.tools.map((x) => (x === t ? null : x)), handItem: { id: cost.ore, count: 1 } }
              const r = startUpgrade(g.gather, inv, g.money, t, day)
              if (!r.ok) continue
              ore[cost.ore]--
              g = { ...g, gather: r.gather, inventory: { ...r.inv, handItem: null }, money: r.money }
            }
          if (b && !g.home.job && !need && openToday('carpenter', day)) {
            const packs = Math.ceil(Math.max(0, b.wood - g.home.wood) / WOOD.pack)
            const wood = packs * WOOD.pack * WOOD.price
            if (spare() >= b.money + wood) {
              const r = startBuild({ ...g.home, wood: g.home.wood + packs * WOOD.pack }, g.money - wood, day)
              if (r.ok) g = { ...g, money: r.money, home: r.home }
            }
          }
        }
        // อาหารสัตว์ให้พอ 3 วัน
        const hens = count('hen')
        const lack = hens * 3 - g.ranch.supplies.chickenfeed
        if (lack > 0 && g.money >= lack * RANCH_PRICE.chickenfeed)
          g = { ...g, money: g.money - lack * RANCH_PRICE.chickenfeed, ranch: { ...g.ranch, supplies: { ...g.ranch.supplies, chickenfeed: hens * 3 } } }
        const hay = (g.ranch.animals.length - hens) * 3 - g.hay
        if (hay > 0 && g.money >= hay * RANCH_PRICE.hay) g = { ...g, money: g.money - hay * RANCH_PRICE.hay, hay: g.hay + hay }
      }
    }

    out.daily.push({
      money: g.money, energy: g.vitals.energy, max: g.vitals.energyMax, fatigue: g.vitals.fatigue, time, planted: g.plots.filter((p) => p.crop).length, worked: time < player.work, meals: (isFestival(day) ? 0 : player.meals) - meals,
      earned: Object.entries(box).reduce((n, [id, k]) => n + k * (ITEMS[id].sell ?? 0), 0),
    })
    g = { ...g, shipping: putInBox(g.shipping, Object.entries(box).map(([id, count]) => ({ id, count }))), clock: { dayIndex: day, minute: 16 * 60 } }
    const m = nextMorning(g, sleep(g.vitals, 22 * 60, CALENDAR.wakeMinute))
    season += m.report.shipped
    if (m.report.home.finished) out.day[m.report.home.finished] = day + 2
    g = m.state
    if (g.money < 0) throw new Error(`เงินติดลบวันที่ ${day + 1}`)
    if (date.day === CALENDAR.daysPerSeason) {
      out.income.push(Math.round(season))
      out.cash.push(Math.round(g.money))
      season = 0
    }
  }
  out.end = g
  return out
}

export const GOALS: { id: 'bag' | BuildId; name: string; from: number; to: number }[] = [
  { id: 'bag', name: 'กระเป๋ากลาง', from: 8, to: 21 },
  { id: 'house2', name: 'ต่อเติมบ้าน 2', from: 91, to: 180 },
  { id: 'greenhouse', name: 'เรือนกระจก', from: 121, to: 360 },
]
/** ค่ากลางของหลาย seed */
export const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]
export const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9]
export interface Summary {
  player: Player
  income: number[]
  cash: number[]
  day: Record<string, number>
  by: Record<string, number>
}
export function summarize(player: Player, seeds = SEEDS): Summary {
  const runs = seeds.map((s) => simulate(player, s))
  const ids = ['bag', ...BUILDS.map((b) => b.id)] as ('bag' | BuildId)[]
  return {
    player,
    income: runs[0].income.map((_, i) => median(runs.map((r) => r.income[i]))),
    cash: runs[0].cash.map((_, i) => median(runs.map((r) => r.cash[i]))),
    day: Object.fromEntries(ids.map((id) => [id, median(runs.map((r) => r.day[id] ?? 999))])),
    by: Object.fromEntries((Object.keys(runs[0].by) as (keyof Result['by'])[]).map((k) => [k, median(runs.map((r) => r.by[k]))])),
  }
}
const when = (d: number) => (d >= 999 ? 'ไม่ทัน 3 ปี' : `วันที่ ${d} (ปี ${dateOf(d - 1).year} ${['ใบไม้ผลิ', 'ร้อน', 'ใบไม้ร่วง', 'หนาว'][SEASONS.indexOf(dateOf(d - 1).season)]} ${dateOf(d - 1).day})`)
/** ตาราง markdown */
export function report(all: Summary[]): string {
  const n = (x: number) => x.toLocaleString('en-US')
  const head = `| | ${all.map((s) => s.player.name).join(' | ')} |\n|---|${all.map(() => '---|').join('')}`
  const names = Array.from({ length: 12 }, (_, i) => `ปี ${Math.floor(i / 4) + 1} ${['ใบไม้ผลิ', 'ร้อน', 'ใบไม้ร่วง', 'หนาว'][i % 4]}`)
  return [
    '### รายได้ต่อฤดู (บาท)', '', head,
    ...names.map((name, i) => `| ${name} | ${all.map((s) => n(s.income[i])).join(' | ')} |`),
    `| **รวม 3 ปี** | ${all.map((s) => `**${n(s.income.reduce((a, b) => a + b, 0))}**`).join(' | ')} |`,
    '', '### วันที่ได้ของแต่ละอย่าง', '', head,
    ...['bag', ...BUILDS.map((b) => b.id)].map((id) => `| ${id === 'bag' ? 'กระเป๋ากลาง' : BUILDS.find((b) => b.id === id)!.name} | ${all.map((s) => when(s.day[id])).join(' | ')} |`),
    '', '### รายได้ตามแหล่ง 3 ปี (บาท)', '', head,
    ...Object.entries({ crop: 'พืช', animal: 'สัตว์', fish: 'ปลา', forage: 'ของป่า', ore: 'แร่' }).map(([k, name]) => `| ${name} | ${all.map((s) => n(s.by[k])).join(' | ')} |`),
  ].join('\n')
}
