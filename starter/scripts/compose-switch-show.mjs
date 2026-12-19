// รวม 6 ภาพ (ครอปรอบตัวละคร + ปุ่ม) เป็นแผ่นเดียวต่อขนาดจอ เพื่อดูทีเดียว
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
const dir = path.resolve('../docs/shots/switch-show')
const b = await chromium.launch({ channel: 'msedge' })
for (const size of ['844x390', '960x393']) {
  const [w, h] = size.split('x').map(Number)
  const imgs = ['hoe', 'can', 'sickle', 'axe', 'hammer', 'rod'].map((t) => 'data:image/png;base64,' + fs.readFileSync(path.join(dir, `${size}-${t}.png`)).toString('base64'))
  const p = await b.newPage({ viewport: { width: w * 1.5, height: h * 1 } })
  await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:2px;background:#222">${imgs.map((u) => `<img src="${u}" style="width:100%">`).join('')}</body>`)
  await p.screenshot({ path: path.join(dir, `sheet-${size}.png`), fullPage: true })
  await p.close()
}
await b.close()
