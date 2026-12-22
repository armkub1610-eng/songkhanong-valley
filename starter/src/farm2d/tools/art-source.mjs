// หาไฟล์ภาพต้นฉบับตามลำดับโฟลเดอร์ใน starter/art-folders.json: ไล่ทีละไฟล์ ไฟล์ไหนยังไม่มีในโฟลเดอร์แรก (2d-v4) ใช้ของโฟลเดอร์ถัดไป (2d-v3)
// ลองชุดอื่นชั่วคราว: ART_FOLDERS=2d-v3 node src/farm2d/tools/<ตัวตัด>.mjs
// โฟลเดอร์ที่ระบุ branch: ไฟล์ที่ยังไม่ถูก merge อ่านจาก branch นั้นโดยไม่คัดลอกเข้า branch นี้
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** path ที่ขึ้นต้นด้วยโฟลเดอร์ภาพเอง = เจาะจงไฟล์นั้น ไม่ไล่หา (ใช้กับชิ้นที่ตัดตามพิกัดบนภาพเดิม) */
const PINNED = /^2d(-v\d+)?\//

export function createArtSource(root, folders) {
  const git = (args, opts) => execFileSync('git', args, { cwd: root, maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'], ...opts })
  const read = (path, branch) => {
    if (existsSync(join(root, path))) return readFileSync(join(root, path))
    if (!branch) return null
    try { return git(['show', `${branch}:${path}`]) } catch { return null }
  }
  const names = (path, branch) => {
    if (existsSync(join(root, path))) return readdirSync(join(root, path))
    if (!branch) return []
    try { return git(['ls-tree', '--name-only', branch, path + '/'], { encoding: 'utf8' }).split('\n').filter(Boolean).map((f) => f.split('/').pop()) } catch { return [] }
  }
  const branchOf = (path) => folders.find((f) => path.startsWith(f.dir + '/'))?.branch ?? folders.find((f) => f.branch)?.branch
  /** { path, data } ของไฟล์แรกที่เจอ หรือ null */
  const find = (path) => {
    for (const [p, branch] of PINNED.test(path) ? [[path, branchOf(path)]] : folders.map((f) => [`${f.dir}/${path}`, f.branch])) {
      const data = read(p, branch)
      if (data) return { path: p, data }
    }
    return null
  }
  return {
    find,
    /** Buffer ของภาพ หรือ null ถ้ายังไม่มีใครวาด */
    art: (path) => find(path)?.data ?? null,
    /** ชื่อไฟล์ในโฟลเดอร์ย่อย รวมทุกโฟลเดอร์ภาพ ไม่ซ้ำ */
    list: (sub) => [...new Set(folders.flatMap((f) => names(`${f.dir}/${sub}`, f.branch)))].sort(),
  }
}

export const repo = new URL('../../../../', import.meta.url)
const config = JSON.parse(readFileSync(new URL('../../../art-folders.json', import.meta.url), 'utf8')).folders
export const folders = process.env.ART_FOLDERS
  ? process.env.ART_FOLDERS.split(',').map((dir) => config.find((f) => f.dir === dir.trim()) ?? { dir: dir.trim() })
  : config
export const { find, art, list } = createArtSource(fileURLToPath(repo), folders)
/** ภาพที่ต้องมี: ไม่พบ = หยุดพร้อมบอกชื่อไฟล์ */
export function need(path) {
  const b = art(path)
  if (!b) throw new Error(`ไม่พบ ${path} ใน ${folders.map((f) => f.dir).join(' หรือ ')} (ลอง git fetch origin)`)
  return b
}
export const dataUrl = (buf) => 'data:image/png;base64,' + buf.toString('base64')
