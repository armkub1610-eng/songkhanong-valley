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
// แผนที่ 8 โซน (docs/map-v5.json): เดินครบทั้ง 9 ทางเชื่อม ไปและกลับ = 18 ครั้ง
const ROUTE: [number, number, Dir, string][] = [
  [6, 4.6, E, 'z05-nipa-forest'],
  [30, 4, E, 'z06-mountain'],
  [-28, 15, W, 'z05-nipa-forest'],
  [-4.6, 20, S, 'z04-forest'],
  [-30, 2, W, 'z07-ranch'],
  [-32, 2.4, W, 'z03-plaza'],
  [0, 20, S, 'z08-mudflat'],
  [1.5, -18, N, 'z03-plaza'],
  [0, -18, N, 'z02-riverside'],
  [42, -5.5, E, 'z01-farm'],
  [-39, 0.6, W, 'z02-riverside'],
  [0, 24, S, 'z03-plaza'],
  [30, 3.4, E, 'z07-ranch'],
  [44, 2, E, 'z04-forest'],
  [0, -20, N, 'z05-nipa-forest'],
  [-30, 4, W, 'z01-farm'],
  [1, 32.5, S, 'z07-ranch'],
  [1.6, -18, N, 'z01-farm'],
]

for (const [name, from, legs] of [['ครึ่งแรก', 'z01-farm', ROUTE.slice(0, 9)], ['ครึ่งหลัง', 'z02-riverside', ROUTE.slice(9)]] as const) test(`เดินวนครบทุกโซน 2D ด้วยจอย (${name})`, async ({ page }) => {
  test.setTimeout(120_000)
  const errors = await openGame(page, '?day=2&time=10:00&weather=sun', '')
  if (from !== 'z01-farm') await page.evaluate((z) => window.__valley!.gotoZone(z), from)
  await expect.poll(async () => (await snap(page)).zone).toBe(from)
  for (const [x, z, d, want] of legs) await cross(page, x, z, d, want)
  expect(errors, errors.join('\n')).toEqual([])
})

const DOORS: [query: string, zone: string, ids: string[]][] = [
  ['?day=5&time=11:00', 'z02-riverside', ['library', 'grocery', 'clinic', 'lab', 'radio', 'smith', 'temple', 'florist', 'kitchen', 'hall', 'niam']],
  ['?day=5&time=11:00', 'z03-plaza', ['chief', 'market']],
  ['?day=5&time=11:00', 'z01-farm', ['gatehut']],
  ['?day=5&time=11:00', 'z05-nipa-forest', ['mine']],
  ['?day=5&time=11:00', 'z07-ranch', ['ranch', 'coop']],
  ['?day=5&time=11:00', 'z04-forest', ['carpenter']],
  ['?day=5&time=11:00', 'z06-mountain', ['lotus']],
  ['?season=summer&day=4&time=12:00', 'z08-mudflat', ['boat', 'beach', 'pier']], // ร้านริมหาดเปิดเฉพาะฤดูร้อน
]
for (const [part, groups] of [['ในเมือง', DOORS.slice(0, 1)], ['นอกเมือง', DOORS.slice(1)]] as const) test(`เข้าอาคารครบ 22 หลังทางประตู แล้วเดินออกมาหน้าประตูเดิม (${part})`, async ({ page }) => {
  test.setTimeout(240_000)
  const seen: string[] = []
  for (const [query, zone, ids] of groups) {
    const errors = await openGame(page, `${query}&weather=sun&zone=${zone}`, '')
    for (const id of ids) {
      const door = (await snap(page)).spots.find((m) => m.key === `door:${id}`)!
      await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [door.x, door.z + 0.5])
      await expect.poll(async () => (await snap(page)).target?.id, id).toBe(`door:${id}`)
      await page.getByTestId('btn-use').tap()
      await expect.poll(async () => (await snap(page)).building, id).toBe(id)
      const exit = (await snap(page)).spots.find((m) => m.key === 'exit')!
      await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [exit.x, exit.z])
      await expect.poll(async () => (await snap(page)).target?.id, id).toBe('exit')
      await page.getByTestId('btn-use').tap()
      await expect.poll(async () => (await snap(page)).zone, id).toBe(zone)
      const p = (await snap(page)).player
      expect(Math.hypot(p.x - door.x, p.z - door.z), id).toBeLessThan(2.5)
      seen.push(id)
    }
    expect(errors, errors.join('\n')).toEqual([])
  }
  expect(seen).toHaveLength(11)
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
  const errors = await openGame(page, '?day=3&time=10:00&weather=sun&zone=z02-riverside', '')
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
