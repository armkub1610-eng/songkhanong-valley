// npm run art = รันตัวตัดภาพทุกตัวหลัง GPT ส่งภาพใหม่ · npm run art:status = ดูว่าไฟล์ไหนมาจากโฟลเดอร์ไหน และชิ้นไหนยังรอภาพเดี่ยว
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { find, folders, list } from './art-source.mjs'
import { CUTS } from './cut-manifest.mjs'
import { CUTS_V3, RETIRED, SLOTS_V3, SWAP_DIRS } from './cut-v3.mjs'

const TOOLS = ['cut', 'tiles', 'player', 'villagers', 'animals', 'ui', 'toolbar']

if (process.argv.includes('--status')) {
  for (const sub of ['buildings', 'player', 'props', 'tiles', 'ui', 'villagers']) {
    const files = list(sub).filter((f) => f.endsWith('.png'))
    const from = folders.map((f) => [f.dir, files.filter((n) => find(`${sub}/${n}`)?.path.startsWith(f.dir + '/')).length])
    console.log(`${sub.padEnd(10)} ${from.map(([d, n]) => `${d} ${n}`).join(' · ')}`)
  }
  const names = [...new Set([...CUTS_V3, ...CUTS].map((c) => c.name))].filter((n) => !RETIRED.includes(n) && !SLOTS_V3[n])
  const single = (n) => SWAP_DIRS.some((d) => find(`${d}/${n}.png`)?.path.startsWith(folders[0].dir + '/'))
  const wait = names.filter((n) => !single(n))
  console.log(`\nชิ้นที่ยังตัดจากฉากหรืออาคารชุดเดิม ${wait.length} ชิ้น — เปลี่ยนได้ด้วยภาพเดี่ยว ${folders[0].dir}/props/<ชื่อ>.png:\n${wait.join(' ')}`)
} else {
  const run = (tool) => new Promise((done) => {
    const p = spawn(process.execPath, [fileURLToPath(new URL(`${tool}.mjs`, import.meta.url))], { stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    p.stdout.on('data', (d) => (out += d))
    p.stderr.on('data', (d) => (out += d))
    p.on('close', (code) => {
      const notes = out.split('\n').filter((l) => /^(ไม่พบ|ใช้ภาพใหม่)|Error/.test(l))
      console.log([`${code ? 'พลาด' : 'เสร็จ'} ${tool}`, ...notes].join('\n  '))
      done(code)
    })
  })
  // ภาพหน้าหนาวทาทับ atlas ที่เพิ่งตัด จึงรันหลังสุด
  if ([...(await Promise.all(TOOLS.map(run))), await run('winter')].some(Boolean)) process.exitCode = 1
}
