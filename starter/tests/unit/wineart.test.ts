// ภาพชุดองุ่นและไวน์ (src/farm2d/tools/make-wine.mjs): มีครบทุกชื่อ ขนาดและจุดยืนใช้ในเกมได้
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

type Frame = { x: number; y: number; w: number; h: number; ax: number; ay: number }
const read = (n: string) => (JSON.parse(readFileSync(new URL(`../../src/farm2d/assets/${n}.json`, import.meta.url), 'utf8')) as { frames: Record<string, Frame> }).frames
const [atlas, winter] = [read('atlas'), read('atlas-winter')]

describe('ภาพองุ่นและไวน์', () => {
  it('องุ่นมีครบ 5 ระยะ และไม่สูงกว่าพืชอื่นในแปลง', () => {
    for (const k of [0, 1, 2, 3, 4]) { const f = atlas[`plant-grape@${k}`]; expect(f, `ระยะ ${k}`).toBeTruthy(); expect(f.h).toBeLessThanOrEqual(46) }
    expect(atlas['plant-grape@0'].h).toBeLessThan(atlas['plant-grape@3'].h)
  })
  it('ถังโอ๊ก 3 สถานะ', () => { for (const s of ['empty', 'aging', 'ready']) expect(atlas[`wine-barrel-${s}`], s).toBeTruthy() })
  it('เรือนเก็บไวน์มีฉบับหน้าหนาว ฐานอยู่ที่เดิม', () => {
    const [a, b] = [atlas['wine-cellar'], winter['wine-cellar@w']]
    expect(Math.abs(a.h - a.ay - (b.h - b.ay))).toBeLessThanOrEqual(1)
    expect(Math.abs(a.w - b.w)).toBeLessThanOrEqual(4)
  })
  it('ไอคอนองุ่น ซองเมล็ด และขวดไวน์', () => { for (const n of ['grape', 'seed-grape', 'wine']) expect(existsSync(new URL(`../../src/ui/pixel/v3/icons/${n}.png`, import.meta.url)), n).toBe(true) })
})
