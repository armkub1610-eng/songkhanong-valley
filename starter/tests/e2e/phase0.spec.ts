// เฟส 0 — เกณฑ์ตรวจรับ Handoff.pdf หน้า 3
import { expect, test } from '@playwright/test'
import { frames, openGame, shot, snap, waitSim } from './helpers'

test('เปิดเกมได้ ไม่มี error และใช้ชิ้นงานจริงผ่าน registry', async ({ page }, info) => {
  const errors = await openGame(page)
  const s = await snap(page)
  expect(s.zone).toBe('z01-farm')
  expect(s.assetModules).toContain('models/buildings')
  expect(s.render.calls).toBeGreaterThan(5)
  await expect(page.getByTestId('zone')).toContainText('สวนกลาง')
  await expect(page.getByTestId('clock')).toHaveText('09:30 น.')
  await shot(page, info, 0, '01-baseline')
  expect(errors, errors.join('\n')).toEqual([])
})

test('เดินได้และชนสิ่งกีดขวาง', async ({ page }) => {
  await openGame(page)
  const house = (await page.evaluate(() => window.__valley!.objects())).house
  const startZ = house.z + house.size.depth / 2 + 1.6
  await page.evaluate(([x, z]) => {
    window.__valley!.teleport(x, z)
    window.__valley!.setCamera(0, 0.72, 7.35) // กล้องอยู่ทางใต้ → W = เดินขึ้นเหนือเข้าหาบ้าน
  }, [house.x, startZ])
  await page.keyboard.down('KeyW')
  await waitSim(page, 0.4)
  const moving = await snap(page)
  expect(moving.player.z).toBeLessThan(startZ - 0.3) // เดินได้จริง
  await waitSim(page, 2.5)
  await page.keyboard.up('KeyW')
  const s = await snap(page)
  const wall = house.z + house.size.depth / 2
  expect(s.player.z).toBeGreaterThan(wall + 0.2) // ไม่ทะลุผนังบ้าน
  expect(s.player.z).toBeLessThan(wall + 0.45) // ชิดผนังพอดีรัศมีตัว
  // เดินเฉียงเข้าผนัง: ไถลไปตามผนังได้
  await page.keyboard.down('KeyW')
  await page.keyboard.down('KeyD')
  await waitSim(page, 0.4)
  await page.keyboard.up('KeyW')
  await page.keyboard.up('KeyD')
  const slid = await snap(page)
  expect(slid.player.x).toBeGreaterThan(s.player.x + 0.25)
  expect(slid.player.x).toBeLessThan(house.x + house.size.width / 2) // ยังอยู่หน้าผนัง ไม่เลยมุมบ้าน
  expect(slid.player.z).toBeGreaterThan(wall + 0.2)
})

test('เดินลงคลองและออกนอกโซนไม่ได้', async ({ page }) => {
  await openGame(page)
  await page.evaluate(() => {
    window.__valley!.teleport(6.5, 3)
    window.__valley!.setCamera(-Math.PI / 2, 0.72, 7.35) // W = เดินไปทางตะวันออก (+x) เข้าหาคลอง
  })
  await page.keyboard.down('KeyW')
  await page.keyboard.down('ShiftLeft')
  await waitSim(page, 2)
  await page.keyboard.up('KeyW')
  await page.keyboard.up('ShiftLeft')
  const s = await snap(page)
  expect(s.player.x).toBeGreaterThan(7)
  expect(s.player.x).toBeLessThan(8) // ขอบคลองอยู่ที่ x = 8
})

test('กล้องไม่ทะลุกำแพง ซูมและรีเซ็ตได้', async ({ page }, info) => {
  await openGame(page)
  const house = (await page.evaluate(() => window.__valley!.objects())).house
  const back = house.z - house.size.depth / 2
  await page.evaluate(([x, z]) => {
    window.__valley!.teleport(x, z)
    window.__valley!.setCamera(0, 0.5, 7.35) // กล้องควรอยู่ทางใต้ = ในตัวบ้าน
  }, [house.x, back - 0.9])
  await waitSim(page, 0.5)
  const s = await snap(page)
  expect(s.camera.occluded).toBe(true)
  expect(s.camera.distance).toBeLessThan(s.camera.zoom - 1)
  expect(s.camera.z).toBeLessThan(back) // กล้องอยู่หน้าผนัง ไม่จมเข้าไปในบ้าน
  await shot(page, info, 0, '02-camera-wall')

  // ซูม
  await page.evaluate(() => window.__valley!.teleport(0, 5))
  await page.getByTestId('reset').click()
  await waitSim(page, 0.6)
  const base = await snap(page)
  expect(base.camera.zoom).toBeCloseTo(7.35, 5)
  for (let i = 0; i < 8; i++) await page.getByTestId('zoom-in').click()
  expect((await snap(page)).camera.zoom).toBeCloseTo(3.4, 5) // ขอบล่าง
  for (let i = 0; i < 12; i++) await page.getByTestId('zoom-out').click()
  expect((await snap(page)).camera.zoom).toBeCloseTo(16, 5) // ขอบบน
  await page.evaluate(() => window.__valley!.setCamera(2, 1.1, 12))
  await page.keyboard.press('KeyR')
  const reset = await snap(page)
  expect(reset.camera.zoom).toBeCloseTo(7.35, 5)
  expect(reset.camera.yaw).toBeCloseTo(0.6, 5)
  expect(reset.camera.pitch).toBeCloseTo(0.72, 5)
})

test('ป้ายไทยตรงตำแหน่งหลัง resize', async ({ page }, info) => {
  await openGame(page)
  await page.evaluate(() => window.__valley!.teleport(-6, -2))
  await waitSim(page, 1.2)
  const check = async () => {
    const labels = await page.evaluate(() => window.__valley!.labelCheck())
    const house = labels.find((l) => l.key === 'house')!
    expect(house.text).toBe('บ้านปู่')
    expect(house.visible).toBe(true)
    for (const l of labels.filter((x) => x.visible)) {
      expect(Math.abs(l.domX - l.wantX)).toBeLessThan(6)
      expect(Math.abs(l.domY - l.wantY)).toBeLessThan(6)
    }
    return house
  }
  const before = await check()
  const vp = page.viewportSize()!
  await page.setViewportSize({ width: Math.round(vp.width * 0.8), height: Math.round(vp.height * 0.85) })
  await waitSim(page, 0.3)
  const after = await check()
  expect(Math.abs(after.domX - before.domX) + Math.abs(after.domY - before.domY)).toBeGreaterThan(5)
  const box = await page.locator('[data-label="house"]').boundingBox()
  expect(box!.x + box!.width / 2).toBeCloseTo(after.domX, 0)
  await shot(page, info, 0, '03-labels-after-resize')
  await page.setViewportSize(vp)
})

test('น้ำเคลื่อนไหว และแสงเปลี่ยนตามเวลา', async ({ page }, info) => {
  await openGame(page)
  const a = await snap(page)
  await page.waitForTimeout(700)
  const b = await snap(page)
  expect(b.water.time).toBeGreaterThan(a.water.time)
  expect(b.water.level).not.toBe(a.water.level)

  const time = page.getByTestId('time')
  await time.fill('12')
  await expect(page.getByTestId('clock')).toHaveText('12:00 น.')
  await frames(page)
  const noon = await snap(page)
  expect(noon.light.sun).toBeCloseTo(2, 5)
  expect(noon.light.hemi).toBeCloseTo(1.75, 5)
  await shot(page, info, 0, '04-noon')
  await time.fill('18.25')
  await frames(page)
  const dusk = await snap(page)
  expect(dusk.light.sun).toBeLessThan(noon.light.sun)
  expect(dusk.light.sun).toBeGreaterThan(0)
  await page.waitForTimeout(200)
  await shot(page, info, 0, '05-dusk')
  await time.fill('22')
  await frames(page)
  const night = await snap(page)
  expect(night.light.sun).toBe(0)
  expect(night.light.hemi).toBeLessThan(0.4)
  await page.waitForTimeout(200)
  await shot(page, info, 0, '06-night')
})

test('สลับดินแห้ง/เปียก และสร้างแปลงใหม่เฉพาะเมื่อสถานะเปลี่ยน', async ({ page }, info) => {
  await openGame(page)
  await page.evaluate(() => {
    window.__valley!.teleport(-1, 0.2)
    window.__valley!.setCamera(0.6, 0.9, 5)
  })
  await expect.poll(async () => (await snap(page)).selected).toBe('p1')
  const before = (await snap(page)).plots.find((p) => p.id === 'p1')!
  expect(before.wet).toBe(false)
  await expect(page.getByTestId('plot')).toContainText('พริก')
  await expect(page.getByTestId('plot')).toContainText('ดินแห้ง')
  await shot(page, info, 0, '07-plot-dry')

  await page.getByTestId('water').click()
  const wet = (await snap(page)).plots.find((p) => p.id === 'p1')!
  expect(wet.wet).toBe(true)
  expect(wet.rebuilds).toBe(before.rebuilds + 1)
  await expect(page.locator('[data-label="plot:p1"]')).toContainText('ดินเปียก')
  await expect(page.getByTestId('water')).toHaveText('ทำให้แห้ง')
  await page.waitForTimeout(300)
  await shot(page, info, 0, '08-plot-wet')
  expect((await snap(page)).plots.find((p) => p.id === 'p1')!.rebuilds).toBe(wet.rebuilds) // เฟรมเฉย ๆ ไม่สร้างใหม่

  await page.keyboard.press('KeyE') // คีย์บอร์ดสลับกลับ
  expect((await snap(page)).plots.find((p) => p.id === 'p1')!.wet).toBe(false)

  // แปลงว่าง: พรวนได้
  await page.evaluate(() => window.__valley!.teleport(-1, 2.9))
  await expect.poll(async () => (await snap(page)).selected).toBe('p4')
  await page.getByTestId('till').click()
  expect((await snap(page)).plots.find((p) => p.id === 'p4')!.tilled).toBe(true)
  await expect(page.getByTestId('plot')).toContainText('ดินพรวนแล้ว')
})

test('คุณภาพภาพ: pixel ratio 0.65 / 1 / 1.35 และปิดเงาระดับต่ำ', async ({ page }, info) => {
  const errors = await openGame(page)
  const q = page.getByTestId('quality')
  const css = await page.evaluate(() => document.querySelector('canvas')!.clientWidth)
  for (const [value, ratio, shadows] of [
    ['low', 0.65, false],
    ['mid', 1, true],
    ['high', 1.35, true],
  ] as const) {
    await q.selectOption(value)
    await page.waitForTimeout(250)
    const s = await snap(page)
    expect(s.quality).toBe(value)
    expect(s.pixelRatio).toBe(ratio)
    expect(s.shadows).toBe(shadows)
    const width = await page.evaluate(() => document.querySelector('canvas')!.width)
    expect(width).toBe(Math.floor(css * ratio))
    await shot(page, info, 0, `09-quality-${value}`)
  }
  expect(errors).toEqual([])
})

test('พารามิเตอร์ดีบักใน URL', async ({ page }) => {
  await openGame(page, '?time=20:30&quality=low')
  const s = await snap(page)
  expect(s.hour).toBe(20.5)
  expect(s.quality).toBe('low')
})
