import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { createArtSource, folders } from '../../src/farm2d/tools/art-source.mjs'

const root = mkdtempSync(path.join(tmpdir(), 'art-'))
const put = (file: string) => { mkdirSync(path.dirname(path.join(root, file)), { recursive: true }); writeFileSync(path.join(root, file), file) }
for (const f of ['2d-v3/props/hen.png', '2d-v3/props/cow.png', '2d-v4/props/cow.png', '2d-v4/props/fox.png', '2d-v3/scenes/a.png', '2d-v4/scenes/a.png', '2d/maps/old.png']) put(f)
afterAll(() => rmSync(root, { recursive: true, force: true }))

describe('โฟลเดอร์ภาพ', () => {
  const src = createArtSource(root, [{ dir: '2d-v4' }, { dir: '2d-v3' }])
  it('ใช้ภาพใหม่ก่อน ไฟล์ที่ยังไม่มีใช้ของเดิมทีละไฟล์ ไม่มีทั้งคู่ = null', () => {
    expect(src.art('props/cow.png')?.toString()).toBe('2d-v4/props/cow.png')
    expect(src.find('props/hen.png')?.path).toBe('2d-v3/props/hen.png')
    expect(src.art('props/none.png')).toBeNull()
  })
  it('รายชื่อไฟล์รวมทุกโฟลเดอร์ ไม่ซ้ำ', () => {
    expect(src.list('props')).toEqual(['cow.png', 'fox.png', 'hen.png'])
    expect(src.list('nothing')).toEqual([])
  })
  it('path ที่ระบุโฟลเดอร์เอง = เจาะจงไฟล์นั้น (ชิ้นที่ตัดตามพิกัด)', () => {
    expect(src.find('2d-v3/scenes/a.png')?.path).toBe('2d-v3/scenes/a.png')
    expect(src.find('2d/maps/old.png')?.path).toBe('2d/maps/old.png')
  })
  it('สลับลำดับในค่าตั้งได้ และค่าตั้งจริงคือ 2d-v4 → ชิ้นที่ทำเอง → 2d-v3', () => {
    expect(createArtSource(root, [{ dir: '2d-v3' }, { dir: '2d-v4' }]).find('props/cow.png')?.path).toBe('2d-v3/props/cow.png')
    expect(folders.map((f) => f.dir)).toEqual(['2d-v4', 'starter/src/farm2d/art-made', '2d-v3'])
  })
})
