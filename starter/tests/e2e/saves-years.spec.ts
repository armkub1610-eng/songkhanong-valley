// เซฟเก่าทุกรุ่น · เซฟ/โหลดหลังเปิดเกมใหม่ในทุกโซน · เล่น 2 ปีในเกมจริงโดยไม่มีข้อผิดพลาด
import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { nameAll, openGame, snap } from './helpers'

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'ตรวจข้อมูลเซฟ ไม่ขึ้นกับขนาดจอ'))
const OLD = JSON.parse(readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../fixtures/old-saves.json'), 'utf8')) as Record<string, unknown>
const OUTDOOR = ['z01-farm', 'z02-riverside', 'z05-nipa-forest', 'z07-ranch', 'z08-mudflat', 'z03-plaza', 'z04-forest', 'z06-mountain']
const INDOOR = ['grocery', 'clinic', 'library', 'smith', 'kitchen', 'florist', 'radio', 'temple', 'ranch', 'coop', 'carpenter', 'lotus', 'mine', 'boat', 'market', 'chief', 'pier']

const putSlot = (page: Page, json: string) =>
  page.evaluate(
    (json) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('songkhanong', 1)
        req.onupgradeneeded = () => req.result.createObjectStore('slots')
        req.onsuccess = () => {
          const t = req.result.transaction('slots', 'readwrite')
          t.objectStore('slots').put(json, 'v3-1')
          t.oncomplete = () => resolve(req.result.close())
          t.onerror = () => reject(t.error)
        }
      }),
    json,
  )
const reload = async (page: Page) => {
  await page.reload()
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 60_000 })
}
/** ค่าที่ต้องเหมือนเดิมหลังโหลด (ตำแหน่งตรวจแยก) */
const strip = (g: Record<string, unknown>) => ({ ...g, player: null, clock: { ...(g.clock as object), minute: 0 } })

test('เซฟจากเกมรุ่นเก่า 12 รุ่น โหลดในเกมจริงได้ นอนต่อได้ ไม่มีข้อผิดพลาด', async ({ page }) => {
  const errors = await openGame(page, '', '')
  for (const [commit, save] of Object.entries(OLD)) {
    await putSlot(page, JSON.stringify(save))
    const r = await page.evaluate(async () => {
      const g = window.__valley!
      const info = await g.loadSlot(1)
      const s = g.gameState()
      const crops = s.plots.filter((p) => p.crop).length
      g.sleepNow()
      g.sleepNow()
      return { error: info.error, money: s.money, day: s.clock.dayIndex, crops, later: g.gameState().clock.dayIndex }
    })
    expect(r, commit).toEqual({ error: undefined, money: 4321, day: 6, crops: 6, later: 8 })
  }
  expect(errors, errors.join('\n')).toEqual([])
})

test('เซฟเก่าที่ยืนหรือวางของในที่ที่แผนที่ใหม่ไปไม่ถึง: ตื่นหน้าบ้าน ของย้ายเข้าหีบ หยิบคืนได้', async ({ page }) => {
  const errors = await openGame(page, '', '')
  const save = structuredClone(Object.values(OLD).at(-1)) as { state: Record<string, unknown> }
  save.state.player = { zone: 'z05-nipa-forest', x: 500, z: 500 }
  save.state.ground = [
    { zone: 'z01-farm', id: 'corn', count: 2, x: 0.6, z: 3 },
    { zone: 'z02-riverside', id: 'radish', count: 3, x: -400, z: 0 },
    { zone: 'z99-gone', id: 'chili', count: 1, x: 0, z: 0 },
  ]
  await putSlot(page, JSON.stringify(save))
  await reload(page)
  const r = await page.evaluate(async () => {
    const g = window.__valley!
    const { error } = await g.loadSlot(1)
    return { error, home: g.gameState().home.storage, ground: g.gameState().ground, player: g.gameState().player }
  })
  expect(r.error).toBeUndefined()
  expect(r.player.zone).toBe('z01-farm')
  expect(r.home).toEqual(expect.arrayContaining([{ id: 'radish', count: 3 }, { id: 'chili', count: 1 }]))
  expect(r.ground!.map((x) => `${x.id}×${x.count}`)).toEqual(['corn×2'])
  await nameAll(page) // เซฟเก่ายังไม่มีชื่อ เกมถามชื่อก่อน
  // หีบหน้าบ้าน: หยิบคืนได้แม้ยังไม่ต่อเติมครัว
  const chest = (await snap(page)).spots.find((s) => s.key === 'chest')!
  await page.evaluate(([x, z]) => {
    const g = window.__valley!
    g.setInventory({ ...g.snapshot().inventory, handItem: null })
    g.teleport(x, z)
  }, [chest.x, chest.z + 0.9])
  await expect.poll(async () => (await snap(page)).target?.id).toBe('chest')
  await page.getByTestId('btn-use').click()
  await page.getByTestId('chest-item-radish').click()
  expect(await page.evaluate(() => window.__valley!.gameState().home.storage.map((x) => x.id))).not.toContain('radish')
  const inv = (await snap(page)).inventory
  expect([inv.handItem, ...inv.items].some((x) => x?.id === 'radish')).toBe(true)
  expect(errors, errors.join('\n')).toEqual([])
})

test('บันทึก ปิดเกม เปิดใหม่ แล้วโหลด ในทุกโซนและในอาคาร: ทุกอย่างเหมือนเดิม', async ({ page }) => {
  const errors = await openGame(page, '?time=10:00&weather=sun', '')
  for (const zone of OUTDOOR) {
    await page.evaluate((z) => {
      const g = window.__valley!
      g.gotoZone(z)
      g.setMoney(1000 + z.length)
      g.give('radish', 2)
    }, zone)
    const before = await page.evaluate(async () => {
      const g = window.__valley!
      await g.saveSlot(2)
      return g.gameState()
    })
    await reload(page)
    const after = await page.evaluate(async () => {
      const g = window.__valley!
      await g.loadSlot(2)
      return g.gameState()
    })
    expect((await snap(page)).zone, zone).toBe(zone)
    expect(Math.hypot(after.player.x - before.player.x, after.player.z - before.player.z), zone).toBeLessThan(0.3)
    expect(strip(after as never), zone).toEqual(strip(before as never))
    expect(Math.abs(after.clock.minute - before.clock.minute), zone).toBeLessThan(5)
  }
  // ในอาคาร: โหลดแล้วยืนนอกอาคารในโซนของอาคารนั้น ของครบ
  for (const id of ['home', ...INDOOR]) {
    const before = await page.evaluate(async (id) => {
      const g = window.__valley!
      g.gotoZone('z01-farm')
      if (id === 'home') g.enterHome('home')
      else g.enterBuilding(id)
      await g.saveSlot(2)
      return g.gameState()
    }, id)
    await page.evaluate(() => window.__valley!.gotoZone('z01-farm'))
    const after = await page.evaluate(async () => {
      const g = window.__valley!
      await g.loadSlot(2)
      return g.gameState()
    })
    expect(after.player.zone, id).toBe(before.player.zone)
    expect(strip(after as never), id).toEqual(strip(before as never))
    expect((await snap(page)).building, id).toBeNull()
  }
  expect(errors, errors.join('\n')).toEqual([])
})

test('เล่น 2 ปี (240 วัน): ปลูก เก็บ เดินครบทุกโซนทุกอาคาร มีครอบครัว เปิดเกมใหม่ทุกฤดู ไม่มีข้อผิดพลาด', async ({ page }) => {
  test.setTimeout(900_000)
  const errors = await openGame(page, '?time=10:00', '')
  await page.evaluate(() => {
    const g = window.__valley!
    const life = structuredClone(g.gameState().life)
    Object.assign(life.family, { spouse: 'ploy', since: 0 }) // ให้เหตุการณ์ครอบครัวเกิดระหว่างทาง
    g.patchState({ life })
    g.setHome({ built: ['coop', 'house1', 'barn', 'house2', 'greenhouse'] })
    g.setMoney(20000)
  })
  const seen = { child: '', harvested: 0 }
  for (let season = 0; season < 8; season++) {
    const r = await page.evaluate(
      async ({ OUTDOOR, INDOOR }) => {
        const g = window.__valley!
        const CROP: Record<string, string> = { spring: 'radish', summer: 'chili', autumn: 'carrot' }
        const frame = () => new Promise((r) => requestAnimationFrame(r))
        const bad: string[] = []
        for (let i = 0; i < 30; i++) {
          const s = g.gameState()
          const day = s.clock.dayIndex
          document.querySelector<HTMLElement>('[data-testid="panel-close"]')?.click()
          // ปลูกและรดน้ำ 6 ช่อง
          const field = s.plots.filter((p) => !p.debris && !p.id.startsWith('gh')).slice(0, 6)
          const crop = CROP[g.snapshot().clock.season]
          for (const p of field) {
            if (!p.crop || p.withered || p.stage >= 3) g.setPlot(p.id, { crop: crop ?? null, tilled: true, wet: true, stage: 0, growth: 0, withered: false })
            else g.setPlot(p.id, { wet: true })
          }
          g.gotoZone(OUTDOOR[day % OUTDOOR.length])
          g.setHour(8 + (day % 12))
          await frame()
          g.useStart()
          g.useEnd()
          await frame()
          document.querySelector<HTMLElement>('[data-testid="panel-close"]')?.click()
          g.enterBuilding(INDOOR[day % INDOOR.length])
          await frame()
          g.leaveBuilding()
          g.enterHome('home')
          await frame()
          g.patchState({ gifted: { ...g.gameState().gifted, ploy: day } }) // คุยกับคู่ทุกวัน
          g.sleepNow()
          await frame()
          const n = g.gameState()
          if (n.clock.dayIndex !== day + 1) bad.push(`วัน ${day} → ${n.clock.dayIndex}`)
          for (const [k, v] of Object.entries({ money: n.money, energy: n.vitals.energy, fatigue: n.vitals.fatigue })) if (!Number.isFinite(v) || v < 0) bad.push(`วัน ${day} ${k}=${v}`)
        }
        await g.saveSlot(3)
        return { bad, child: JSON.stringify(g.gameState().life.family.child), state: g.gameState() }
      },
      { OUTDOOR, INDOOR },
    )
    expect(r.bad).toEqual([])
    // คู่ (เอมมี่) เก็บผลสุกใส่กล่องส่งของให้ตอนเช้า จึงนับจากยอดที่ส่งแล้ว
    seen.harvested = ['radish', 'chili', 'carrot'].reduce((n, id) => n + (r.state.shipping.shipped[id] ?? 0), 0)
    seen.child = r.child
    expect(r.state.clock.dayIndex).toBe((season + 1) * 30)
    await reload(page)
    const back = await page.evaluate(async () => {
      const g = window.__valley!
      await g.loadSlot(3)
      return g.gameState()
    })
    expect(strip(back as never), `ฤดูที่ ${season + 1}`).toEqual(strip(r.state as never))
  }
  expect(seen.harvested).toBeGreaterThan(50)
  expect(JSON.parse(seen.child).born).toBeGreaterThan(0) // มีลูกระหว่างทาง ผ่านเหตุการณ์คลอดและไม่สบายแล้ว
  expect(errors, errors.join('\n')).toEqual([])
})
