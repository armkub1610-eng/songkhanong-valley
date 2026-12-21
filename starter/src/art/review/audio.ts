// หน้าตรวจเสียง — เปิดด้วย ?review=audio
// เรนเดอร์เสียงประกอบทุกชิ้นและเพลงทุกเพลง (1 รอบ) แบบออฟไลน์ วาดรูปคลื่น + ค่าดังสูงสุด/ความยาว แล้วกดที่ช่องเพื่อฟังจริงได้
// window.__audio = { ready, items: [{ kind, id, peak, seconds }] } ใช้ตรวจอัตโนมัติว่าไม่มีชิ้นไหนเงียบหรือดังเกิน
import { MUSIC, MUSIC_NAME, SFX, SFX_NAME, createAudio, loopSeconds, scheduleSfx, scheduleStep, type GameAudio, type MusicId, type SfxId } from '../../audio'

interface Item {
  kind: 'sfx' | 'music'
  id: string
  peak: number
  seconds: number
}

declare global {
  interface Window {
    __audio?: { ready: boolean; items: Item[] }
  }
}

const RATE = 22050

async function renderSfx(id: SfxId): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(1, RATE * 3, RATE)
  scheduleSfx(ctx, ctx.destination, id, 0)
  return ctx.startRendering()
}

async function renderMusic(id: MusicId): Promise<AudioBuffer> {
  const seconds = loopSeconds(id)
  const ctx = new OfflineAudioContext(1, Math.ceil(RATE * seconds), RATE)
  const bus = ctx.createGain()
  bus.gain.value = 0.5
  bus.connect(ctx.destination)
  for (let step = 0; step < 32; step++) scheduleStep(ctx, bus, id, step, (step * seconds) / 32)
  return ctx.startRendering()
}

function measure(buffer: AudioBuffer): { peak: number; seconds: number } {
  const data = buffer.getChannelData(0)
  let peak = 0
  let last = 0
  for (let i = 0; i < data.length; i++) {
    const a = Math.abs(data[i])
    if (a > peak) peak = a
    if (a > 0.002) last = i
  }
  return { peak, seconds: last / buffer.sampleRate }
}

function wave(buffer: AudioBuffer, color: string): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = 180
  c.height = 44
  const g = c.getContext('2d')!
  const data = buffer.getChannelData(0)
  const span = Math.max(1, Math.floor(measure(buffer).seconds * buffer.sampleRate * 1.05))
  g.fillStyle = color
  for (let x = 0; x < c.width; x++) {
    let hi = 0
    const from = Math.floor((x / c.width) * span)
    const to = Math.floor(((x + 1) / c.width) * span)
    for (let i = from; i < to && i < data.length; i += 4) hi = Math.max(hi, Math.abs(data[i]))
    const h = Math.max(1, hi * c.height)
    g.fillRect(x, (c.height - h) / 2, 1, h)
  }
  return c
}

export async function startAudioReview(): Promise<void> {
  document.querySelector<HTMLElement>('#hud')?.setAttribute('hidden', '')
  const boot = document.querySelector<HTMLElement>('#boot')
  if (boot) boot.hidden = true
  const root = document.createElement('div')
  root.style.cssText = 'position:fixed;inset:0;overflow:auto;background:#f6f1e4;color:#2c3a2c;font:12px/1.2 system-ui,sans-serif;padding:6px;display:grid;grid-template-columns:repeat(6,1fr);gap:4px;align-content:start;z-index:50'
  document.body.append(root)

  let audio: GameAudio | null = null
  const player = () => (audio ??= createAudio())
  const items: Item[] = []
  const cell = (kind: Item['kind'], id: string, name: string, buffer: AudioBuffer, play: () => void) => {
    const m = measure(buffer)
    items.push({ kind, id, peak: Number(m.peak.toFixed(3)), seconds: Number(m.seconds.toFixed(2)) })
    const bad = m.peak < 0.02 || m.peak > 1
    const b = document.createElement('button')
    b.style.cssText = `border:1px solid ${bad ? '#d33' : '#cbbf9f'};border-radius:8px;background:#fffdf6;padding:3px;text-align:left;font:inherit;color:inherit`
    b.append(wave(buffer, kind === 'sfx' ? '#3f9a2e' : '#2f7fd8'))
    const label = document.createElement('div')
    label.textContent = `${name} · ${id} · ${m.seconds.toFixed(1)}s · ${m.peak.toFixed(2)}`
    label.style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis'
    b.append(label)
    b.onclick = () => void player().resume().then(play)
    root.append(b)
  }

  for (const id of SFX) cell('sfx', id, SFX_NAME[id], await renderSfx(id), () => player().sfx(id))
  for (const id of MUSIC) cell('music', id, MUSIC_NAME[id], await renderMusic(id), () => player().music(player().playing() === id ? null : id))
  window.__audio = { ready: true, items }
  document.documentElement.dataset.ready = '1'
}
