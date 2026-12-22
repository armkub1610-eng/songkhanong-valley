// เล่นตั้งแต่เกมใหม่จนจบวันที่ 3 (docs/GAME_V5.md ข้อ 7) ด้วยปุ่มจริง: เปิดเรื่อง ปลูก รด นอน ส่งของ ได้เงิน แผนที่ จดหมาย
import { expect, test, type Page } from '@playwright/test'
import { aimCell, atSpot, nameAll, openGame, pickTool, snap } from './helpers'

test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-landscape', 'จอมือถือแนวนอน'))
const game = (page: Page) => page.evaluate(() => window.__valley!.gameState())
const step = async (page: Page) => (await game(page)).life.opening.step
async function use(page: Page) {
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).using, { timeout: 30_000 }).toBeNull()
}
/** กดอ่านบทจนกล่องปิด */
async function read(page: Page) {
  const box = page.getByTestId('dialogue')
  await expect(box).toBeVisible()
  await expect(async () => {
    if (await box.isVisible()) await box.click({ timeout: 500 })
    await expect(box).toBeHidden({ timeout: 100 })
  }).toPass({ timeout: 40_000 })
}
async function talkAtHouse(page: Page) {
  await page.evaluate(() => window.__valley!.teleport(0.6, 2.6, 2))
  await expect.poll(async () => (await snap(page)).target?.kind).toBe('npc')
  await page.getByTestId('btn-use').click()
}
/** นอนด้วยสมุดข้างเตียง */
async function sleep(page: Page, day: number) {
  await atSpot(page, 'home', 0, 0.8)
  await page.getByTestId('btn-use').tap()
  await page.getByTestId('bed-save-1').tap()
  await expect.poll(async () => (await snap(page)).clock.day, { timeout: 30_000 }).toBe(day)
  if ((await snap(page)).panel) await page.getByTestId('panel-close').tap()
}

test('เกมใหม่ → จบวันที่ 3: บทสอนครบทุกขั้น พืชโต ขายของได้เงิน เซฟแล้วโหลดกลับได้', async ({ page }) => {
  test.setTimeout(240_000)
  page.setDefaultTimeout(20_000)
  const id = (x: string) => page.getByTestId(x)
  const errors = await openGame(page, '?title=1&weather=sun', '')
  await id('title-start').click()
  await id('title-new').click()
  await id('name-player').fill('มินท์')
  await nameAll(page)
  await id('intro-skip').click()
  await id('promise-1').click()
  await id('intro-skip').click()

  // ---- วันที่ 1: นายก ลุงสอน ไถ หว่าน รด ----
  await talkAtHouse(page)
  await read(page)
  expect((await game(page)).life.opening.mayor).toBe(true)
  await expect.poll(async () => (await snap(page)).npcs.some((n) => n.id === 'arunee'), { timeout: 30_000 }).toBe(false)
  await talkAtHouse(page)
  await read(page)
  await id('tutor-yes').click()
  const cells: string[] = []
  await pickTool(page, 'hoe')
  for (let r = 2; r < 5; r++)
    for (let c = 31; c < 34; c++) {
      const cell = await aimCell(page, c, r, 1)
      cells.push(cell)
      if ((await snap(page)).plots.find((p) => p.id === cell)?.debris) await page.evaluate((x) => window.__valley!.setPlot(x, { debris: null }), cell)
      await use(page)
    }
  expect((await game(page)).plots.filter((p) => cells.includes(p.id) && p.tilled)).toHaveLength(9)
  await expect.poll(() => step(page)).toBe(2)
  const seed = (await snap(page)).handItem?.id
  if (!seed?.startsWith('seed:')) await id('slot-3').tap()
  await aimCell(page, 32, 3, 1)
  await id('slot-3').tap()
  await use(page)
  await expect.poll(() => step(page)).toBe(3)
  await pickTool(page, 'can')
  const planted = (await game(page)).plots.filter((p) => p.crop).map((p) => p.id)
  for (const cell of planted) {
    const [c, r] = cell.slice(1).split('-').map(Number)
    await aimCell(page, c, r, 1)
    await use(page)
  }
  await expect.poll(() => step(page)).toBe(4)
  await sleep(page, 2)
  expect((await game(page)).plots.find((p) => p.id === planted[0])).toMatchObject({ crop: 'radish', growth: 1 })

  // ---- วันที่ 2: ส่งของ ได้เงินห้าโมงเย็น ----
  await page.evaluate(() => {
    const g = window.__valley!
    g.setInventory({ ...g.snapshot().inventory, handItem: { id: 'radish', count: 2 } })
  })
  await atSpot(page, 'sell')
  await id('btn-use').tap()
  await expect.poll(async () => (await snap(page)).shipping.box).toEqual([{ id: 'radish', count: 2 }])
  await expect.poll(() => step(page)).toBe(5)
  const money = (await snap(page)).money
  await page.evaluate(() => window.__valley!.setHour(16 + 58 / 60))
  await expect.poll(async () => (await snap(page)).money, { timeout: 60_000 }).toBe(money + 110)
  await sleep(page, 3)

  // ---- วันที่ 3: แผนที่ จดหมาย แล้วเดินเข้าเมืองเอง ----
  await id('btn-map').click()
  await expect(id('map-grid')).toBeVisible()
  await id('panel-close').click()
  await expect.poll(() => step(page)).toBe(6)
  await atSpot(page, 'mailbox', 0, 0.8)
  await id('btn-use').click()
  await expect.poll(() => step(page)).toBe(7)
  await id('panel-close').click()
  await sleep(page, 4) // จบวันที่ 3
  const end = await game(page)
  expect(end.life.opening).toMatchObject({ intro: true, mayor: true, step: 7 })
  expect(end.clock.dayIndex).toBe(3)

  // โหลดช่อง 1 กลับมาได้ค่าเดิม
  await page.reload()
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 60_000 })
  const back = await page.evaluate(async () => {
    await window.__valley!.loadSlot(1)
    return window.__valley!.gameState()
  })
  expect(back.money).toBe(end.money)
  expect(back.clock.dayIndex).toBe(3)
  expect(back.plots.filter((p) => p.crop)).toEqual(end.plots.filter((p) => p.crop))
  expect(errors, errors.join('\n')).toEqual([])
})
