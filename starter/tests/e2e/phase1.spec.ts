// เฟส 1 — บังคับมือถือ: ปุ่ม 7 ปุ่มชิดขอบ + จอยลอย (HARVEST_PLAN 3.0) ทดสอบด้วยนิ้วจำลองล้วน ไม่ใช้คีย์บอร์ด
import { expect, test, type Page } from '@playwright/test'
import { center, fingers, openGame, shot, snap, waitSim } from './helpers'

test.beforeEach(({}, info) => {
  test.skip(!info.project.use.hasTouch, 'เฟส 1 ตัดสินที่จอมือถือแบบ touch')
})

const plot = async (page: Page, id: string) => (await snap(page)).plots.find((p) => p.id === id)!
const BUTTONS = ['btn-use', 'btn-stow', 'btn-tool', 'btn-item', 'btn-bag', 'btn-map', 'btn-menu']

/** แตะปุ่มสลับเครื่องมือจนได้ชิ้นที่ต้องการ */
async function pickTool(page: Page, tool: string) {
  for (let i = 0; i < 4 && (await snap(page)).tool !== tool; i++) await page.getByTestId('btn-tool').tap()
  expect((await snap(page)).tool).toBe(tool)
}
/** กดปุ่มใช้แล้วรอให้ท่าใช้จบ */
async function pressUse(page: Page) {
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).using, { timeout: 30_000 }).toBeNull()
}

test('ผังปุ่ม 7 ปุ่ม: พื้นที่รวม ≤ 12% ชิดขอบ ไม่บังตัวละคร จางเมื่อไม่ได้แตะ', async ({ page }, info) => {
  const errors = await openGame(page)
  const vp = page.viewportSize()!
  const rects = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-hud-area]')].map((e) => {
      const r = e.getBoundingClientRect()
      return { id: e.dataset.testid!, x: r.x, y: r.y, w: r.width, h: r.height, label: e.getAttribute('aria-label') }
    }),
  )
  expect(rects.map((r) => r.id).sort()).toEqual([...BUTTONS, 'status', 'clockface'].sort()) // ปุ่มค้างบนจอ 7 ปุ่ม + แถบสถานะ ไม่มากกว่านี้
  const area = rects.reduce((sum, r) => sum + r.w * r.h, 0)
  const ratio = area / (vp.width * vp.height)
  info.annotations.push({ type: 'hud-area', description: `${(ratio * 100).toFixed(1)}% ของจอ ${vp.width}x${vp.height}` })
  expect(ratio).toBeLessThanOrEqual(0.12)

  const by = Object.fromEntries(rects.map((r) => [r.id, r]))
  // จอเตี้ยกว่า 420 (มือถือแนวนอน): ปุ่มเล็กลง แถบบนบางแถวเดียว
  const short = vp.height < 420
  expect(by['btn-use'].w).toBe(short ? 56 : 64)
  for (const id of ['btn-stow', 'btn-tool', 'btn-item']) expect(by[id].w).toBe(short || vp.width < vp.height ? 44 : 48)
  for (const id of ['btn-bag', 'btn-map', 'btn-menu']) expect(by[id].w).toBe(short ? 36 : 44)
  expect(by.status.h).toBeLessThanOrEqual(short ? 36 : 68)
  if (short) expect(by.clockface.h).toBeLessThanOrEqual(36)
  expect(by.status.w).toBeLessThanOrEqual(vp.width * 0.4)
  for (const id of BUTTONS) expect(by[id].label, id).toMatch(/[\u0E00-\u0E7F]/) // aria-label ภาษาไทย

  // ชิดขอบ: ปุ่มใช้มุมขวาล่าง, เมนูมุมขวาบน, สถานะมุมซ้ายบน
  expect(vp.width - (by['btn-use'].x + by['btn-use'].w)).toBeLessThanOrEqual(16)
  expect(vp.height - (by['btn-use'].y + by['btn-use'].h)).toBeLessThanOrEqual(16)
  expect(by['btn-menu'].y).toBeLessThanOrEqual(16)
  expect(by.status.x).toBeLessThanOrEqual(16)
  // ไม่ซ้อนกัน และห่างกัน ≥ 8px
  for (let i = 0; i < rects.length; i++)
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i]
      const b = rects[j]
      const gapX = Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w))
      const gapY = Math.max(a.y - (b.y + b.h), b.y - (a.y + a.h))
      expect(Math.max(gapX, gapY), `${a.id} ↔ ${b.id}`).toBeGreaterThanOrEqual(8 - 0.01)
    }
  // ตัวละครและสิ่งตรงหน้าไม่ถูกบัง: หัว-ตัว-เท้าของผู้เล่น และแปลงตรงหน้า อยู่นอกทุกปุ่ม
  const s = await snap(page)
  const pts = await page.evaluate(
    ([x, z]) => [0, 1.1, 2.2].map((y) => window.__valley!.project(x, y, z)).concat(window.__valley!.project(-2, 0.3, 5.8)),
    [s.player.x, s.player.z],
  )
  for (const p of pts)
    for (const r of rects) expect(p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h, r.id).toBe(false)
  // ไม่มีแถบเครื่องมือ 1–4 ปุ่มซูม หรือปุ่มข้อความลอยกลางจอ
  for (const gone of ['tool-hoe', 'zoom-in', 'zoom-out', 'action']) await expect(page.getByTestId(gone)).toHaveCount(0)

  // โปร่ง 70% → จาง 35% เมื่อไม่ได้แตะ 4 วินาที → กลับมาชัดทันทีเมื่อแตะจอ
  const opacity = () => page.getByTestId('btn-tool').evaluate((e) => Number(getComputedStyle(e).opacity))
  const f = await fingers(page)
  await f.tap(1, vp.width * 0.7, vp.height * 0.45)
  await expect.poll(opacity).toBeCloseTo(0.7, 1)
  await shot(page, info, 1, '01-layout')
  await page.waitForTimeout(4600)
  await expect.poll(opacity).toBeCloseTo(0.35, 1)
  await shot(page, info, 1, '02-layout-idle')
  await f.tap(1, vp.width * 0.7, vp.height * 0.45)
  await expect.poll(opacity).toBeCloseTo(0.7, 1)
  expect(errors, errors.join('\n')).toEqual([])
})

test('จอยลอยครึ่งซ้าย: เดินเป็นวงกลม ลากเบาเดิน ลากสุดวิ่ง มือเปล่า', async ({ page }, info) => {
  await openGame(page)
  await page.evaluate(() => window.__valley!.teleport(-5.5, 8.6)) // ลานว่างทางใต้ของแปลง
  const vp = page.viewportSize()!
  const f = await fingers(page)
  const ox = vp.width * 0.22
  const oy = vp.height * 0.6
  expect((await snap(page)).toolInHand).toBe(0) // มือเปล่าเป็นท่าปกติ
  await expect(page.getByTestId('stick')).toHaveAttribute('data-active', '0')

  await f.down(1, ox, oy)
  // ลากเบา (ครึ่งรัศมี) = เดิน
  await f.move(1, ox, oy - 28)
  await waitSim(page, 0.8)
  const walk = await snap(page)
  expect(walk.player.speed).toBeGreaterThan(3.2)
  expect(walk.player.speed).toBeLessThan(3.9)
  await expect(page.getByTestId('stick')).toHaveAttribute('data-active', '1')
  expect(await page.getByTestId('stick').evaluate((e) => Number(getComputedStyle(e).opacity))).toBeLessThanOrEqual(1)
  await shot(page, info, 1, '03-joystick-walk')
  // ลากสุด = วิ่ง
  await page.evaluate(() => window.__valley!.teleport(-5.5, 8.6))
  await f.move(1, ox, oy - 56)
  await waitSim(page, 0.7)
  expect((await snap(page)).player.speed).toBeGreaterThan(5.4)

  // หมุนจอยครบรอบ: ตัวละครต้องเดินครบทุกทิศ (หัวหันครบ 4 ควอดแรนต์) และกลับมาใกล้จุดเดิม
  await page.evaluate(() => window.__valley!.teleport(-5.5, 8.6))
  const quadrants = new Set<number>()
  const trail: { x: number; z: number }[] = []
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2
    await f.move(1, ox + Math.sin(a) * 30, oy - Math.cos(a) * 30)
    await waitSim(page, 0.12)
    const s = await snap(page)
    trail.push({ x: s.player.x, z: s.player.z })
    const h = Math.atan2(Math.sin(s.player.heading), Math.cos(s.player.heading))
    quadrants.add(Math.floor((h + Math.PI) / (Math.PI / 2)) % 4)
  }
  await f.up(1)
  expect(quadrants.size).toBe(4)
  const xs = trail.map((p) => p.x)
  const zs = trail.map((p) => p.z)
  expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(1) // เคลื่อนเป็นวง ไม่ใช่เส้นตรง
  expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(1)
  await waitSim(page, 0.4)
  const stopped = await snap(page)
  expect(stopped.player.speed).toBeLessThan(0.2) // ปล่อยนิ้วแล้วหยุด
  await expect(page.getByTestId('stick')).toHaveAttribute('data-active', '0')
  expect(stopped.counts.orbit).toBe(0)
  expect(stopped.counts.use).toBe(0)
})

test('ไถ หว่าน รด เก็บ ด้วยปุ่ม: เครื่องมือโผล่เฉพาะตอนใช้ ของที่เก็บชูเหนือหัว เก็บ/วาง/หยิบได้', async ({ page }, info) => {
  await openGame(page)
  await page.evaluate(() => {
    window.__valley!.teleport(-2, 6.6) // หน้าแปลง 1 (ดินว่างยังไม่พรวน)
  })
  await expect.poll(async () => (await snap(page)).target?.id).toBe('p1')
  await expect(page.getByTestId('btn-use')).toHaveAttribute('data-icon', 'hoe') // ไอคอนปุ่มใช้บอกว่าแปลงนี้ต้องใช้จอบ

  // ถือบัวรดน้ำอยู่ → บอกให้ลองจอบ และไม่เล่นท่า
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toHaveText('ลองใช้จอบ')
  expect((await plot(page, 'p1')).tilled).toBe(false)

  await pickTool(page, 'hoe')
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).toolInHand).toBeGreaterThan(0.9) // จอบโผล่ในมือตอนใช้
  await shot(page, info, 1, '04-tool-in-hand')
  await expect.poll(async () => (await plot(page, 'p1')).tilled, { timeout: 30_000 }).toBe(true)
  await expect.poll(async () => (await snap(page)).using, { timeout: 30_000 }).toBeNull()

  // หว่าน: เมล็ดเป็น "ของในมือ" (ซองแรกจากลุงเข่ง 9 เมล็ด) — กดใช้ที่แปลงพรวนแล้ว
  await expect(page.getByTestId('btn-item')).toHaveAttribute('data-item', 'เมล็ดหัวไชเท้า')
  await expect(page.getByTestId('item-count')).toHaveText('9')
  await expect(page.getByTestId('btn-use')).toHaveAttribute('data-icon', 'seed') // แปลงนี้ต้องการเมล็ด
  await pressUse(page)
  expect(await plot(page, 'p1')).toMatchObject({ crop: 'radish', stage: 0, wet: false })
  await expect(page.getByTestId('item-count')).toHaveText('8')
  await pickTool(page, 'can')
  await pressUse(page)
  expect((await plot(page, 'p1')).wet).toBe(true)
  await expect(page.getByTestId('toast')).toHaveText('รดน้ำแล้ว')

  // หยุดใช้เกิน 1.5 วินาที → เครื่องมือหดหาย กลับเป็นมือเปล่า
  await waitSim(page, 2)
  expect((await snap(page)).toolInHand).toBe(0)

  // ปุ่มเก็บ: เมล็ดในมือเข้ากระเป๋า (มือว่างไว้รับผล)
  await page.getByTestId('btn-stow').tap()
  let s = await snap(page)
  expect(s.handItem).toBeNull()
  expect(s.inventory.items[0]).toEqual({ id: 'seed:radish', count: 8 })

  // เก็บผลที่แปลง 2 (มะเขือสุก) ด้วยเคียว → ชูเหนือหัว
  await page.evaluate(() => window.__valley!.teleport(-3.55, 6.6))
  await expect.poll(async () => (await snap(page)).target?.id).toBe('p2')
  await pickTool(page, 'sickle')
  await pressUse(page)
  const got = await snap(page)
  expect(got.carried).toBe('eggplant')
  expect(got.handItem).toEqual({ id: 'eggplant', count: 1 })
  expect(got.plots.find((p) => p.id === 'p2')).toMatchObject({ crop: 'eggplant', regrown: true }) // มะเขือเก็บซ้ำได้ ต้นยังอยู่
  await expect(page.getByTestId('btn-stow')).toHaveAttribute('data-carrying', '1')
  await waitSim(page, 0.6)
  await shot(page, info, 1, '05-carry-overhead')

  // ปุ่มเก็บ: แตะ = เข้ากระเป๋า
  await page.getByTestId('btn-stow').tap()
  s = await snap(page)
  expect(s.carried).toBeNull()
  expect(s.inventory.items[1]).toEqual({ id: 'eggplant', count: 1 })
  // สลับของวนไปถึงมะเขือในกระเป๋า → หยิบขึ้นมาถือ
  for (let i = 0; i < 4 && (await snap(page)).carried !== 'eggplant'; i++) await page.getByTestId('btn-item').tap()
  s = await snap(page)
  expect(s.carried).toBe('eggplant')
  // กดปุ่มเก็บค้างแล้วปล่อย = วางลงพื้นตรงหน้า
  const f = await fingers(page)
  const stow = await center(page, 'btn-stow')
  await f.tap(1, stow.x, stow.y, 650)
  s = await snap(page)
  expect(s.carried).toBeNull()
  expect(s.ground).toHaveLength(1)
  expect(s.ground[0]).toMatchObject({ item: 'eggplant', count: 1 })
  await shot(page, info, 1, '06-placed-on-ground')
  // ปุ่มใช้ตอนของอยู่ตรงหน้า = หยิบขึ้นมา (ไอคอนมือ)
  await expect.poll(async () => (await snap(page)).target?.kind).toBe('item')
  await expect(page.getByTestId('btn-use')).toHaveAttribute('data-icon', 'hand')
  await page.getByTestId('btn-use').tap()
  s = await snap(page)
  expect(s.carried).toBe('eggplant')
  expect(s.ground).toHaveLength(0)
})

test('คุยกับชาวบ้าน: แตะที่ตัวคนในฉาก เดินไปหาเอง กล่องบทพูดแสดงบทเดิม', async ({ page }, info) => {
  await openGame(page, '?time=17:00&weather=sun') // มะปรางมาดูแปลงหลังเลิกงาน
  await page.evaluate(() => {
    window.__valley!.teleport(-7.6, 2.6) // ทางตะวันตกของแปลง มองเห็นมะปรางไม่มีอะไรบัง
    window.__valley!.setCamera(0, 0, 7.35)
  })
  await waitSim(page, 0.6)
  const before = await snap(page)
  expect(Math.hypot(before.player.x + 6, before.player.z)).toBeGreaterThan(1.85) // อยู่นอกระยะคุย
  const at = await page.evaluate(() => window.__valley!.project(-6, 1.3, 0)) // ตัวมะปราง
  const f = await fingers(page)
  await f.tap(1, at.x, at.y)
  await expect(page.getByTestId('dialogue')).toBeVisible({ timeout: 30_000 }) // เดินไปหาเองแล้วเปิดบทพูด
  const s = await snap(page)
  expect(Math.hypot(s.player.x + 6, s.player.z)).toBeLessThan(1.85)
  expect(s.counts.tapScene - before.counts.tapScene).toBe(1)
  expect(s.counts.use).toBe(before.counts.use) // ไม่ได้กดปุ่มใช้เลย
  await expect(page.getByTestId('dialogue-name')).toHaveText('มะปราง')
  await expect(page.getByTestId('dialogue-role')).toHaveText('นักวิจัยดิน')
  await expect(page.getByTestId('btn-use')).toBeHidden() // ปุ่มซ่อนระหว่างคุย
  await shot(page, info, 1, '07-dialogue')
  // แตะระหว่างตัวหนังสือไหล = แสดงครบทันที, แตะเมื่อครบแล้ว = ปิด (ถ้าเครื่องช้าจนไหลจบก่อนแตะ ครั้งแรกจะปิดเลย)
  await page.getByTestId('dialogue').tap()
  if (await page.getByTestId('dialogue').isVisible()) {
    await expect(page.getByTestId('dialogue-text')).toHaveText('รอยแตกที่ขอบดินคือดินขาดน้ำ ลองรดน้ำดูสิ')
    await page.getByTestId('dialogue').tap()
  }
  await expect(page.getByTestId('dialogue')).toBeHidden()
  await expect(page.getByTestId('btn-use')).toBeVisible()

  // ปุ่มใช้เมื่อยืนใกล้คน: ไอคอนเป็นรูปพูด แล้วเปิดบทพูดได้เช่นกัน
  await expect(page.getByTestId('btn-use')).toHaveAttribute('data-icon', 'talk')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('dialogue-text')).toHaveText('รอยแตกที่ขอบดินคือดินขาดน้ำ ลองรดน้ำดูสิ') // รอตัวหนังสือไหลจบ
  await page.getByTestId('dialogue').tap() // แตะหลังแสดงครบ = ปิด
  await expect(page.getByTestId('dialogue')).toBeHidden()
})

test('กระเป๋า วงล้อเลือก เมนูตั้งค่า (สลับมือ ขนาดปุ่ม)', async ({ page }, info) => {
  await openGame(page)
  const vp = page.viewportSize()!
  // กระเป๋า: แผ่นเลื่อนขึ้นจากล่าง จอเตี้ยใช้เกือบเต็มความสูง (เจ้าของเกม 21 ธ.ค.) เหลือขอบบนให้แตะปิด จอสูงไม่เกิน 60%
  await page.getByTestId('btn-bag').tap()
  await expect(page.getByTestId('panel-title')).toHaveText('กระเป๋า · กระเป๋าเล็ก')
  const sheet = (await page.getByTestId('panel').boundingBox())!
  expect(sheet.height).toBeLessThanOrEqual((vp.height <= 520 ? vp.height - 23 : vp.height * 0.6 + 1))
  expect(Math.round(sheet.y + sheet.height)).toBe(vp.height) // ชิดขอบล่าง
  await shot(page, info, 1, '08-bag')
  // แตะช่องเครื่องมือ → รายละเอียด + ปุ่มถือ
  const second = (await snap(page)).inventory.tools[1]!
  await page.getByTestId('bag-tool-1').tap()
  await expect(page.getByTestId('bag-detail')).toBeVisible()
  await page.getByTestId('bag-act-hold').tap()
  expect((await snap(page)).tool).toBe(second)
  // ช่องล็อก: บอกวิธีปลดล็อก
  await page.getByTestId('bag-lock-item-2').tap()
  await expect(page.getByTestId('toast')).toHaveText('ซื้อกระเป๋าใบใหญ่ขึ้นได้ที่ร้านของชำ')
  // แตะนอกกรอบเพื่อปิด
  const f = await fingers(page)
  await f.tap(1, vp.width / 2, 12)
  await expect(page.getByTestId('panel')).toBeHidden()
  expect((await snap(page)).panel).toBe(false)

  // กดปุ่มสลับเครื่องมือค้าง = วงล้อ เลือกด้วยการแตะ
  const want = (await snap(page)).inventory.tools[0]!
  const tool = await center(page, 'btn-tool')
  await f.tap(1, tool.x, tool.y, 650)
  await expect(page.getByTestId('wheel')).toBeVisible()
  await shot(page, info, 1, '09-tool-wheel')
  await page.getByTestId('wheel-0').tap()
  expect((await snap(page)).tool).toBe(want)
  await expect(page.getByTestId('wheel')).toBeHidden()

  // เมนู: สลับมือ → ปุ่มใช้ย้ายไปซ้าย และจอยทำงานที่ครึ่งขวา
  await page.getByTestId('btn-menu').tap()
  await page.getByTestId('menu-settings').tap()
  await page.getByTestId('set-hand').tap()
  await page.getByTestId('set-scale').fill('120')
  await page.getByTestId('panel-close').tap()
  const use = await center(page, 'btn-use')
  expect(use.x).toBeLessThan(vp.width / 2)
  expect(Math.round(use.w)).toBe(vp.height < 420 ? 67 : 77) // 64 × 1.2
  await shot(page, info, 1, '10-left-handed')
  await page.evaluate(() => window.__valley!.teleport(-5.5, 8.6))
  await f.down(2, vp.width * 0.8, vp.height * 0.55)
  await f.move(2, vp.width * 0.8, vp.height * 0.55 - 40)
  await waitSim(page, 0.5)
  expect((await snap(page)).player.speed).toBeGreaterThan(3)
  await f.up(2)
  expect((await snap(page)).settings).toMatchObject({ leftHanded: true, buttonScale: 1.2 })
  // ค่าตั้งถูกจำไว้เมื่อเปิดเกมใหม่
  await openGame(page)
  expect((await center(page, 'btn-use')).x).toBeLessThan(vp.width / 2)
  await page.evaluate(() => localStorage.clear())
})

test('กล้อง: ลากครึ่งขวาหมุน ถ่างสองนิ้วซูม แตะสองครั้งกลับหลังตัวละคร', async ({ page }) => {
  await openGame(page)
  const vp = page.viewportSize()!
  const f = await fingers(page)
  const x = vp.width * 0.62
  const y = vp.height * 0.5
  await f.down(1, x, y)
  await f.move(1, x + 30, y)
  await f.move(1, x + 80, y + 20)
  await f.up(1)
  const turned = await snap(page)
  expect(turned.camera.yaw).toBeCloseTo(-80 * 0.005, 3)
  expect(turned.camera.tilt).toBeCloseTo(20 * 0.005, 3)
  expect(turned.counts.tapScene).toBe(0) // ลากไม่นับเป็นแตะ

  await f.down(1, x - 20, y)
  await f.down(2, x + 20, y)
  await f.move(2, x + 60, y) // ถ่างออก 40 → 80 = ซูมเข้า
  await f.up(2)
  await f.up(1)
  const zoomed = await snap(page)
  expect(zoomed.camera.zoom).toBeCloseTo(7.35 / 2, 1)
  expect(zoomed.counts.tapScene).toBe(0)

  // แตะสองครั้งต้องอยู่ในช่วง 350 ms — ถ้าเครื่องทดสอบหน่วงจนเกิน ให้ลองใหม่ (ไม่เกิน 4 รอบ)
  const isBehind = async () => {
    const s = await snap(page)
    return Math.cos(s.camera.yaw - (s.player.heading + Math.PI)) > 0.999
  }
  for (let i = 0; i < 4 && !(await isBehind()); i++) {
    await page.waitForTimeout(500)
    await f.tap(1, x, y - 60, 15)
    await f.tap(1, x, y - 60, 15)
  }
  const behind = await snap(page)
  expect(Math.cos(behind.camera.yaw - (behind.player.heading + Math.PI))).toBeCloseTo(1, 3)
  expect(behind.camera.tilt).toBe(0)
})

test('เดินด้วยนิ้วซ้ายพร้อมกดใช้ด้วยนิ้วขวา 60 วินาที ไม่มีการกดพลาด', async ({ page }, info) => {
  test.setTimeout(240_000)
  await openGame(page)
  await page.evaluate(() => window.__valley!.teleport(-5.5, 9))
  const vp = page.viewportSize()!
  const f = await fingers(page)
  const ox = vp.width * 0.22
  const oy = vp.height * 0.6
  const use = await center(page, 'btn-use')
  const start = await snap(page)
  await f.down(1, ox, oy)
  let presses = 0
  let moved = 0
  let last = start.player
  const home = { x: -5.5, z: 9 } // ลานว่าง: ไกลจากชาวบ้านและแปลง กดใช้แล้วไม่มีอะไรตรงหน้า
  for (let i = 0; (await snap(page)).simTime - start.simTime < 60; i++) {
    // เดินวนไปเรื่อย ๆ ถ้าออกห่างจุดเริ่มเกิน 1.2 หน่วยให้โยกจอยกลับ (กล้อง yaw 0: ขึ้น = −z, ขวา = +x)
    const dx = home.x - last.x
    const dz = home.z - last.z
    const far = Math.hypot(dx, dz) > 1.2
    const a = far ? Math.atan2(dx, -dz) : i * 0.7
    await f.move(1, ox + Math.sin(a) * 26, oy - Math.cos(a) * 26)
    await f.down(2, use.x, use.y) // นิ้วขวากดปุ่มใช้ขณะนิ้วซ้ายยังลากอยู่
    await page.waitForTimeout(60)
    await f.up(2)
    presses++
    await page.waitForTimeout(240)
    const s = await snap(page)
    moved += Math.hypot(s.player.x - last.x, s.player.z - last.z)
    last = s.player
    if (i === 20) await shot(page, info, 1, '11-two-finger-play')
  }
  await f.up(1)
  const end = await snap(page)
  expect(end.simTime - start.simTime).toBeGreaterThanOrEqual(60)
  expect(end.counts.use - start.counts.use).toBe(presses) // กดกี่ครั้งนับได้เท่านั้น
  expect(end.counts.orbit).toBe(start.counts.orbit) // ไม่มีการหมุนกล้องโดยไม่ตั้งใจ
  expect(end.counts.zoom).toBe(start.counts.zoom)
  expect(end.counts.tapScene).toBe(start.counts.tapScene) // ไม่มีการแตะฉากหลุด
  expect(end.camera.yaw).toBe(start.camera.yaw)
  expect(moved).toBeGreaterThan(40) // เดินต่อเนื่องตลอด ไม่สะดุดเพราะกดปุ่ม
  expect(end.dialogue).toBe(false)
  expect(end.panel).toBe(false)
  expect(Math.hypot(end.player.x - home.x, end.player.z - home.z)).toBeLessThan(4) // ยังอยู่ในลาน
  info.annotations.push({ type: 'two-finger', description: `${presses} ครั้ง ใน 60 วินาที เดิน ${moved.toFixed(1)} หน่วย` })
})
