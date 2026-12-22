// โซน 2D ต่อกันจริง (docs/tasks/remodel-2d-farm.md 16:39): เดินด้วยจอยข้ามสะพาน/ทางออก และเข้าอาคารทางประตู
import { expect, test, type Page } from '@playwright/test'
import { fingers, openGame, snap } from './helpers'

test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-landscape', 'จอสัมผัสแนวนอน'))
type Dir = [number, number]
const [N, S, W, E]: Dir[] = [[0, -1], [0, 1], [-1, 0], [1, 0]]
/** วางตัวใกล้ทางออก แล้วลากจอยเดินออกไปเองจนเปลี่ยนโซน */
async function cross(page: Page, x: number, z: number, [dx, dz]: Dir, want: string) {
  await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [x, z])
  const f = await fingers(page)
  await f.down(1, 190, 250)
  await f.move(1, 190 + dx * 56, 250 + dz * 56)
  await expect.poll(async () => (await snap(page)).zone, { timeout: 15_000 }).toBe(want)
  await f.up(1)
  // ฉาก 2D ของโซนใหม่ขึ้นครบ
  await expect.poll(() => page.evaluate(() => { const s = window.__valley!.flat()?.stats(); return !!s && s.chunks === s.chunksAll }), { timeout: 15_000 }).toBe(true)
}
// ฟาร์มเป็นศูนย์กลาง: บน=เมือง ซ้าย=เนิน ขวา=ทุ่งสัตว์ ล่าง=หาด และเมืองต่อกับทุ่งสัตว์ — ผ่านทุกทางออกอย่างน้อยหนึ่งครั้ง
const ROUTE: [number, number, Dir, string][] = [
  [-18.7, -8, N, 'z02-riverside'],
  [38, -5.5, E, 'z07-ranch'],
  [-32, 14.6, W, 'z01-farm'],
  [-38, 1, W, 'z05-nipa-forest'],
  [27, 3.5, E, 'z01-farm'],
  [1, 32, S, 'z08-mudflat'],
  [1.5, -18, N, 'z01-farm'],
  [6, 5, E, 'z07-ranch'],
  [-32, 2.4, W, 'z02-riverside'],
  [38, 9.5, E, 'z07-ranch'],
  [-32, 2.4, W, 'z02-riverside'],
  [-1, 24, S, 'z01-farm'],
]

for (const [name, from, legs] of [['ครึ่งแรก', 'z01-farm', ROUTE.slice(0, 7)], ['ครึ่งหลัง', 'z01-farm', ROUTE.slice(7)]] as const) test(`เดินวนครบทุกโซน 2D ด้วยจอย (${name})`, async ({ page }) => {
  test.setTimeout(120_000)
  const errors = await openGame(page, '?day=2&time=10:00&weather=sun', '')
  expect((await snap(page)).zone).toBe(from)
  for (const [x, z, d, want] of legs) await cross(page, x, z, d, want)
  expect(errors, errors.join('\n')).toEqual([])
})

test('เข้าอาคารของทุกโซนได้จากหน้าประตู', async ({ page }) => {
  test.setTimeout(120_000)
  const errors = await openGame(page, '?day=2&time=12:00&weather=sun&zone=z05-nipa-forest', '')
  for (const [zone, ids] of [['z05-nipa-forest', ['carpenter', 'lotus']], ['z07-ranch', ['ranch', 'coop']], ['z08-mudflat', ['boat']]] as const)
    for (const id of ids) {
      if ((await snap(page)).zone !== zone) await page.evaluate((z) => window.__valley!.gotoZone(z), zone)
      await expect.poll(async () => (await snap(page)).zone).toBe(zone)
      const door = (await snap(page)).spots.find((m) => m.key === `door:${id}`)!
      await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [door.x, door.z + 0.5])
      await expect.poll(async () => (await snap(page)).target?.id, id).toBe(`door:${id}`)
      await page.getByTestId('btn-use').tap()
      await expect.poll(async () => (await snap(page)).building, id).toBe(id)
    }
  expect(errors, errors.join('\n')).toEqual([])
})

test('พื้นจริงขึ้นตั้งแต่เฟรมแรก ทั้งตอนเปิดเกมและตอนเปลี่ยนโซน โดยยังไม่แตะอะไร', async ({ page }) => {
  await openGame(page, '', '')
  await page.evaluate(() => window.__valley!.gotoZone('z02-riverside'))
  await expect.poll(async () => (await snap(page)).zone).toBe('z02-riverside')
  await page.waitForTimeout(500)
  const r = await page.evaluate(() => ({ bare: (window.__valley!.flat()!.stats() as unknown as { bare: number }).bare, frames: window.__valley!.snapshot().render.frames }))
  expect(r.frames).toBeGreaterThan(5)
  expect(r.bare).toBe(0)
})

test('เข้าร้านของชำทางประตูในเมือง 2D แล้วออกมาหน้าร้านเดิม', async ({ page }) => {
  const errors = await openGame(page, '?day=2&time=10:00&weather=sun&zone=z02-riverside', '')
  const door = (await snap(page)).spots.find((m) => m.key === 'door:grocery')!
  await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [door.x, door.z + 0.6])
  await expect.poll(async () => (await snap(page)).target?.id).toBe('door:grocery')
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).building).toBe('grocery')
  const exit = (await snap(page)).spots.find((m) => m.key === 'exit')!
  await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [exit.x, exit.z])
  await expect.poll(async () => (await snap(page)).target?.id).toBe('exit')
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).zone).toBe('z02-riverside')
  const p = (await snap(page)).player
  expect(Math.hypot(p.x - door.x, p.z - door.z)).toBeLessThan(2.5)
  expect(errors, errors.join('\n')).toEqual([])
})

test('ภายในอาคารเป็นฉาก 2D ชุดเดียวกัน: เข้าแล้วเดินถึงเคาน์เตอร์ และเดินออกได้', async ({ page }) => {
  await openGame(page, '?zone=z02-riverside&time=10:00&day=2', '')
  for (const id of ['grocery', 'kitchen', 'clinic', 'smith']) {
    await page.evaluate((x) => window.__valley!.enterBuilding(x), id)
    await expect.poll(async () => (await snap(page)).zone).toBe(`in:${id}`)
    expect(await page.evaluate(() => !!window.__valley!.flat?.() && getComputedStyle(document.querySelector('#farm2d')!).display !== 'none'), id).toBe(true)
    await page.keyboard.down('KeyW')
    await expect.poll(async () => (await snap(page)).player.z, { timeout: 8000 }).toBeLessThan(-0.9)
    await page.keyboard.up('KeyW')
    await page.evaluate(() => window.__valley!.leaveBuilding())
    await expect.poll(async () => (await snap(page)).zone).toBe('z02-riverside')
  }
})
