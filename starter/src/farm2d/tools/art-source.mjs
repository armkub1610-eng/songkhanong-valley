// หาไฟล์ภาพต้นฉบับ: ใช้ไฟล์ในโฟลเดอร์งานก่อน ถ้ายังไม่ถูก merge ให้อ่านจาก branch ภาพของ GPT (PR #93) โดยไม่คัดลอกเข้า branch นี้
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const repo = new URL('../../../../', import.meta.url)
export const ART_BRANCH = 'origin/art2d/gpt-v3'

/** คืน Buffer ของภาพ หรือ null ถ้ายังไม่มีใครวาด */
export function art(path) {
  const local = new URL(path, repo)
  if (existsSync(local)) return readFileSync(local)
  try {
    return execFileSync('git', ['show', `${ART_BRANCH}:${path}`], { cwd: fileURLToPath(repo), maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] })
  } catch {
    return null
  }
}
export const dataUrl = (buf) => 'data:image/png;base64,' + buf.toString('base64')
/** รายชื่อไฟล์ในโฟลเดอร์ภาพ (path จากราก repo) */
export function list(folder) {
  const local = new URL(folder + '/', repo)
  if (existsSync(local)) return readdirSync(local).map((f) => `${folder}/${f}`)
  return execFileSync('git', ['ls-tree', '--name-only', ART_BRANCH, folder + '/'], { cwd: fileURLToPath(repo), encoding: 'utf8' }).split('\n').filter(Boolean)
}
