// ขั้น 5 ของ docs/tasks/sys-rename-honey-hill.md: ข้อมูลที่ผู้เล่นเห็นต้องไม่มีชื่อคนและชื่อเมืองเดิมเหลือ
// ชื่อเดิมหลายชื่อเป็นคำสามัญ (แสง หิน ไหม หนึ่ง ดาว นที=คนที่ …) จึงแยกสองแบบ
// - ชื่อเฉพาะ ค้นทั้งข้อความ (ยกเว้นคำไทยที่บังเอิญมีชื่อซ้อนอยู่ เช่น "พลอยอุ่นใจ", "อ้างอิง")
// - ชื่อที่เป็นคำสามัญ ตรวจเฉพาะช่องชื่อ (ชื่อชาวบ้าน ชื่ออาคาร ป้าย ผู้ส่งจดหมาย)
// ไม่ตรวจ: names.ts (ตารางแปลง), profile.ts (ชื่อหมาของเซฟเก่า), romance.ts (กุญแจค้นสถานที่ของบทเก่า),
// ช่อง "name" ของคนใน generated/places.json (กุญแจค้นบทพูด), คอมเมนต์ในโค้ด, art/ และ render/ (โหมด 3D เก่า นอกเลน)
import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import places from '../../src/data/generated/places.json'
import { BUILDINGS, VILLAGERS as TOWN_VILLAGERS } from '../../src/data/town'
import { VILLAGERS } from '../../src/data/villagers'
import { V4_NAME } from '../../src/data/names'
import { SHIPPING } from '../../src/data/shops'
import { SPIRITS } from '../../src/data/lotus'

const root = path.resolve(__dirname, '../..')
const read = (p: string) => readFileSync(path.join(root, p), 'utf8')
const walk = (dir: string): string[] =>
  readdirSync(path.join(root, dir)).flatMap((f) => {
    const p = `${dir}/${f}`
    return statSync(path.join(root, p)).isDirectory() ? walk(p) : [p]
  })
/** ตัดคอมเมนต์ออกก่อนค้น (คอมเมนต์ผู้เล่นไม่เห็น) */
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1')

/** ชื่อเฉพาะที่ไม่ซ้ำกับคำไทยทั่วไป ค้นทั้งข้อความได้ */
const DISTINCT = ['ทรงคนอง', 'พลอย', 'อิง', 'หมอริน', 'จูน', 'บัวผัน', 'มะปราง', 'ลุงเข่ง', 'ละเมียด', 'พี่จันทร์', 'ยายเนียม', 'อรุณี', 'ยายบัว', 'โต้ง', 'ลัดดา', 'ผู้ใหญ่สมบัติ', 'เจตน์', 'บุษบา', 'แววดาว', 'เปี๊ยก', 'หมอธาม', 'ภาคิน', 'ช่างบูรณ์', 'ลุงบูรณ์', 'กานต์', 'ภูตบัว']
/** คำไทยที่มีชื่อเฉพาะซ้อนอยู่โดยบังเอิญ */
const WORDS = ['พลอยอุ่นใจ', 'อ้างอิง', 'อิงแอบ', 'พึ่งพิง', 'จูนเสียง']
const COMMON = Object.keys(V4_NAME).filter((k) => !DISTINCT.includes(k))

/** ไฟล์ข้อความที่ผู้เล่นเห็น */
const SOURCES: Record<string, string> = {
  'index.html': read('index.html'),
  'public/manifest.webmanifest': read('public/manifest.webmanifest'),
  'src/data/generated/story.json': read('src/data/generated/story.json'),
  'src/data/generated/places.json (ยกเว้นชื่อคน)': JSON.stringify(places.map((p) => ({ ...p, people: p.people.map(({ name: _key, ...v }) => v) }))),
  ...Object.fromEntries(walk('../docs/content').filter((p) => p.endsWith('.json')).map((p) => [p, read(p)])),
  ...Object.fromEntries(
    [
      ...['daily', 'dialogue/lines', 'lotus', 'shops', 'transition', 'festivals', 'festivalRules', 'gifts', 'home', 'crops', 'items', 'gather', 'workshop', 'story', 'animals'].map((f) => `src/data/${f}.ts`),
      ...walk('src/sim').filter((p) => p.endsWith('.ts') && !p.endsWith('profile.ts')),
      ...walk('src/farm2d/scenes'),
      ...walk('src/world').filter((p) => p.endsWith('.ts')),
      'src/ui/ranch.ts',
      'src/game.ts',
    ].map((p) => [p, code(p)]),
  ),
}

describe('ไม่มีชื่อคนและชื่อเมืองเดิมในข้อมูลที่ผู้เล่นเห็น (Honey Hill)', () => {
  it('ชื่อเฉพาะเดิมไม่เหลือในข้อความใดเลย', () => {
    const found: string[] = []
    for (const [file, raw] of Object.entries(SOURCES)) {
      const text = WORDS.reduce((t, w) => t.split(w).join(''), raw)
      for (const name of DISTINCT) {
        const at = text.indexOf(name)
        if (at >= 0) found.push(`${file}: ${name} …${text.slice(Math.max(0, at - 15), at + name.length + 15)}…`)
      }
    }
    expect(found).toEqual([])
  })

  it('ช่องชื่อ: ชาวบ้าน ภูต อาคาร คนเก็บของ ไม่ใช้ชื่อเดิม (รวมชื่อที่เป็นคำสามัญ)', () => {
    const old = new Set(Object.keys(V4_NAME))
    const names = [...VILLAGERS.map((v) => v.name), ...TOWN_VILLAGERS.map((v) => v.name), ...SPIRITS.map((s) => s.name), SHIPPING.collector]
    expect(names.filter((n) => old.has(n))).toEqual([])
    const label = (t: string) => COMMON.filter((n) => new RegExp(`(ช่าง|ลุง|ป้า|ยาย|พี่|ครู|หมอ|บ้าน|เรือน|อู่|คอก|เล้า|กระท่อม)${n}(?![ก-๙])`).test(t))
    expect(BUILDINGS.flatMap((b) => label(`${b.name} ${b.services}`).map((n) => `${b.id}: ${n}`))).toEqual([])
    expect(TOWN_VILLAGERS.flatMap((v) => label(v.role).map((n) => `${v.id}: ${n}`))).toEqual([])
  })

  it('ป้ายและข้อความที่อ้างชื่อแบบมีคำนำหน้า (ช่าง ลุง ยาย บ้าน …) ไม่มีชื่อเดิมที่เป็นคำสามัญ', () => {
    const found: string[] = []
    // ไหม ตามหลังคำนำหน้าเป็นคำถามเสมอ ("กลับบ้านไหม") ไม่ใช่ชื่อ
    const rx = new RegExp(`(ช่าง|ลุง|ป้า|ยาย|พี่|ครู|หมอ|นายก|บ้าน|เรือนครัว|อู่ช่าง|คอก|เล้า|กระท่อม)(${COMMON.filter((n) => n !== 'ไหม').join('|')})(?![ก-๙])`, 'g')
    for (const [file, text] of Object.entries(SOURCES)) for (const m of text.matchAll(rx)) found.push(`${file}: ${m[0]}`)
    expect(found).toEqual([])
  })

  it('ตัวตรวจทำงานจริง: อ่านครบทุกแหล่ง และจับชื่อเดิมที่แอบใส่ได้', () => {
    expect(Object.keys(SOURCES).length).toBeGreaterThan(40)
    expect(Object.keys(SOURCES).some((f) => f.includes('festivals.json'))).toBe(true)
    const planted = 'ไปหาช่างโต้งที่อู่ช่างบูรณ์ แล้วกลับบ้านไหม'
    expect(DISTINCT.filter((n) => planted.includes(n))).toEqual(['โต้ง', 'ช่างบูรณ์'])
  })

  it('ชื่อเมืองและชื่อเกมใหม่อยู่ในหน้าเว็บ', () => {
    expect(SOURCES['index.html']).toContain('<title>Honey Hill</title>')
    expect(SOURCES['public/manifest.webmanifest']).toContain('"name": "Honey Hill"')
  })
})
