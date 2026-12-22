// ภาพที่วาดเองรอบ 13:30 (22 ธ.ค. 2026): ต้นไม้ 4 ชนิด ของในห้อง ของกลางแจ้ง และเป็ด ต้องอยู่ใน atlas ที่ฉากโหลดจริง
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { beachScene } from '../../src/farm2d/scenes/beach'

const frames = (name: string): Record<string, { w: number; h: number }> => JSON.parse(readFileSync(new URL(`../../src/farm2d/assets/${name}.json`, import.meta.url), 'utf8')).frames

describe('ภาพวาดเองชุดแทน v3', () => {
  it('ต้นไม้ 4 ชนิดครบ 4 ฤดู แยกยอดกับโคนไว้โยกตามลม', () => {
    const f = frames('atlas')
    for (const n of ['apple', 'pine', 'willow', 'birch']) for (const k of [0, 1, 2, 3]) for (const part of ['top', 'base']) expect(f[`${n}@${k}.${part}`], `${n}@${k}.${part}`).toBeDefined()
    expect(Object.keys(f).filter((k) => /^(mango|coconut|bamboo|nipa)@/.test(k))).toEqual([])
  })

  it('เป็ดมีเฟรมว่าย 4 มุดหากิน 2 และบ้านทุกตัวอยู่ในน้ำลึกพอให้ว่าย', () => {
    const f = frames('atlas-beach')
    for (let k = 0; k < 6; k++) expect(f[`duck@${k}`], `duck@${k}`).toBeDefined()
    expect(beachScene.ducks!.length).toBe(3)
    for (const [x, z] of beachScene.ducks!) expect(beachScene.depth(x, z), `${x},${z}`).toBeLessThan(-0.75)
  })

  it('ป้ายรถเมล์ จักรยาน และน้ำตกมีภาพหน้าหนาวขนาดเท่าภาพปกติ', () => {
    const [town, hill, winter] = ['atlas-town', 'atlas-hill', 'atlas-winter'].map(frames)
    for (const [n, a] of [['busstop', town], ['waterfall', hill]] as const) expect([winter[`${n}@w`].w, winter[`${n}@w`].h], n).toEqual([a[n].w, a[n].h])
    for (const n of ['bike-a', 'bike-b']) expect(winter[`${n}@w`], n).toBeDefined()
  })
})
