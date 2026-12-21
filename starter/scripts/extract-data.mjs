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
const people = places.flatMap((p) => p.people.map((v) => ({ ...v, place: p.name })))
writeFileSync(path.join(out, 'places.json'), JSON.stringify(places, null, 1) + '\n')
console.log(`places ${places.length}, people ${people.length} → src/data/generated/places.json`)
