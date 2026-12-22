// ย้ายข้อมูลเนื้อหาจากเกมต้นฉบับ (readable/game.mjs) มาเป็นไฟล์ data — ใช้: node scripts/extract-data.mjs
// ตอนนี้ดึง: สถานที่ + ชาวบ้านพร้อมบทพูดบรรทัดแรก (TI, บรรทัด 103–608) → src/data/generated/places.json
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const lines = readFileSync(path.resolve(here, '../../readable/game.mjs'), 'utf8').replace(/\r/g, '').split('\n')
const out = path.resolve(here, '../src/data/generated')
mkdirSync(out, { recursive: true })

// บรรทัด 103 คือ "const TI = [" และ 608 คือ "  ]," — ตัดมาเป็นนิพจน์อาร์เรย์แล้วประเมินค่า (ข้อมูลล้วน ไม่มีโค้ด)
const literal = ['[', ...lines.slice(103, 607), ']'].join('\n')
const places = Function(`"use strict"; return (${literal})`)()
// ระบบน้ำเค็มถูกตัดออก (เจ้าของเกม 21 ธ.ค. 2026): บทเดิมที่พูดถึงเกลือเปลี่ยนเป็นเรื่องรดน้ำ
const REWRITE = { 'รอยขาวที่ขอบดินคือเกลือ ลองเปิดน้ำจืดเข้าร่องสิ': 'รอยแตกที่ขอบดินคือดินขาดน้ำ ลองรดน้ำดูสิ' }
for (const p of places) for (const v of p.people) v.line = REWRITE[v.line] ?? v.line
const everyone = places.flatMap((p) => p.people.map((v) => ({ ...v, place: p.name })))
writeFileSync(path.join(out, 'places.json'), JSON.stringify(places, null, 1) + '\n')
console.log(`places ${places.length}, people ${everyone.length} → src/data/generated/places.json`)

// ---------- เนื้อเรื่องหลัก → src/data/generated/story.json ----------
// หาตำแหน่งจากข้อความ (ไม่ยึดเลขบรรทัด) แล้วประเมินเฉพาะข้อมูล ไม่รันโค้ดเกม
const find = (text, from = 0) => {
  const i = lines.findIndex((l, n) => n >= from && l.includes(text))
  if (i < 0) throw new Error(`หาไม่เจอในเกมต้นฉบับ: ${text}`)
  return i
}
const value = (from, to, vars = {}) => Function(...Object.keys(vars), `"use strict"; return [${lines.slice(from, to).join('\n')}]`)(...Object.values(vars))
/** HTML ของหน้าต่างเดิม → { title, text } ข้อความล้วน */
const page = (html) => ({
  title: (/<h2>(.*?)<\/h2>/.exec(html)?.[1] ?? '').trim(),
  text: html.replace(/<h2>.*?<\/h2>/, '\n').replace(/<(br|hr|p|\/p)>/g, '\n').replace(/<[^>]+>/g, '').replace(/\u3000/g, ' ').replace(/ *\n[\n ]*/g, '\n').trim(),
})
// ระบบน้ำเค็มถูกตัดออก: เปลี่ยนเฉพาะคำที่พูดถึงน้ำเค็ม เหตุการณ์และคนพูดคงเดิม
const SALT = [['วันน้ำเค็มเข้า', 'วันน้ำหลากเข้า'], ['ดันน้ำเค็มเข้าร่อง', 'ดันน้ำล้นเข้าร่อง']]
const clean = (t) => SALT.reduce((s, [a, b]) => s.replace(a, b), t)

const clueAt = find('  ws = [')
const clues = value(clueAt + 1, find('  ];', clueAt))
const gateAt = find('  RI = [')
const gates = value(gateAt + 1, find('  WI = (g)', gateAt) - 1).map((g) => {
  const [place, title, who, before, note, spot, inspect, a, b, answer, after] = g.map((x) => (typeof x === 'string' ? clean(x) : x))
  // บานแรกของต้นฉบับซ่อมด้วยเควสต์ลุงเข่ง ไม่มีปริศนา: ข้อความแรกคือบทหลังซ่อม
  if (!spot) return { place, title, who, before: null, note, spot: null, inspect: null, choices: null, answer: null, after: before }
  return { place, title, who, before, note, spot, inspect, choices: [a, b], answer, after }
})
const introAt = find('<small>บทนำ')
const promiseAt = find('A === 1 ? "จะกลับมาอ่านตอนจบ"', introAt)
const promises = /"(จะกลับ[^"]+)" : "(จะกลับ[^"]+)"/.exec(lines[promiseAt]).slice(1, 3)
const intro = value(introAt, find('][g]', introAt)).map((h) => { const p = page(h); return [p.title, p.text].filter(Boolean).join('\n') })
const bookAt = find('I = [', find('function TK()'))
const book = value(bookAt + 1, find('][A]', bookAt), { g: { promise: 1 } }).map((t) => t.replace(promises[0], '{promise}'))
const people = new Proxy([], { get: () => ['{spouse}'] })
const weddingAt = find('"<h2>หน้าสุดท้ายของสมุด</h2>"')
const wedding = page(value(weddingAt, find('          ),', weddingAt), { eI: { people }, h: { spouse: 0 } })[0])
const verdictAt = find('"<h2>" +', find('function Qs()'))
const verdict = (g) => page(value(verdictAt, find('  ),', verdictAt), { g })[0])
const lastAt = find('"<small>ทรงคนอง Valley　·　บทส่งท้าย</small><h2>" +')
const epilogue = (g, spouse) => page(value(lastAt, find('    ),', lastAt), { g, h: { spouse } })[0])
// ส่วนของคู่ = ช่วงที่ต่างกันระหว่างคู่ 0 (มะปราง) กับคู่ 4 (พลอย)
const [withMaprang, withPloy] = [epilogue(2, 0).text, epilogue(2, 4).text]
let head = 0
while (withMaprang[head] === withPloy[head]) head++
let tail = 0
while (withMaprang.at(-1 - tail) === withPloy.at(-1 - tail)) tail++
const own = (t) => t.slice(head, t.length - tail)
const story = {
  intro, promises, clues, book, gates, wedding,
  // บรรทัดสองของฉากผ่านเป็นคำแนะนำปุ่มของเกมเดิม (แต่งงานหลังประเมิน) ไม่ใช้แล้ว
  verdict: { pass: { ...verdict(1), text: verdict(1).text.split('\n')[0] }, fail: verdict(-1) },
  epilogues: [epilogue(0, -1), epilogue(1, -1), { ...epilogue(2, 0), text: `${withMaprang.slice(0, head)}{spouse}${withMaprang.slice(withMaprang.length - tail)}` }],
  epilogueSpouse: { maprang: own(withMaprang), ploy: own(withPloy) },
}
writeFileSync(path.join(out, 'story.json'), JSON.stringify(story, null, 1) + '\n')
console.log(`story: gates ${gates.length}, clues ${clues.length} → src/data/generated/story.json`)

// ชื่อรุ่น Honey Hill: แก้วลีที่อ่านทวนแล้วทับข้อมูลที่เพิ่งดึง (ดู scripts/v4-names.mjs)
const { applyV4Files } = await import('./v4-names.mjs')
applyV4Files()
