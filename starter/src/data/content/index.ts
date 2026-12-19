// โหลดบทจาก docs/content/ (JSON ของทีมเขียนบท) เข้าเกม แล้วตรวจรูปแบบด้วย sim/content.ts
// ไม่มีการแต่งบทแทน: ไฟล์ที่ขาดหรือผิดรูปแบบจะอยู่ใน CONTENT.problems / CONTENT.missing
import { buildContent, type Content } from '../../sim/content'

// นำเข้าเป็นข้อความดิบแล้ว parse เอง เพื่อให้ไฟล์ที่ JSON เสียไม่ทำให้เกมเปิดไม่ได้
const raw = import.meta.glob('../../../../docs/content/**/*.json', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>

const files: Record<string, unknown> = {}
for (const [path, text] of Object.entries(raw)) {
  const key = path.slice(path.indexOf('docs/content/') + 'docs/content/'.length)
  try {
    files[key] = JSON.parse(text)
  } catch (err) {
    files[key] = err instanceof Error ? err : new Error(String(err))
  }
}

export const CONTENT: Content = buildContent(files)
