// บทจาก docs/content + ให้ของขวัญ 5 ระดับ + รูปหน้า/สีหน้า/ฟองอารมณ์ (CAST_AND_TOWN 5, 5.1) — จอสัมผัสสองขนาด
import fs from 'node:fs'
import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { openGame, shotsRoot, snap, waitSim } from './helpers'

test.beforeEach(({}, info) => {
  test.skip(info.project.name === 'desktop', 'ทดสอบบนจอสัมผัส')
})

const content = (file: string) => JSON.parse(fs.readFileSync(path.join(shotsRoot, '../content', file), 'utf8'))
const shot = (page: Page, project: string, name: string) => page.screenshot({ path: path.join(shotsRoot, 'gifts', `${project}-${name}.png`) })

async function hold(page: Page, id: string, count: number) {
  await page.evaluate(
    ([item, n]) => {
      const game = window.__valley!
      const inv = game.snapshot().inventory
      inv.handItem = { id: item as string, count: n as number }
      game.setInventory(inv)
    },
    [id, count] as const,
  )
}
async function near(page: Page, id: string) {
  const n = (await snap(page)).npcs.find((x) => x.id === id)!
  const [dx, dz] = id === 'kheng' ? [-0.8, -0.4] : [-0.2, 1.1] // ลุงเข่งยืนติดประตูน้ำ เข้าหาจากฝั่งบ้าน
  await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [n.x + dx, n.z + dz])
  await expect.poll(async () => (await snap(page)).target?.id).toBe(id)
}
async function closeDialogue(page: Page) {
  await page.getByTestId('dialogue').tap()
  if (await page.getByTestId('dialogue').isVisible()) await page.getByTestId('dialogue').tap()
  await expect(page.getByTestId('dialogue')).toBeHidden()
}

test('ให้ของโปรดกับมะปราง: ยืนยันก่อนให้ รูปหน้าเขิน ฟองหัวใจ บทจาก docs/content; ให้ซ้ำวันเดียวกันตกใจ ไม่ได้แต้ม', async ({ page }, info) => {
  const errors = await openGame(page, '?day=2&time=17:00&weather=sun') // มะปรางมาดูแปลงหลังเลิกงาน
  const romance = content('romance/maprang.json')
  await hold(page, 'tomato', 2)
  await near(page, 'maprang')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('panel-title')).toHaveText('ให้มะเขือเทศกับมะปราง?') // กล่องยืนยัน กันกดพลาด
  await shot(page, info.project.name, '01-confirm')
  await page.evaluate(() => window.__valley!.holdShow(true)) // ค้างฟองอารมณ์ไว้ตรวจและถ่ายภาพ (เกมจริง 1.2 วินาที)
  await page.getByTestId('gift-yes').tap()
  await expect(page.getByTestId('dialogue-name')).toHaveText('มะปราง')
  await expect(page.getByTestId('dialogue-text')).toHaveText(romance.gift.loved)
  await expect(page.getByTestId('dialogue')).toHaveAttribute('data-face', 'shy')
  const face = page.getByTestId('dialogue-face')
  await expect(face).toBeVisible()
  const shySrc = (await face.getAttribute('src'))!
  expect(shySrc).toMatch(/maprang[-/]shy/)
  expect(await face.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true) // รูปโหลดได้จริง
  await expect(page.getByTestId('dialogue-heart')).toHaveAttribute('data-heart', 'purple')
  let s = await snap(page)
  expect(s.lastGift).toMatchObject({ to: 'maprang', item: 'tomato', level: 'loved', delta: 20, face: 'shy', bubble: 'heart' })
  expect(s.friendship.maprang).toBe(20)
  expect(s.handItem).toEqual({ id: 'tomato', count: 1 })
  expect(s.faces.maprang).toBe('shy') // ตัวสั่งสีหน้าของโมเดล 3D (รอ hook ของฝั่งกราฟิก)
  expect(s.emote).toBe('heart')
  await expect(page.locator('[data-label="emote"]')).toHaveAttribute('data-bubble', 'heart')
  await shot(page, info.project.name, '02-loved')
  await page.evaluate(() => window.__valley!.holdShow(false))
  await closeDialogue(page)
  await expect.poll(async () => (await snap(page)).emote, { timeout: 20_000 }).toBeNull() // ฟองขึ้น 1.2 วินาทีแล้วหาย
  await expect(page.locator('[data-label="emote"]')).toHaveCount(0)
  await expect.poll(async () => (await snap(page)).faces.maprang).toBe('normal')

  // ให้ซ้ำวันเดียวกัน
  await near(page, 'maprang')
  await page.getByTestId('btn-use').tap()
  await page.getByTestId('gift-yes').tap()
  await expect(page.getByTestId('dialogue-text')).toHaveText('วันนี้ให้แล้วนี่')
  await expect(page.getByTestId('dialogue')).toHaveAttribute('data-face', 'surprised')
  expect(await face.getAttribute('src')).toMatch(/maprang-surprised/)
  s = await snap(page)
  expect(s.lastGift).toMatchObject({ level: null, delta: 0, bubble: 'surprise' })
  expect(s.friendship.maprang).toBe(20)
  expect(s.handItem).toEqual({ id: 'tomato', count: 1 }) // ของไม่ถูกรับ
  await shot(page, info.project.name, '03-repeat-surprised')
  await closeDialogue(page)

  // ของที่ไม่ชอบ (วันถัดไป): หน้าเศร้า หยดเหงื่อ แต้มลด
  await page.evaluate((d) => window.__valley!.setDay(d), s.clock.dayIndex + 1)
  await page.evaluate(() => window.__valley!.setHour(17))
  await expect.poll(async () => (await snap(page)).npcs.some((n) => n.id === 'maprang')).toBe(true)
  await hold(page, 'sweets', 1).catch(() => {})
  await hold(page, 'marigold', 1) // ดอกไม้: มะปรางเฉย ๆ
  await near(page, 'maprang')
  await page.getByTestId('btn-use').tap()
  await page.getByTestId('gift-yes').tap()
  await expect(page.getByTestId('dialogue-text')).toHaveText(romance.gift.neutral)
  await expect(page.getByTestId('dialogue')).toHaveAttribute('data-face', 'normal')
  expect((await snap(page)).lastGift).toMatchObject({ level: 'neutral', delta: 2, bubble: 'dots' })
  expect(errors, errors.join('\n')).toEqual([])
})

test('แผ่นยืนยันของขวัญไม่ปิดหรือเลือกเองเมื่อยกนิ้วจากปุ่มใช้ แม้แผ่นเปิดขึ้นมาใต้นิ้ว', async ({ page }) => {
  await openGame(page, '?day=2&time=17:00&weather=sun')
  await hold(page, 'tomato', 2)
  await near(page, 'maprang')
  await page.getByTestId('btn-use').tap()
  await waitSim(page, 0.5)
  await expect(page.getByTestId('gift-yes')).toBeVisible()
  expect((await snap(page)).lastGift).toBeNull()
  await expect(page.getByTestId('dialogue')).toBeHidden()
  await page.getByTestId('panel-close').tap() // แตะใหม่บนแผ่นใช้ได้ตามปกติ
  await expect(page.getByTestId('panel')).toBeHidden()
})

test('คนทั่วไป: มีรูปหน้าแต่ไม่มีหัวใจ; เลือก "แค่คุย" ได้; ให้ของคนทั่วไปแจ้งผลสั้น ๆ ไม่แต่งบทแทน', async ({ page }, info) => {
  const errors = await openGame(page, '?day=2&time=10:00&weather=sun')
  await hold(page, 'carrot', 2)
  await near(page, 'kheng')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('panel-title')).toHaveText('ให้แครอทกับลุงเข่ง?')
  await page.getByTestId('gift-talk').tap()
  await expect(page.getByTestId('dialogue-name')).toHaveText('ลุงเข่ง')
  await expect(page.getByTestId('dialogue-text')).toHaveText('กุญแจดอกนี้เคยหนักกว่าทั้งพวงเสียอีก') // บทเดิมของเกมต้นฉบับ
  await expect(page.getByTestId('dialogue-face')).toHaveAttribute('src', /kheng/) // ชาวบ้านทั้ง 42 คนมีรูปหน้าพิกเซลแล้ว
  await expect(page.getByTestId('dialogue')).toHaveAttribute('data-portrait', '1')
  await expect(page.getByTestId('dialogue-heart')).toHaveText('') // ไม่ใช่คู่จีบ ไม่แสดงหัวใจ
  let s = await snap(page)
  expect(s.friendship.kheng).toBe(1) // คุยครั้งแรกของวัน +1
  expect(s.handItem).toEqual({ id: 'carrot', count: 2 })
  await shot(page, info.project.name, '04-no-portrait')
  await closeDialogue(page)
  await near(page, 'kheng')
  await page.getByTestId('btn-use').tap()
  await page.getByTestId('gift-yes').tap()
  await expect(page.getByTestId('toast')).toHaveText('ให้แครอทกับลุงเข่งแล้ว · เฉย ๆ')
  await expect(page.getByTestId('dialogue')).toBeHidden()
  s = await snap(page)
  expect(s.lastGift).toMatchObject({ to: 'kheng', level: 'neutral', delta: 2, bubble: 'dots' })
  expect(s.friendship.kheng).toBe(3)
  expect(s.handItem).toEqual({ id: 'carrot', count: 1 })
  // ถือเมล็ด (ไม่ใช่ของขวัญ) กดใช้ = คุยเลย ไม่ถามเรื่องให้ของ
  await hold(page, 'seed:radish', 9)
  await near(page, 'kheng')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('dialogue-name')).toHaveText('ลุงเข่ง')
  await expect(page.getByTestId('panel')).toBeHidden()
  expect(errors, errors.join('\n')).toEqual([])
})

test('บทจาก docs/content: บทจีบตามฤดู×สีหัวใจ และบทเทศกาลของวันงาน; {player} ถูกแทนด้วยชื่อ', async ({ page }) => {
  const errors = await openGame(page, '?day=2&time=17:00&weather=sun')
  const romance = content('romance/maprang.json')
  const festivals = content('festivals.json')
  const talk = async (id: string) => {
    await near(page, id)
    await page.getByTestId('btn-use').tap()
    const line = (await snap(page)).talk[id].line
    await expect(page.getByTestId('dialogue-text')).toHaveText(line.split('{player}').join('ต้นกล้า'))
    await closeDialogue(page)
    return line
  }
  // วันแรกที่เจอ: บทเดิมของเกมต้นฉบับ
  expect(await talk('maprang')).toBe('รอยแตกที่ขอบดินคือดินขาดน้ำ ลองรดน้ำดูสิ')
  // วันถัดไป (พุธ ใบไม้ผลิ หัวใจดำ): บทจีบของฤดูใบไม้ผลิ ช่วงดำ–ม่วง
  const d = (await snap(page)).clock.dayIndex
  await page.evaluate((x) => window.__valley!.setDay(x), d + 1)
  const springBlack = romance.lines.filter((l: { season: string; heart: string }) => l.season === 'spring' && ['black', 'purple'].includes(l.heart)).map((l: { text: string }) => l.text)
  const day2 = await talk('maprang')
  expect(springBlack).toContain(day2)
  expect((await snap(page)).friendship.maprang).toBe(8) // คู่จีบ คุยวันละครั้ง +4
  // หัวใจฟ้า: ใช้บทช่วงฟ้า–เขียว และกรอบบทพูดแสดงหัวใจสีฟ้า
  await page.evaluate((x) => {
    window.__valley!.setFriendship('maprang', 250)
    window.__valley!.setDay(x)
  }, d + 2)
  const springBlue = romance.lines.filter((l: { season: string; heart: string }) => l.season === 'spring' && ['blue', 'green'].includes(l.heart)).map((l: { text: string }) => l.text)
  await near(page, 'maprang')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('dialogue-heart')).toHaveAttribute('data-heart', 'blue')
  expect(springBlue).toContain((await snap(page)).talk.maprang.line)
  await closeDialogue(page)
  // วันเทศกาล (ใบไม้ผลิ 7 งานน้ำชาใต้ใบบัว): ลุงเข่งพูดบทของงาน
  await page.evaluate(() => window.__valley!.setHour(10))
  await talk('kheng') // เจอครั้งแรก = บทเดิม
  await page.evaluate(() => {
    window.__valley!.setDay(6)
    window.__valley!.setHour(10)
  })
  expect(await talk('kheng')).toBe(festivals.tea.villagers.kheng)
  expect((await snap(page)).content).toEqual({ problems: 6, missing: expect.arrayContaining(['letters.json', 'radio.json', 'events.json', 'items.json']) })
  expect(errors, errors.join('\n')).toEqual([])
})
