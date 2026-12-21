// วาดพื้นฟาร์มนอก main thread: เกมไม่กระตุกตอนโหลดหรือเปลี่ยนฤดู
import { paintChunk } from './terrain'

self.onmessage = (e: MessageEvent<{ cx: number; cy: number; season: number }>) => {
  const { cx, cy, season } = e.data
  const data = paintChunk(cx, cy, season)
  ;(self as unknown as Worker).postMessage({ cx, cy, season, data }, [data.buffer])
}
