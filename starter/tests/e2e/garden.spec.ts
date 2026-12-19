// เกณฑ์ตรวจรับของสวนกลาง (Handoff.pdf หน้า 3 + START_PROMPT ข้อ C) บนจอ 3 ขนาด
import { expect, test, type Page } from '@playwright/test'
import path from 'node:path'
import { frames, openGame, shotsRoot, snap, waitSim } from './helpers'

const shot = (page: Page, project: string, name: string) =>
  page.screenshot({ path: path.join(shotsRoot, 'parity', `starter-${project}-${name}.png`) })

const teleport = (page: Page, x: number, z: number) => page.evaluate(([px, pz]) => window.__valley!.teleport(px, pz), [x, z])

async function hold(page: Page, key: string, seconds: number) {
  await page.keyboard.down(key)
  await waitSim(page, seconds)
  await page.keyboard.up(key)
  await waitSim(page, 0.4)
}

test('เปิดเกมได้ ไม่มี error ทุกชิ้นเป็นของจริง ไม่มีกล่องชั่วคราว', async ({ page }, info) => {
  const errors = await openGame(page, '?time=07:05')
  const s = await snap(page)
  expect(errors).toEqual([])
  expect(s.zone).toBe('z01-farm')
  expect(s.missingAssets).toEqual([])
  expect(s.assetModules).toEqual(expect.arrayContaining(['models/characters', 'art/flowers', 'art/animals']))
  expect(s.player.x).toBeCloseTo(0, 1)
  expect(s.player.z).toBeCloseTo(6, 1)
  await frames(page, 3)
  await shot(page, info.project.name, 'start')
})

test('เดินได้ ชนคลอง ชนบ้าน และออกนอกสวนไม่ได้', async ({ page }) => {
  await openGame(page)
  const before = await snap(page)
  await hold(page, 'KeyW', 1.2)
  const walked = await snap(page)
  expect(walked.player.z).toBeLessThan(before.player.z - 1.5) // เดินไปทางบ้านปู่ (−Z)

  await teleport(page, 1.2, 5)
  await hold(page, 'KeyD', 1.5)
  expect((await snap(page)).player.x).toBeLessThan(2.2) // ริมตลิ่งคลอง

  await teleport(page, 0, -6.4)
  await hold(page, 'KeyW', 1.5)
  expect((await snap(page)).player.z).toBeGreaterThan(-7.6) // ใต้ถุนบ้านปู่

  await teleport(page, -8.2, 3)
  await hold(page, 'KeyA', 1.5)
  expect((await snap(page)).player.x).toBeGreaterThan(-9.5) // ดงมะพร้าว
})

test('กล้องแบบต้นฉบับ: ซูม รีเซ็ต และไม่ทะลุบ้าน', async ({ page }) => {
  await openGame(page)
  const start = await snap(page)
  expect(start.camera.zoom).toBeCloseTo(7.35, 5)
  expect(start.camera.yaw).toBe(0)
  expect(start.camera.z).toBeGreaterThan(start.player.z + 5) // กล้องอยู่ด้านหลังผู้เล่น มองไปทางบ้าน

  await page.getByTestId('zoom-in').click()
  await page.getByTestId('zoom-in').click()
  await frames(page, 3)
  expect((await snap(page)).camera.zoom).toBeLessThan(5)
  await expect(page.getByTestId('zoom')).not.toHaveText('100%')
  for (let i = 0; i < 12; i++) await page.getByTestId('zoom-in').click()
  expect((await snap(page)).camera.zoom).toBeCloseTo(3.4, 5)
  for (let i = 0; i < 12; i++) await page.getByTestId('zoom-out').click()
  expect((await snap(page)).camera.zoom).toBeCloseTo(16, 5)
  await page.getByTestId('reset').click()
  await frames(page, 3)
  expect((await snap(page)).camera.zoom).toBeCloseTo(7.35, 5)
  await expect(page.getByTestId('zoom')).toHaveText('100%')

  // หมุนกล้องไปอยู่ฝั่งบ้าน: ray จากผู้เล่นชนตัวเรือน กล้องต้องร่นเข้ามา
  await teleport(page, 1, -6.9)
  await page.evaluate(() => window.__valley!.setCamera(Math.PI, 0.3052, 7.35))
  await waitSim(page, 0.5)
  const blocked = await snap(page)
  expect(blocked.camera.occluded).toBe(true)
  expect(blocked.camera.distance).toBeLessThan(6)
  expect(blocked.camera.z).toBeGreaterThan(-7.9) // ยังอยู่หน้าผนังบ้าน
})

test('ป้ายไทยขึ้นเมื่อเข้าใกล้ และตรงตำแหน่งหลัง resize', async ({ page }, info) => {
  await openGame(page)
  const natee = page.locator('[data-label="natee"]')
  await expect(natee).toBeHidden() // ผู้เล่นเริ่มห่างนที 5.9 ม. (เกินระยะ 3.2 ม.)
  await teleport(page, 0.6, 2.2)
  await frames(page, 3)
  await expect(natee).toBeVisible()
  await expect(natee).toHaveText('นที')
  await expect(page.locator('[data-label="sign:pier"]')).toHaveText('ท่าตกปลา')

  const size = page.viewportSize()!
  await page.setViewportSize({ width: size.width - 60, height: size.height - 40 })
  await frames(page, 4)
  const rows = await page.evaluate(() => window.__valley!.labelCheck())
  const visible = rows.filter((r) => r.visible)
  expect(visible.length).toBeGreaterThan(0)
  for (const r of visible) {
    expect(Math.abs(r.domX - r.wantX), r.key).toBeLessThan(1.5)
    expect(Math.abs(r.domY - r.wantY), r.key).toBeLessThan(1.5)
  }
  await shot(page, info.project.name, 'labels')
})

test('น้ำเคลื่อนไหว แสงและน้ำขึ้นลงเปลี่ยนตามเวลา (สูตรต้นฉบับ)', async ({ page }, info) => {
  await openGame(page, '?time=12:00')
  const a = await snap(page)
  await waitSim(page, 0.5)
  const b = await snap(page)
  expect(b.water.time).toBeGreaterThan(a.water.time)
  expect(b.light.day).toBe(1)
  expect(b.light.sun).toBeCloseTo(2.25, 5)
  expect(b.light.hemi).toBeCloseTo(2.06, 5)

  await page.evaluate(() => window.__valley!.setHour(17.5))
  await frames(page, 2)
  const dusk = await snap(page)
  expect(dusk.light.sun).toBeLessThan(b.light.sun)
  expect(dusk.light.sun).toBeGreaterThan(0.225)
  await shot(page, info.project.name, 'dusk')

  await page.evaluate(() => window.__valley!.setHour(22))
  await frames(page, 2)
  const night = await snap(page)
  expect(night.light.sun).toBeCloseTo(0.225, 5)
  expect(night.light.hemi).toBeCloseTo(0.728, 5)
  await shot(page, info.project.name, 'night')

  await page.evaluate(() => window.__valley!.setHour(11)) // น้ำขึ้นสูงสุด
  await frames(page, 2)
  const high = (await snap(page)).water.level
  await page.evaluate(() => window.__valley!.setHour(5)) // น้ำลงต่ำสุด
  await frames(page, 2)
  const low = (await snap(page)).water.level
  expect(high - low).toBeGreaterThan(0.1)
})

test('เลือกแปลง พรวนด้วยจอบ รดด้วยบัว และสร้างต้นใหม่เฉพาะเมื่อสถานะเปลี่ยน', async ({ page }, info) => {
  await openGame(page)
  await teleport(page, -5.1, 6.9) // หน้าแปลง 3 (ว่าง)
  await waitSim(page, 0.4)
  let s = await snap(page)
  expect(s.selected).toBe('p3')
  const p3 = () => snap(page).then((x) => x.plots.find((p) => p.id === 'p3')!)
  const base = await p3()
  expect(base.crop).toBeNull()

  await page.getByTestId('tool-hoe').click()
  await expect(page.getByTestId('act')).toContainText('พรวนดิน')
  await page.getByTestId('act').click()
  await frames(page, 2)
  expect((await p3()).tilled).toBe(true)
  expect((await p3()).rebuilds).toBe(base.rebuilds + 1)

  await page.keyboard.press('Digit3') // บัวรดน้ำ
  s = await snap(page)
  expect(s.tool).toBe('can')
  await expect(page.getByTestId('act')).toContainText('รดน้ำ')
  await page.keyboard.press('KeyE')
  await frames(page, 2)
  expect((await p3()).wet).toBe(true)
  expect((await p3()).rebuilds).toBe(base.rebuilds + 2)
  await shot(page, info.project.name, 'plot-wet')

  await waitSim(page, 0.6) // ไม่มีอะไรเปลี่ยน → ไม่สร้างใหม่
  expect((await p3()).rebuilds).toBe(base.rebuilds + 2)
  await page.getByTestId('act').click()
  await frames(page, 2)
  expect((await p3()).wet).toBe(false)

  await page.getByTestId('tool-sickle').click() // ยังไม่มีงานให้เคียว → ไม่มีปุ่มทำงาน
  await expect(page.getByTestId('act')).toBeHidden()
})

test('คุณภาพภาพ: pixel ratio 0.65 / 1 / 1.35 และปิดเงาระดับต่ำ', async ({ page }, info) => {
  await openGame(page)
  await page.getByTestId('menu').click()
  const expected = { low: [0.65, false], mid: [1, true], high: [1.35, true] } as const
  for (const q of ['low', 'mid', 'high'] as const) {
    await page.getByTestId('quality').selectOption(q)
    await frames(page, 2)
    const s = await snap(page)
    expect(s.quality).toBe(q)
    expect(s.pixelRatio).toBeCloseTo(expected[q][0], 5)
    expect(s.shadows).toBe(expected[q][1])
  }
  await page.getByTestId('menu').click()
  await page.evaluate(() => window.__valley!.setQuality('low'))
  await frames(page, 2)
  await shot(page, info.project.name, 'quality-low')
})

test('HUD จัดแบบต้นฉบับ: สถานะซ้ายบน เมนูขวาบน เครื่องมือล่างกลาง ซูมขวาล่าง ไม่ทับกัน', async ({ page }) => {
  await openGame(page)
  const { width, height } = page.viewportSize()!
  const box = async (sel: string) => (await page.locator(sel).boundingBox())!
  const status = await box('.hud-status')
  const menu = await box('.hud-menu')
  const tools = await box('.hud-tools')
  const zoom = await box('.hud-zoom')

  expect(status.x).toBeLessThan(40)
  expect(status.y).toBeLessThan(40)
  expect(menu.x + menu.width).toBeGreaterThan(width - 40)
  expect(menu.y).toBeLessThan(40)
  expect(tools.y + tools.height).toBeGreaterThan(height - 40)
  expect(Math.abs(tools.x + tools.width / 2 - width / 2)).toBeLessThan(4)
  expect(zoom.x + zoom.width).toBeGreaterThan(width - 40)
  expect(zoom.y).toBeGreaterThan(height / 2)

  const overlap = (a: typeof status, b: typeof status) =>
    a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
  expect(overlap(status, menu)).toBe(false)
  expect(overlap(tools, zoom)).toBe(false)
  expect(overlap(status, tools)).toBe(false)

  await expect(page.getByTestId('status')).toContainText('สวนกลาง')
  await expect(page.getByTestId('status')).toContainText('ใบไม้ผลิ')
  await expect(page.getByTestId('status')).toContainText('เค็ม 35‰')
  for (const [id, name] of [['hoe', 'จอบ'], ['seed', 'เมล็ด'], ['can', 'บัวรดน้ำ'], ['sickle', 'เคียว']]) {
    const b = page.getByTestId(`tool-${id}`)
    await expect(b).toContainText(name)
    const r = (await b.boundingBox())!
    expect(r.height).toBeGreaterThanOrEqual(48)
    expect(r.width).toBeGreaterThanOrEqual(48)
  }
  // แผงทดสอบอยู่ในโหมด debug เท่านั้น
  await page.getByTestId('menu').click()
  await expect(page.getByTestId('sheet')).toBeVisible()
  await expect(page.getByTestId('time')).toHaveCount(0)
})

test('โหมด debug แสดงแผงทดสอบในเมนู', async ({ page }) => {
  await openGame(page, '?debug=1')
  await page.getByTestId('menu').click()
  await expect(page.getByTestId('time')).toBeVisible()
  await page.getByTestId('time').fill('20')
  await frames(page, 2)
  expect((await snap(page)).hour).toBe(20)
  await expect(page.getByTestId('stats')).toContainText('draw')
})
