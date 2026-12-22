// เฟส 4 — ไร่ตารางในฉาก 2D: เศษซาก พืชทุกฤดู เก็บซ้ำ เหี่ยวเมื่อเปลี่ยนฤดู การรดน้ำ หว่านรอบตัว 3×3 หีบเครื่องมือ (HARVEST_PLAN 6) บนจอมือถือ touch
// เขียนใหม่ 22 ธ.ค. 2026 จากชุด 3D เดิม · ประตูระบายน้ำอยู่ใน story.spec
import { expect, test, type Page } from '@playwright/test'
import { aimCell, atSpot, openGame, pickTool, shot, snap } from './helpers'

test.beforeEach(({}, info) => {
  test.skip(!info.project.use.hasTouch, 'ตัดสินที่จอมือถือแบบ touch')
})

const open = (page: Page, query: string) => openGame(page, query, '')
const plot = async (page: Page, id: string) => (await snap(page)).plots.find((p) => p.id === id)!
/** กลางผืนที่ถางไว้แล้วตั้งแต่วันแรก (FIELD.cleared): ยืนช่องนี้ งานอยู่ช่องรอบ ๆ */
const [COL, ROW] = [32, 2]
const cell = (dc: number, dr: number) => `f${COL + dc}-${ROW + dr}`
/** ช่องข้างตัวละคร: [เลื่อนคอลัมน์, เลื่อนแถว, ทิศที่หัน] */
const E = [1, 0, 1] as const
const W = [-1, 0, 3] as const
const N = [0, -1, 2] as const
const S = [0, 1, 0] as const
const aim = (page: Page, [dc, dr, facing]: readonly [number, number, number]) => aimCell(page, COL + dc, ROW + dr, facing)
async function pressUse(page: Page) {
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).using, { timeout: 30_000 }).toBeNull()
}
const setPlot = (page: Page, id: string, patch: Record<string, unknown>) => page.evaluate(([id, patch]) => window.__valley!.setPlot(id as string, patch as never), [id, patch] as const)
const sleep = async (page: Page) => {
  await page.evaluate(() => window.__valley!.sleepNow())
  if ((await snap(page)).panel) await page.getByTestId('panel-close').tap() // สรุปตอนเช้า (ถ้ามี)
}

test('รดน้ำได้ตั้งแต่วันแรก พืชโต ไม่มีมาตรความเค็ม', async ({ page }, info) => {
  const errors = await open(page, '?day=2&time=9:00&weather=sun')
  await expect(page.getByTestId('tide')).not.toContainText('เค็ม')
  const p1 = await aim(page, E)
  await pickTool(page, 'hoe')
  await pressUse(page)
  await expect.poll(async () => (await plot(page, p1)).tilled).toBe(true)
  await page.getByTestId('slot-3').tap()
  await pressUse(page)
  await expect.poll(async () => (await plot(page, p1)).crop).toBe('radish')
  await pickTool(page, 'can')
  await pressUse(page)
  await expect(page.getByTestId('toast')).toHaveText('รดน้ำแล้ว')
  await shot(page, info, 4, '01-watered')
  await sleep(page)
  expect(await plot(page, p1)).toMatchObject({ crop: 'radish', growth: 1 })
  expect(errors, errors.join('\n')).toEqual([])
})

test('ช่องรก: หยิบขวาน/ค้อนจากหีบเครื่องมือ เก็บเศษซาก แล้วไถและหว่านรอบตัวทีเดียวหลายช่อง', async ({ page }, info) => {
  test.setTimeout(300_000)
  await open(page, '?day=2&time=9:00&weather=sun')
  // เศษซากรอบช่องที่ยืน: ซ้ายวัชพืช ขวาหิน บนกิ่งไม้ ล่างวัชพืช
  for (const [where, debris] of [[W, 'weed'], [E, 'stone'], [N, 'twig'], [S, 'weed']] as const) await setPlot(page, cell(where[0], where[1]), { debris, tilled: false, crop: null })
  let s = await snap(page)
  expect(s.chest).toEqual(['axe', 'hammer'])
  // ช่องรกบอกเครื่องมือที่ต้องใช้ และจอบใช้ไม่ได้จนกว่าจะเก็บเศษซาก
  await aim(page, E)
  await expect(page.getByTestId('btn-use')).toHaveAttribute('data-icon', 'hammer')
  await pickTool(page, 'hoe')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toHaveText('ลองใช้ค้อน')
  await expect.poll(async () => (await snap(page)).using).toBeNull() // จอบเหวี่ยงเปล่าหนึ่งครั้ง รอให้จบท่า
  expect((await plot(page, cell(1, 0))).debris).toBe('stone')

  // หีบเครื่องมือข้างบ้าน: ช่องเครื่องมือเต็ม ต้องเก็บชิ้นอื่นก่อน
  await atSpot(page, 'chest')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('panel-title')).toHaveText('หีบเครื่องมือ')
  await page.getByTestId('chest-take-axe').tap()
  await expect(page.getByTestId('toast')).toHaveText('ช่องเครื่องมือเต็ม เก็บชิ้นอื่นใส่หีบก่อน')
  await page.getByTestId('chest-store-can').tap()
  await page.getByTestId('chest-take-axe').tap()
  s = await snap(page)
  expect([...s.chest].sort()).toEqual(['can', 'hammer'])
  expect([s.inventory.handTool, ...s.inventory.tools].sort()).toEqual(['axe', 'hoe', 'sickle'])
  await shot(page, info, 4, '03-tool-chest')
  await page.getByTestId('panel-close').tap()

  // เคียวตัดวัชพืช ขวานฟันกิ่งไม้ (ไม้เข้ากองไม้ที่บ้าน)
  await aim(page, W)
  await pickTool(page, 'sickle')
  await pressUse(page)
  await expect(page.getByTestId('toast')).toHaveText('เก็บวัชพืชแล้ว')
  const wood = (await snap(page)).home.wood
  await aim(page, N)
  await expect(page.getByTestId('btn-use')).toHaveAttribute('data-icon', 'axe')
  await pickTool(page, 'axe')
  await pressUse(page)
  await expect.poll(async () => (await plot(page, cell(0, -1))).debris).toBeNull()
  s = await snap(page)
  expect(s.home.wood).toBeGreaterThan(wood)
  await expect(page.getByTestId('toast')).toContainText(`กองไม้ ${s.home.wood}`)
  await aim(page, S)
  await pickTool(page, 'sickle')
  await pressUse(page)
  await expect.poll(async () => (await plot(page, cell(0, 1))).debris).toBeNull()
  // สลับค้อนจากหีบ ทุบหิน
  await atSpot(page, 'chest')
  await page.getByTestId('btn-use').tap()
  await page.getByTestId('chest-store-axe').tap()
  await page.getByTestId('chest-take-hammer').tap()
  await page.getByTestId('panel-close').tap()
  await aim(page, E)
  await pickTool(page, 'hammer')
  await pressUse(page)
  await expect.poll(async () => (await plot(page, cell(1, 0))).debris).toBeNull()

  // ไถทั้ง 4 ช่อง แล้วยืนช่องกลางหว่านทีเดียว (3×3 รอบตัว เว้นช่องที่ยืน)
  await pickTool(page, 'hoe')
  for (const where of [W, E, N, S]) {
    const id = await aim(page, where)
    await pressUse(page)
    await expect.poll(async () => (await plot(page, id)).tilled, id).toBe(true)
  }
  await setPlot(page, cell(0, 0), { debris: null, tilled: true, crop: null }) // ช่องที่ยืน: พรวนแล้วแต่ไม่ถูกหว่าน
  await setPlot(page, cell(3, 3), { debris: null, tilled: true, crop: null }) // อยู่นอกระยะ 3×3
  await aim(page, E)
  await page.getByTestId('slot-3').tap()
  await expect(page.getByTestId('btn-use')).toHaveAttribute('data-icon', 'seed')
  await pressUse(page)
  await expect(page.getByTestId('toast')).toHaveText('ปลูกหัวแรดิช 4 ช่อง')
  s = await snap(page)
  for (const where of [W, E, N, S]) expect(s.plots.find((p) => p.id === cell(where[0], where[1]))!.crop).toBe('radish')
  expect(s.plots.find((p) => p.id === cell(0, 0))!.crop).toBeNull()
  expect(s.plots.find((p) => p.id === cell(3, 3))!.crop).toBeNull()
  expect(s.handItem).toEqual({ id: 'seed:radish', count: 5 })
  await shot(page, info, 4, '04-sown-3x3')
})

test('เปลี่ยนฤดู: พืชนอกฤดูเหี่ยว ต้องตัดทิ้งด้วยเคียว — ฤดูหนาวปลูกกลางแจ้งไม่ได้', async ({ page }, info) => {
  await open(page, '?day=30&time=20:00')
  const [p1, chili, eggplant] = [cell(1, 0), cell(1, 2), cell(-1, 2)]
  await setPlot(page, p1, { debris: null, tilled: true, crop: 'radish', stage: 1, wet: true }) // พืชฤดูใบไม้ผลิ
  await setPlot(page, chili, { debris: null, tilled: true, crop: 'chili', stage: 1, wet: true }) // พืชฤดูร้อน
  await setPlot(page, eggplant, { debris: null, tilled: true, crop: 'eggplant', stage: 1, wet: true }) // พืชฤดูใบไม้ร่วง
  await page.evaluate(() => window.__valley!.sleepNow())
  let s = await snap(page)
  expect(s.clock).toMatchObject({ season: 'summer', day: 1 })
  expect(s.lastReport!.wilted).toContain(p1)
  expect(s.plots.find((p) => p.id === p1)!.withered).toBe(true)
  expect(s.plots.find((p) => p.id === chili)!.withered).toBeFalsy() // พริกเป็นพืชฤดูร้อน อยู่ต่อ
  expect(s.plots.find((p) => p.id === eggplant)!.withered).toBe(true)
  await expect(page.getByTestId('toast')).toContainText('พืชเหี่ยว')
  if (s.panel) await page.getByTestId('panel-close').tap()
  await aim(page, E)
  await shot(page, info, 4, '05-withered')
  await expect(page.getByTestId('btn-use')).toHaveAttribute('data-icon', 'sickle')
  await pickTool(page, 'sickle')
  await pressUse(page)
  await expect(page.getByTestId('toast')).toHaveText('ตัดหัวแรดิชที่เหี่ยวทิ้งแล้ว')
  s = await snap(page)
  expect(s.plots.find((p) => p.id === p1)).toMatchObject({ crop: null, tilled: false })
  expect(s.handItem?.id).toBe('seed:radish') // ตัดทิ้งไม่ได้ผลผลิต
  // เมล็ดหัวแรดิชปลูกในฤดูร้อนไม่ได้
  await pickTool(page, 'hoe')
  await pressUse(page)
  await expect.poll(async () => (await plot(page, p1)).tilled).toBe(true)
  await page.getByTestId('slot-3').tap()
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toHaveText('หัวแรดิชไม่ใช่พืชของฤดูนี้')
  expect((await plot(page, p1)).crop).toBeNull()

  await open(page, '?season=winter&day=3&time=9:00')
  await aim(page, E)
  await pickTool(page, 'hoe')
  await pressUse(page)
  await expect.poll(async () => (await plot(page, p1)).tilled).toBe(true)
  await page.getByTestId('slot-3').tap()
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toHaveText('ฤดูหนาวปลูกกลางแจ้งไม่ได้ ต้องใช้เรือนกระจก')
  expect((await plot(page, p1)).crop).toBeNull()
})

test('พืชเก็บซ้ำ: เก็บแล้วต้นยังอยู่ ออกผลรอบใหม่ตามวัน — หญ้าเลี้ยงสัตว์ตัดได้หญ้าแห้งเข้าไซโล', async ({ page }, info) => {
  await open(page, '?season=autumn&day=2&time=9:00&weather=sun')
  const [p2, p1] = [cell(1, 0), cell(0, 1)]
  await setPlot(page, p2, { debris: null, tilled: true, wet: true, crop: 'eggplant', stage: 3 }) // มะเขือม่วงสุก (เก็บซ้ำทุก 4 วัน) เก็บด้วยมือ
  await page.getByTestId('btn-stow').tap()
  await aim(page, E)
  await pressUse(page)
  await expect.poll(async () => (await snap(page)).handItem).toEqual({ id: 'eggplant', count: 1 })
  let s = await snap(page)
  expect(s.plots.find((p) => p.id === p2)).toMatchObject({ crop: 'eggplant', regrown: true, growth: 5 })
  expect(s.plots.find((p) => p.id === p2)!.stage).toBeLessThan(3)
  await shot(page, info, 4, '06-regrowth')
  for (let i = 0; i < 3; i++) {
    await setPlot(page, p2, { wet: true })
    await sleep(page)
  }
  expect((await plot(page, p2)).stage).toBeLessThan(3) // 3 วันยังไม่สุก
  await setPlot(page, p2, { wet: true })
  await sleep(page)
  expect(await plot(page, p2)).toMatchObject({ stage: 3, growth: 9 })
  await aim(page, E)
  await pressUse(page)
  await expect.poll(async () => (await snap(page)).handItem).toEqual({ id: 'eggplant', count: 2 })

  // หญ้าเลี้ยงสัตว์: โตแล้วตัดได้หญ้าแห้ง ต้นยังอยู่งอกใหม่ (เคียวอยู่ในกระเป๋า หยิบมาใช้ให้เอง)
  await setPlot(page, p1, { debris: null, tilled: true, crop: 'fodder', growth: 10, stage: 3, wet: false })
  await aim(page, S)
  await pressUse(page)
  await expect(page.getByTestId('toast')).toContainText('ตัดหญ้าได้หญ้าแห้ง (ไซโล 1)')
  s = await snap(page)
  expect(s.hay).toBe(1)
  expect(s.plots.find((p) => p.id === p1)).toMatchObject({ crop: 'fodder', regrown: true, growth: 3 })
  expect(s.handItem).toEqual({ id: 'eggplant', count: 2 }) // หญ้าไม่เข้ากระเป๋า
})

test('เซฟ/โหลดเก็บสถานะไร่ ประตูน้ำ หีบ และไซโล', async ({ page }) => {
  await open(page, '?day=2&time=9:00')
  const [a, b, c] = [cell(1, 0), cell(0, 1), cell(-1, 0)]
  await page.evaluate(async ([a, b, c]) => {
    const g = window.__valley!
    g.setPlot(a, { debris: null, tilled: true, crop: 'radish', growth: 2, stage: 1, wet: true })
    g.setPlot(b, { debris: null, tilled: true, crop: null })
    g.setPlot(c, { debris: 'stone', tilled: false, crop: null })
    await g.saveSlot(2)
  }, [a, b, c])
  await open(page, '')
  await page.evaluate(() => window.__valley!.loadSlot(2))
  const s = await snap(page)
  expect(s.gate).toMatchObject({ repaired: 0 })
  expect(s.plots.find((p) => p.id === a)).toMatchObject({ crop: 'radish', growth: 2 })
  expect(s.plots.find((p) => p.id === b)).toMatchObject({ debris: null, tilled: true })
  expect(s.plots.find((p) => p.id === c)!.debris).toBe('stone')
  expect(s.chest).toEqual(['axe', 'hammer'])
  expect(s.hay).toBe(0)
})
