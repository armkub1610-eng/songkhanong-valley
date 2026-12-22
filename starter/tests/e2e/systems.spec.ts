// ระบบที่ต่อเข้าเกม 22 ธ.ค.: ฟีเจอร์ละหนึ่งเทสต์ เล่นด้วยปุ่มจริงบนจอสัมผัส (844×390 เป็นหลัก)
import fs from 'node:fs'
import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { atSpot, openGame, shotsRoot, snap } from './helpers'

test.beforeEach(({}, info) => {
  test.skip(!info.project.use.hasTouch, 'ทดสอบบนจอสัมผัส')
})

const content = (file: string) => JSON.parse(fs.readFileSync(path.join(shotsRoot, '../content', file), 'utf8'))
const filled = (text: string) => text.split('{player}')[0].trim().split('\n')[0]
const shot = (page: Page, project: string, name: string) => page.screenshot({ path: path.join(shotsRoot, 'systems', `${project}-${name}.png`) })
const tap = (page: Page, id: string) => page.getByTestId(id).tap()
/** แผ่นไม่ล้นจอ และปุ่มในแผ่นแตะง่าย (สูงอย่างน้อย 44 px) */
async function fits(page: Page) {
  const vp = page.viewportSize()!
  const b = (await page.getByTestId('panel').boundingBox())!
  expect(b.x).toBeGreaterThanOrEqual(0)
  expect(b.y).toBeGreaterThanOrEqual(0)
  expect(b.x + b.width).toBeLessThanOrEqual(vp.width)
  expect(b.y + b.height).toBeLessThanOrEqual(vp.height)
  for (const h of await page.locator('.gift-actions button').evaluateAll((all) => all.map((x) => x.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(43.5)
}

test('วิทยุที่บ้านและตู้จดหมาย: ฟังพยากรณ์ อ่านจดหมาย สั่งของวันเสาร์แล้วรับหน้าบ้าน', async ({ page }, info) => {
  const errors = await openGame(page, '?time=9:00&weather=sun&money=2000', '')
  await page.evaluate(() => window.__valley!.sleepNow())
  await expect(page.getByTestId('toast')).toContainText('จดหมายใหม่ 1 ฉบับ')
  await atSpot(page, 'mailbox', 0, 0.8)
  await tap(page, 'btn-use')
  await expect(page.getByTestId('mail-0')).toContainText('ใหม่')
  await fits(page)
  await shot(page, info.project.name, '01-mailbox')
  await tap(page, 'mail-0')
  const letter = content('letters.json').find((l: { id: string }) => l.id === 'welcome-hall')
  await expect(page.getByTestId('story-text')).toContainText(filled(letter.text))
  await tap(page, 'mail-back')
  await expect(page.getByTestId('mail-0')).not.toContainText('ใหม่')
  await tap(page, 'panel-close')

  // วันเสาร์ในบ้าน: ฟังครบ 4 ช่อง แล้วสั่งของ
  await page.evaluate(() => {
    window.__valley!.setDay(5)
    window.__valley!.setHour(9)
    window.__valley!.enterHome('home')
  })
  await expect.poll(async () => (await snap(page)).indoor).toBe(true)
  await atSpot(page, 'radio')
  await tap(page, 'btn-use')
  const radio = content('radio.json')
  for (const ch of ['news', 'lesson', 'drama', 'forecast']) {
    await tap(page, `radio-${ch}`)
    await expect(page.locator('[data-story="radio"]')).toHaveAttribute('data-channel', ch)
    await expect(page.getByTestId('story-text')).not.toBeEmpty()
  }
  const forecast = Object.values(radio.forecast.spring) as string[]
  expect(forecast.map(filled)).toContain(filled((await page.getByTestId('story-text').textContent())!))
  await fits(page)
  await shot(page, info.project.name, '02-radio')
  const before = (await snap(page)).money
  const offer = page.locator('[data-testid^="radio-buy-"]:not([data-testid="radio-buy-golden-seed"])').first()
  await offer.scrollIntoViewIfNeeded()
  await offer.tap()
  expect((await snap(page)).money).toBeLessThan(before)
  await tap(page, 'panel-close')
  await page.evaluate(() => window.__valley!.leaveBuilding())
  await expect.poll(async () => (await snap(page)).indoor).toBe(false)
  await page.evaluate(() => window.__valley!.sleepNow())
  await atSpot(page, 'mailbox', 0, 0.8)
  await tap(page, 'btn-use')
  await expect(page.getByTestId('porch-list')).toBeVisible()
  const held = async () => (await snap(page)).inventory.items.filter(Boolean).length
  const had = await held()
  await tap(page, 'porch-take')
  await expect(page.getByTestId('porch-list')).toHaveCount(0)
  expect(await held()).toBeGreaterThan(had)
  expect(errors, errors.join('\n')).toEqual([])
})
