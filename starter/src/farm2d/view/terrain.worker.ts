// วาดพื้นฟาร์มนอก main thread: เกมไม่กระตุกตอนโหลดหรือเปลี่ยนฤดู
import { paintChunk } from './terrain'

type Ask = { tiles: Uint8ClampedArray } | { cx: number; cy: number; season: number }
let tiles: Uint8ClampedArray = new Uint8ClampedArray()
self.onmessage = (e: MessageEvent<Ask>) => {
  if ('tiles' in e.data) {
    tiles = e.data.tiles
    return
  }
  const { cx, cy, season } = e.data
  const data = paintChunk(tiles, cx, cy, season)
  ;(self as unknown as Worker).postMessage({ cx, cy, season, data }, [data.buffer])
}
