// ฟาร์ม 2D (docs/tasks/remodel-2d-farm.md): เส้นทางเล่นรอบแรก บ้าน → คูน → เล้าไก่ → ไถ รด เก็บ → ริมคลอง + เข้าออกบ้าน เซฟ และแตะจอ
import { expect, test, type Page } from '@playwright/test'
import { PLAYER } from '../../src/data/player'
import { openGame, snap } from './helpers'

const open = (page: Page, q = '?time=9:00&weather=sun') => openGame(page, q, '')
const pos = async (page: Page) => {
  const s = await snap(page)
  return s.player as unknown as { x: number; z: number }
}
const at = async (page: Page): Promise<[number, number]> => {
  const p = await pos(page) as unknown as { x: number; z: number; position?: { x: number; z: number } }
  return p.position ? [p.position.x, p.position.z] : [p.x, p.z]
}
/** เดินจริงด้วยคีย์บอร์ดไปทีละแกนจนถึงจุด (ไม่ย้ายตำแหน่ง) */
async function walk(page: Page, x: number, z: number, run = true) {
  if (run) await page.keyboard.down('Shift')
  for (const axis of [0, 1] as const) {
    const goal = [x, z][axis]
    const from = (await at(page))[axis]
    if (Math.abs(goal - from) < 0.15) continue
    const key = axis === 0 ? (goal > from ? 'd' : 'a') : goal > from ? 's' : 'w'
    await page.keyboard.down(key)
    try {
      // ตรวจทุกเฟรมในหน้าเว็บ: ปล่อยปุ่มทันจุดหมาย
      await page.waitForFunction(([axis, goal, up]) => { const p = window.__valley!.snapshot().player; const v = axis ? p.z : p.x; return up ? v >= goal - 0.12 : v <= goal + 0.12 }, [axis, goal, goal > from ? 1 : 0] as const, { polling: 'raf', timeout: 25_000 })
    } finally {
      await page.keyboard.up(key)
    }
  }
  if (run) await page.keyboard.up('Shift')
}
const use = async (page: Page) => {
  await page.keyboard.press('Space')
  await expect.poll(async () => (await snap(page)).using).toBeNull()
}

test('เดินจากบ้าน ผ่านคูน ถึงเล้าไก่ ไถ รด เก็บเกี่ยว แล้วเดินไปริมคลอง', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'คีย์บอร์ด')
  const errors = await open(page)
  expect(await page.evaluate(() => !!window.__valley!.flat())).toBe(true)
  await walk(page, -1.3, 1.2) // ลงบันไดก่อน: กล่องส่งของวางอยู่ข้างบ้าน (−5.1, 0.5)
  await walk(page, -10.5, 1.2)
  await walk(page, -14.5, 1.2)
  // คอลัมน์ 26–28: หน้าแปลงตรงนี้ไม่มีพุ่มไม้ขวาง
  // ช่องหน้าแปลงมุมบนขวา: เตรียมสามช่องคนละขั้น แล้วทำงานจริงด้วยปุ่มใช้
  const ids = await page.evaluate(() => {
    const g = window.__valley!
    const id = (c: number) => `f${c}-0`
    g.setPlot(id(26), { debris: null, tilled: false, crop: null })
    g.setPlot(id(27), { debris: null, tilled: true, wet: false, crop: 'radish', stage: 1 })
    g.setPlot(id(28), { debris: null, tilled: true, wet: true, crop: 'radish', stage: 3 })
    return [id(26), id(27), id(28)]
  })
  const cell = await page.evaluate((k) => window.__valley!.plotAt(k), ids[0]) as unknown as [number, number] | { x: number; z: number }
  const [cx, cz] = Array.isArray(cell) ? cell : [cell.x, cell.z]
  const get = async (id: string) => (await snap(page)).plots.find((p) => p.id === id)!
  await page.evaluate(() => window.__valley!.setTool('hoe'))
  await walk(page, cx, 1.6, false)
  await walk(page, cx, cz - 0.75, false)
  await expect.poll(async () => (await snap(page)).target?.id).toBe(ids[0])
  await page.keyboard.press('f') // เก็บของในมือ: ไถด้วยจอบ
  await use(page)
  await expect.poll(async () => (await get(ids[0])).tilled).toBe(true)
  await page.evaluate(() => window.__valley!.setTool('can'))
  await walk(page, cx + 1, cz - 0.75, false)
  await page.keyboard.press('s', { delay: 40 })
  await expect.poll(async () => (await snap(page)).target?.id).toBe(ids[1])
  await use(page)
  await expect.poll(async () => (await get(ids[1])).wet).toBe(true)
  // หัวไชเท้าสุก: เก็บด้วยมือ ถือบัวรดน้ำอยู่ก็เก็บได้ ไม่ต้องหยิบเคียว
  await walk(page, cx + 2, cz - 0.75, false)
  await page.keyboard.press('s', { delay: 40 })
  await expect.poll(async () => (await snap(page)).target?.id).toBe(ids[2])
  await use(page)
  await expect.poll(async () => (await get(ids[2])).crop).toBeNull()
  expect((await snap(page)).handItem?.id).toBe('radish')
  // ขึ้นลาน แล้วไปสะพานตะวันออก
  await walk(page, cx + 2, 1.5)
  await walk(page, 0.8, 1.4)
  await walk(page, 0.8, 4.9)
  await walk(page, 6.2, 4.9)
  const [x] = await at(page)
  expect(x).toBeGreaterThan(5.8)
  expect(errors, errors.join('\n')).toEqual([])
})

test('ความเร็วเดิน 3.6 วิ่ง 6 ม./วิ เท่าโหมดเดิม เฉียงไม่เร็วกว่า และชนบ้านไม่ทะลุ', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'คีย์บอร์ด')
  await open(page)
  const speed = async (keys: string[], ms = 1000) => {
    await page.evaluate(() => window.__valley!.teleport(-9, 0.8))
    for (const k of keys) await page.keyboard.down(k)
    await page.waitForTimeout(350)
    // อ่านตำแหน่งและเวลาจาก snapshot เดียวกัน (คนละครั้ง = เวลาเหลื่อมกันจนวัดเกินจริง)
    const mark = () => page.evaluate(() => { const s = window.__valley!.snapshot(); return { x: s.player.x, z: s.player.z, t: s.simTime } })
    const a = await mark()
    await page.waitForTimeout(ms)
    const b = await mark()
    for (const k of keys) await page.keyboard.up(k)
    return Math.hypot(b.x - a.x, b.z - a.z) / (b.t - a.t)
  }
  // จุดเริ่มอยู่บนลาน: ทางเดินเร็วขึ้น 10% (PLAYER.pathBoost) ความเร็วจึงอยู่ระหว่าง 3.6 ถึงเพดาน 3.96 ทุกทิศ
  const cap = PLAYER.walkSpeed * PLAYER.pathBoost
  const straight = await speed(['a'], 700)
  expect(straight).toBeGreaterThan(PLAYER.walkSpeed - 0.3)
  expect(straight).toBeLessThan(cap + 0.05)
  expect(await speed(['a', 's'], 250)).toBeLessThan(cap + 0.05)
  expect(await speed(['Shift', 'a'], 400)).toBeGreaterThan(5.4)
  await page.evaluate(() => window.__valley!.teleport(-3, 0.4))
  await page.keyboard.down('w')
  await page.waitForTimeout(1500)
  await page.keyboard.up('w')
  expect((await at(page))[1]).toBeGreaterThan(-1.2)
})

test('เข้าบ้านแล้วออกมายืนหน้าบันได · เซฟแล้วโหลดได้ตำแหน่งเดิม', async ({ page }) => {
  const errors = await open(page)
  await page.evaluate(() => window.__valley!.enterHome('home'))
  await expect.poll(async () => (await snap(page)).indoor).toBe(true)
  await page.evaluate(() => window.__valley!.leaveBuilding())
  await expect.poll(async () => (await snap(page)).zone).toBe('z01-farm')
  const [x, z] = await at(page)
  expect(Math.hypot(x + 1.3, z - 0.3)).toBeLessThan(1.6)
  await page.evaluate(() => window.__valley!.teleport(-8, 1.5))
  await page.evaluate(() => window.__valley!.saveSlot(1 as never))
  await page.evaluate(() => window.__valley!.teleport(1, 8))
  await page.evaluate(() => window.__valley!.loadSlot(1 as never))
  await expect.poll(async () => Math.round((await at(page))[0])).toBe(-8)
  // เซฟเก่าที่พิกัดตรงกับตัวบ้านในผังใหม่: ย้ายไปจุดเริ่ม ไม่ติดในกำแพง
  await page.evaluate(() => window.__valley!.teleport(-1, -3))
  expect((await at(page))[1]).toBeGreaterThan(-1)
  expect(errors, errors.join('\n')).toEqual([])
})

test('แตะตัวละครในฉากแล้วเดินไปคุย · ป้ายตรงกับจุดในโลก', async ({ page }, info) => {
  test.skip(!info.project.use.hasTouch, 'จอสัมผัส')
  const errors = await open(page, '?day=2&time=17:00&weather=sun') // มะปรางมาดูแปลงหลังเลิกงาน
  await page.evaluate(() => window.__valley!.teleport(-7.4, 1.4))
  await page.waitForTimeout(500)
  const p = await page.evaluate(() => {
    const g = window.__valley!
    const n = g.snapshot().npcs.find((m) => m.id === 'maprang')!
    return g.project(n.x, 0.8, n.z)
  })
  await page.touchscreen.tap(p.x, p.y)
  await expect.poll(async () => (await snap(page)).dialogue, { timeout: 15_000 }).toBe(true)
  const labels = await page.evaluate(() => window.__valley!.labelCheck())
  for (const l of labels.filter((l) => l.visible)) expect(Math.hypot(l.domX - l.wantX, l.domY - l.wantY), l.key).toBeLessThan(80)
  expect(errors, errors.join('\n')).toEqual([])
})

test('ป้ายชื่อในฉาก 2D ตรงตำแหน่งหลังเปลี่ยนขนาดจอ', async ({ page }) => {
  await openGame(page, '?time=17:00&weather=sun', '')
  const check = async () => {
    // ยืนข้างมะปรางตามตำแหน่งจริงของตาราง (ป้ายแสดงในระยะ 3.2)
    await page.evaluate(() => { const g = window.__valley!; const n = g.snapshot().npcs.find((x: { id: string }) => x.id === 'maprang')!; g.teleport(n.x + 1.2, n.z + 0.6) })
    await page.waitForTimeout(900)
    const labels = await page.evaluate(() => window.__valley!.labelCheck())
    const label = labels.find((l) => l.key === 'maprang')!
    expect(label.text).toBe('โคลอี้')
    expect(label.visible).toBe(true)
    for (const l of labels.filter((x) => x.visible)) {
      expect(Math.abs(l.domX - l.wantX)).toBeLessThan(6)
      expect(Math.abs(l.domY - l.wantY)).toBeLessThan(6)
    }
  }
  await check()
  const vp = page.viewportSize()!
  await page.setViewportSize({ width: Math.round(vp.width * 0.8), height: Math.round(vp.height * 0.85) })
  await check()
})
