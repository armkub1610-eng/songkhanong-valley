// ระบบที่ต่อเข้าเกม 22 ธ.ค.: ฟีเจอร์ละหนึ่งเทสต์ เล่นด้วยปุ่มจริงบนจอสัมผัส (844×390 เป็นหลัก)
import fs from 'node:fs'
import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { VILLAGER } from '../../src/data/town'
import { FESTIVALS } from '../../src/data/festivals'
import { dayIndexOf } from '../../src/sim/clock'
import { atSpot, openGame, shotsRoot, snap } from './helpers'
import { presentOutside } from '../../src/sim/routine'
import { weatherOn } from '../../src/sim/weather'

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

test('เมนูหลัก: 14 ปุ่มอยู่ในจอครบโดยไม่ต้องเลื่อน ป้ายเต็มบรรทัด แตะได้อย่างน้อย 44 px', async ({ page }) => {
  await openGame(page, '?day=2', '')
  await page.getByTestId('btn-menu').click()
  await expect(page.locator('.menu-grid button')).toHaveCount(14)
  const r = await page.evaluate(() => {
    const panel = document.querySelector('.hud-panel')!
    const box = panel.getBoundingClientRect()
    return {
      scroll: panel.scrollHeight - panel.clientHeight,
      buttons: [...document.querySelectorAll<HTMLElement>('.menu-grid button')].map((b) => {
        const [q, t] = [b.getBoundingClientRect(), b.querySelector('span')!.getBoundingClientRect()]
        return { label: b.textContent, w: q.width, h: q.height, inside: q.top >= box.top && q.bottom <= box.bottom && q.bottom <= innerHeight, text: t.left >= q.left && t.right <= q.right && t.top >= q.top && t.bottom <= q.bottom }
      }),
    }
  })
  expect(r.scroll).toBeLessThanOrEqual(0)
  for (const b of r.buttons) {
    expect(b, b.label!).toMatchObject({ inside: true, text: true })
    expect(Math.min(b.w, b.h), b.label!).toBeGreaterThanOrEqual(44)
  }
})

test('งานปีใหม่ที่ลานเทศกาล: คนมาจริงทั้งวันแรกของเกมและปีถัดไป', async ({ page }) => {
  for (const [day, least] of [[0, 20], [120, 30]] as const) {
    await openGame(page, '?time=9:00&zone=z03-plaza', '')
    await page.evaluate((d) => window.__valley!.setDay(d), day)
    for (const hour of [9, 11]) {
      await page.evaluate((h) => window.__valley!.setHour(h), hour)
      await expect.poll(async () => (await snap(page)).npcs.length, `วัน ${day} ${hour}:00`).toBeGreaterThanOrEqual(least)
    }
  }
})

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
  await festivalDay(page, 0, 9, 'z03-plaza')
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
    g.setHour(19) // คลินิกปิดหกโมง แล้วเดินมาถึงท่าเรือเมือง
    g.gotoZone('z08-mudflat')
  })
  await expect.poll(async () => (await snap(page)).npcs.some((n) => n.id === 'rin')).toBe(true)
  const b = (await snap(page)).npcs.find((n) => n.id === 'rin')!
  await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [b.x, b.z + 1])
  await expect.poll(async () => (await snap(page)).target?.id).toBe('rin')
  await tap(page, 'btn-use')
  await tap(page, 'invite-yes')
  const warmth = (await snap(page)).friendship.rin
  await festivalDay(page, 8, 11, 'z03-plaza')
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

test('องุ่นและไวน์: ซื้อเมล็ด สร้างห้องบ่ม หมัก 7 วัน เก็บขวด บ่มแล้วราคาขึ้น ให้เด็กไม่ได้', async ({ page }, info) => {
  const errors = await openGame(page, '?time=10:00&weather=sun&money=20000', '')
  // ฤดูใบไม้ร่วง: เมล็ดองุ่นวางขายที่ร้านของชำ
  await page.evaluate(() => {
    const g = window.__valley!
    g.setDay(60)
    g.enterBuilding('grocery')
  })
  await expect.poll(async () => (await snap(page)).indoor).toBe(true)
  await page.evaluate(() => window.__valley!.openShop('grocery'))
  await expect(page.getByTestId('panel')).toContainText('เมล็ดองุ่น')
  await tap(page, 'panel-close')
  await page.evaluate(() => window.__valley!.leaveBuilding())

  await expect.poll(async () => (await snap(page)).indoor).toBe(false)
  // สั่งช่างไม้ แล้วเสร็จใน 3 วัน
  await page.evaluate(() => {
    const g = window.__valley!
    g.setHour(12)
    g.setHome({ wood: 150 })
    g.openShop('carpenter')
  })
  await tap(page, 'shop-build')
  await page.getByTestId('build-winecellar').scrollIntoViewIfNeeded()
  await tap(page, 'build-winecellar')
  expect((await snap(page)).money).toBe(8000)
  await tap(page, 'panel-close')
  for (let i = 0; i < 3; i++) await page.evaluate(() => window.__valley!.sleepNow())
  await page.evaluate(() => window.__valley!.gotoZone('z01-farm'))
  await expect.poll(async () => (await snap(page)).spots.some((s) => s.key === 'cellar')).toBe(true)

  // ใส่องุ่นลงถัง
  await page.evaluate(() => window.__valley!.setInventory({ ...window.__valley!.snapshot().inventory, handItem: { id: 'grape', count: 10 } }))
  await atSpot(page, 'barrel:0', 0, 0.5)
  await tap(page, 'btn-use')
  await expect(page.getByTestId('toast')).toContainText('เริ่มหมัก')
  expect((await snap(page)).inventory.handItem).toEqual({ id: 'grape', count: 5 })
  await page.waitForTimeout(1200)
  await shot(page, info.project.name, '05-cellar')
  for (let i = 0; i < 7; i++) await page.evaluate(() => window.__valley!.sleepNow())
  await page.evaluate(() => window.__valley!.gotoZone('z01-farm'))
  await atSpot(page, 'barrel:0', 0, 0.5)
  await tap(page, 'btn-use')
  await expect(page.getByTestId('toast')).toContainText('ได้ไวน์ 1 ขวด')

  // บ่มครบ 1 ฤดู: ราคาขึ้นเป็น 1,400
  await atSpot(page, 'cellar', 0, 0.3)
  await tap(page, 'btn-use')
  await expect(page.getByTestId('rack-wine')).toContainText('ขาย 900')
  await tap(page, 'panel-close')
  await page.evaluate(() => window.__valley!.setDay(window.__valley!.gameState().clock.dayIndex + 30))
  await tap(page, 'btn-use')
  await expect(page.getByTestId('rack-wine-aged')).toContainText('ขาย 1,400')
  await fits(page)
  await shot(page, info.project.name, '06-cellar-panel')
  await page.evaluate(() => window.__valley!.setInventory({ ...window.__valley!.snapshot().inventory, handItem: null }))
  await tap(page, 'take-wine-aged')
  await expect(page.getByTestId('rack-empty')).toBeVisible()
  await tap(page, 'panel-close')

  // เด็กรับไวน์ไม่ได้
  // เลือกวันที่หนึ่งออกมาข้างนอกจริง (วันพายุเขาอยู่ในบ้าน)
  const at = await page.evaluate(() => ({ seed: window.__valley!.gameState().weatherSeed, day: window.__valley!.gameState().clock.dayIndex }))
  let day = at.day
  while (!presentOutside('F', day, 19 * 60, weatherOn(at.seed, day)).some((v) => v.id === 'nueng')) day++
  await page.evaluate((day) => {
    const g = window.__valley!
    g.setInventory({ ...g.snapshot().inventory, handItem: { id: 'wine-aged', count: 1 } })
    g.setDay(day)
    g.setHour(19)
    g.gotoZone('z03-plaza')
  }, day)
  await expect.poll(async () => (await snap(page)).npcs.some((n) => n.id === 'nueng')).toBe(true)
  const kid = (await snap(page)).npcs.find((n) => n.id === 'nueng')!
  await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [kid.x, kid.z + 0.9])
  await expect.poll(async () => (await snap(page)).target?.id).toBe('nueng')
  await tap(page, 'btn-use')
  await expect(page.getByTestId('toast')).toContainText('เฉพาะผู้ใหญ่')
  expect((await snap(page)).inventory.handItem).toEqual({ id: 'wine-aged', count: 1 })
  expect(errors, errors.join('\n')).toEqual([])
})

/** ปุ่มขวาล่างไม่ทับกันและไม่ทับแผนที่ย่อ */
const fitsPad = async (page: Page) => {
  const boxes = await Promise.all(['btn-use', 'btn-stow', 'btn-whistle', 'btn-ride', 'minimap'].map(async (id) => ({ id, b: await page.getByTestId(id).boundingBox() })))
  for (const [i, a] of boxes.entries())
    for (const c of boxes.slice(i + 1))
      if (a.b && c.b) expect(a.b.x + a.b.width <= c.b.x + 1 || c.b.x + c.b.width <= a.b.x + 1 || a.b.y + a.b.height <= c.b.y + 1 || c.b.y + c.b.height <= a.b.y + 1, `${a.id} ทับ ${c.id}`).toBe(true)
}
/** ใส่ม้าโตเต็มวัยไว้ในสวน */
const giveHorse = (page: Page, heart: number) =>
  page.evaluate((heart) => {
    const g = window.__valley!
    const ranch = g.gameState().ranch
    const horse = { id: 'a90', kind: 'horse', name: 'วินดี้', age: 400, heart, fedToday: true, hungryDays: 0, sickDays: 0, petted: false, brushed: false, pregnant: null, awayUntil: null, product: null }
    g.patchState({ ranch: { ...ranch, animals: [...ranch.animals.filter((a) => a.kind !== 'horse'), horse] } } as never)
  }, heart)

test('ขี่ม้า: เป่านกหวีด ขึ้นขี่ วิ่งเร็วขึ้น ข้ามโซนได้ ใช้มือหรือเข้าบ้านแล้วลง', async ({ page }, info) => {
  const errors = await openGame(page, '?time=10:00&weather=sun', '')
  const ride = page.getByTestId('btn-ride')
  await expect(ride).toBeHidden()
  await giveHorse(page, 1)
  await page.evaluate(() => window.__valley!.teleport(1, 21))
  await tap(page, 'btn-whistle')
  await expect(ride).toBeVisible({ timeout: 15_000 })
  await fitsPad(page)
  // หัวใจยังไม่ถึง: ขึ้นไม่ได้
  await tap(page, 'btn-ride')
  await expect(page.getByTestId('toast')).toContainText('ยังไม่คุ้น')
  expect((await snap(page)).riding).toBe(false)

  await giveHorse(page, 5)
  const pace = async () => {
    await page.evaluate(() => window.__valley!.teleport(1, 14))
    await page.keyboard.down('s')
    await page.waitForTimeout(700)
    const v = (await snap(page)).player.speed
    await page.keyboard.up('s')
    return v
  }
  const walk = await pace()
  await tap(page, 'btn-whistle')
  await expect(ride).toBeVisible({ timeout: 15_000 })
  await tap(page, 'btn-ride')
  expect((await snap(page)).riding).toBe(true)
  await expect(ride).toHaveAttribute('aria-label', 'ลงจากหลังม้า')
  expect((await pace()) / walk).toBeGreaterThan(1.5)
  await shot(page, info.project.name, '07-riding')

  // ข้ามโซนยังขี่อยู่ · กดปุ่มม้าอีกครั้ง = ลง ม้ายืนข้าง ๆ
  await page.evaluate(() => window.__valley!.gotoZone('z02-riverside'))
  expect((await snap(page)).riding).toBe(true)
  await tap(page, 'btn-ride')
  await expect.poll(async () => (await snap(page)).riding).toBe(false)
  expect(Object.keys((await snap(page)).whistle.called)).toContain('horse')
  // ใช้มือ = ลงก่อน
  await tap(page, 'btn-ride')
  expect((await snap(page)).riding).toBe(true)
  await tap(page, 'btn-use')
  await expect.poll(async () => (await snap(page)).riding).toBe(false)
  // เข้าบ้าน = ลงเอง ปุ่มหาย
  await page.evaluate(() => window.__valley!.gotoZone('z01-farm'))
  await tap(page, 'btn-whistle')
  await expect(ride).toBeVisible({ timeout: 15_000 })
  await tap(page, 'btn-ride')
  await page.evaluate(() => window.__valley!.enterHome('home'))
  await expect.poll(async () => (await snap(page)).indoor).toBe(true)
  expect((await snap(page)).riding).toBe(false)
  await expect(ride).toBeHidden()
  expect(errors, errors.join('\n')).toEqual([])
})

test('แร่และช่าง: ขุดพื้นเหมืองด้วยจอบ ขายแร่ หลอมแร่ ซ่อมเรือนกระจก', async ({ page }, info) => {
  const errors = await openGame(page, '?time=12:00&weather=sun&money=10000', '')
  // เข้าเหมือง ถือจอบ ขุดช่องที่มีของซ่อน (คำนวณจากกติกาเดียวกับเกม)
  await page.evaluate(() => {
    const g = window.__valley!
    g.setDay(1) // วันแรกเป็นวันเทศกาล ร้านปิด
    g.enterMine('yard', 1)
    const inv = g.snapshot().inventory
    const others = ['hoe', 'can', 'hammer'].filter((t) => t !== 'hoe')
    g.setInventory({ ...inv, handTool: 'hoe', tools: others, handItem: null, items: inv.items.map(() => null) } as never)
  })
  await expect.poll(async () => !!(await snap(page)).mine).toBe(true)
  const { at: spot, found } = (await page.evaluate(() => window.__valley!.digSpots())).find((d) => d.found)!
  const h = (await snap(page)).player.heading
  await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [spot[0] - Math.sin(h) * 0.6, spot[1] - Math.cos(h) * 0.6])
  await page.waitForTimeout(300)
  await tap(page, 'btn-use')
  await expect(page.getByTestId('toast')).toContainText('ขุดเจอ')
  expect((await snap(page)).inventory.handItem?.id ?? (await snap(page)).inventory.items.find(Boolean)?.id).toBe(found)
  await shot(page, info.project.name, '08-dig')
  await page.waitForTimeout(900)
  await tap(page, 'btn-use')
  await expect(page.getByTestId('toast')).toContainText('ขุดแล้ว')

  // ขายแร่ที่ปากเหมือง
  await page.evaluate(() => {
    const g = window.__valley!
    g.gotoZone('z01-farm')
    g.enterBuilding('mine')
    g.setInventory({ ...g.snapshot().inventory, handItem: { id: 'gold', count: 2 }, items: g.snapshot().inventory.items.map((_, i) => (i ? null : { id: 'scrap', count: 5 })) })
  })
  await expect.poll(async () => (await snap(page)).spots.some((s) => s.key === 'counter')).toBe(true)
  await atSpot(page, 'counter', 0, 0.4)
  await tap(page, 'btn-use')
  await tap(page, 'mine-ores')
  await expect(page.getByTestId('ore-gold')).toContainText('2 ก้อน · ก้อนละ 36')
  await fits(page)
  await shot(page, info.project.name, '09-ores')
  await tap(page, 'ore-sell')
  expect((await snap(page)).money).toBe(10000 + 72 + 5)
  await expect(page.getByTestId('ore-none')).toBeVisible()
  await tap(page, 'panel-close')

  // หลอมแร่ขยะ 10 = ทองแดง 1
  await page.evaluate(() => {
    const g = window.__valley!
    g.setInventory({ ...g.snapshot().inventory, handItem: { id: 'scrap', count: 10 } })
    g.openShop('smith')
  })
  await tap(page, 'shop-smith')
  await page.getByTestId('card-smelt').tap()
  await expect(page.getByTestId('toast')).toContainText('ได้แร่ทองแดง')
  const bag = (await snap(page)).inventory
  expect([bag.handItem, ...bag.items].filter(Boolean)).toEqual([{ id: 'copper', count: 1 }])
  expect((await snap(page)).money).toBe(9977)
  await tap(page, 'panel-close')

  // เรือนกระจกพัง: ซ่อมกับช่างไม้
  await page.evaluate(() => {
    const g = window.__valley!
    g.setHome({ built: ['coop', 'house1', 'barn', 'house2', 'greenhouse'], greenhouseBroken: true, wood: 100 })
    g.openShop('carpenter')
  })
  await tap(page, 'shop-build')
  await shot(page, info.project.name, '10-repair')
  await tap(page, 'build-repair')
  await expect(page.getByTestId('build-repair')).toHaveCount(0)
  const after = await page.evaluate(() => window.__valley!.gameState())
  expect([after.money, after.home.wood, after.home.greenhouseBroken]).toEqual([3977, 0, false])
  expect(errors, errors.join('\n')).toEqual([])
})

test('ภูตที่ศาลาริมบึง: ถวายของ ให้ของขวัญ ชวนมาช่วยงาน เช้ามาช่วยจริง', async ({ page }, info) => {
  const errors = await openGame(page, '?time=10:00&weather=sun', '')
  await page.evaluate(() => {
    const g = window.__valley!
    const life = structuredClone(g.gameState().life)
    life.lotus.spirits.rain.points = 28
    g.patchState({ life })
    g.enterBuilding('lotus')
    g.setInventory({ ...g.snapshot().inventory, handItem: { id: 'cucumber', count: 2 } })
  })
  await expect.poll(async () => (await snap(page)).spots.some((s) => s.key === 'counter')).toBe(true)
  await atSpot(page, 'counter', 0, 0.4)
  await tap(page, 'btn-use')
  await expect(page.getByTestId('lotus-hand')).toContainText('แตงกวา')
  await fits(page)
  await shot(page, info.project.name, '11-lotus')
  await tap(page, 'lotus-offer')
  await expect(page.getByTestId('toast')).toContainText('หายล้า')
  await expect(page.getByTestId('lotus-offer')).toHaveText('วันนี้ถวายแล้ว')
  // ให้ของโปรด: 28 + 8 แล้วชวนรดน้ำ 3 วัน
  await tap(page, 'spirit-rain')
  await tap(page, 'spirit-gift')
  await expect(page.getByTestId('spirit-points')).toContainText('36/100')
  await page.getByTestId('hire-water-3').scrollIntoViewIfNeeded()
  await fits(page)
  await shot(page, info.project.name, '12-spirit')
  await tap(page, 'hire-water-3')
  await expect(page.getByTestId('spirit-job')).toContainText('รดน้ำ อีก 3 วัน')
  await tap(page, 'lotus-back')
  await tap(page, 'lotus-seeds')
  await expect(page.getByTestId('seeds-bloom')).toContainText('0%')
  await tap(page, 'panel-close')
  // เช้าวันถัดไป: ภูตรดน้ำแปลงที่มีพืช
  const watered = await page.evaluate(() => {
    const g = window.__valley!
    const plots = g.gameState().plots.map((p, i) => (i < 3 ? { ...p, tilled: true, crop: 'radish', growth: 1, wet: false } : p))
    g.patchState({ plots } as never)
    g.sleepNow()
    return g.gameState().plots.filter((p) => p.crop === 'radish' && p.wet).length
  })
  expect(watered).toBeGreaterThanOrEqual(3)
  expect(errors, errors.join('\n')).toEqual([])
})

test('ลูก: ตั้งชื่อและเล่นด้วยวันละครั้งจากข้างเตียง', async ({ page }, info) => {
  const errors = await openGame(page, '?time=10:00&weather=sun', '')
  await page.evaluate(() => {
    const g = window.__valley!
    const life = structuredClone(g.gameState().life)
    Object.assign(life.family, { spouse: 'ploy', since: 0, child: { news: 1, born: 5, name: '', heart: 0, played: -1 } })
    g.patchState({ life })
    g.setDay(80)
  })
  await atSpot(page, 'home', 0, 0.3)
  await tap(page, 'btn-use')
  await tap(page, 'child-open')
  await expect(page.getByTestId('child-stage')).toContainText('คลานได้แล้ว')
  await page.getByTestId('child-name').fill('แดนนี่')
  await page.getByTestId('child-name').press('Enter')
  await expect(page.getByTestId('panel')).toContainText('แดนนี่')
  await tap(page, 'child-play')
  await expect(page.getByTestId('child-play')).toHaveText('วันนี้เล่นแล้ว')
  await fits(page)
  await shot(page, info.project.name, '13-child')
  const kid = (await page.evaluate(() => window.__valley!.gameState())).life.family.child!
  expect([kid.name, kid.played]).toEqual(['แดนนี่', 80])
  expect(kid.heart).toBeGreaterThan(0)
  await tap(page, 'child-play')
  await expect(page.getByTestId('toast')).toContainText('วันละครั้ง')
  expect(errors, errors.join('\n')).toEqual([])
})

test('เครื่องประดับ: สั่งทำที่โรงตีเหล็กด้วยแร่และค่าแรง', async ({ page }, info) => {
  const errors = await openGame(page, '?time=12:00&weather=sun&money=2000', '')
  await page.evaluate(() => {
    const g = window.__valley!
    g.setDay(1)
    g.setInventory({ ...g.snapshot().inventory, handItem: { id: 'shimmer', count: 1 } })
    g.openShop('smith')
  })
  await tap(page, 'shop-smith')
  await shot(page, info.project.name, '14-jewelry')
  await tap(page, 'card-jewelry')
  await expect(page.getByTestId('toast')).toContainText('เครื่องประดับ')
  const s = await snap(page)
  expect(s.money).toBe(500)
  const have = [s.inventory.handItem, ...s.inventory.items].map((x) => x?.id)
  expect(have).toContain('jewelry')
  expect(have).not.toContain('shimmer')
  expect(errors, errors.join('\n')).toEqual([])
})

test('ส่งท้ายปี: สรุปปีที่งาน', async ({ page }, info) => {
  const errors = await openGame(page, '?time=10:00&weather=sun&money=4321', '')
  await festivalDay(page, 119, 18, 'z06-mountain')
  await expect(page.getByTestId('year-title')).toHaveText('สรุปปีที่ 1')
  await expect(page.getByTestId('year-money')).toContainText('4,321')
  await expect(page.getByTestId('year-festivals')).toContainText('1 งาน')
  await fits(page)
  await shot(page, info.project.name, '15-year')
  expect(errors, errors.join('\n')).toEqual([])
})
