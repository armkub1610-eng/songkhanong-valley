// HUD ตาม 2d-v4/README.md: แถบเครื่องมือ 5 ช่องล่างกลาง เวลาซ้ายบน เงินและพลังขวาบน
import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { openGame, shotsRoot, snap } from './helpers'

const out = (n: string) => path.join(shotsRoot, 'review/hud-v4', `${n}.png`)
const open = (page: Page) => openGame(page, '?zone=z01-farm&time=10:00&weather=sun', '')
type Box = { x: number; y: number; width: number; height: number }
const box = async (page: Page, id: string) => (await page.getByTestId(id).boundingBox())!
const gap = (a: Box, b: Box) => Math.max(a.x - (b.x + b.width), b.x - (a.x + a.width), a.y - (b.y + b.height), b.y - (a.y + a.height))
const PARTS = ['clockface', 'status', 'btn-bag', 'btn-map', 'btn-menu', 'toolbar', 'btn-use', 'btn-stow', 'btn-whistle', 'stick']
const slot = (page: Page, i: number) => page.getByTestId(`slot-${i}`)

async function checkLayout(page: Page) {
  const vp = page.viewportSize()!
  const r = Object.fromEntries(await Promise.all(PARTS.map(async (id) => [id, await box(page, id)] as const)))
  for (const id of PARTS) {
    expect(r[id].x, id).toBeGreaterThanOrEqual(0)
    expect(r[id].y, id).toBeGreaterThanOrEqual(0)
    expect(r[id].x + r[id].width, id).toBeLessThanOrEqual(vp.width)
    expect(r[id].y + r[id].height, id).toBeLessThanOrEqual(vp.height)
  }
  for (let i = 0; i < PARTS.length; i++) for (let j = i + 1; j < PARTS.length; j++) expect(gap(r[PARTS[i]], r[PARTS[j]]), `${PARTS[i]} ↔ ${PARTS[j]}`).toBeGreaterThanOrEqual(4)
  for (let i = 0; i < 5; i++) {
    const b = await box(page, `slot-${i}`)
    expect(Math.min(b.width, b.height), `ช่อง ${i}`).toBeGreaterThanOrEqual(48)
  }
  expect(r.toolbar.x + r.toolbar.width / 2).toBeCloseTo(vp.width / 2, 0)
  expect(r.clockface.x).toBeLessThan(20)
  expect(vp.width - r.status.x - r.status.width).toBeLessThan(20)
  for (const id of ['status', 'clockface']) expect(await page.getByTestId(id).evaluate((e) => e.scrollWidth <= e.clientWidth + 1), id).toBe(true)
}

for (const [name, width, height] of [['844x390', 844, 390], ['960x300', 960, 300], ['960x393', 960, 393], ['390x844', 390, 844], ['1280x720', 1280, 720]] as const)
  test(`ผัง ${name}: ช่อง ≥ 48 ไม่ทับจอยหรือปุ่มใช้ แม้ข้อความยาวสุด ปุ่มใหญ่สุด หรือสลับมือ`, async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile-landscape')
    await page.setViewportSize({ width, height })
    const errors = await open(page)
    await checkLayout(page)
    await page.waitForTimeout(500)
    await page.screenshot({ path: out(`1-layout-${name}`) })
    // วันจริงที่ข้อความยาวสุด (ใบไม้ร่วง 28 วันพฤหัส) และเงินหลักแสน
    await page.evaluate(() => {
      window.__valley!.setDay(87)
      // แทนด้วยสำเนา: เกมเขียนข้อความทับตัวเดิมทุกเฟรม
      const e = document.querySelector('[data-testid="money"]')!
      const c = e.cloneNode() as Element
      c.textContent = '999999 เหรียญ'
      e.replaceWith(c)
    })
    await expect(page.getByTestId('date')).toHaveText('ใบไม้ร่วง 28')
    await checkLayout(page)
    await page.screenshot({ path: out(`1-longest-${name}`) })
    for (const patch of [{ buttonScale: 1.2 }, { buttonScale: 0.85 }, { leftHanded: true }]) {
      await page.evaluate((p) => localStorage.setItem('songkhanong.settings.v2', JSON.stringify(p)), patch)
      await page.reload()
      await page.waitForFunction(() => document.documentElement.dataset.ready === '1' && window.__valley!.snapshot().render.frames > 3, null, { timeout: 60_000 })
      await checkLayout(page)
    }
    expect(errors).toEqual([])
  })

test('แตะช่องเพื่อเลือก ขีดน้ำ จำนวน และหยิบเครื่องมืออื่นจากกระเป๋า', async ({ page }, info) => {
  test.skip(!info.project.use.hasTouch)
  const errors = await open(page)
  for (const gone of ['btn-tool', 'btn-item', 'wheel']) await expect(page.getByTestId(gone)).toHaveCount(0)
  // เริ่มเกม: เมล็ด 9 ในมือ
  await expect(slot(page, 3)).toHaveAttribute('data-item', /เมล็ด/)
  await expect(page.getByTestId('slot-3-count')).toHaveText('9')
  await slot(page, 1).tap()
  expect((await snap(page)).tool).toBe('can')
  await expect(slot(page, 1)).toHaveAttribute('data-selected', '1')
  await expect(slot(page, 3)).toHaveAttribute('data-held', '1') // เมล็ดยังอยู่อีกมือ
  const level = () => page.getByTestId('slot-1-water').locator('i').evaluate((e) => e.getBoundingClientRect().height / e.parentElement!.clientHeight)
  await expect(page.getByTestId('slot-1-water')).toBeVisible()
  await page.evaluate(() => window.__valley!.setCan(10))
  expect(await level()).toBeGreaterThan(0.3)
  expect(await level()).toBeLessThan(0.7)
  await slot(page, 0).tap()
  expect((await snap(page)).tool).toBe('hoe')
  await expect(page.getByTestId('slot-1-water')).toBeVisible() // เห็นน้ำแม้ไม่ได้ถือบัว
  await page.evaluate(() => window.__valley!.setCan(0))
  await expect(page.getByTestId('slot-1-water')).toHaveAttribute('data-empty', '1')
  await page.evaluate(() => window.__valley!.setCan(14))

  // ของในมือ: ได้มะเขือ 3 → อยู่กระเป๋า แตะช่องที่ 5 = ถือ แตะช่องเมล็ด = กลับไปถือเมล็ด
  await page.evaluate(() => window.__valley!.give('eggplant', 3))
  await expect(page.getByTestId('slot-4-count')).toHaveText('3')
  await slot(page, 4).tap()
  expect((await snap(page)).handItem).toEqual({ id: 'eggplant', count: 3 })
  await expect(slot(page, 4)).toHaveAttribute('data-selected', '1')
  await page.waitForTimeout(1300)
  await page.screenshot({ path: out(`2-item-${info.project.name}`) })
  await slot(page, 3).tap()
  expect((await snap(page)).handItem).toEqual({ id: 'seed:radish', count: 9 })
  await expect(slot(page, 3)).toHaveAttribute('data-selected', '1')

  // เครื่องมือที่ไม่อยู่ในแถบ: ทุกชิ้นที่พกหยิบได้จากกระเป๋า แล้วขึ้นช่องที่ 3
  const third = async () => (await snap(page)).inventory
  const others = [(await third()).handTool, ...(await third()).tools].filter((t): t is string => !!t && !['hoe', 'can'].includes(t))
  expect(others).toContain('sickle')
  for (const id of others) {
    const s = await third()
    if (s.handTool === id) continue
    await page.getByTestId('btn-bag').tap()
    await page.getByTestId(`bag-tool-${s.tools.indexOf(id)}`).tap()
    await page.getByTestId('bag-act-hold').tap()
    await page.getByTestId('panel-close').tap()
    expect((await snap(page)).tool).toBe(id)
    await expect(slot(page, 2)).toHaveAttribute('data-kind', id)
    await expect(slot(page, 2)).toHaveAttribute('data-selected', '1')
  }
  await page.waitForTimeout(1300)
  await page.screenshot({ path: out(`3-from-bag-${info.project.name}`) })
  expect(errors).toEqual([])
})

test('ไอคอนความล้า: ซ่อนตอนไม่ล้า ขึ้นข้างแถบพลัง 3 ระดับ และไม่ดันผังให้ทับกัน', async ({ page }, info) => {
  const errors = await open(page)
  const icon = page.getByTestId('fatigue')
  await expect(icon).toBeHidden()
  const looks = new Set<string>()
  for (const [fatigue, level, text] of [[5, '1', 'เริ่มล้า'], [45, '2', 'ล้ามาก ควรพัก'], [80, '3', 'ใกล้หมดสติ รีบพัก']] as const) {
    await page.evaluate((f) => window.__valley!.setVitals(40, f), fatigue)
    await expect(icon).toBeVisible()
    await expect(icon).toHaveAttribute('data-level', level)
    await expect(icon).toHaveText(text)
    looks.add(await icon.locator('svg').innerHTML())
    const [a, b] = [await box(page, 'fatigue'), await box(page, 'status')]
    expect(a.x + a.width).toBeLessThanOrEqual(b.x + b.width)
    await checkLayout(page)
    await page.screenshot({ path: out(`4-fatigue-${level}-${info.project.name}`) })
  }
  expect(looks.size).toBe(3)
  await page.evaluate(() => window.__valley!.setVitals(100, 0))
  await expect(icon).toBeHidden()
  expect(errors).toEqual([])
})

test('ไอคอนฤดูตามฤดูจริงของเกมครบ 4 ฤดู ทั้งวันแรกและวันสุดท้าย', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile-landscape')
  const errors = await open(page)
  const img = page.locator('.hud-clockface > img.hud-pic').first()
  const seen = new Set<string>()
  for (const [i, name, file] of [[0, 'ใบไม้ผลิ', 'zinnia'], [1, 'ร้อน', 'sunflower'], [2, 'ใบไม้ร่วง', 'pumpkin'], [3, 'หนาว', 'w-snow']] as const) {
    const urls: string[] = []
    for (const day of [0, 29]) {
      await page.evaluate((d) => window.__valley!.setDay(d), i * 30 + day)
      await expect(page.getByTestId('date')).toHaveText(new RegExp(`${name}.*${day + 1}$`))
      await expect(img).toHaveAttribute('src', new RegExp(`${file}|^data:`))
      expect(await img.evaluate((e: HTMLImageElement) => e.decode().then(() => e.naturalWidth))).toBeGreaterThan(0)
      urls.push((await img.getAttribute('src'))!)
    }
    expect(urls[0]).toBe(urls[1]) // ทั้งฤดูใช้ไอคอนเดียว
    seen.add(urls[0])
    await page.locator('.hud-clockface').screenshot({ path: out(`5-season-${i + 1}`) })
  }
  expect(seen.size).toBe(4) // แต่ละฤดูคนละไอคอน
  expect(errors).toEqual([])
})
