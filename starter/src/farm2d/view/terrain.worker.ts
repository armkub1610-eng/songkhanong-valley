// วาดพื้นฉาก 2D นอก main thread: เกมไม่กระตุกตอนโหลดหรือเปลี่ยนฤดู
import { sceneOf } from '../scenes'
import { loadTiles, paintChunk } from './terrain'

self.onmessage = async (e: MessageEvent<{ scene: string; cx: number; cy: number; season: number }>) => {
  const { scene, cx, cy, season } = e.data
  const data = paintChunk(sceneOf(scene)!, await loadTiles(), cx, cy, season)
  ;(self as unknown as Worker).postMessage({ scene, cx, cy, season, data }, [data.buffer])
}
