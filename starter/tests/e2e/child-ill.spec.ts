// ลูกไม่สบาย: เช้าที่ลูกอายุถึงเกณฑ์มีฉากขึ้น ดูแลเอง 2 อย่าง นอนแล้วเช้าถัดไปฉากลูกหาย
import { expect, test, type Page } from '@playwright/test'
import { openGame, snap } from './helpers'

const setup = (page: Page) =>
  page.evaluate(() => {
    const v = window.__valley!
    const g = v.gameState() as unknown as { clock: { dayIndex: number }; life: Record<string, unknown> }
    const day = g.clock.dayIndex
    v.patchState({
      money: 1000,
      hearts: { maprang: 600 },
      talk: { maprang: { day, line: '-' } },
      life: { ...g.life, family: { engaged: null, spouse: 'maprang', since: day - 300, neglect: 0, child: { news: day - 209, born: day - 149, name: 'น้ำใส', heart: 2, played: -1 } } },
    } as never)
  })

test('ลูกไม่สบาย: ดูแลเองแล้วหาย ฉากจบดี', async ({ page }) => {
  test.skip(test.info().project.name !== 'desktop', 'ฉากเดียวกันทุกจอ ตรวจผังปุ่มใน hud-v4 แล้ว')
  const errors = await openGame(page, '?zone=z01-farm&time=20:00&weather=sun&day=40', '')
  await setup(page)
  await page.evaluate(() => window.__valley!.sleepNow())
  const story = page.locator('[data-story="child-ill"]')
  await expect(story).toBeVisible({ timeout: 15_000 })
  await expect(story).toContainText('น้ำใส')
  await page.getByTestId('child-care-soup').click()
  await expect(story).toContainText('ซุป')
  await page.getByTestId('child-care-story').click()
  await expect(page.getByTestId('child-care-story')).toBeDisabled()
  await expect(page.getByTestId('child-doctor')).toBeVisible()
  await page.getByTestId('child-later').click()
  expect(((await snap(page)) as { money: number }).money).toBe(1000)
  await page.evaluate(() => window.__valley!.sleepNow())
  const well = page.locator('[data-story="child-well"]')
  await expect(well).toBeVisible({ timeout: 15_000 })
  await expect(well).toContainText('น้ำใส')
  await page.screenshot({ path: 'test-results/child-well.png' })
  expect(errors).toEqual([])
})
