// ระบบที่ต่อเข้าเกม 22 ธ.ค.: ฟีเจอร์ละหนึ่งเทสต์ เล่นด้วยปุ่มจริงบนจอสัมผัส (844×390 เป็นหลัก)
import fs from 'node:fs'
import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { VILLAGER } from '../../src/data/town'
import { FESTIVALS } from '../../src/data/festivals'
import { dayIndexOf } from '../../src/sim/clock'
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

const mudDay = FESTIVALS.find((f) => f.id === 'mud')!
const MUD_DAY = dayIndexOf(2, ['spring', 'summer', 'autumn', 'winter'].indexOf(mudDay.season), mudDay.day)
/** เล่นจังหวะอัตโนมัติ: กดปุ่มที่ถูกเมื่อถึงจังหวะ */
const autoplay = (page: Page) =>
  page.evaluate(() => {
    let last = ''
    let prev = Infinity
    const tick = () => {
      const lane = document.querySelector<HTMLElement>('[data-testid="rhythm-lane"]')
      if (!lane?.isConnected) return
      const [wait, key] = (lane.dataset.next ?? '').split(':')
      const w = Number(wait)
      if (w > prev + 0.1) last = ''
      if (lane.dataset.next && w < 0.03 && !last) {
        last = key
        document.querySelector(`[data-testid="rhythm-key-${key}"]`)!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
      }
      prev = w
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
const festivalDay = async (page: Page, day: number, hour: number, zone: string) => {
  await page.evaluate(([d, h, z]) => {
    const g = window.__valley!
    g.setDay(d as number)
    g.setHour(h as number)
    g.gotoZone(z as string)
  }, [day, hour, zone])
  await expect.poll(async () => (await snap(page)).spots.some((s) => s.key === 'festival')).toBe(true)
  await atSpot(page, 'festival', 0, 0.2)
  await tap(page, 'btn-use')
}

test('เทศกาล: เข้าร่วม ชวนคู่ไปงาน แข่งพายได้คะแนน อันดับ และรางวัล ทายเรือ ปาโคลน', async ({ page }, info) => {
  const errors = await openGame(page, '?time=9:00&weather=sun&money=1000', '')
  // วันปีใหม่ (วันแรกของเกม): ร่วมวงที่ลานเมือง
  await festivalDay(page, 0, 9, 'z02-riverside')
  await expect(page.getByTestId('festival-info')).toContainText('มาร่วมงานแล้ว')
  await tap(page, 'play-young')
  await expect(page.getByTestId('festival-score')).toContainText('ทักทาย')
  await tap(page, 'festival-back')
  await expect(page.getByTestId('festival-played')).toBeVisible()
  await tap(page, 'panel-close')
  // นอกเวลางาน: จุดร่วมงานหายไป
  await page.evaluate(() => window.__valley!.setHour(16))
  await expect.poll(async () => (await snap(page)).spots.some((s) => s.key === 'festival')).toBe(false)

  // วันก่อนเทศกาลดอกไม้: ชวนคู่จีบ แล้วไปงานด้วยกัน
  await page.evaluate(() => {
    const g = window.__valley!
    g.setInventory({ ...g.snapshot().inventory, handItem: null })
    g.setFriendship('rin', 500)
    g.setDay(7)
    g.setHour(18)
  })
  await expect.poll(async () => (await snap(page)).npcs.some((n) => n.id === 'rin')).toBe(true)
  const b = (await snap(page)).npcs.find((n) => n.id === 'rin')!
  await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [b.x, b.z + 1])
  await expect.poll(async () => (await snap(page)).target?.id).toBe('rin')
  await tap(page, 'btn-use')
  await tap(page, 'invite-yes')
  const warmth = (await snap(page)).friendship.rin
  await festivalDay(page, 8, 11, 'z02-riverside')
  await expect(page.getByTestId('festival-partner')).toContainText(VILLAGER.rin.name)
  expect((await snap(page)).friendship.rin).toBe(warmth + 30)
  await tap(page, 'panel-close')

  // แข่งเรือพายปีที่สอง: กดตรงทุกจังหวะต้องชนะ
  await festivalDay(page, 138, 11, 'z08-mudflat')
  await tap(page, 'coins-buy-10')
  await expect(page.getByTestId('festival-coins')).toHaveText('เหรียญงาน 10')
  await page.getByTestId('bet-kingfisher').scrollIntoViewIfNeeded()
  await fits(page)
  await tap(page, 'bet-kingfisher')
  await expect(page.getByTestId('bet-kingfisher')).toHaveCount(0)
  const money = (await snap(page)).money
  await tap(page, 'play-start')
  await autoplay(page)
  await page.waitForTimeout(3500)
  await fits(page)
  await shot(page, info.project.name, '03-rowing')
  await expect(page.getByTestId('festival-rank')).toHaveText('ได้ที่ 1 จาก 6', { timeout: 40_000 })
  await expect(page.getByTestId('festival-prize')).toContainText('3,000 เหรียญ')
  expect((await snap(page)).money).toBe(money + 3000)
  await shot(page, info.project.name, '04-festival-result')
  await tap(page, 'panel-close')

  // ศึกปาโคลน (ฤดูร้อนปีที่สอง): ย้ายเลนและปาได้ ปิดแผ่น = เลิกเล่น ยังลงใหม่ได้
  await festivalDay(page, MUD_DAY, 11, 'z08-mudflat')
  await tap(page, 'play-start')
  await expect(page.getByTestId('mud-field')).toHaveAttribute('data-lane', /\d/)
  const lane = Number(await page.getByTestId('mud-field').getAttribute('data-lane'))
  await tap(page, 'mud-left')
  await tap(page, 'mud-throw')
  await expect.poll(async () => Number(await page.getByTestId('mud-field').getAttribute('data-lane'))).toBe(lane - 1)
  await tap(page, 'panel-close')
  await tap(page, 'btn-use')
  await expect(page.getByTestId('play-start')).toBeVisible()
  expect(errors, errors.join('\n')).toEqual([])
})
