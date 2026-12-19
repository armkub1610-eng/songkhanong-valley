// เฟส 4 — ไร่: เศษซาก พืชทุกฤดู เก็บซ้ำ เหี่ยวเมื่อเปลี่ยนฤดู ระบบน้ำเค็ม หว่าน 3×3 หีบเครื่องมือ (HARVEST_PLAN 6) บนจอมือถือ touch
import { expect, test, type Page } from '@playwright/test'
import { openGame, shot, snap } from './helpers'

test.beforeEach(({}, info) => {
  test.skip(!info.project.use.hasTouch, 'ตัดสินที่จอมือถือแบบ touch')
})

const plot = async (page: Page, id: string) => (await snap(page)).plots.find((p) => p.id === id)!
async function pickTool(page: Page, tool: string) {
  for (let i = 0; i < 6 && (await snap(page)).tool !== tool; i++) await page.getByTestId('btn-tool').tap()
  expect((await snap(page)).tool).toBe(tool)
}
async function pressUse(page: Page) {
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).using, { timeout: 30_000 }).toBeNull()
}
async function goTo(page: Page, x: number, z: number, target: string) {
  await page.evaluate(([px, pz]) => window.__valley!.teleport(px, pz), [x, z])
  await expect.poll(async () => (await snap(page)).target?.id).toBe(target)
}
const sleep = (page: Page) => page.evaluate(() => window.__valley!.sleepNow())

test('ระบบน้ำเค็ม: น้ำขังเค็ม 35‰ รดแล้วไม่โต → เปิดประตูน้ำ → น้ำจืดพอ พืชโต', async ({ page }, info) => {
  const errors = await openGame(page, '?day=2&time=9:00&weather=sun') // วันแดด (ฝนเป็นน้ำจืด จะรดให้เอง)
  await expect(page.getByTestId('tide')).toContainText('เค็ม 35‰') // เห็นความเค็มบนแถบสถานะ
  expect((await snap(page)).gate).toEqual({ open: false, flushed: false, repaired: 0 })
  // ปลูกหัวไชเท้า (ทนเค็มได้ 20‰) แล้วรดด้วยน้ำเค็ม
  await goTo(page, -2, 6.6, 'p1')
  await pickTool(page, 'hoe')
  await pressUse(page)
  await pressUse(page)
  await pickTool(page, 'can')
  await pressUse(page)
  await expect(page.getByTestId('toast')).toHaveText('รดแล้ว แต่น้ำเค็ม 35‰ เกินที่หัวไชเท้าทนได้ วันนี้จะไม่โต')
  await shot(page, info, 4, '01-salty-water')
  await sleep(page)
  expect(await plot(page, 'p1')).toMatchObject({ crop: 'radish', growth: 0, saltDays: 1 })

  // เปิดประตูน้ำที่ประตูน้ำข้างกระท่อมลุงเข่ง
  await page.evaluate(() => window.__valley!.setHour(9))
  await goTo(page, 4.62, -3.6, 'sluice')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toContainText('เปิดประตูน้ำ · น้ำในร่องสวนเค็ม')
  const open = await snap(page)
  expect(open.gate).toMatchObject({ open: true, flushed: true })
  expect(open.salinity).toBeLessThanOrEqual(20)
  await expect(page.getByTestId('tide')).toContainText(`เค็ม ${open.salinity}‰`)
  await shot(page, info, 4, '02-gate-open')
  // รดด้วยน้ำจืดพอ → คืนนี้โต (ถ้าเช้านี้ฝนตกดินจะเปียกเองอยู่แล้ว จึงทำให้แห้งก่อนเพื่อทดสอบการรด)
  await page.evaluate(() => window.__valley!.setPlot('p1', { wet: false, wetSalt: undefined }))
  await goTo(page, -2, 6.6, 'p1')
  await pressUse(page)
  await expect(page.getByTestId('toast')).toHaveText('รดน้ำแล้ว')
  await sleep(page)
  expect(await plot(page, 'p1')).toMatchObject({ growth: 1, saltDays: 0 })
  // ปิดประตูหลังไล่น้ำเค็ม = กักน้ำจืดไว้ 5‰
  await goTo(page, 4.62, -3.6, 'sluice')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toContainText('ปิดประตูน้ำ กักน้ำไว้')
  expect((await snap(page)).salinity).toBeLessThanOrEqual(5)
  expect(errors, errors.join('\n')).toEqual([])
})

test('ช่องรก: หยิบขวาน/ค้อนจากหีบเครื่องมือ เก็บเศษซาก แล้วไถและหว่านทีเดียวหลายช่อง', async ({ page }, info) => {
  test.setTimeout(300_000)
  await openGame(page, '?day=2&time=9:00')
  await page.evaluate(() => window.__valley!.setGate(true))
  let s = await snap(page)
  expect(s.plots.filter((p) => p.debris).map((p) => `${p.id}:${p.debris}`)).toEqual(['p13:weed', 'p14:stone', 'p15:twig', 'p16:weed', 'p17:twig', 'p18:stone'])
  expect(s.chest).toEqual(['axe', 'hammer'])
  // ช่องรกบอกเครื่องมือที่ต้องใช้ และจอบใช้ไม่ได้จนกว่าจะเก็บเศษซาก
  await goTo(page, -6.65, 4.5, 'p14')
  await expect(page.getByTestId('btn-use')).toHaveAttribute('data-icon', 'hammer')
  await pickTool(page, 'hoe')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toHaveText('ลองใช้ค้อน')

  // หีบเครื่องมือที่บ้าน: ช่องเครื่องมือเต็ม ต้องเก็บชิ้นอื่นก่อน
  await goTo(page, 1.9, -6.0, 'chest')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('panel-title')).toHaveText('หีบเครื่องมือ')
  await page.getByTestId('chest-take-axe').tap()
  await expect(page.getByTestId('toast')).toHaveText('ช่องเครื่องมือเต็ม เก็บชิ้นอื่นใส่หีบก่อน')
  await page.getByTestId('chest-store-can').tap()
  await page.getByTestId('chest-take-axe').tap()
  s = await snap(page)
  expect(s.chest.sort()).toEqual(['can', 'hammer'])
  expect([s.inventory.handTool, ...s.inventory.tools].sort()).toEqual(['axe', 'hoe', 'sickle'])
  await shot(page, info, 4, '03-tool-chest')
  await page.getByTestId('panel-close').tap()

  // เคียวตัดวัชพืช ขวานฟันกิ่งไม้ (ได้ไม้)
  await page.getByTestId('btn-stow').tap() // เมล็ดเข้ากระเป๋า มือว่างรับไม้
  await goTo(page, -6.65, 6.3, 'p13')
  await pickTool(page, 'sickle')
  await pressUse(page)
  await expect(page.getByTestId('toast')).toHaveText('เก็บวัชพืชแล้ว')
  await goTo(page, -6.65, 3.0, 'p15')
  await pickTool(page, 'axe')
  await pressUse(page)
  s = await snap(page)
  expect(s.handItem).toEqual({ id: 'wood', count: 1 })
  expect(s.plots.find((p) => p.id === 'p15')!.debris).toBeNull()
  await goTo(page, -6.65, 8.0, 'p16')
  await pickTool(page, 'sickle')
  await pressUse(page)
  // สลับค้อนจากหีบ ทุบหิน
  await goTo(page, 1.9, -6.0, 'chest')
  await page.getByTestId('btn-use').tap()
  await page.getByTestId('chest-store-axe').tap()
  await page.getByTestId('chest-take-hammer').tap()
  await page.getByTestId('panel-close').tap()
  await goTo(page, -6.65, 4.5, 'p14')
  await pickTool(page, 'hammer')
  await pressUse(page)
  await expect(page.getByTestId('toast')).toHaveText('เก็บหินเล็กแล้ว')

  // ไถทั้ง 4 ช่อง แล้วหว่านทีเดียว (3×3 รอบช่องเป้า)
  await pickTool(page, 'hoe')
  for (const [z, id] of [[6.3, 'p13'], [4.5, 'p14'], [3.0, 'p15'], [8.0, 'p16']] as const) {
    await goTo(page, -6.65, z, id)
    await pressUse(page)
    expect((await plot(page, id)).tilled).toBe(true)
  }
  await page.getByTestId('btn-stow').tap() // เก็บไม้
  for (let i = 0; i < 4 && !(await snap(page)).handItem?.id.startsWith('seed:'); i++) await page.getByTestId('btn-item').tap()
  await goTo(page, -6.65, 4.5, 'p14') // ช่องกลาง: รอบตัวมี p13 และ p15
  await pressUse(page)
  await expect(page.getByTestId('toast')).toHaveText('ปลูกหัวไชเท้า 3 ช่อง')
  s = await snap(page)
  expect(['p13', 'p14', 'p15'].every((id) => s.plots.find((p) => p.id === id)!.crop === 'radish')).toBe(true)
  expect(s.plots.find((p) => p.id === 'p16')!.crop).toBeNull() // อยู่นอกระยะ 3×3
  expect(s.handItem).toEqual({ id: 'seed:radish', count: 6 })
  await shot(page, info, 4, '04-sown-3x3')
})

test('เปลี่ยนฤดู: พืชนอกฤดูเหี่ยว ต้องตัดทิ้งด้วยเคียว — ฤดูหนาวปลูกกลางแจ้งไม่ได้', async ({ page }, info) => {
  await openGame(page, '?day=30&time=20:00')
  await page.evaluate(() => {
    const g = window.__valley!
    g.setGate(true)
    g.setPlot('p1', { tilled: true, crop: 'radish', stage: 1, wet: true }) // พืชฤดูใบไม้ผลิ
  })
  await sleep(page)
  let s = await snap(page)
  expect(s.clock).toMatchObject({ season: 'summer', day: 1 })
  expect(s.lastReport!.wilted).toContain('p1')
  expect(s.plots.find((p) => p.id === 'p1')!.withered).toBe(true)
  expect(s.plots.find((p) => p.crop === 'chili')!.withered).toBeFalsy() // พริกเป็นพืชฤดูร้อน อยู่ต่อ
  expect(s.plots.find((p) => p.crop === 'eggplant')!.withered).toBe(true)
  await expect(page.getByTestId('toast')).toContainText('พืชเหี่ยว')
  await goTo(page, -2, 6.6, 'p1')
  await shot(page, info, 4, '05-withered')
  await expect(page.getByTestId('btn-use')).toHaveAttribute('data-icon', 'sickle')
  await pickTool(page, 'sickle')
  await pressUse(page)
  await expect(page.getByTestId('toast')).toHaveText('ตัดหัวไชเท้าที่เหี่ยวทิ้งแล้ว')
  s = await snap(page)
  expect(s.plots.find((p) => p.id === 'p1')).toMatchObject({ crop: null, tilled: false })
  expect(s.handItem?.id).toBe('seed:radish') // ตัดทิ้งไม่ได้ผลผลิต
  // เมล็ดหัวไชเท้าปลูกในฤดูร้อนไม่ได้
  await pickTool(page, 'hoe')
  await pressUse(page)
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toHaveText('หัวไชเท้าไม่ใช่พืชของฤดูนี้')

  await openGame(page, '?season=winter&day=3&time=9:00')
  await goTo(page, -2, 6.6, 'p1')
  await pickTool(page, 'hoe')
  await pressUse(page)
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toHaveText('ฤดูหนาวปลูกกลางแจ้งไม่ได้ ต้องใช้เรือนกระจก')
  expect((await plot(page, 'p1')).crop).toBeNull()
})

test('พืชเก็บซ้ำ: เก็บแล้วต้นยังอยู่ ออกผลรอบใหม่ตามวัน — หญ้าเลี้ยงสัตว์ตัดได้หญ้าแห้งเข้าไซโล', async ({ page }, info) => {
  await openGame(page, '?season=autumn&day=2&time=9:00')
  await page.evaluate(() => window.__valley!.setGate(true))
  await page.getByTestId('btn-stow').tap()
  await goTo(page, -3.55, 6.6, 'p2') // มะเขือม่วงสุก (เก็บซ้ำทุก 4 วัน)
  await pickTool(page, 'sickle')
  await pressUse(page)
  let s = await snap(page)
  expect(s.handItem).toEqual({ id: 'eggplant', count: 1 })
  expect(s.plots.find((p) => p.id === 'p2')).toMatchObject({ crop: 'eggplant', regrown: true, growth: 5 })
  expect(s.plots.find((p) => p.id === 'p2')!.stage).toBeLessThan(3)
  await shot(page, info, 4, '06-regrowth')
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => window.__valley!.setPlot('p2', { wet: true }))
    await sleep(page)
  }
  expect((await plot(page, 'p2')).stage).toBeLessThan(3) // 3 วันยังไม่สุก
  await page.evaluate(() => window.__valley!.setPlot('p2', { wet: true }))
  await sleep(page)
  expect(await plot(page, 'p2')).toMatchObject({ stage: 3, growth: 9 })
  await goTo(page, -3.55, 6.6, 'p2')
  await pressUse(page)
  expect((await snap(page)).handItem).toEqual({ id: 'eggplant', count: 2 })

  // หญ้าเลี้ยงสัตว์: หว่าน → โต → ตัดได้หญ้าแห้ง ต้นยังอยู่งอกใหม่
  await page.evaluate(() => {
    const g = window.__valley!
    g.setPlot('p1', { tilled: true, crop: 'fodder', growth: 10, stage: 3, wet: false })
  })
  await goTo(page, -2, 6.6, 'p1')
  await pressUse(page)
  await expect(page.getByTestId('toast')).toContainText('ตัดหญ้าได้หญ้าแห้ง (ไซโล 1)')
  s = await snap(page)
  expect(s.hay).toBe(1)
  expect(s.plots.find((p) => p.id === 'p1')).toMatchObject({ crop: 'fodder', regrown: true, growth: 3 })
  expect(s.handItem).toEqual({ id: 'eggplant', count: 2 }) // หญ้าไม่เข้ากระเป๋า
})

test('เซฟ/โหลดเก็บสถานะไร่ ประตูน้ำ หีบ และไซโล', async ({ page }) => {
  await openGame(page, '?day=2&time=9:00')
  await page.evaluate(async () => {
    const g = window.__valley!
    g.setGate(true)
    g.setPlot('p1', { tilled: true, crop: 'radish', growth: 2, stage: 1, wet: true, wetSalt: 30, saltDays: 2 })
    g.setPlot('p13', { debris: null, tilled: true })
    await g.saveSlot(2)
  })
  await openGame(page)
  await page.evaluate(() => window.__valley!.loadSlot(2))
  const s = await snap(page)
  expect(s.gate).toMatchObject({ open: true, flushed: true })
  expect(s.plots.find((p) => p.id === 'p1')).toMatchObject({ crop: 'radish', growth: 2, wetSalt: 30, saltDays: 2 })
  expect(s.plots.find((p) => p.id === 'p13')).toMatchObject({ debris: null, tilled: true })
  expect(s.plots.find((p) => p.id === 'p14')!.debris).toBe('stone')
  expect(s.chest).toEqual(['axe', 'hammer'])
})
