// เรนเดอร์เพลงในเธรดแยก: มือถือช้าก็ไม่กระตุก (เธรดหลักแค่รับผลไปเล่น)
import type { SongId } from './score'
import { SONGS_LIVELY as SONGS } from './score-lively'
import { renderSong } from './synth'

self.onmessage = (e: MessageEvent<{ id: SongId; sampleRate: number }>) => {
  const { id, sampleRate } = e.data
  const r = renderSong(SONGS[id], sampleRate)
  ;(self as unknown as Worker).postMessage({ id, sampleRate, left: r.left, right: r.right }, [r.left.buffer, r.right.buffer])
}
