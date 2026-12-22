// นกหวีด: ปุ่มเล็กขวาบนเรียกหมาให้วิ่งมาหา ขึ้นเฉพาะนอกบ้าน (ม้าตรวจใน unit: whistle.test.ts)
import { expect, test } from '@playwright/test'
import { openGame, snap } from './helpers'

test('เป่านกหวีดนอกบ้าน: หมาวิ่งมาหยุดข้างผู้เล่น · ในบ้านปุ่มหาย', async ({ page }) => {
  const errors = await openGame(page, '?zone=z01-farm&time=10:00&weather=sun', '')
  const btn = page.getByTestId('btn-whistle')
  await expect(btn).toBeVisible()
  await expect(btn).toHaveAttribute('aria-label', /นกหวีด/)
  // ไปยืนห่างหมา แล้วเป่า
  await page.evaluate(() => window.__valley!.teleport(-6, 6))
  await btn.click()
  await expect(page.getByTestId('toast')).toContainText('วิ่งมาแล้ว')
  await expect.poll(async () => Object.keys((await snap(page)).whistle.called)).toContain('dog')
  await expect
    .poll(async () => {
      const s = await snap(page)
      const d = s.whistle.called.dog
      return d && !d.moving ? Math.hypot(d.x - s.player.x, d.z - s.player.z) : 99
    }, { timeout: 15_000 })
    .toBeLessThan(1.3)
  // เข้าบ้าน: ปุ่มหาย ออกมาแล้วกลับมา
  await page.evaluate(() => window.__valley!.enterHome('home'))
  await expect.poll(async () => (await snap(page)).indoor).toBe(true)
  await expect(btn).toBeHidden()
  expect((await snap(page)).whistle).toMatchObject({ shown: false, called: {} })
  await page.evaluate(() => window.__valley!.leaveBuilding())
  await expect.poll(async () => (await snap(page)).indoor).toBe(false)
  await expect(btn).toBeVisible()
  expect(errors).toEqual([])
})
