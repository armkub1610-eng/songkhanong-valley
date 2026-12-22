// เรนเดอร์เพลงตัวอย่างให้เจ้าของเกมฟัง: node scripts/render-music.mjs [spring night shop]
// → ../docs/audio-review/<id>.mp3 (ใช้ ffmpeg ที่มีในเครื่อง ถ้าไม่มีจะเก็บเป็น .wav)
// ร่างชุดสดใส: node scripts/render-music.mjs --lively [spring summer autumn festival] → <id>-lively.mp3
import { createServer } from 'vite'
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.join(here, '..', '..', 'docs', 'audio-review')
mkdirSync(outDir, { recursive: true })
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
  const lively = process.argv.includes('--lively')
  const args = process.argv.slice(2).filter((a) => a !== '--lively')
  const { songSeconds, barsOf } = await server.ssrLoadModule('/src/audio/score.ts')
  const set = lively ? await server.ssrLoadModule('/src/audio/score-lively.ts') : null
  const SONGS = lively ? set.SONGS_LIVELY : (await server.ssrLoadModule('/src/audio/score.ts')).SONGS
  const suffix = lively ? '-lively' : ''
  const { renderSong, toWav } = await server.ssrLoadModule('/src/audio/synth.ts')
  const ids = args.length ? args : lively ? [...set.LIVELY_IDS] : Object.keys(SONGS)
  for (const id of ids) {
    const song = SONGS[id]
    const t = Date.now()
    const r = renderSong(song, 44100)
    const wav = path.join(outDir, `${id}${suffix}.wav`)
    writeFileSync(wav, toWav(r))
    let file = wav
    try {
      const mp3 = path.join(outDir, `${id}${suffix}.mp3`)
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', '160k', '-metadata', `title=${song.name}`, mp3])
      rmSync(wav)
      file = mp3
    } catch {
      console.warn('ไม่มี ffmpeg: เก็บเป็น wav')
    }
    const secs = (r.left.length / r.sampleRate).toFixed(1)
    console.log(`${id} "${song.name}" ${song.bpm} bpm · ${barsOf(song)} ห้อง · เพลง ${songSeconds(song).toFixed(1)} วิ + หางก้อง = ${secs} วิ · เรนเดอร์ ${Date.now() - t} ms → ${path.relative(process.cwd(), file)}`)
  }
} finally {
  await server.close()
}
