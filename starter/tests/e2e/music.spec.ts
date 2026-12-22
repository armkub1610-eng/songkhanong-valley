// sys-music: เพลงชุดใหม่เรนเดอร์ในเธรดแยกแล้วเล่นจริงในเกม (ฟาร์ม 2D) ไม่มีข้อผิดพลาด
import { expect, test } from '@playwright/test'
import { openGame, snap } from './helpers'

test('เพลงใหม่เริ่มเล่นหลังแตะจอ และปิดเพลงได้จากค่าตั้ง', async ({ page }) => {
  test.skip(test.info().project.name !== 'desktop', 'ตรวจเสียงในเบราว์เซอร์เดียวพอ')
  const errors = await openGame(page, '', '')
  await page.mouse.click(5, 5) // ปลดล็อกเสียง (ข้อกำหนดเบราว์เซอร์)
  await expect.poll(async () => (await snap(page)).sound.ready, { timeout: 20_000 }).toBe(true)
  await expect.poll(async () => (await snap(page)).sound.music, { timeout: 40_000 }).not.toBeNull()
  // ปิดเพลงด้วยสวิตช์: ค่าตั้งเก็บใน localStorage แล้วเพลงหยุด
  await page.evaluate(() => {
    const key = 'songkhanong.settings.v2'
    const s = JSON.parse(localStorage.getItem(key) ?? '{}')
    localStorage.setItem(key, JSON.stringify({ ...s, musicOn: false }))
  })
  await page.reload()
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 60_000 })
  await page.mouse.click(5, 5)
  await expect.poll(async () => (await snap(page)).sound.ready, { timeout: 20_000 }).toBe(true)
  await page.waitForTimeout(8000)
  expect((await snap(page)).sound.music).toBeNull()
  expect(errors.filter((e) => /audio|music|worker/i.test(e))).toEqual([])
})
