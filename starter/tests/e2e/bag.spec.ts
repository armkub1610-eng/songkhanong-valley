// ปุ่มกระเป๋าและแผ่นกระเป๋าบนจอเตี้ย
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { fingers, openGame, shotsRoot, snap, waitSim } from './helpers'

const out = (p: string, n: string) => path.join(shotsRoot, 'review/bag', `${p}-${n}.png`)

test('ปุ่มกระเป๋ามีชื่อ แผ่นเลื่อนแนวตั้งอย่างเดียว ช่องใหญ่ และเลื่อนถึงของชิ้นสุดท้าย', async ({ page }, info) => {
  await openGame(page, '?zone=z01-farm&time=10:00', '')
  await expect(page.getByTestId('btn-bag')).toContainText('กระเป๋า')
  await page.waitForTimeout(600)
  await page.screenshot({ path: out(info.project.name, '1-button') })
  await page.getByTestId('btn-bag').click()
  const panel = page.getByTestId('panel')
  await expect(panel).toBeVisible()
  await page.screenshot({ path: out(info.project.name, '2-top') })
  const size = await panel.evaluate((e) => ({ sw: e.scrollWidth, cw: e.clientWidth, sh: e.scrollHeight, ch: e.clientHeight, inner: [...e.querySelectorAll('.bag-grid, .hud-panel-body')].some((x) => getComputedStyle(x).overflowY !== 'visible' && x.scrollHeight > x.clientHeight) }))
  expect(size.sw).toBeLessThanOrEqual(size.cw)
  expect(size.inner).toBe(false)
  for (const s of await page.locator('.bag-grid .hud-slot').all()) { const b = (await s.boundingBox())!; expect(b.width).toBeGreaterThanOrEqual(72); expect(b.height).toBeGreaterThanOrEqual(72) }
  if (size.sh > size.ch) {
    // ปัดนิ้วจริงบนแผ่น
    const b = (await panel.boundingBox())!
    if (info.project.use.hasTouch) {
      const f = await fingers(page)
      const [x, y] = [b.x + b.width / 2, b.y + b.height * 0.8]
      await f.down(1, x, y)
      for (let d = 10; d <= b.height * 0.6; d += 10) await f.move(1, x, y - d)
      await f.up(1)
    } else {
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
      await page.mouse.wheel(0, 900)
    }
    await expect(page.locator('.bag-grid').last().locator('.hud-slot').last()).toBeInViewport({ ratio: 0.9 })
    const at = await panel.evaluate((e) => e.scrollTop)
    expect(at).toBeGreaterThan(0)
    await page.getByTestId('bag-item-0').click()
    expect(await panel.evaluate((e) => e.scrollTop)).toBeGreaterThan(0) // แตะช่องแล้วไม่เด้งกลับบนสุด
  }
  await page.screenshot({ path: out(info.project.name, '3-items') })
})

test('กระเป๋า แผนที่ เมนู: ติดตั้งแต่นิ้วแตะ พื้นที่แตะ ≥48×48 แตะระหว่างเปลี่ยนฉากไม่หาย กดซ้ำได้', async ({ page }, info) => {
  test.skip(!info.project.use.hasTouch, 'ทดสอบด้วยนิ้ว')
  await openGame(page, '?zone=z01-farm&time=10:00', '')
  const f = await fingers(page)
  const panel = page.getByTestId('panel')
  for (const id of ['btn-bag', 'btn-map', 'btn-menu']) {
    // วัดพื้นที่ที่แตะแล้วโดนปุ่มนี้จริง
    const hit = await page.getByTestId(id).evaluate((b) => {
      const r = b.getBoundingClientRect()
      const cx = Math.round(r.left + r.width / 2), y0 = Math.round(r.top) + 1
      const on = (x: number, y: number) => b.contains(document.elementFromPoint(x, y))
      let w = 0, h = 0
      for (let x = cx - 40; x <= cx + 40; x++) if (on(x, y0 + 10)) w++
      for (let y = y0 - 10; y <= y0 + 70; y++) if (on(cx, y)) h++
      return { w, h, cx, cy: y0 + r.height / 2 }
    })
    expect(hit.w, id).toBeGreaterThanOrEqual(47)
    expect(hit.h, id).toBeGreaterThanOrEqual(47)
    for (let i = 0; i < 2; i++) {
      await f.down(1, hit.cx, hit.cy)
      await expect(panel, `${id} ครั้งที่ ${i + 1} ก่อนยกนิ้ว`).toBeVisible({ timeout: 1000 })
      await f.up(1)
      await page.waitForTimeout(80)
      await expect(panel).toBeVisible() // ยกนิ้วแล้วไม่ไปกดอะไรในแผ่น
      await page.getByTestId('panel-close').tap()
      await expect(panel).toBeHidden()
    }
  }
  // แตะระหว่างเข้าประตู: แผ่นเปิดเองเมื่อฉากว่าง
  const b = (await page.getByTestId('btn-bag').boundingBox())!
  await page.evaluate(() => { const g = window.__valley!; g.teleport(3.2, 11.6) })
  await waitSim(page, 0.3)
  // เริ่มเข้าประตูแล้วค่อยแตะด้วยนิ้วจริง; จำไว้ว่าขณะนิ้วแตะฉากยังไม่ว่าง
  await page.evaluate(() => {
    const g = window.__valley!
    window.addEventListener('pointerdown', () => { (window as unknown as { during: unknown }).during = { busy: g.inTransition(), open: g.snapshot().panel } }, { capture: true, once: true })
    g.enterBuilding('gatehut', false)
  })
  await f.down(1, b.x + b.width / 2, b.y + b.height / 2)
  await f.up(1)
  expect(await page.evaluate(() => (window as unknown as { during: unknown }).during)).toEqual({ busy: true, open: false })
  await expect(panel).toBeVisible({ timeout: 8000 })
  await expect(page.getByTestId('panel-title')).toContainText('กระเป๋า')
  expect((await snap(page)).zone).toContain('gatehut')
})
