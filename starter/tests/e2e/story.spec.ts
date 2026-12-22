// หน้าจอเนื้อเรื่องบนฉาก 2D: ประตูน้ำ ขอแต่งงาน งานแต่ง ประเมิน 3 ปี บทส่งท้าย — กติกาอยู่ใน sim (เทสต์ unit แยก) ที่นี่ตรวจว่าหน้าจอเรียกใช้ถูก
import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { VILLAGER } from '../../src/data/town'
import { openGame } from './helpers'

// บทเดิมของเกม (ไฟล์เดียวกับที่เกมใช้) · วันประเมิน = เช้าวันแรกหลังครบ 3 ปี (3 × 4 ฤดู × 30 วัน)
const STORY = JSON.parse(readFileSync(new URL('../../src/data/generated/story.json', import.meta.url), 'utf8')) as { gates: { title: string; after: string; note: string }[]; verdict: { pass: { title: string } } }
const EVALUATION_DAY = 360

test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-landscape', 'จอมือถือแนวนอน'))
type Dbg = { gameState(): any; patchState(p: any): void; sleepNow(): void; story: { gate(): void; propose(id: string): void } }
const dbg = (page: Page, fn: (v: Dbg, arg: number) => unknown, arg = 0) => page.evaluate(([f, a]) => new Function('v', 'a', `return (${f})(v, a)`)(window.__valley, a), [fn.toString(), arg] as const)
const close = (page: Page) => page.locator('.hud-panel').getByText('ปิด').first().click()

test('ประตูน้ำบานแรก: คุย → ตรวจ → ซ่อมด้วยไม้ 20 ได้บทเดิม และบานที่ 2 บอกที่ตรวจ', async ({ page }) => {
  const errors = await openGame(page, '?time=9:00&weather=sun', '')
  await dbg(page, (v) => { const g = v.gameState(); v.patchState({ clock: { ...g.clock, dayIndex: 6 }, home: { ...g.home, wood: 25 } }); v.story.gate() })
  await expect(page.getByTestId('gate-who')).toContainText(VILLAGER.kheng.name)
  await dbg(page, (v) => { const g = v.gameState(); v.patchState({ life: { ...g.life, story: { ...g.life.story, step: 1 } } }); v.story.gate() })
  await page.getByTestId('gate-inspect').click()
  await page.getByTestId('gate-repair').click()
  await expect(page.getByTestId('story-text')).toHaveText(STORY.gates[0].after)
  await expect(page.getByTestId('story-note')).toHaveText(STORY.gates[0].note)
  expect(await dbg(page, (v) => { const g = v.gameState(); return [g.gate.repaired, g.home.wood, g.life.story.step] })).toEqual([1, 5, 0])
  await close(page)
  await dbg(page, (v) => { const g = v.gameState(); v.patchState({ clock: { ...g.clock, dayIndex: 40 }, life: { ...g.life, story: { ...g.life.story, step: 2 } } }); v.story.gate() })
  await expect(page.getByTestId('gate-title')).toContainText(STORY.gates[1].title)
  await expect(page.getByTestId('gate-where')).toBeVisible() // ปริศนาตรวจได้เฉพาะในโซนของบานนั้น
  expect(errors, errors.join('\n')).toEqual([])
})

test('ขอแต่งงานไม่ครบเงื่อนไขได้เหตุผล · งานแต่ง → ประเมินผ่าน → บทส่งท้าย', async ({ page }) => {
  const errors = await openGame(page, '?time=9:00&weather=sun', '')
  await dbg(page, (v) => v.story.propose('ploy'))
  await page.getByTestId('propose-yes').click()
  await expect(page.getByTestId('toast')).toHaveText('หัวใจยังไม่เป็นสีแดง')
  await dbg(page, (v) => {
    const g = v.gameState()
    const hearts = Object.fromEntries(['ploy', 'kheng', 'lamiet', 'tong', 'waew', 'pan', 'niam', 'pen'].map((k) => [k, 700]))
    v.patchState({ hearts, life: { ...g.life, family: { ...g.life.family, engaged: { id: 'ploy', day: g.clock.dayIndex + 1 } } } })
    v.sleepNow()
  })
  await expect(page.locator('[data-story="wedding"]')).toContainText(VILLAGER.ploy.name)
  await expect(page.getByTestId('wedding-guests')).toContainText(VILLAGER.kheng.name)
  expect(await dbg(page, (v) => v.gameState().life.family.spouse)).toBe('ploy')
  await close(page)
  await dbg(page, (v, day) => { const g = v.gameState(); v.patchState({ clock: { ...g.clock, dayIndex: day - 1 }, gate: { repaired: 5 }, shipping: { ...g.shipping, shipped: { radish: 99999 } } }); v.sleepNow() }, EVALUATION_DAY)
  await expect(page.locator('[data-story="verdict"]')).toHaveAttribute('data-pass', '1')
  await expect(page.locator('.hud-panel')).toContainText(STORY.verdict.pass.title)
  await expect(page.getByTestId('score-water')).toContainText('25/25')
  await page.getByTestId('story-epilogue').click()
  await expect(page.locator('[data-story="epilogue"]')).toHaveAttribute('data-ending', '3') // มีคู่ = แบบที่ 3
  expect(await dbg(page, (v) => v.gameState().life.story.finished)).toBe(true)
  expect(errors, errors.join('\n')).toEqual([])
})
