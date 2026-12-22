// เปิดเกมรุ่น V5 บนจอจริง: ตั้งชื่อ → ทวน → บทนำและคำสัญญา → นายก → ลุงสอน · เบาะแสในบ้าน สมุดแดง ฉากหัวใจ บ่อปลา และหน้าใหม่ในเมนู
import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { openGame, snap } from './helpers'

const read = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'))
const STORY = read('../../src/data/generated/story.json') as { intro: string[]; promises: string[]; clues: string[]; book: string[] }
const V5 = read('../../../docs/story-v5.json') as { mayor: string[]; tutorial: { steps: { text: string }[] }[] }
const HEARTS = read('../../../docs/content/hearts/bua.json') as { events: { script: { text: string }[]; choices: { text: string; delta: number; reply: { text: string }[] }[] }[] }

test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-landscape', 'จอมือถือแนวนอน'))
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const game = (page: Page): Promise<any> => page.evaluate(() => window.__valley!.gameState())
/** อ่านบทจนกล่องปิด คืนข้อความเต็มทุกบรรทัด */
async function readAll(page: Page): Promise<string[]> {
  const box = page.getByTestId('dialogue')
  const out: string[] = []
  await expect(box).toBeVisible()
  for (let i = 0; i < 60 && (await box.isVisible()); i++) {
    await box.click()
    const text = (await page.getByTestId('dialogue-text').textContent()) ?? ''
    if ((await box.isVisible()) && text !== out.at(-1)) out.push(text)
    if (await box.isVisible()) await box.click()
  }
  return out
}
const talkAtHouse = async (page: Page) => {
  await page.evaluate(() => window.__valley!.teleport(0.6, 2.6, 2))
  await expect.poll(async () => (await snap(page)).target?.kind).toBe('npc')
  await page.getByTestId('btn-use').click()
}

test('เกมใหม่: ทวนชื่อแก้ได้ บทนำให้เลือกคำสัญญา นายกให้กุญแจแล้วเดินกลับ ลุงเริ่มสอน', async ({ page }) => {
  const errors = await openGame(page, '?title=1&weather=sun', '')
  const id = (x: string) => page.getByTestId(x)
  await id('title-start').click()
  await id('title-new').click()
  await id('name-player').fill('โรบิน')
  await id('name-next').click()
  await id('name-next').click()
  await id('name-farm').fill('ลมหนาว')
  await id('name-next').click()
  await id('name-next').click()
  await expect(id('name-back')).toHaveText('แก้อีกครั้ง')
  await id('name-back').click()
  await id('name-player').fill('มินท์')
  for (let i = 0; i < 4; i++) await id('name-next').click()
  await expect(id('naming')).toContainText('มินท์')
  await expect(id('name-done')).toHaveText('เริ่มเลย')
  await id('name-done').click()

  await expect(id('intro-text')).toHaveText(STORY.intro[0])
  await id('intro-next').click()
  await expect(id('intro-skip')).toHaveCount(0) // หน้าคำสัญญาต้องเลือกก่อน
  await expect(id('promise-1')).toHaveText(STORY.promises[0])
  await id('promise-2').click()
  await expect(id('intro-text')).toHaveText(STORY.intro[2])
  await id('intro-next').click()
  await id('intro-next').click()
  await expect(id('intro')).toHaveCount(0)
  expect((await game(page)).life.story.promise).toBe(2)

  expect((await snap(page)).npcs.map((n) => n.id)).toContain('arunee')
  await talkAtHouse(page)
  expect(await readAll(page)).toEqual(V5.mayor.map((t) => t.replace('{player}', 'มินท์')))
  expect((await game(page)).life.opening).toMatchObject({ mayor: true, step: 0 })
  await expect.poll(async () => (await snap(page)).npcs.some((n) => n.id === 'arunee'), { timeout: 30_000 }).toBe(false)

  await talkAtHouse(page)
  const said = await readAll(page)
  expect(said[0]).toBe(V5.tutorial[0].steps[0].text)
  expect(said.at(-1)).toBe(V5.tutorial[0].steps[1].text)
  await id('tutor-yes').click()
  await page.evaluate(() => {
    const v = window.__valley!
    v.gameState().plots.filter((p) => !p.debris && /^f/.test(p.id)).slice(0, 9).forEach((p) => v.setPlot(p.id, { tilled: true }))
  })
  await expect(id('toast')).toContainText(V5.tutorial[0].steps[2].text)
  await id('btn-menu').click()
  await id('menu-story').click()
  await expect(id('todo-tutor')).toContainText(V5.tutorial[0].steps[2].text)
  await expect(id('story-days')).toContainText('360 วัน')
  await expect(id('story-gates')).toContainText('0/5')
  expect(errors, errors.join('\n')).toEqual([])
})

test('ข้ามบทนำและบทสอนได้ · เปิดแผนที่กับตู้จดหมายนับเป็นบทเรียนวันที่ 3', async ({ page }) => {
  await openGame(page, '?time=9:00&weather=sun', '')
  const id = (x: string) => page.getByTestId(x)
  await page.evaluate(() => window.__valley!.story.begin())
  await id('intro-skip').click()
  await id('promise-1').click()
  await id('intro-skip').click()
  await talkAtHouse(page)
  await readAll(page)
  await talkAtHouse(page)
  await readAll(page)
  await id('tutor-skip').click()
  expect((await game(page)).life.opening.step).toBe(7)
  await page.evaluate(() => {
    const v = window.__valley!
    const g = v.gameState()
    v.patchState({ clock: { ...g.clock, dayIndex: 2 }, life: { ...g.life, opening: { ...g.life.opening, step: 5 } } })
  })
  await id('btn-map').click()
  await expect.poll(async () => (await game(page)).life.opening.step).toBe(6)
})

test('เบาะแสหลังกรอบรูปในบ้าน และสมุดแดงที่ห้องสมุด ขึ้นในหน้าเรื่องของปู่', async ({ page }) => {
  await openGame(page, '?time=11:00&weather=sun', '')
  const id = (x: string) => page.getByTestId(x)
  await page.evaluate(() => {
    const v = window.__valley!
    const g = v.gameState()
    v.patchState({ clock: { ...g.clock, dayIndex: 3 } })
    v.enterHome('home')
  })
  await expect.poll(async () => (await snap(page)).zone).toContain('home')
  await page.evaluate(() => window.__valley!.teleport(-1.2, -1.4, 2))
  await expect(page.locator('[data-label="clue"]')).toHaveCount(1)
  await expect.poll(async () => (await snap(page)).target).toMatchObject({ kind: 'spot', id: 'clue' })
  await id('btn-use').click()
  await expect(id('story-text')).toHaveText(STORY.clues[0])
  await id('panel-close').click()
  await expect(page.locator('[data-label="clue"]')).toHaveCount(0)

  await page.evaluate(() => window.__valley!.enterBuilding('library'))
  await expect.poll(async () => (await snap(page)).npcs.some((n) => n.id === 'ploy')).toBe(true)
  const ploy = (await snap(page)).npcs.find((n) => n.id === 'ploy')!
  await page.evaluate(([x, z]) => window.__valley!.teleport(x, z + 1.3, 2), [ploy.x, ploy.z])
  await expect.poll(async () => (await snap(page)).target).toMatchObject({ kind: 'npc', id: 'ploy' })
  await id('btn-use').click()
  await readAll(page)
  await expect(id('story-text')).toHaveText(STORY.book[0])
  await id('panel-close').click()
  await id('btn-menu').click()
  await id('menu-story').click()
  await expect(id('clue-1')).toHaveText(STORY.clues[0])
})

test('ฉากหัวใจเล่นเองเมื่อเข้าที่ตรงเวลา เลือกคำตอบแล้วแต้มเปลี่ยน วันเดียวกันไม่ซ้ำ', async ({ page }) => {
  await openGame(page, '?time=9:30&weather=sun', '')
  const scene = HEARTS.events[0]
  await page.evaluate(() => {
    const v = window.__valley!
    const g = v.gameState()
    v.patchState({ clock: { ...g.clock, dayIndex: 3 }, hearts: { bua: 200 } })
    v.enterBuilding('ranch')
  })
  const player = (await game(page)).profile?.player
  const fill = (t: string) => t.replaceAll('{player}', player ?? 'โรบิน')
  expect(await readAll(page)).toEqual(scene.script.map((l) => fill(l.text)))
  await expect(page.getByTestId('scene-choice-1')).toHaveText(fill(scene.choices[1].text))
  await page.getByTestId('scene-choice-0').click()
  expect(await readAll(page)).toEqual(scene.choices[0].reply.map((l) => fill(l.text)))
  const g = await game(page)
  expect(g.hearts.bua).toBe(200 + scene.choices[0].delta)
  expect(g.life.romance.seen.bua).toBe(1)
  await page.waitForTimeout(900)
  await expect(page.getByTestId('dialogue')).toBeHidden()
})

test('บ่อปลา: ปล่อยปลาในมือ ให้อาหาร แล้วเช้าวันใหม่ปลาเพิ่ม · บัญชีฤดูจดรายรับรายจ่าย', async ({ page }) => {
  await openGame(page, '?time=9:00&weather=sun', '')
  const id = (x: string) => page.getByTestId(x)
  await page.evaluate(() => {
    const v = window.__valley!
    const g = v.gameState()
    v.patchState({
      clock: { ...g.clock, dayIndex: 1 },
      ranch: { ...g.ranch, pond: { ...g.ranch.pond, fish: 1 }, supplies: { ...g.ranch.supplies, chickenfeed: 2 } },
      inventory: { ...g.inventory, handTool: null, handItem: { id: 'fish:tilapia', count: 1 } },
    })
    v.teleport(3.4, 20.2, 2)
  })
  await expect.poll(async () => (await snap(page)).target).toMatchObject({ kind: 'spot', id: 'pond' })
  await id('btn-use').click()
  await id('pond-release').click()
  await expect(id('pond-fish')).toContainText('2/99')
  await id('pond-feed').click()
  await expect(id('pond-note')).toHaveText('วันนี้ให้อาหารแล้ว')
  const g = await game(page)
  expect(g.inventory.handItem).toBeNull()
  expect(g.ranch).toMatchObject({ pond: { fish: 2, fed: true }, supplies: { chickenfeed: 1 } })
  await id('panel-close').click()
  await page.evaluate(() => window.__valley!.sleepNow())
  expect((await game(page)).ranch.pond).toMatchObject({ fish: 3, fed: false })
  await id('btn-menu').click()
  for (const x of ['tools', 'ledger', 'spirits']) {
    await id(`menu-${x}`).click()
    await expect(id(x === 'tools' ? 'skill-hoe' : x === 'ledger' ? 'ledger-income' : 'spirit-none')).toBeVisible()
    await id('screen-back').click()
  }
})
