// ซูม 3 ระดับของฉาก 2D: บีบนิ้ว แตะสองครั้ง ล้อเมาส์ ปุ่ม +/− ในตั้งค่า (docs/tasks/remodel-2d-farm.md คิว 21 ธ.ค. ข้อ 2)
import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { fingers, openGame, shotsRoot } from './helpers'

const out = (p: string, n: string) => path.join(shotsRoot, 'review/zoom', `${p}-${n}.png`)
const stats = (page: Page) => page.evaluate(() => (window.__valley as unknown as { flat(): { stats(): { scale: number; zoom: number; shown: number; width: number; height: number; bare: number } } }).flat().stats())
/** รอจนเลื่อนจบ: ไม่มีการขยายด้วย CSS เหลือ */
const settled = async (page: Page, zoom: number) => {
  await expect.poll(async () => (await stats(page)).zoom).toBe(zoom)
  // ตัวคูณที่เห็น = ตัวคูณที่วาด (ไม่มีการเลื่อนค้าง) และไม่มีการขยายด้วย CSS เหลือ
  await expect.poll(async () => { const s = await stats(page); return s.shown === s.scale && (await page.evaluate(() => document.getElementById('farm2d')!.style.transform)) === '' }).toBe(true)
  await page.waitForTimeout(250)
  await expect.poll(async () => { const s = await stats(page); return s.shown === s.scale }).toBe(true)
}
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('songkhanong.settings.v2') ?? '{}').zoom)

test('ซูม 3 ระดับ: จำนวนเต็มทุกระดับ HUD ไม่ซูมตาม จำค่าไว้ ไกลไม่เห็นขอบนอก', async ({ page }, info) => {
  const errors = await openGame(page, '?zone=z01-farm&time=10:00', '')
  await page.evaluate(() => localStorage.removeItem('songkhanong.settings.v2'))
  await page.reload()
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 60_000 })
  await page.waitForFunction(() => window.__valley!.snapshot().render.frames > 3)
  const normal = await stats(page)
  expect(normal.zoom).toBe(0)
  const bag = (await page.getByTestId('btn-bag').boundingBox())!
  await page.waitForTimeout(400)
  await page.screenshot({ path: out(info.project.name, '2-normal') })
  const W = page.viewportSize()!.width
  const H = page.viewportSize()!.height
  const [cx, cy] = [W * 0.66, H * 0.45] // พ้นแผนที่ย่อมุมขวาบน

  if (info.project.use.hasTouch) {
    const f = await fingers(page)
    // ถ่างนิ้วออก = เข้าใกล้ แล้วปล่อยกลางทาง → ดีดเข้าระดับใกล้
    await f.down(1, cx - 30, cy)
    await f.down(2, cx + 30, cy)
    for (let d = 30; d <= 80; d += 5) {
      await f.move(1, cx - d, cy)
      await f.move(2, cx + d, cy)
    }
    expect((await stats(page)).shown).toBeGreaterThan(normal.scale) // ภาพตามนิ้วทันที
    await f.up(1)
    await f.up(2)
    await settled(page, 1)
  } else {
    await page.mouse.move(cx, cy)
    await page.mouse.wheel(0, -100)
    await settled(page, 1)
  }
  const near = await stats(page)
  expect(near.scale).toBe(normal.scale + 1)
  expect(await saved(page)).toBe(1)
  await page.screenshot({ path: out(info.project.name, '1-near') })

  if (info.project.use.hasTouch) {
    // แตะสองครั้งที่ฉาก = กลับระดับปกติ
    const f = await fingers(page)
    await f.tap(3, cx, cy)
    await page.waitForTimeout(60)
    await f.tap(3, cx, cy)
    await settled(page, 0)
    expect((await stats(page)).scale).toBe(normal.scale)
    // หุบนิ้ว = ถอยออก → ไกล
    await f.down(1, cx - 75, cy)
    await f.down(2, cx + 75, cy)
    for (let d = 75; d >= 30; d -= 5) {
      await f.move(1, cx - d, cy)
      await f.move(2, cx + d, cy)
    }
    await f.up(2)
    await f.up(1)
  } else {
    await page.mouse.wheel(0, 100)
    await settled(page, 0)
    await page.waitForTimeout(300) // พักระหว่างขั้น
    await page.mouse.wheel(0, 100)
  }
  await settled(page, -1)
  const far = await stats(page)
  expect(far.scale).toBeLessThan(normal.scale)
  expect(far.scale).toBeGreaterThanOrEqual(1)
  expect(Number.isInteger(far.scale)).toBe(true)
  expect(far.bare).toBe(0) // พื้นในจอไม่ขาด = ไม่เห็นนอกแผนที่
  await page.waitForTimeout(400)
  await page.screenshot({ path: out(info.project.name, '3-far') })
  expect(await page.getByTestId('btn-bag').boundingBox()).toEqual(bag) // HUD ไม่ซูมตาม

  // ปุ่ม +/− ในตั้งค่า
  await page.getByTestId('btn-menu').click()
  await page.getByTestId('menu-settings').click()
  await expect(page.getByTestId('set-zoom-value')).toHaveText('ไกล')
  await expect(page.getByTestId('set-zoom-out')).toBeDisabled()
  await page.getByTestId('set-zoom-in').click()
  await expect(page.getByTestId('set-zoom-value')).toHaveText('ปกติ')
  await page.getByTestId('set-zoom-in').click()
  await expect(page.getByTestId('set-zoom-value')).toHaveText('ใกล้')
  await expect(page.getByTestId('set-zoom-in')).toBeDisabled()
  for (const id of ['set-zoom-in', 'set-zoom-out']) {
    const b = (await page.getByTestId(id).boundingBox())!
    expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(47.5)
  }
  await page.getByTestId('set-zoom-out').click()
  expect(await saved(page)).toBe(0)

  // เปิดเกมใหม่ จำระดับไว้
  await page.getByTestId('set-zoom-in').click()
  await page.reload()
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 60_000 })
  await page.waitForFunction(() => window.__valley!.snapshot().render.frames > 3)
  expect((await stats(page)).zoom).toBe(1)
  expect(errors).toEqual([])
})
