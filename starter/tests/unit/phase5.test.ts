import { describe, expect, it } from 'vitest'
import { EXTRA_LINES } from '../../src/data/dialogue/lines'
import { ARCHIVED_NAMES, BUILDING, BUILDINGS, VILLAGER, VILLAGERS, ZONES } from '../../src/data/town'
import { ARCHIVED_VILLAGERS } from '../../src/data/villagers-archive'
import { VILLAGERS as ORIGINAL } from '../../src/data/villagers'
import { dayIndexOf } from '../../src/sim/clock'
import { firstLine, pickLine } from '../../src/sim/dialogue'
import { buildingOpen, buildingSign, canEnter, villagersInside, villagersOutside, whereIs } from '../../src/sim/schedule'

const MON = dayIndexOf(1, 0, 8) // จันทร์ ใบไม้ผลิ 8 (ไม่ใช่เทศกาล)

describe('เมืองทรงคนอง (CAST_AND_TOWN 2–3)', () => {
  it('8 โซน อาคาร 22 แห่ง ชาวบ้าน 35 คน + คลัง 17 คน ไม่มีใครหาย', () => {
    expect(Object.keys(ZONES)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'])
    expect(BUILDINGS).toHaveLength(22)
    expect(BUILDINGS.filter((b) => b.zone === 'D')).toHaveLength(11)
    expect(VILLAGERS).toHaveLength(35)
    expect(new Set(VILLAGERS.map((v) => v.id)).size).toBe(35)
    expect(ARCHIVED_VILLAGERS).toHaveLength(17)
    // ชาวบ้านเดิม 48 คน = อยู่ในเมือง 31 + คลัง 17
    const kept = VILLAGERS.filter((v) => v.legacyName).map((v) => v.legacyName!)
    expect(kept).toHaveLength(31)
    expect([...kept, ...ARCHIVED_NAMES].sort()).toEqual(ORIGINAL.map((v) => v.legacyName).sort())
    expect(VILLAGERS.filter((v) => v.candidate).map((v) => v.name).sort()).toEqual(['โรซี่', 'เดซี่', 'เอมมี่', 'โคลอี้', 'หมอแคลร์', 'ลิลี่'].sort())
  })
  it('ทุกคนมีบ้าน/ที่ทำงานในตารางอาคาร และทุกอาคารมีผู้อยู่ตรงกัน', () => {
    for (const v of VILLAGERS) {
      expect(BUILDING[v.home], v.name).toBeDefined()
      expect(BUILDING[v.home].residents, v.name).toContain(v.id)
    }
    for (const b of BUILDINGS) for (const id of b.residents) expect(VILLAGER[id]?.home, `${b.name}/${id}`).toBe(b.id)
    expect(BUILDING.grocery).toMatchObject({ open: 8, close: 18, closedDays: [1, 6], zone: 'D' })
    expect(BUILDING.kitchen).toMatchObject({ open: 8, close: 21, closedDays: [] })
    expect(BUILDING.carpenter).toMatchObject({ open: 11, close: 17, closedDays: [5, 6], zone: 'G' })
    expect(BUILDING.beach.onlySeason).toBe('summer')
  })
})

describe('ตารางประจำวันและการเข้าอาคาร', () => {
  it('วันทำงาน: เช้าอยู่บ้าน → เวลางานอยู่ที่ทำงาน → เลิกงานไปที่ประจำ → ค่ำกลับบ้าน', () => {
    const chan = VILLAGER.chan
    expect(whereIs(chan, MON, 7 * 60, 'sun')).toMatchObject({ activity: 'home', inside: 'grocery' })
    expect(whereIs(chan, MON, 10 * 60, 'sun')).toMatchObject({ activity: 'work', inside: 'grocery', zone: 'D' })
    expect(whereIs(chan, MON, 18 * 60, 'sun')).toMatchObject({ activity: 'leisure', inside: null, place: 'ลานเทศกาล', zone: 'F' })
    expect(whereIs(chan, MON, 21 * 60, 'sun')).toMatchObject({ activity: 'home', inside: 'grocery' })
    expect(whereIs(chan, MON, 25 * 60, 'sun').activity).toBe('home') // หลังเที่ยงคืน
  })
  it('วันหยุดร้านออกไปที่ประจำ วันฝนอยู่ในอาคาร พายุอยู่บ้านทั้งวัน', () => {
    const chan = VILLAGER.chan
    expect(whereIs(chan, MON + 1, 11 * 60, 'sun')).toMatchObject({ activity: 'leisure', inside: null }) // อังคาร ร้านหยุด
    expect(whereIs(chan, MON + 1, 11 * 60, 'rain')).toMatchObject({ activity: 'home', inside: 'grocery' })
    expect(whereIs(chan, MON, 11 * 60, 'storm').activity).toBe('home')
    expect(whereIs(VILLAGER.ing, MON, 18 * 60, 'sun')).toMatchObject({ zone: 'B', place: 'บ่อน้ำอุ่น' }) // เลิกงานไปคนละโซนได้
  })
  it('ครามมาเฉพาะฤดูร้อน', () => {
    expect(whereIs(VILLAGER.khram, MON, 12 * 60, 'sun').activity).toBe('away')
    const summer = dayIndexOf(1, 1, 5)
    expect(whereIs(VILLAGER.khram, summer, 12 * 60, 'sun')).toMatchObject({ activity: 'work', inside: 'beach' })
    expect(buildingOpen(BUILDING.beach, MON, 12 * 60)).toBe(false)
    expect(buildingOpen(BUILDING.beach, summer, 12 * 60)).toBe(true)
  })
  it('ทุกคนมีที่อยู่ทุกชั่วโมงของสัปดาห์ และรวมกันครบ 35 คน', () => {
    for (let d = 0; d < 7; d++)
      for (let h = 6; h < 24; h++) {
        const minute = h * 60
        let total = 0
        for (const zone of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const) total += villagersOutside(zone, MON + d, minute, 'sun').length
        for (const b of BUILDINGS) total += villagersInside(b.id, MON + d, minute, 'sun').length
        expect(total + VILLAGERS.filter((v) => whereIs(v, MON + d, minute, 'sun').activity === 'away').length).toBe(35)
      }
    expect(villagersInside('grocery', MON, 10 * 60, 'sun').map((v) => v.id).sort()).toEqual(['chan', 'nueng'])
    expect(villagersOutside('A', MON, 17 * 60, 'sun').map((v) => v.id)).toContain('maprang') // มะปรางมาที่แปลงฟาร์มหลังเลิกงาน
  })
  it('กติกาเข้าอาคาร: ร้านตามเวลาเปิด ป้ายบอกเวลา บ้านคน 08–20 ถ้าเจ้าของอยู่', () => {
    expect(canEnter(BUILDING.grocery, MON, 10 * 60, 'sun')).toEqual({ ok: true })
    expect(canEnter(BUILDING.grocery, MON, 7 * 60, 'sun')).toEqual({ ok: false, reason: 'ร้านของชำ เปิด 08:00–18:00 · หยุด อ, อา' })
    expect(canEnter(BUILDING.grocery, dayIndexOf(1, 0, 9), 10 * 60, 'sun').ok).toBe(false) // วันเทศกาลร้านปิด
    expect(canEnter(BUILDING.grocery, dayIndexOf(1, 0, 9), 10 * 60, 'sun')).toEqual({ ok: false, reason: 'ร้านของชำ วันนี้ปิด เพราะมีเทศกาล · เปิดพรุ่งนี้ 08:00' }) // พรุ่งนี้พุธก็หยุด
    expect(canEnter(BUILDING.grocery, MON + 8, 10 * 60, 'sun')).toEqual({ ok: false, reason: 'ร้านของชำ วันนี้ปิด เป็นวันหยุดร้าน · เปิดพรุ่งนี้ 08:00' })
    expect(buildingSign(BUILDING.beach)).toBe('ร้านริมหาด เปิด 11:00–19:00 · เฉพาะฤดูร้อน')
    expect(buildingSign(BUILDING.lotus)).toBe('ศาลาริมบึง · เปิดตลอด')
    expect(canEnter(BUILDING.chief, MON, 7 * 60, 'sun')).toEqual({ ok: false, reason: 'บ้านแฮโรลด์ · มาเยี่ยมได้ 08:00–20:00' })
    expect(canEnter(BUILDING.chief, MON, 10 * 60, 'sun')).toEqual({ ok: true })
    expect(canEnter(BUILDING.chief, MON, 18 * 60, 'sun')).toEqual({ ok: false, reason: 'แฮโรลด์ไม่อยู่บ้าน' }) // ออกไปลานกลางเมือง
    expect(canEnter(BUILDING.lotus, MON, 23 * 60, 'sun')).toEqual({ ok: true }) // ที่สาธารณะเปิดตลอด
  })
})

describe('ระบบสนทนา (CAST_AND_TOWN 5)', () => {
  const ctx = { dayIndex: MON, weather: 'sun' as const, activity: 'leisure' as const, met: true, seed: 7 }
  it('ทุกคนมีบทบรรทัดแรก (ของเดิมหรือของตัวละครใหม่) และบทเพิ่มครบทุกชุด ไม่มีข้อความว่าง', () => {
    for (const v of VILLAGERS) {
      expect(firstLine(v).trim().length, v.name).toBeGreaterThan(5)
      const e = EXTRA_LINES[v.id]
      expect(e, v.name).toBeDefined()
      for (const pool of [e.general, e.rain, e.work]) {
        expect(pool.length, v.name).toBeGreaterThan(0)
        for (const l of pool) expect(l.trim().length, v.name).toBeGreaterThan(5)
      }
      expect(e.general.length).toBeGreaterThanOrEqual(2) // พอให้ไม่ซ้ำสองวันติดกัน
    }
    expect(Object.keys(EXTRA_LINES).sort()).toEqual(VILLAGERS.map((v) => v.id).sort())
    expect(firstLine(VILLAGER.kheng)).toBe('กุญแจดอกนี้เคยหนักกว่าทั้งพวงเสียอีก') // บทเดิมของเกมต้นฉบับ
  })
  it('คุยครั้งแรกได้บทเดิมเสมอ; วันฝนพูดเรื่องฝน; อยู่ที่ทำงานพูดเรื่องงาน', () => {
    expect(pickLine('maprang', { ...ctx, met: false })).toBe('รอยแตกที่ขอบดินคือดินขาดน้ำ ลองรดน้ำดูสิ')
    expect(EXTRA_LINES.kheng.rain).toContain(pickLine('kheng', { ...ctx, weather: 'rain' }))
    expect(EXTRA_LINES.chan.work).toContain(pickLine('chan', { ...ctx, activity: 'work' }))
    expect([firstLine(VILLAGER.chan), ...EXTRA_LINES.chan.general]).toContain(pickLine('chan', ctx))
  })
  it('บทของวันเดียวกันคงที่ และไม่ซ้ำกับบรรทัดของเมื่อวาน', () => {
    for (const v of VILLAGERS) {
      let last: string | undefined
      for (let d = 0; d < 14; d++) {
        const line = pickLine(v.id, { ...ctx, dayIndex: MON + d, lastLine: last })
        expect(line).toBe(pickLine(v.id, { ...ctx, dayIndex: MON + d, lastLine: last }))
        expect(line, `${v.name} วันที่ ${d}`).not.toBe(last)
        last = line
      }
    }
  })
})

// ---------- โลก 8 โซน: ทางเชื่อม อาคาร ร้าน แผนที่ ----------
import { TRAVEL } from '../../src/data/controls'
import { PLAYER } from '../../src/data/player'
import { SHOP_STOCK, SHOPS } from '../../src/data/shops'
import { createInventory } from '../../src/sim/inventory'
import { createVitals } from '../../src/sim/energy'
import { buy, eat, isOpen, shopOffers } from '../../src/sim/shop'
import { mapZones } from '../../src/sim/townMap'
import { zoneBounds } from '../../src/world/geometry'
import { interiorZone, TOWN_ZONES } from '../../src/world/town'
import { arrivalPoint, exitAt, standPoints, zoneKeyOf } from '../../src/world/travel'
import { getZone } from '../../src/world/zones'

const WORLD = (['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const).map((k) => getZone(ZONES[k].id))
const inside = (z: ReturnType<typeof getZone>, x: number, y: number, pad = 0) => {
  const b = zoneBounds(z)
  return x >= b.x0 + pad && x <= b.x1 - pad && y >= b.z0 + pad && y <= b.z1 - pad
}

describe('โลก 8 โซนและทางเชื่อม (HARVEST_PLAN 8.1, CAST_AND_TOWN 2)', () => {
  it('ทั้ง 8 โซนโหลดได้ และอาคารครบ 22 แห่ง ไม่ซ้ำ', () => {
    expect(WORLD.map((z) => z.id)).toEqual(['z01-farm', 'z05-nipa-forest', 'z07-ranch', 'z02-riverside', 'z08-mudflat', 'z03-plaza', 'z04-forest', 'z06-mountain'])
    // ประตูในฉากจริง: ครบทุกอาคาร และอยู่ในโซนที่ตารางกำหนด
    const doors = WORLD.flatMap((z) => (z.markers ?? []).filter((m) => m.building).map((m) => [m.building!, z.id] as const))
    expect(doors.map(([b]) => b).sort()).toEqual(BUILDINGS.map((b) => b.id).sort())
    for (const [b, zone] of doors) expect(ZONES[BUILDING[b].zone].id, b).toBe(zone)
    expect(WORLD.map((z) => zoneKeyOf(z.id))).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'])
  })
  it('ทางออกทุกทางมีทางกลับ และจุดโผล่อยู่ในโซน ไม่ติดช่องทางออก', () => {
    for (const z of WORLD)
      for (const e of z.exits) {
        const dest = getZone(e.to)
        expect(dest.exits.some((x) => x.to === z.id), `${z.id} → ${e.to}`).toBe(true)
        const a = arrivalPoint(dest, z.id)
        expect(inside(dest, a.x, a.z, 1), `${z.id} → ${e.to}`).toBe(true)
        // ยืนอยู่เฉย ๆ หรือเดินเข้าโซนต่อ ต้องไม่ถูกส่งกลับ
        expect(exitAt(dest, a.x, a.z, 0, 0)).toBeNull()
        const r = (a.facing * Math.PI) / 180
        expect(exitAt(dest, a.x, a.z, Math.sin(r) * 3, Math.cos(r) * 3)).toBeNull()
      }
    expect(WORLD.every((z) => z.exits.length > 0)).toBe(true)
  })
  it('เดินชนขอบตรงช่องทางออกเท่านั้นจึงเปลี่ยนโซน', () => {
    const farm = WORLD[0]
    // แนวและช่วงของช่องทางออกมาจากข้อมูลโซน (ผัง 2D ใช้แนวกลางสะพาน)
    const by = (edge: string) => farm.exits.find((e) => e.edge === edge)!
    const mid = (e: { span: [number, number] }) => (e.span[0] + e.span[1]) / 2
    const [s, w, e] = [by('south'), by('west'), by('east')]
    expect([s.to, w.to, e.to]).toEqual(['z07-ranch', 'z02-riverside', 'z05-nipa-forest'])
    expect(exitAt(farm, mid(s), s.line! + 0.1, 0, 3)?.to).toBe('z07-ranch') // ใต้ → ทุ่งโคลเวอร์
    expect(exitAt(farm, w.line! - 0.1, mid(w), -3, 0)?.to).toBe('z02-riverside') // ตะวันตก → ตัวเมือง
    expect(exitAt(farm, e.line! + 0.1, mid(e), 3, 0)?.to).toBe('z05-nipa-forest') // ตะวันออก → ธารน้ำพุร้อน
    expect(exitAt(farm, mid(s), s.line! + 0.1, 0, -3)).toBeNull() // เดินกลับเข้าสวน
    expect(exitAt(farm, mid(s), s.line! - 2, 0, 3)).toBeNull() // ยังไม่ถึงขอบ
    expect(exitAt(farm, 6.6, 11.3, 3, 0)).toBeNull() // หน้าประตูน้ำไม่ใช่ทางออก
  })
  it('เดินจากบ้านถึงร้านของชำ ≤ 40 วินาที (เดินธรรมดา)', () => {
    const farm = WORLD[0]
    const town = getZone('z02-riverside')
    const home = farm.markers!.find((m) => m.key === 'home')!.at
    const w = farm.exits.find((e) => e.to === town.id)!
    const out: [number, number] = [w.line!, (w.span[0] + w.span[1]) / 2]
    const a = arrivalPoint(town, farm.id)
    const door = town.objects.find((o) => o.building === 'grocery')?.door ?? town.markers!.find((m) => m.building === 'grocery')!.at
    const dist = Math.hypot(out[0] - home[0], out[1] - home[1]) + Math.hypot(door[0] - a.x, door[1] - a.z)
    expect(dist / PLAYER.walkSpeed).toBeLessThan(40)
  })
  it('ประตูอาคารอยู่ในโซน ไม่ทับอาคารอื่น และไม่อยู่ในช่องทางออก', () => {
    for (const z of TOWN_ZONES) {
      const doors = z.objects.filter((o) => o.door)
      for (const o of doors) {
        expect(inside(z, o.door![0], o.door![1], 1), o.key).toBe(true)
        for (const other of z.objects) if (other !== o) expect(Math.hypot(other.at[0] - o.door![0], other.at[1] - o.door![1]), `${o.key} กับ ${other.key}`).toBeGreaterThan(3)
        expect(exitAt(z, o.door![0], o.door![1], 3, 3)).toBeNull()
      }
    }
  })
  it('จุดยืนของชาวบ้าน: อยู่ในโซน ไม่ทับอาคาร ไม่ทับกัน และคงที่ไม่ว่าใครจะมาหรือไป', () => {
    for (const z of WORLD) {
      const key = zoneKeyOf(z.id)!
      const all = VILLAGERS.filter((v) => v.leisure.zone === key || BUILDING[v.home].zone === key).map((v) => v.id)
      const pts = standPoints(z, all)
      const list = [...pts.entries()]
      for (const [id, [x, y]] of list) {
        expect(inside(z, x, y, 0.5), `${z.id}/${id}`).toBe(true)
        for (const o of z.objects) if (o.building) expect(Math.hypot(o.at[0] - x, o.at[1] - y), `${id} ทับ ${o.key}`).toBeGreaterThan(2.6)
        expect(exitAt(z, x, y, 3, 3), `${id} ยืนขวางทางออก`).toBeNull()
      }
      for (let i = 0; i < list.length; i++)
        for (let j = i + 1; j < list.length; j++)
          expect(Math.hypot(list[i][1][0] - list[j][1][0], list[i][1][1] - list[j][1][1]), `${z.id}: ${list[i][0]} กับ ${list[j][0]}`).toBeGreaterThan(0.8)
      // คนเดิมยืนที่เดิมเมื่อคนอื่นไม่อยู่
      const half = all.filter((_, i) => i % 2 === 0)
      const again = standPoints(z, half)
      for (const id of half) expect(again.get(id)).toEqual(pts.get(id))
    }
  })
  it('ฉากภายในอาคารทุกหลัง: มีประตูออก เคาน์เตอร์ และที่ยืนของคนในอาคาร เวลาหยุด', () => {
    for (const b of BUILDINGS) {
      const z = interiorZone(b.id)
      expect(z.indoor).toBe(true)
      expect(z.building).toBe(b.id)
      expect(z.markers!.map((m) => m.action).sort()).toEqual(['counter', 'exit'])
      expect(inside(z, z.spawn.at[0], z.spawn.at[1], 0.5)).toBe(true)
      for (const id of b.residents) expect(inside(z, ...z.hangouts![id], 0.5), `${b.id}/${id}`).toBe(true)
      expect(getZone(`in:${b.id}`).name).toBe(b.name)
    }
    expect(() => interiorZone('nowhere')).toThrow()
  })
})

describe('ร้านทั้งหมด (HARVEST_PLAN 8.3)', () => {
  const inv = createInventory()
  it('ร้านใช้เวลาเปิดปิดจากตารางอาคารที่เดียว', () => {
    expect(Object.keys(SHOPS).sort()).toEqual(BUILDINGS.filter((b) => b.kind === 'shop').map((b) => b.id).sort())
    expect(SHOPS.grocery).toMatchObject({ owner: 'พี่ลอร่า', open: 8, close: 18, closedDays: [1, 6] })
    expect(SHOPS.kitchen.owner).toBe('มาร์ธา')
    for (const id of Object.keys(SHOP_STOCK)) expect(SHOPS[id], id).toBeDefined()
    expect(isOpen(SHOPS.beach, MON, 12 * 60)).toBe(false) // ร้านริมหาดเปิดเฉพาะฤดูร้อน
    expect(isOpen(SHOPS.beach, dayIndexOf(1, 1, 5), 12 * 60)).toBe(true)
  })
  it('สินค้าตามร้าน: ของชำขายเมล็ดพืช+กระเป๋า+ตะกร้า ร้านดอกไม้ขายเมล็ดดอกไม้ ช่างไม้ขายไม้ 50 เหรียญ', () => {
    const grocery = shopOffers('grocery', 'spring', inv)
    expect(grocery.map((o) => o.id)).toEqual(expect.arrayContaining(['seed:radish', 'bag:medium', 'basket']))
    const florist = shopOffers('florist', 'spring', inv)
    expect(florist.length).toBeGreaterThan(0)
    expect(florist.every((o) => o.id.startsWith('seed:'))).toBe(true)
    expect(florist.some((o) => grocery.some((g) => g.id === o.id))).toBe(false) // ไม่ซ้ำกับร้านของชำ
    expect(shopOffers('carpenter', 'spring', inv)).toEqual([{ id: 'wood', name: 'ไม้ 10 ท่อน', price: 500, give: { wood: 10 } }])
    expect(shopOffers('smith', 'spring', inv).map((o) => o.id)).toEqual(['gear:brush', 'gear:pail', 'gear:shears']) // อัปเกรดเครื่องมือมาในเฟส 8
    for (const season of ['spring', 'summer', 'autumn', 'winter'] as const)
      for (const id of Object.keys(SHOP_STOCK)) for (const o of shopOffers(id, season, inv)) expect(o.price, `${id}/${o.id}`).toBeGreaterThan(0)
  })
  it('ของกินที่ร้าน: จ่ายเงิน ฟื้นพลังไม่เกินค่าสูงสุด ลดความล้า ไม่กินที่ในกระเป๋า', () => {
    const curry = shopOffers('kitchen', 'spring', inv).find((o) => o.id === 'meal:curry-rice')!
    const r = buy(curry, 3, inv, 100)
    expect(r).toMatchObject({ ok: true, money: 20, eaten: { energy: 40, fatigue: 10 } }) // ซื้อได้ทีละจาน
    expect(r.inv).toBe(inv)
    expect(buy(curry, 1, inv, 79)).toMatchObject({ ok: false, error: 'money' })
    const tired = { ...createVitals(), energy: 30, fatigue: 25 }
    expect(eat(tired, 40, 10)).toMatchObject({ energy: 70, fatigue: 15 })
    expect(eat({ ...tired, energy: 90 }, 40, 40)).toMatchObject({ energy: 100, fatigue: 0 })
  })
})

describe('แผนที่', () => {
  it('แสดง 8 โซน อาคารครบ สถานะเปิดปิดตามเวลา และคนที่อยู่ตอนนี้', () => {
    const map = mapZones('A', MON, 10 * 60, 'sun')
    expect(map.map((z) => z.key)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'])
    expect(map.filter((z) => z.here).map((z) => z.name)).toEqual(['ฟาร์ม'])
    expect(map.reduce((n, z) => n + z.buildings.length, 0)).toBe(22)
    const town = map.find((z) => z.key === 'D')!
    const grocery = town.buildings.find((b) => b.id === 'grocery')!
    expect(grocery).toMatchObject({ open: true, sign: 'ร้านของชำ เปิด 08:00–18:00 · หยุด อ, อา', people: ['พี่ลอร่า', 'เบน'] })
    expect(town.buildings.find((b) => b.id === 'library')!.open).toBe(false) // จันทร์ ห้องสมุดหยุด
    expect(map.find((z) => z.key === 'A')!.outside).toContain('ลุงวอลเตอร์')
    const night = mapZones('D', MON, 22 * 60, 'sun')
    expect(night.every((z) => z.outside.length === 0)).toBe(true) // ค่ำแล้วทุกคนกลับบ้าน
    expect(night.find((z) => z.key === 'D')!.buildings.find((b) => b.id === 'grocery')!.open).toBe(false)
  })
  it('ระยะจอมืดและค่าการเดินทางอยู่ในข้อมูล', () => {
    expect(TRAVEL.arriveInset).toBeGreaterThan(TRAVEL.edgeMargin + 0.5)
  })
})
