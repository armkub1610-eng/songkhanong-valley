// รูปหน้า 2D ในกล่องบทสนทนา (art2d ชุด A) — ไฟล์ WebP 512×512 พื้นโปร่งใสใน src/art/portraits/<id>-<สีหน้า>.webp
// ตัดจากแผ่นรวมด้วย src/art/tools/cut-portraits.mjs หัวอยู่ตำแหน่งเดียวกันทุกสีหน้า จึงสลับสีหน้าได้โดยภาพไม่ขยับ
export const EXPRESSIONS = ['normal', 'smile', 'shy', 'sad', 'angry', 'surprised'] as const
export type Expression = (typeof EXPRESSIONS)[number]

const files = import.meta.glob<string>('../art/portraits/*.webp', { eager: true, query: '?url', import: 'default' })

const urls = new Map<string, string>()
for (const [path, url] of Object.entries(files)) {
  const match = /([a-z]+)-([a-z]+)\.webp$/.exec(path)
  if (match) urls.set(`${match[1]}/${match[2]}`, url)
}

/** ตัวละครที่ใช้รูปหน้าชุดเดียวกัน (ผู้เล่นสองแบบใช้แผ่น player ร่วมกันจนกว่าจะมีแผ่นแยก) */
const ALIAS: Record<string, string> = { playera: 'player', playerb: 'player' }

/** URL รูปหน้าของตัวละครในสีหน้าที่ขอ — ไม่มีสีหน้านั้นใช้ normal, ไม่มีรูปของคนนั้นคืน undefined (ให้ UI ใช้ไอคอนหัวจากโมเดล 3D แทน) */
export function portraitUrl(id: string, expression: Expression = 'normal'): string | undefined {
  const who = ALIAS[id] ?? id
  return urls.get(`${who}/${expression}`) ?? urls.get(`${who}/normal`)
}

/** id ตัวละครที่มีรูปหน้าแล้ว */
export function portraitIds(): string[] {
  return [...new Set([...urls.keys()].map((key) => key.split('/')[0]))].sort()
}

// ภาพแผนที่ทั้งเมือง (art2d ชุด D ของ GPT) สำหรับหน้าแผนที่ — WebP ไม่เกิน 250 KB แปลงด้วย src/art/tools/to-webp.mjs
import valleyMapUrl from '../art/map/valley.webp'

/** URL และสัดส่วนของภาพแผนที่ (ต้นฉบับ 2048×1536 = 4:3) */
export const VALLEY_MAP = { url: valleyMapUrl, aspect: 4 / 3 }
