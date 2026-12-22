// เฟส 2 — เวลา ปฏิทิน อากาศ พลัง/ล้า นอน เซฟรุ่น 3 + ย้ายเซฟรุ่น 2 (HARVEST_PLAN 4, 13.4) บนจอมือถือแบบ touch
import { expect, test, type Page } from '@playwright/test'
import { aimCell, atSpot, openGame, shot, snap, waitSim, pickTool } from './helpers'

test.beforeEach(({}, info) => {
  test.skip(!info.project.use.hasTouch, 'ตัดสินที่จอมือถือแบบ touch')
})

const plot = async (page: Page, id: string) => (await snap(page)).plots.find((p) => p.id === id)!
/** ช่องกลางผืนที่ถางไว้แล้ว (ฉาก 2D) */
const P1 = 'f33-2'
const P2 = 'f32-3'
const toP1 = (page: Page) => aimCell(page, 33, 2, 1)
async function pressUse(page: Page) {
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).using, { timeout: 30_000 }).toBeNull()
}

test('เวลาเดินกลางแจ้ง หยุดเมื่อเปิดเมนู — วันที่ อากาศ เงิน พลัง บนแถบสถานะ', async ({ page }, info) => {
  const errors = await openGame(page, '', '')
  const s0 = await snap(page)
  expect(s0.clock).toMatchObject({ year: 1, season: 'spring', day: 1, weekday: 0 })
  expect(s0.clock.minute).toBeLessThan(366) // ตื่น 06:00
  await expect(page.getByTestId('date')).toHaveText('ใบไม้ผลิ 1')
  await expect(page.getByTestId('money')).toHaveText('500 เหรียญ')
  await expect(page.getByTestId('energy')).toHaveText('100')
  await waitSim(page, 2.8) // 2.8 วินาที = 4 นาทีในเกม
  const s1 = await snap(page)
  expect(s1.clock.minute - s0.clock.minute).toBeGreaterThan(3.9)
  expect((s1.clock.minute - s0.clock.minute) / (s1.simTime - s0.simTime)).toBeCloseTo(1 / 0.7, 1) // 1 นาทีเกม = 0.7 วินาที

  // เปิดกระเป๋า: เวลาหยุด
  await page.getByTestId('btn-bag').tap()
  const paused = (await snap(page)).clock.minute
  await page.waitForTimeout(1500)
  expect((await snap(page)).clock.minute).toBe(paused)
  await page.getByTestId('panel-close').tap()
  await waitSim(page, 0.8)
  expect((await snap(page)).clock.minute).toBeGreaterThan(paused)

  // ใช้เครื่องมือ: พลังลดตามตาราง (จอบ 2)
  await toP1(page)
  await pickTool(page, 'hoe')
  await pressUse(page)
  expect((await snap(page)).vitals.energy).toBe(98)
  await expect(page.getByTestId('energy')).toHaveText('98')
  await shot(page, info, 2, '01-status-energy')
  expect(errors, errors.join('\n')).toEqual([])
})

test('วันฝน: ดินเปียกเองไม่ต้องรด และใช้เครื่องมือเปลืองพลัง 1.5 เท่า', async ({ page }, info) => {
  await openGame(page, '?weather=rain&day=2', '')
  const s = await snap(page)
  expect(s.weather).toBe('rain')
  await expect(page.getByTestId('date')).toHaveText('ใบไม้ผลิ 2')
  expect(await page.getByTestId('weather').textContent()).toBe('ฝน')
  expect(s.plots.filter((p) => p.crop).every((p) => p.wet)).toBe(true)
  await toP1(page)
  await pickTool(page, 'hoe')
  await pressUse(page)
  expect((await snap(page)).vitals.energy).toBe(97) // 2 × 1.5
  await shot(page, info, 2, '02-rain-day')
})

test('นอนที่บ้านด้วยสมุดบันทึกข้างเตียง: ข้ามคืน พืชโต พลังเต็ม เซฟแล้วโหลดคืนได้หลังเปิดเกมใหม่', async ({ page }, info) => {
  await openGame(page, '', '')
  await page.evaluate(() => {
    const g = window.__valley!
    g.setPlot('f33-2', { debris: null, tilled: true, crop: 'chili', stage: 0, wet: true }) // รดแล้ว → ต้องโต
    g.setPlot('f32-3', { debris: null, tilled: true, crop: 'eggplant', stage: 1, wet: false }) // ไม่ได้รด → ไม่โต (ถ้าฝนไม่ตก)
    g.setVitals(37, 20)
  })
  await atSpot(page, 'home', 0, 0.8)
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('panel-title')).toHaveText('สมุดบันทึกข้างเตียง')
  await shot(page, info, 2, '03-bedside-diary')
  const before = await snap(page)
  await page.getByTestId('bed-save-2').tap()
  await expect.poll(async () => (await snap(page)).clock.day).toBe(2)
  const next = await snap(page)
  expect(next.clock.minute).toBeLessThan(366) // ตื่น 06:00
  expect(next.vitals).toMatchObject({ energy: 100, fatigue: 0 })
  expect(next.plots.find((p) => p.id === P1)!.growth).toBe(1) // โต 1 วัน
  if (before.weather === 'sun') expect(next.plots.find((p) => p.id === P2)!.growth).toBe(3) // แดด+ไม่รด = ไม่โต (ระยะ 1 ≈ วันที่ 3 จาก 9)
  expect(next.lastReport).toMatchObject({ dayIndex: 1, fee: 0 })
  expect(next.lastReport!.grown).toContain(P1)
  await expect(page.getByTestId('toast')).toContainText('บันทึกช่อง 2 แล้ว')
  await shot(page, info, 2, '04-next-morning')

  // เล่นต่อจนสถานะเปลี่ยน แล้วโหลดช่อง 2 กลับมา
  await page.evaluate(() => {
    window.__valley!.setMoney(9999)
    window.__valley!.sleepNow()
    window.__valley!.sleepNow()
  })
  expect((await snap(page)).clock.day).toBe(4)
  await page.getByTestId('btn-menu').tap()
  await page.getByTestId('menu-saves').tap()
  await expect(page.getByTestId('panel').getByTestId('slot-2')).toContainText('ปี 1 · ใบไม้ผลิ 2 อ. · 500 เหรียญ')
  await expect(page.getByTestId('panel').getByTestId('slot-auto')).toContainText('ใบไม้ผลิ 4') // autosave ตอนเช้า
  await expect(page.getByTestId('panel').getByTestId('slot-1')).toContainText('ว่าง')
  await shot(page, info, 2, '05-save-slots')
  await page.getByTestId('load-2').tap()
  let s = await snap(page)
  expect(s.clock.day).toBe(2)
  expect(s.money).toBe(500)
  expect(s.plots.find((p) => p.id === P1)).toMatchObject({ crop: 'chili', growth: 1 })

  // เปิดเกมใหม่: เซฟยังอยู่ โหลดได้
  await openGame(page, '', '')
  expect((await snap(page)).clock.day).toBe(1)
  await page.getByTestId('btn-menu').tap()
  await page.getByTestId('menu-saves').tap()
  await page.getByTestId('load-2').tap()
  s = await snap(page)
  expect(s.clock).toMatchObject({ season: 'spring', day: 2 })
  expect(s.plots.find((p) => p.id === P1)).toMatchObject({ crop: 'chili', growth: 1 })
  await expect(page.getByTestId('date')).toHaveText('ใบไม้ผลิ 2')
})

test('ฝืนทำตอนพลังหมด → ล้าสะสมจนหมดสติ: ตื่น 10:00 วันถัดไป เสียค่ารักษา', async ({ page }, info) => {
  await openGame(page, '', '')
  await page.evaluate(() => {
    window.__valley!.setVitals(0, 97)
  })
  await toP1(page)
  await pickTool(page, 'hoe')
  await page.getByTestId('btn-use').tap() // ล้า 97 → 99
  await expect(page.getByTestId('toast')).toHaveText('หมดแรงแล้ว ฝืนทำจะล้าสะสม')
  await expect.poll(async () => (await snap(page)).using, { timeout: 30_000 }).toBeNull()
  let s = await snap(page)
  expect(s.vitals).toMatchObject({ energy: 0, fatigue: 99, condition: 'spent' })
  expect((await plot(page, P1)).tilled).toBe(true)
  await page.getByTestId('slot-3').tap()
  await page.getByTestId('btn-use').tap() // หว่านเมล็ดในมือทั้งที่หมดแรง: ล้าถึง 100 → หมดสติหลังจบท่า
  await expect.poll(async () => (await snap(page)).clock.day, { timeout: 30_000 }).toBe(2)
  s = await snap(page)
  expect(s.clock.time.startsWith('10:')).toBe(true)
  expect(s.money).toBe(350)
  expect(s.vitals).toMatchObject({ energy: 50, fatigue: 0 })
  expect(s.lastReport).toMatchObject({ fee: 150 })
  await expect(page.getByTestId('toast')).toContainText('หมดสติ')
  await shot(page, info, 2, '06-collapse')
})

test('ไม่นอนจนตี 5 ด้วย ?fast=1: ล้าเพิ่มทุกชั่วโมงหลังเที่ยงคืน แล้วล้มหลับ', async ({ page }) => {
  await openGame(page, '?fast=1&time=23:00', '')
  await expect.poll(async () => (await snap(page)).clock.minute, { timeout: 30_000 }).toBeGreaterThan(1440 + 125)
  const late = await snap(page)
  expect(late.clock.day).toBe(1) // ยังเป็นคืนเดิม
  expect(late.vitals.fatigue).toBeGreaterThanOrEqual(16) // ผ่าน 01:00 และ 02:00 แล้ว
  await expect.poll(async () => (await snap(page)).clock.day, { timeout: 60_000 }).toBe(2)
  const s = await snap(page)
  expect(s.clock.time.startsWith('1')).toBe(true) // 10:xx (เวลาเดินเร็ว)
  expect(s.lastReport!.fee).toBe(150)
  expect(s.money).toBe(350)
})

test('เล่นข้ามหนึ่งฤดูด้วย ?fast=1 ไม่มี error', async ({ page }, info) => {
  test.setTimeout(400_000)
  const errors = await openGame(page, '?fast=1', '')
  await aimCell(page, 32, 3, 0)
  const seen = new Set<string>()
  for (let day = 1; day <= 30; day++) {
    const s = await snap(page)
    expect(s.clock).toMatchObject({ season: 'spring', day })
    seen.add(s.weather)
    if (day % 6 === 1) {
      // บางวันเล่นจริงด้วยปุ่ม: เก็บผลถ้าสุก หรือรดน้ำ
      const p2 = s.plots.find((p) => p.id === P2)!
      // เครื่องมือที่แปลงต้องการ ('sow' = กดใช้ขณะถือเมล็ดในมือ · 'hand' = ผลสุก เก็บด้วยมือ)
      const need = !p2.tilled ? 'hoe' : !p2.crop ? 'sow' : !p2.wet ? 'can' : p2.stage >= 3 ? 'hand' : null
      if (need && (need !== 'sow' || s.handItem?.id.startsWith('seed:'))) {
        await aimCell(page, 32, 3, 0) // ตื่นเช้าแล้วกลับมายืนหน้าช่องเดิม
        if (need === 'sow') await page.getByTestId('slot-3').tap()
        else if (need !== 'hand') await pickTool(page, need)
        await pressUse(page)
      }
    }
    await page.waitForTimeout(250) // ปล่อยเวลาเร็วเดิน (~6 ชั่วโมงในเกม)
    await page.evaluate(() => window.__valley!.sleepNow())
  }
  const end = await snap(page)
  expect(end.clock).toMatchObject({ year: 1, season: 'summer', day: 1 })
  await expect(page.getByTestId('date')).toContainText('ร้อน 1')
  expect(seen.has('sun')).toBe(true)
  expect([...seen].every((w) => w === 'sun' || w === 'rain')).toBe(true) // ใบไม้ผลิมีแค่แดดกับฝน
  expect(end.vitals.energy).toBe(100)
  info.annotations.push({ type: 'season', description: `อากาศที่เจอ: ${[...seen].join(', ')} · เงิน ${end.money} · ในมือ ${JSON.stringify(end.handItem)} · กระเป๋า ${JSON.stringify(end.inventory.items)}` })
  await shot(page, info, 2, '07-summer-day-1')
  expect(errors, errors.join('\n')).toEqual([])
})

test('โหลดเซฟรุ่น 2 ของเกมเดิมได้: ย้ายเป็นรุ่น 3 สำรองของเดิมไว้ ไม่แตะเซฟเดิม', async ({ page }, info) => {
  await openGame(page, '', '')
  // เซฟรุ่น 2 ตามโครงของเกมต้นฉบับ วางในฐานข้อมูลเดียวกับที่เกมเดิมใช้ (songkhanong / slots / คีย์ 1)
  const v2 = {
    version: 2, name: 'ต้น', female: true, x: -3.5, z: 2.25, day: 37, time: 615, energy: 64, cash: 285, quest: 2, open: true,
    area: 0, extra: 1, fair: 2, bag: [3, 0, 7], love: [45, 0, 100, 12, 60], talk: [37, 0, 0, 0, 0], gift: [0, 0, 0, 0, 0],
    event: [true, false, false, false, false], date: 2, spouse: -1,
    legacy: { promise: 1, chapter: 2, cleared: 3, sold: 40, room: true },
    ranch: { pets: [{ kind: 0, name: 'ข้าวตัง', hearts: 30 }] },
    plots: [
      { tilled: false, crop: -1, wet: false, growth: 0 },
      { tilled: true, crop: 1, wet: true, growth: 90 },
      { tilled: true, crop: 0, wet: false, growth: 25 },
      ...Array.from({ length: 9 }, () => ({ tilled: true, crop: -1, wet: false, growth: 0 })),
    ],
  }
  await page.evaluate(
    (json) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('songkhanong', 1)
        req.onupgradeneeded = () => req.result.createObjectStore('slots')
        req.onsuccess = () => {
          const t = req.result.transaction('slots', 'readwrite')
          t.objectStore('slots').put(json, 1)
          t.oncomplete = () => resolve()
          t.onerror = () => reject(t.error)
        }
      }),
    JSON.stringify(v2),
  )
  await page.getByTestId('btn-menu').tap()
  await page.getByTestId('menu-saves').tap()
  await expect(page.getByTestId('panel').getByTestId('slot-1')).toContainText('ปี 1 · ร้อน 7')
  await expect(page.getByTestId('panel').getByTestId('slot-1')).toContainText('785 เหรียญ') // 285 + ชดเชย 500
  await expect(page.getByTestId('panel').getByTestId('slot-1')).toContainText('ย้ายจากเกมเดิม')
  await shot(page, info, 2, '08-v2-save-migrated')
  await page.getByTestId('load-1').tap()
  const s = await snap(page)
  expect(s.clock).toMatchObject({ year: 1, season: 'summer', day: 7, time: '10:15' })
  expect(s.money).toBe(785)
  expect(s.vitals.energy).toBe(64)
  expect(s.inventory.items).toEqual([{ id: 'chili', count: 3 }, { id: 'lemongrass', count: 7 }])
  // แปลง p1–p12 ของเดิมย้ายลงตารางไร่: พืชสองต้นและดินที่ไถไว้ 11 ช่องอยู่ครบ
  expect(s.plots.filter((p) => p.crop).map((p) => ({ crop: p.crop, stage: p.stage, wet: p.wet })).sort((a, b) => a.crop!.localeCompare(b.crop!))).toEqual([
    { crop: 'chili', stage: 1, wet: false },
    { crop: 'eggplant', stage: 3, wet: true },
  ])
  expect(s.plots.filter((p) => p.tilled)).toHaveLength(11)
  expect(s.player.x).toBeCloseTo(-3.5, 2)
  expect(s.player.z).toBeCloseTo(2.25, 2)
  await expect(page.getByTestId('date')).toContainText('ร้อน 7')
  await shot(page, info, 2, '09-v2-save-loaded')

  // เซฟเดิมยังอยู่ครบ มีสำเนาสำรอง และข้อมูลที่ยังไม่มีระบบรองรับไม่หาย
  const stored = await page.evaluate(
    () =>
      new Promise<Record<string, string>>((resolve) => {
        const req = indexedDB.open('songkhanong', 1)
        req.onsuccess = () => {
          const store = req.result.transaction('slots').objectStore('slots')
          const out: Record<string, string> = {}
          store.openCursor().onsuccess = (e) => {
            const c = (e.target as IDBRequest<IDBCursorWithValue | null>).result
            if (!c) return resolve(out)
            out[String(c.key)] = c.value as string
            c.continue()
          }
        }
      }),
  )
  expect(JSON.parse(stored['1'])).toEqual(v2) // คีย์เดิมไม่ถูกแตะ
  expect(JSON.parse(stored['v2-backup-1'])).toEqual(v2)
  const migrated = JSON.parse(stored['v3-1'])
  expect(migrated.version).toBe(3)
  expect(migrated.v2).toMatchObject({ name: 'ต้น', quest: 2, open: true, legacy: { chapter: 2 }, ranch: { pets: [{ name: 'ข้าวตัง' }] } })
  expect(migrated.state.hearts).toEqual({ maprang: 315, busaba: 700, phakin: 84, ploy: 420 })
  // บันทึกทับช่อง 3 แล้วข้อมูลเดิมยังติดไปด้วย
  await page.evaluate(() => window.__valley!.saveSlot(3))
  const again = await page.evaluate(() => window.__valley!.loadSlot(3))
  expect(again.save!.v2).toMatchObject({ name: 'ต้น', legacy: { chapter: 2 } })
})
