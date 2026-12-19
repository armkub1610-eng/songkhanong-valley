// HARVEST_PLAN 3.0 "สลับเครื่องมือ/ของแล้วต้องรู้ทันทีว่าถืออะไร": ชูชิ้นใหม่เหนือหัว + ป้ายชื่อ และภาพจริงบนปุ่ม
// ถ่ายภาพที่ 844×390 และ 960×393 ขณะโชว์ครบ 6 ชิ้น → docs/shots/switch-show/
import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { openGame, shotsRoot, snap } from './helpers'

test.beforeEach(({}, info) => {
  test.skip(info.project.name !== 'mobile-landscape', 'ชุดนี้ตั้งขนาดจอเอง (844×390 และ 960×393 แบบสัมผัส)')
})

const TOOLS = [
  ['hoe', 'จอบ', 'จอบ'],
  ['can', 'บัวรดน้ำ', 'บัว'],
  ['sickle', 'เคียว', 'เคียว'],
  ['axe', 'ขวาน', 'ขวาน'],
  ['hammer', 'ค้อน', 'ค้อน'],
  ['rod', 'เบ็ดตกปลา', 'เบ็ด'],
] as const

async function giveAllTools(page: Page) {
  await page.evaluate(() => {
    const game = window.__valley!
    const inv = game.snapshot().inventory
    inv.size = 'large'
    inv.handTool = 'hoe'
    inv.tools = ['can', 'sickle', 'axe', 'hammer', 'rod', null, null, null]
    inv.items = [{ id: 'eggplant', count: 3 }, { id: 'seed:chili', count: 9 }, null, null, null, null, null, null]
    game.setInventory(inv)
  })
}

for (const [w, h] of [
  [844, 390],
  [960, 393],
] as const)
  test(`โชว์เครื่องมือเหนือหัวเมื่อสลับ ครบ 6 ชิ้น ที่ ${w}×${h}`, async ({ page }) => {
    test.setTimeout(300_000)
    await page.setViewportSize({ width: w, height: h })
    const errors = await openGame(page, '?time=10:00&weather=sun')
    await giveAllTools(page)
    await page.evaluate(() => window.__valley!.teleport(-0.5, 3)) // ที่โล่งกลางสวน ไม่มีอะไรบังหัว
    await expect.poll(async () => (await snap(page)).showing).toBeNull()
    for (const [id, label, short] of TOOLS) {
      // ถ่ายให้ทันช่วงค้าง 600 ms: ถ้าไม่ทัน (เครื่องช้า) สลับใหม่แล้วถ่ายซ้ำ
      let ok = false
      let seen: Awaited<ReturnType<typeof snap>> | null = null
      for (let attempt = 0; attempt < 6 && !ok; attempt++) {
        await page.evaluate((t) => {
          const game = window.__valley!
          if (game.snapshot().tool === t) game.setTool(t === 'hoe' ? 'can' : 'hoe')
          game.setTool(t)
        }, id)
        await expect.poll(async () => (await snap(page)).showing?.t ?? 0).toBeGreaterThan(0.15)
        await page.screenshot({ path: path.join(shotsRoot, 'switch-show', `${w}x${h}-${id}.png`) })
        seen = await snap(page)
        const sh = seen.showing
        ok = !!sh && sh.id === id && sh.t < 0.75
      }
      expect(ok, `ถ่ายภาพขณะโชว์ ${id} ไม่ทัน`).toBe(true)
      let s = seen! // สถานะ ณ ตอนถ่ายภาพ (ยังอยู่ในช่วงโชว์)
      expect(s.showing).toMatchObject({ kind: 'tool', id, label, hasObject: true })
      expect(s.tool).toBe(id)
      expect(s.toolInHand).toBe(0) // ไม่ได้ถือในมือ: ชูโชว์แล้วกลับเป็นมือเปล่า
      // ปุ่มสลับเครื่องมือ: ภาพจริงของชิ้น + ชื่อสั้น
      const btn = page.getByTestId('btn-tool')
      await expect(btn).toHaveAttribute('data-thumb', '1')
      await expect(btn.locator('.hud-cap')).toHaveText(short)
      expect(await btn.locator('img.hud-thumb').getAttribute('src')).toMatch(/^data:image\/png;base64,.{500,}/)
      const cap = (await btn.locator('.hud-cap').boundingBox())!
      const box = (await btn.boundingBox())!
      expect(cap.x).toBeGreaterThanOrEqual(box.x - 0.5) // ชื่อสั้นอยู่ในปุ่ม ไม่เพิ่มพื้นที่ HUD
      expect(cap.y + cap.height).toBeLessThanOrEqual(box.y + box.height + 0.5)
      // โชว์จบแล้วหายเอง ป้ายชื่อถูกถอด
      await expect.poll(async () => (await snap(page)).showing, { timeout: 20_000 }).toBeNull()
      await expect(page.locator('[data-label="show"]')).toHaveCount(0)
      s = await snap(page)
      expect(s.toolInHand).toBe(0)
    }
    // ภาพบนปุ่มของแต่ละชิ้นต้องไม่เหมือนกัน (ดูออกว่าเป็นคนละชิ้น)
    const urls = new Set<string>()
    for (const [id] of TOOLS) {
      await page.evaluate((t) => window.__valley!.setTool(t), id)
      urls.add((await page.getByTestId('btn-tool').locator('img.hud-thumb').getAttribute('src'))!)
    }
    expect(urls.size).toBe(6)
    expect(errors, errors.join('\n')).toEqual([])
  })

test('สลับรัว: ตัดของเดิมแล้วโชว์ชิ้นล่าสุด เดินต่อได้ระหว่างโชว์; สลับของก็โชว์และมีป้ายชื่อ', async ({ page }) => {
  const errors = await openGame(page, '?time=10:00&weather=sun')
  await giveAllTools(page)
  await page.evaluate(() => window.__valley!.setTool('hoe'))
  await expect.poll(async () => (await snap(page)).showing, { timeout: 20_000 }).toBeNull()
  // แตะปุ่มสลับเครื่องมือ 3 ครั้งติดกัน: จอบ → บัว → เคียว → ขวาน
  const btn = page.getByTestId('btn-tool')
  for (const want of ['can', 'sickle', 'axe']) {
    await btn.tap()
    await expect.poll(async () => (await snap(page)).tool).toBe(want)
  }
  let s = await snap(page)
  expect(s.tool).toBe('axe')
  expect(s.showing).toMatchObject({ kind: 'tool', id: 'axe', label: 'ขวาน' })
  expect(s.showing!.t).toBeLessThan(0.6) // เริ่มนับใหม่จากชิ้นล่าสุด
  await expect(page.locator('[data-label="show"]')).toHaveText('ขวาน')
  await expect(page.locator('[data-label="show"]')).toHaveCount(1)
  // สลับของ: มือถือเมล็ดอยู่ → ชิ้นถัดไป
  await expect.poll(async () => (await snap(page)).showing, { timeout: 20_000 }).toBeNull()
  await page.getByTestId('btn-item').tap()
  s = await snap(page)
  expect(s.showing?.kind).toBe('item')
  expect(s.handItem).not.toBeNull()
  await expect(page.locator('[data-label="show"]')).toContainText(s.showing!.label)
  const item = page.getByTestId('btn-item')
  await expect(item).toHaveAttribute('data-thumb', '1')
  expect((await item.locator('.hud-cap').textContent())!.length).toBeGreaterThan(0)
  // เดินระหว่างโชว์ได้ (คีย์บอร์ดบนโปรเจกต์นี้ใช้ทดสอบการเคลื่อนที่อย่างเดียว)
  await page.evaluate(() => window.__valley!.setTool('hammer'))
  await page.keyboard.down('KeyW')
  await expect.poll(async () => (await snap(page)).player.speed).toBeGreaterThan(1)
  await page.keyboard.up('KeyW')
  expect(errors, errors.join('\n')).toEqual([])
})
