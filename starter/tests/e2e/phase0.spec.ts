// เฟส 0 — เกณฑ์ตรวจรับ Handoff.pdf หน้า 3 บนฉากสวนกลางแบบเกมต้นฉบับ
import { expect, test } from '@playwright/test'
import { frames, openGame, shot, snap, waitSim } from './helpers'

const plot = async (page: Parameters<typeof snap>[0], id: string) => (await snap(page)).plots.find((p) => p.id === id)!

test('เปิดเกมได้ ไม่มี error ใช้ชิ้นงานผ่าน registry', async ({ page }, info) => {
  const errors = await openGame(page)
  const s = await snap(page)
  expect(s.zone).toBe('z01-farm')
  expect(s.legacyPlayer).toBe(true)
  // ชิ้นที่ยังรอฝั่งกราฟิก: เศษซากในช่องรก (วัชพืช หิน กิ่งไม้) — นอกนั้นต้องมีของจริงครบ
  const pending = ['nature/weed', 'nature/rock', 'nature/twig', 'seeds/radish'] // seeds: ภาพซองเมล็ดบนปุ่มสลับของ
  expect(s.missingAssets.map((m) => `${m.category}/${m.id}`).filter((id) => !pending.includes(id))).toEqual([])
  expect(s.render.calls).toBeGreaterThan(20)
  await expect(page.getByTestId('clock')).toHaveText(/^06:\d\d$/) // ตื่น 06:00 แล้วเวลาเดินต่อ
  await expect(page.getByTestId('debug')).toHaveCount(0) // แผงทดสอบอยู่ในโหมด debug เท่านั้น
  const status = (await page.getByTestId('status').boundingBox())!
  expect(status.x).toBeLessThan(40)
  expect(status.y).toBeLessThan(40) // แถบสถานะซ้ายบน
  await shot(page, info, 0, '01-baseline')
  expect(errors, errors.join('\n')).toEqual([])
})

test('เดินได้และชนสิ่งกีดขวาง', async ({ page }) => {
  await openGame(page)
  await page.evaluate(() => {
    window.__valley!.teleport(0, -5)
    window.__valley!.setCamera(0, 0, 7.35) // กล้องอยู่ทางใต้ → W = เดินขึ้นเหนือเข้าหาบ้านปู่
  })
  await page.keyboard.down('KeyW')
  await waitSim(page, 0.3)
  expect((await snap(page)).player.z).toBeLessThan(-5.4) // เดินได้จริง
  await waitSim(page, 2)
  await page.keyboard.up('KeyW')
  const s = await snap(page)
  expect(s.player.z).toBeGreaterThan(-7.3 + 0.2) // ไม่ทะลุเข้าใต้ถุนบ้าน (ขอบ z = −7.3)
  expect(s.player.z).toBeLessThan(-6.8)
  // เดินเฉียงเข้าผนัง: ไถลไปตามผนังได้
  await page.keyboard.down('KeyW')
  await page.keyboard.down('KeyD')
  await waitSim(page, 0.5)
  await page.keyboard.up('KeyW')
  await page.keyboard.up('KeyD')
  const slid = await snap(page)
  expect(slid.player.x).toBeGreaterThan(s.player.x + 0.4)
  expect(slid.player.z).toBeGreaterThan(-7.3 + 0.2)
})

test('เดินลงคลองและออกนอกโซนไม่ได้', async ({ page }) => {
  await openGame(page)
  await page.evaluate(() => {
    window.__valley!.teleport(0.5, 3)
    window.__valley!.setCamera(-Math.PI / 2, 0, 7.35) // W = เดินไปทางตะวันออก (+x) เข้าหาคลอง
  })
  await page.keyboard.down('KeyW')
  await page.keyboard.down('ShiftLeft')
  await waitSim(page, 1.5)
  await page.keyboard.up('KeyW')
  await page.keyboard.up('ShiftLeft')
  const s = await snap(page)
  expect(s.player.x).toBeGreaterThan(1.5)
  expect(s.player.x).toBeLessThan(2.1) // ตลิ่งอยู่ที่ x = 2.1
  // ขอบโซนตะวันตก x = −9
  await page.evaluate(() => {
    window.__valley!.teleport(-8, 5.5) // นอกช่องทางออกไปเนินไผ่ (z 0–4) ขอบโซนต้องกั้นไว้
    window.__valley!.setCamera(Math.PI / 2, 0, 7.35) // W = ไปทางตะวันตก
  })
  await page.keyboard.down('KeyW')
  await waitSim(page, 1.5)
  await page.keyboard.up('KeyW')
  const w = await snap(page)
  expect(w.player.x).toBeLessThan(-8.4)
  expect(w.player.x).toBeGreaterThan(-9)
})

test('กล้องไม่ทะลุกำแพง ซูมและรีเซ็ตได้', async ({ page }, info) => {
  await openGame(page)
  await page.evaluate(() => {
    window.__valley!.teleport(-3.2, -9.5) // ทางเดินข้างบ้านปู่ (ผนังบ้านอยู่ที่ x = −0.9)
    window.__valley!.setCamera(Math.PI / 2, 0, 7.35) // กล้องควรอยู่ทางตะวันออก = ในตัวบ้าน
  })
  await waitSim(page, 0.5)
  const s = await snap(page)
  expect(s.camera.occluded).toBe(true)
  expect(s.camera.distance).toBeLessThan(s.camera.zoom - 3)
  expect(s.camera.x).toBeLessThan(-0.9) // กล้องอยู่หน้าผนัง ไม่จมเข้าไปในบ้าน
  await shot(page, info, 0, '02-camera-wall')

  await page.evaluate(() => window.__valley!.teleport(0, 6))
  await page.keyboard.press('KeyR')
  await waitSim(page, 0.6)
  const base = await snap(page)
  expect(base.camera.zoom).toBeCloseTo(7.35, 5)
  expect(base.camera.pitch).toBeCloseTo(Math.atan(0.315), 3) // มุมก้มฐานของต้นฉบับ
  await page.evaluate(() => window.__valley!.zoomBy(0.2))
  expect((await snap(page)).camera.zoom).toBeCloseTo(3.4, 5) // ขอบล่าง
  await page.evaluate(() => window.__valley!.zoomBy(10))
  expect((await snap(page)).camera.zoom).toBeCloseTo(16, 5) // ขอบบน
  await page.evaluate(() => window.__valley!.setCamera(2, 0.5, 12))
  await page.keyboard.press('KeyR')
  const reset = await snap(page)
  expect(reset.camera.zoom).toBeCloseTo(7.35, 5)
  expect(reset.camera.yaw).toBe(0)
  expect(reset.camera.tilt).toBe(0)
})

test('ป้ายไทยตรงตำแหน่งหลัง resize', async ({ page }, info) => {
  await openGame(page, '?time=17:00&weather=sun')
  await page.evaluate(() => window.__valley!.teleport(-4.6, 1.8)) // ใกล้มะปราง (ป้ายแสดงในระยะ 3.2)
  await waitSim(page, 0.8)
  const check = async () => {
    const labels = await page.evaluate(() => window.__valley!.labelCheck())
    const label = labels.find((l) => l.key === 'maprang')!
    expect(label.text).toBe('มะปราง')
    expect(label.visible).toBe(true)
    for (const l of labels.filter((x) => x.visible)) {
      expect(Math.abs(l.domX - l.wantX)).toBeLessThan(6)
      expect(Math.abs(l.domY - l.wantY)).toBeLessThan(6)
    }
    return label
  }
  const before = await check()
  const vp = page.viewportSize()!
  await page.setViewportSize({ width: Math.round(vp.width * 0.8), height: Math.round(vp.height * 0.85) })
  await waitSim(page, 0.3)
  const after = await check()
  expect(Math.abs(after.domX - before.domX) + Math.abs(after.domY - before.domY)).toBeGreaterThan(5)
  const box = await page.locator('[data-label="npc:maprang"]').boundingBox()
  expect(box!.x + box!.width / 2).toBeCloseTo(after.domX, 0)
  await shot(page, info, 0, '03-labels-after-resize')
  await page.setViewportSize(vp)
})

test('น้ำเคลื่อนไหว และแสงเปลี่ยนตามเวลา', async ({ page }, info) => {
  await openGame(page, '?debug=1')
  await expect(page.getByTestId('debug')).toBeVisible()
  const a = await snap(page)
  await frames(page, 3)
  const b = await snap(page)
  expect(b.water.time).toBeGreaterThan(a.water.time)
  expect(b.water.level).not.toBe(a.water.level)

  const time = page.getByTestId('time')
  await time.fill('12')
  await expect(page.getByTestId('clock')).toHaveText('12:00')
  await expect(page.getByTestId('tide')).toContainText('น้ำสูง')
  await frames(page)
  const noon = await snap(page)
  expect(noon.light.sun).toBeCloseTo(2.25, 5)
  expect(noon.light.hemi).toBeCloseTo(2.06, 5)
  expect(noon.water.level).toBeGreaterThan(b.water.level) // น้ำขึ้นตอนสาย
  await shot(page, info, 0, '04-noon')
  await time.fill('17.75')
  await frames(page)
  const dusk = await snap(page)
  expect(dusk.light.sun).toBeLessThan(noon.light.sun)
  expect(dusk.light.sun).toBeGreaterThan(0.3)
  await page.waitForTimeout(200)
  await shot(page, info, 0, '05-dusk')
  await time.fill('22')
  await frames(page)
  const night = await snap(page)
  expect(night.light.sun).toBeCloseTo(0.225, 5)
  expect(night.light.hemi).toBeCloseTo(0.728, 5)
  await page.waitForTimeout(200)
  await shot(page, info, 0, '06-night')
})

test('สลับดินแห้ง/เปียก และสร้างแปลงใหม่เฉพาะเมื่อสถานะเปลี่ยน (คีย์บอร์ด)', async ({ page }, info) => {
  await openGame(page)
  await page.evaluate(() => {
    window.__valley!.setPlot('p1', { tilled: true, crop: 'chili', stage: 1, wet: false }) // ต้นอ่อนในดินแห้ง
    window.__valley!.setGate(true) // เปิดประตูน้ำ: น้ำในร่องสวนจืดพอรด
    window.__valley!.teleport(-2, 6.6)
  })
  await expect.poll(async () => (await snap(page)).target?.id).toBe('p1')
  const before = await plot(page, 'p1')
  expect(before.wet).toBe(false)
  await shot(page, info, 0, '07-plot-dry')

  await page.keyboard.press('Digit2') // บัวรดน้ำ
  expect((await snap(page)).tool).toBe('can')
  await page.keyboard.press('Space')
  await expect.poll(async () => (await plot(page, 'p1')).wet).toBe(true)
  const wet = await plot(page, 'p1')
  expect(wet.rebuilds).toBe(before.rebuilds + 1)
  await expect(page.getByTestId('toast')).toHaveText('รดน้ำแล้ว')
  await waitSim(page, 0.5)
  await shot(page, info, 0, '08-plot-wet')
  expect((await plot(page, 'p1')).rebuilds).toBe(wet.rebuilds) // เฟรมเฉย ๆ ไม่สร้างใหม่

  await page.evaluate(() => window.__valley!.setPlot('p1', { wet: false })) // กลับเป็นดินแห้ง
  const dry = await plot(page, 'p1')
  expect(dry.wet).toBe(false)
  expect(dry.rebuilds).toBe(wet.rebuilds + 1)
})

test('คุณภาพภาพ: pixel ratio 0.65 / 1 / 1.35 และปิดเงาระดับต่ำ', async ({ page }, info) => {
  const errors = await openGame(page, '?debug=1')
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
  expect(errors, errors.join('\n')).toEqual([])
})

test('พารามิเตอร์ดีบักใน URL และฉากทดลองจากข้อมูลโซน', async ({ page }) => {
  await openGame(page, '?time=20:30&quality=low')
  const s = await snap(page)
  expect(s.hour).toBeGreaterThanOrEqual(20.5) // เวลาเริ่มตาม URL แล้วเดินต่อ
  expect(s.hour).toBeLessThan(21)
  expect(s.quality).toBe('low')
  // โซนที่ไม่มีฉากประกอบสำเร็จรูป: พื้น/น้ำสร้างจากข้อมูล และชิ้นที่ยังไม่มีเป็นกล่องชั่วคราว
  const errors = await openGame(page, '?zone=demo-ridge')
  const d = await snap(page)
  expect(d.zone).toBe('demo-ridge')
  expect(d.missingAssets.map((m) => `${m.category}/${m.id}`)).toEqual(['nature/cassia', 'nature/mango', 'nature/rock', 'seeds/radish'])
  expect(errors, errors.join('\n')).toEqual([])
})
