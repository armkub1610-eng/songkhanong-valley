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
const ROUTE: [number, number, Dir, string][] = [
  [-18.7, -8, N, 'z02-riverside'],
  [-1, 24, S, 'z01-farm'],
]
void [W, E]

test('เดินวนครบทุกโซน 2D ด้วยจอย', async ({ page }) => {
  const errors = await openGame(page, '?day=2&time=10:00&weather=sun', '')
  for (const [x, z, d, want] of ROUTE) await cross(page, x, z, d, want)
  expect(errors, errors.join('\n')).toEqual([])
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
