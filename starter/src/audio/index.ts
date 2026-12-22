// เสียงทั้งหมดของเกม (หมวด sfx 23 + music 7 ของ docs/ASSETS.md) สังเคราะห์สดด้วย Web Audio — ไม่มีไฟล์เสียง ไม่มีของนอก (งานต้นฉบับทั้งหมด)
// ระดับ "ดีพอใช้": เสียงประกอบเป็นคลื่นพื้นฐาน + เสียงซ่ากรองความถี่ · เพลงเป็นทำนองเพนทาโทนิกวนสั้น ๆ ที่แต่งไว้ในไฟล์นี้ (เมโลดี้ + เบส + แพด)
// ใช้:
//   const audio = createAudio()          // สร้างหลังผู้เล่นแตะจอครั้งแรก (ข้อกำหนดของเบราว์เซอร์)
//   audio.sfx('hoe')                     // เล่นเสียงประกอบ
//   audio.music('spring')                // เพลงที่ฉากอยากได้ เรียกทุกเฟรมได้ (plan.ts ตัดสินว่าเล่น/เงียบ)
//   audio.setVolume({ sfx: 0.8, music: 0.5 })
// ตรวจ: ?review=audio (เรนเดอร์ทุกเสียงแบบออฟไลน์ วาดรูปคลื่น และกดฟังได้)

import { createAmbience, createWaterfall, type AmbienceKind } from './ambience'
import { inGap, newPlan, stepPlan } from './plan'

export const SFX = ['hoe', 'can', 'sickle', 'axe', 'hammer', 'step', 'hen', 'chick', 'cow', 'sheep', 'horse', 'dog', 'water', 'rain', 'bell', 'click', 'confirm', 'cancel', 'rod', 'brush', 'pail', 'shears', 'whistle'] as const
export type SfxId = (typeof SFX)[number]
export const MUSIC = ['spring', 'summer', 'autumn', 'winter', 'night', 'festival', 'shop'] as const
export type MusicId = (typeof MUSIC)[number]

export const SFX_NAME: Record<SfxId, string> = {
  hoe: 'จอบ', can: 'บัวรดน้ำ', sickle: 'เคียว', axe: 'ขวาน', hammer: 'ค้อน', step: 'ฝีเท้า', hen: 'ไก่', chick: 'ลูกเจี๊ยบ', cow: 'วัว', sheep: 'แกะ', horse: 'ม้า', dog: 'สุนัข',
  water: 'น้ำ', rain: 'ฝน', bell: 'ระฆัง', click: 'กดปุ่ม', confirm: 'ยืนยัน', cancel: 'ย้อนกลับ', rod: 'เบ็ด', brush: 'แปรง', pail: 'รีดนม', shears: 'กรรไกร', whistle: 'ผิวปาก',
}
export const MUSIC_NAME: Record<MusicId, string> = {
  spring: 'เช้ากล้าอ่อน', summer: 'ลมจากท่า', autumn: 'รวงส้ม', winter: 'ม่านลำธาร', night: 'เงาจันทร์', festival: 'ลานเรือ', shop: 'ร้านริมทาง',
}

type Ctx = BaseAudioContext

// ---------- ตัวช่วยสังเคราะห์ ----------
const noiseBuffers = new WeakMap<Ctx, AudioBuffer>()
function noiseBuffer(ctx: Ctx): AudioBuffer {
  let buffer = noiseBuffers.get(ctx)
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let seed = 12345
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0
      data[i] = seed / 2147483648 - 1
    }
    noiseBuffers.set(ctx, buffer)
  }
  return buffer
}

interface Voice {
  ctx: Ctx
  out: AudioNode
  /** เวลาเริ่ม (วินาทีของ ctx) */
  t: number
}

/** เสียงโน้ต: คลื่น type ความถี่ f → f2 (ถ้าใส่) ยาว d วินาที ดัง v */
function tone(o: Voice, at: number, f: number, d: number, v = 0.3, type: OscillatorType = 'sine', f2?: number, attack = 0.005): void {
  const { ctx } = o
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const start = o.t + at
  osc.type = type
  osc.frequency.setValueAtTime(f, start)
  if (f2) osc.frequency.exponentialRampToValueAtTime(f2, start + d)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.linearRampToValueAtTime(v, start + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + d)
  osc.connect(gain).connect(o.out)
  osc.start(start)
  osc.stop(start + d + 0.02)
}

/** เสียงซ่า กรองแบบ kind ที่ความถี่ f → f2 ยาว d ดัง v */
function hiss(o: Voice, at: number, d: number, v: number, kind: BiquadFilterType, f: number, f2?: number, q = 1, attack = 0.005): void {
  const { ctx } = o
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer(ctx)
  src.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = kind
  filter.Q.value = q
  const gain = ctx.createGain()
  const start = o.t + at
  filter.frequency.setValueAtTime(f, start)
  if (f2) filter.frequency.exponentialRampToValueAtTime(f2, start + d)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.linearRampToValueAtTime(v, start + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + d)
  src.connect(filter).connect(gain).connect(o.out)
  src.start(start, (at * 0.37) % 0.9)
  src.stop(start + d + 0.02)
}

/** เสียงร้องสัตว์: คลื่นฟันเลื่อยผ่านกรองช่องปาก มีสั่นเสียง */
function voice(o: Voice, at: number, f: number, f2: number, d: number, v: number, formant: number, vibrato = 0, rate = 8): void {
  const { ctx } = o
  const osc = ctx.createOscillator()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()
  const start = o.t + at
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(f, start)
  osc.frequency.linearRampToValueAtTime(f2, start + d)
  if (vibrato) {
    const lfo = ctx.createOscillator()
    const depth = ctx.createGain()
    lfo.frequency.value = rate
    depth.gain.value = vibrato
    lfo.connect(depth).connect(osc.frequency)
    lfo.start(start)
    lfo.stop(start + d + 0.02)
  }
  filter.type = 'bandpass'
  filter.frequency.value = formant
  filter.Q.value = 2.5
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.linearRampToValueAtTime(v, start + d * 0.2)
  gain.gain.setValueAtTime(v, start + d * 0.7)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + d)
  osc.connect(filter).connect(gain).connect(o.out)
  osc.start(start)
  osc.stop(start + d + 0.02)
}

// ---------- เสียงประกอบ ----------
const SOUNDS: Record<SfxId, (o: Voice) => void> = {
  hoe: (o) => { tone(o, 0, 150, 0.12, 0.5, 'triangle', 60); hiss(o, 0, 0.14, 0.35, 'lowpass', 900, 200) },
  can: (o) => { hiss(o, 0, 0.7, 0.22, 'bandpass', 2600, 1500, 0.8, 0.1); for (let i = 0; i < 6; i++) tone(o, 0.08 + i * 0.09, 900 + ((i * 331) % 700), 0.05, 0.06, 'sine', 1400) },
  sickle: (o) => { hiss(o, 0, 0.2, 0.35, 'bandpass', 1500, 5200, 2, 0.04) },
  axe: (o) => { tone(o, 0, 220, 0.1, 0.5, 'square', 80); hiss(o, 0, 0.09, 0.4, 'bandpass', 1400, 600, 1.5); tone(o, 0.01, 520, 0.06, 0.15, 'triangle') },
  hammer: (o) => { tone(o, 0, 1250, 0.25, 0.3, 'triangle'); tone(o, 0, 1870, 0.18, 0.14, 'sine'); hiss(o, 0, 0.04, 0.4, 'highpass', 2500) },
  step: (o) => { hiss(o, 0, 0.07, 0.25, 'lowpass', 700, 250); tone(o, 0, 110, 0.05, 0.15, 'sine', 70) },
  hen: (o) => { for (let i = 0; i < 4; i++) voice(o, i * 0.11, 520, 640, 0.07, 0.3, 1500); voice(o, 0.46, 620, 900, 0.22, 0.34, 1700, 20, 14) },
  chick: (o) => { for (let i = 0; i < 3; i++) tone(o, i * 0.11, 2600, 0.07, 0.2, 'sine', 3500) },
  cow: (o) => { voice(o, 0, 130, 105, 0.9, 0.5, 520, 3, 5) },
  sheep: (o) => { voice(o, 0, 420, 370, 0.6, 0.42, 1200, 28, 9) },
  horse: (o) => { voice(o, 0, 900, 380, 0.75, 0.38, 1500, 60, 13) },
  dog: (o) => { for (const at of [0, 0.22]) { voice(o, at, 330, 230, 0.12, 0.5, 900); hiss(o, at, 0.08, 0.2, 'bandpass', 1100, 700) } },
  water: (o) => { hiss(o, 0, 0.35, 0.3, 'bandpass', 700, 2400, 1.2, 0.02); for (let i = 0; i < 4; i++) tone(o, 0.05 + i * 0.06, 500 + i * 190, 0.07, 0.12, 'sine', 900 + i * 200) },
  rain: (o) => { hiss(o, 0, 2.4, 0.2, 'highpass', 2200, 2600, 0.5, 0.5); hiss(o, 0, 2.4, 0.12, 'bandpass', 900, 700, 0.6, 0.6) },
  bell: (o) => { for (const [m, v, d] of [[1, 0.3, 2.2], [2.01, 0.16, 1.6], [2.76, 0.12, 1.2], [5.4, 0.06, 0.6]]) tone(o, 0, 520 * m, d, v, 'sine') },
  click: (o) => { tone(o, 0, 1100, 0.04, 0.2, 'triangle', 800) },
  confirm: (o) => { tone(o, 0, 660, 0.1, 0.22, 'triangle'); tone(o, 0.09, 990, 0.16, 0.22, 'triangle') },
  cancel: (o) => { tone(o, 0, 520, 0.09, 0.2, 'triangle'); tone(o, 0.08, 350, 0.15, 0.2, 'triangle') },
  rod: (o) => { hiss(o, 0, 0.3, 0.2, 'bandpass', 900, 4200, 4, 0.08); tone(o, 0.42, 420, 0.1, 0.2, 'sine', 180); hiss(o, 0.42, 0.18, 0.16, 'bandpass', 1500, 600) },
  brush: (o) => { for (let i = 0; i < 3; i++) hiss(o, i * 0.16, 0.13, 0.2, 'bandpass', 2800 + i * 300, 1900, 0.8, 0.04) },
  pail: (o) => { for (let i = 0; i < 3; i++) { hiss(o, i * 0.2, 0.12, 0.22, 'bandpass', 3200, 1700, 1.5, 0.01); tone(o, i * 0.2 + 0.02, 760, 0.09, 0.08, 'triangle', 620) } },
  shears: (o) => { for (const at of [0, 0.16]) { hiss(o, at, 0.05, 0.3, 'highpass', 4200); tone(o, at, 2300, 0.05, 0.1, 'square', 1700) } },
  whistle: (o) => { tone(o, 0, 1250, 0.2, 0.22, 'sine', 1880, 0.03); tone(o, 0.24, 1880, 0.32, 0.22, 'sine', 1500, 0.03) },
}

/** ต่อเสียงประกอบ id เข้า out ให้เริ่มที่เวลา when (ใช้กับ OfflineAudioContext ได้) */
export function scheduleSfx(ctx: Ctx, out: AudioNode, id: SfxId, when = ctx.currentTime): void {
  SOUNDS[id]({ ctx, out, t: when })
}

// ---------- เพลง ----------
interface Track {
  /** จังหวะต่อนาที (1 ขั้น = โน้ตเขบ็ตหนึ่งชั้น) */
  bpm: number
  /** โน้ตฐาน (Hz) และบันไดเสียงเป็นครึ่งเสียงจากฐาน */
  root: number
  scale: number[]
  /** ทำนอง 32 ขั้น: เลขลำดับในบันไดเสียง (−1 = เงียบ, เกินความยาวบันได = ขึ้นคู่แปด) */
  lead: number[]
  /** เบส 8 ช่อง (ช่องละ 4 ขั้น) */
  bass: number[]
  wave: OscillatorType
  /** แพดคอร์ดยาว (ดังเบา ๆ) */
  pad: number
  swing?: number
}

const PENTA = [0, 2, 4, 7, 9]
const MINOR_PENTA = [0, 3, 5, 7, 10]
const _ = -1

const TRACKS: Record<MusicId, Track> = {
  spring: { bpm: 104, root: 261.63, scale: PENTA, wave: 'triangle', pad: 0.05,
    lead: [2, _, 3, 4, 5, _, 4, 3, 2, _, 1, 2, 3, _, _, _, 4, _, 5, 6, 7, _, 6, 5, 4, _, 3, 2, 2, _, _, _], bass: [0, 0, 3, 3, 4, 4, 2, 3] },
  summer: { bpm: 118, root: 293.66, scale: PENTA, wave: 'square', pad: 0.03, swing: 0.12,
    lead: [4, 5, 4, _, 2, _, 4, 5, 7, _, 5, 4, 5, _, _, _, 4, 5, 4, _, 2, _, 1, 2, 4, _, 2, 1, 0, _, _, _], bass: [0, 3, 0, 3, 4, 3, 0, 4] },
  autumn: { bpm: 86, root: 220, scale: MINOR_PENTA, wave: 'triangle', pad: 0.06,
    lead: [4, _, _, 3, 2, _, 3, _, 4, _, 5, _, 4, _, _, _, 2, _, _, 1, 0, _, 1, _, 2, _, 3, _, 2, _, _, _], bass: [0, 0, 2, 2, 3, 3, 4, 4] },
  winter: { bpm: 72, root: 246.94, scale: MINOR_PENTA, wave: 'sine', pad: 0.07,
    lead: [5, _, _, _, 4, _, 3, _, 4, _, _, _, 2, _, _, _, 3, _, _, _, 4, _, 5, _, 7, _, _, _, 5, _, _, _], bass: [0, 0, 3, 3, 2, 2, 4, 4] },
  night: { bpm: 64, root: 196, scale: MINOR_PENTA, wave: 'sine', pad: 0.08,
    lead: [_, _, 4, _, _, _, 5, _, 7, _, _, _, 5, _, _, _, _, _, 4, _, _, _, 3, _, 2, _, _, _, 4, _, _, _], bass: [0, 0, 0, 0, 3, 3, 2, 2] },
  festival: { bpm: 132, root: 329.63, scale: PENTA, wave: 'square', pad: 0.02,
    lead: [0, 2, 4, 5, 4, 2, 4, _, 5, 7, 5, 4, 5, _, 4, 2, 0, 2, 4, 5, 7, 5, 7, _, 9, 7, 5, 4, 5, _, _, _], bass: [0, 4, 0, 4, 3, 4, 0, 4] },
  shop: { bpm: 96, root: 349.23, scale: PENTA, wave: 'triangle', pad: 0.04, swing: 0.18,
    lead: [2, _, 4, _, 3, 2, _, 1, 2, _, _, 4, 5, _, 4, _, 2, _, 4, _, 3, 2, _, 0, 1, _, 2, _, 0, _, _, _], bass: [0, 2, 3, 4, 0, 2, 4, 3] },
}

const hz = (track: Track, degree: number, octave = 0): number => {
  const n = track.scale.length
  const semis = track.scale[((degree % n) + n) % n] + 12 * (Math.floor(degree / n) + octave)
  return track.root * Math.pow(2, semis / 12)
}

/** ความยาว 1 รอบของเพลง (วินาที) */
export function loopSeconds(id: MusicId): number {
  return (32 * 30) / TRACKS[id].bpm
}

/** ต่อโน้ตของ 1 ขั้น (0–31) เข้า out ที่เวลา when — ใช้ทั้งตอนเล่นจริงและเรนเดอร์ออฟไลน์ */
export function scheduleStep(ctx: Ctx, out: AudioNode, id: MusicId, step: number, when: number): void {
  const track = TRACKS[id]
  const stepTime = 30 / track.bpm
  const o: Voice = { ctx, out, t: when + (step % 2 ? (track.swing ?? 0) * stepTime : 0) }
  const note = track.lead[step % 32]
  if (note >= 0) {
    tone(o, 0, hz(track, note, 1), stepTime * 1.8, 0.16, track.wave, undefined, 0.01)
    tone(o, 0, hz(track, note, 2), stepTime * 0.9, 0.04, 'sine')
  }
  if (step % 4 === 0) {
    const bass = track.bass[(step / 4) % 8]
    tone(o, 0, hz(track, bass, -1), stepTime * 3.4, 0.2, 'triangle', undefined, 0.02)
    if (step % 8 === 0) {
      for (const third of [0, 2, 4]) tone(o, 0, hz(track, bass + third, 0), stepTime * 8, track.pad, 'sine', undefined, stepTime * 2)
    }
  }
  // เครื่องเคาะเบา ๆ ให้เพลงเร็วมีจังหวะ
  if (track.bpm >= 96 && step % 4 === 2) hiss(o, 0, 0.05, 0.05, 'highpass', 5000)
}

// ---------- ตัวเล่น ----------
// เพลงชุดใหม่ (sys-music): เรนเดอร์ทั้งเพลงในเธรดแยก (music-worker.ts) แล้วเล่นเป็นบัฟเฟอร์
// ลำดับเล่น/ช่วงเงียบอยู่ใน plan.ts · เสียงธรรมชาติช่วงเงียบอยู่ใน ambience.ts
// (TRACKS/scheduleStep/loopSeconds ด้านบนเป็นเพลงชุดเก่า เหลือไว้ให้หน้าตรวจ ?review=audio ใน art/ เท่านั้น)
export const MUSIC_RATE = 22050
/** เก็บเพลงที่เรนเดอร์แล้วไว้กี่เพลง (เพลงละราว 14 MB) */
const KEEP = 2

export interface GameAudio {
  context: AudioContext
  sfx(id: SfxId, volume?: number): void
  /** เพลงที่ฉากอยากได้ (null = ปิด/พายุ) เรียกได้ทุกเฟรม: ไม่เริ่มเพลงใหม่ถ้าไม่จำเป็น */
  music(id: MusicId | null): void
  /** เสียงธรรมชาติที่จะได้ยินช่วงเงียบระหว่างเพลง */
  ambience(kind: AmbienceKind): void
  /** ความดังเสียงน้ำตกใกล้ตัว 0–1 */
  waterfall(level: number): void
  playing(): MusicId | null
  setVolume(v: { sfx?: number; music?: number; master?: number }): void
  /** เรียกเมื่อผู้เล่นแตะจอครั้งแรก หรือกลับมาที่แท็บ */
  resume(): Promise<void>
  dispose(): void
}

export function createAudio(context: AudioContext = new AudioContext()): GameAudio {
  const master = context.createGain()
  const sfxBus = context.createGain()
  const musicBus = context.createGain()
  const limiter = context.createDynamicsCompressor()
  sfxBus.connect(master)
  musicBus.connect(master)
  master.connect(limiter).connect(context.destination)
  musicBus.gain.value = 0.5
  const nature = createAmbience(context, musicBus)
  const falls = createWaterfall(context, sfxBus)

  const cache = new Map<MusicId, AudioBuffer>()
  const pending = new Set<MusicId>()
  let worker: Worker | null = null
  let current: { id: MusicId; src: AudioBufferSourceNode; gain: GainNode } | null = null
  let waiting: { id: MusicId; offset: number; since: number } | null = null
  let plan = newPlan(context.currentTime)
  let natureKind: AmbienceKind = 'none'

  const store = (id: MusicId, left: Float32Array, right: Float32Array, rate: number) => {
    pending.delete(id)
    const buf = context.createBuffer(2, left.length, rate)
    buf.copyToChannel(left as Float32Array<ArrayBuffer>, 0)
    buf.copyToChannel(right as Float32Array<ArrayBuffer>, 1)
    cache.set(id, buf)
    for (const old of cache.keys()) if (cache.size > KEEP && old !== id && old !== current?.id) cache.delete(old)
    if (waiting?.id === id) {
      const w = waiting
      waiting = null
      start(id, w.offset + (context.currentTime - w.since))
    }
  }
  const request = (id: MusicId) => {
    if (cache.has(id) || pending.has(id)) return
    pending.add(id)
    try {
      worker ??= new Worker(new URL('./music-worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = (e: MessageEvent<{ id: MusicId; sampleRate: number; left: Float32Array; right: Float32Array }>) => store(e.data.id, e.data.left, e.data.right, e.data.sampleRate)
      worker.postMessage({ id, sampleRate: MUSIC_RATE })
    } catch {
      // เบราว์เซอร์ไม่มี worker แบบโมดูล: เรนเดอร์ในเธรดหลักตอนว่าง (สะดุดครั้งเดียว)
      setTimeout(() => {
        void Promise.all([import('./score-lively'), import('./synth')]).then(([score, synth]) => {
          const r = synth.renderSong(score.SONGS_LIVELY[id], MUSIC_RATE)
          store(id, r.left, r.right, r.sampleRate)
        })
      }, 50)
    }
  }
  const fadeOut = (fade: number) => {
    if (!current) return
    const { src, gain } = current
    const now = context.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(gain.gain.value, now)
    gain.gain.linearRampToValueAtTime(0.0001, now + fade)
    src.stop(now + fade + 0.05)
    src.onended = () => gain.disconnect()
    current = null
  }
  function start(id: MusicId, offset: number) {
    const buf = cache.get(id)
    if (!buf) {
      waiting = { id, offset, since: context.currentTime }
      return request(id)
    }
    if (offset >= buf.duration) return
    fadeOut(1.5)
    const now = context.currentTime
    const gain = context.createGain()
    const fadeIn = offset > 0 ? 1.5 : 0.3
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(1, now + fadeIn)
    gain.connect(musicBus)
    const src = context.createBufferSource()
    src.buffer = buf
    src.connect(gain)
    src.start(now, offset)
    current = { id, src, gain }
  }
  const lengthOf = (id: MusicId) => cache.get(id)?.duration

  return {
    context,
    sfx(id, volume = 1) {
      if (context.state !== 'running') return
      if (volume === 1) return scheduleSfx(context, sfxBus, id)
      const g = context.createGain()
      g.gain.value = volume
      g.connect(sfxBus)
      scheduleSfx(context, g, id)
    },
    music(want) {
      if (context.state !== 'running') return
      if (want) request(want)
      const step = stepPlan(plan, context.currentTime, want, lengthOf, Math.random)
      plan = step.plan
      if (step.cmd?.type === 'play') start(step.cmd.id, step.cmd.offset)
      else if (step.cmd?.type === 'stop') {
        waiting = null
        fadeOut(want === null ? 1.5 : 3)
      }
      nature.set(inGap(plan) ? natureKind : 'none')
      nature.tick()
    },
    waterfall: falls,
    ambience(kind) {
      natureKind = kind
    },
    playing: () => current?.id ?? null,
    setVolume(v) {
      if (v.sfx !== undefined) sfxBus.gain.value = v.sfx
      if (v.music !== undefined) musicBus.gain.value = v.music
      if (v.master !== undefined) master.gain.value = v.master
    },
    resume: () => context.resume(),
    dispose() {
      worker?.terminate()
      void context.close()
    },
  }
}
