// เสียงธรรมชาติช่วงเงียบระหว่างเพลง (sys-music ข้อ 2): ลมเบา ๆ ตลอด · นกตอนกลางวัน · จิ้งหรีดตอนกลางคืน
// เบามากและนุ่ม ไม่มีอะไรดังเป็นจังหวะประจำ (นกร้องห่างกันแบบสุ่ม)
export type AmbienceKind = 'day' | 'night' | 'rain' | 'none'

export const AMBIENCE = {
  wind: 0.022,
  bird: 0.018,
  cricket: 0.006,
  waterfall: 0.09,
  /** นกร้องห่างกัน (วินาที) */
  birdEvery: [4, 11] as const,
  /** จิ้งหรีดร้องเป็นชุด */
  cricketEvery: [1.1, 2.4] as const,
  fade: 3,
} as const

export interface Ambience {
  set(kind: AmbienceKind): void
  tick(): void
}

export function createAmbience(ctx: AudioContext, out: AudioNode): Ambience {
  const bus = ctx.createGain()
  bus.gain.value = 0
  bus.connect(out)
  // ลม: เสียงซ่ากรองต่ำมาก ความดังแกว่งช้า ๆ
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = noise.getChannelData(0)
  let s = 4242
  for (let i = 0; i < data.length; i++) {
    s = (s * 1664525 + 1013904223) >>> 0
    data[i] = s / 2147483648 - 1
  }
  const src = ctx.createBufferSource()
  src.buffer = noise
  src.loop = true
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 420
  const wind = ctx.createGain()
  wind.gain.value = AMBIENCE.wind
  const lfo = ctx.createOscillator()
  const depth = ctx.createGain()
  lfo.frequency.value = 0.07
  depth.gain.value = AMBIENCE.wind * 0.6
  lfo.connect(depth).connect(wind.gain)
  src.connect(lp).connect(wind).connect(bus)
  src.start()
  lfo.start()

  let kind: AmbienceKind = 'none'
  let nextBird = 0
  let nextCricket = 0
  const rand = (a: number, b: number) => a + Math.random() * (b - a)
  const chirp = (at: number, f: number, f2: number, d: number, v: number) => {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.setValueAtTime(f, at)
    o.frequency.exponentialRampToValueAtTime(f2, at + d)
    g.gain.setValueAtTime(0.0001, at)
    g.gain.linearRampToValueAtTime(v, at + d * 0.3)
    g.gain.exponentialRampToValueAtTime(0.0001, at + d)
    o.connect(g).connect(bus)
    o.start(at)
    o.stop(at + d + 0.02)
    o.onended = () => g.disconnect()
  }
  return {
    set(next) {
      if (next === kind) return
      kind = next
      const t = ctx.currentTime
      bus.gain.cancelScheduledValues(t)
      bus.gain.setValueAtTime(bus.gain.value, t)
      bus.gain.linearRampToValueAtTime(next === 'none' ? 0 : 1, t + AMBIENCE.fade)
      nextBird = t + rand(1, 4)
      nextCricket = t + 0.5
    },
    tick() {
      const t = ctx.currentTime
      if (kind === 'day' && t >= nextBird) {
        nextBird = t + rand(...AMBIENCE.birdEvery)
        const base = rand(2100, 2900)
        const n = 2 + Math.floor(Math.random() * 3)
        for (let i = 0; i < n; i++) chirp(t + 0.05 + i * rand(0.11, 0.17), base * rand(0.95, 1.05), base * rand(1.15, 1.35), 0.09, AMBIENCE.bird * rand(0.6, 1))
      }
      if (kind === 'night' && t >= nextCricket) {
        nextCricket = t + rand(...AMBIENCE.cricketEvery)
        for (let i = 0; i < 3; i++) chirp(t + 0.05 + i * 0.06, 3900, 3950, 0.04, AMBIENCE.cricket)
      }
    },
  }
}

/** น้ำตก: เสียงซ่าช่วงกลาง ดังตามระยะ ใช้ช่องเสียงประกอบ (สร้างเมื่อเข้าใกล้ครั้งแรก) */
export function createWaterfall(ctx: AudioContext, out: AudioNode): (level: number) => void {
  let gain: GainNode | null = null
  let now = 0
  return (level) => {
    if (Math.abs(level - now) < 0.01 && (level > 0 || now === 0)) return
    now = level
    if (!gain) {
      const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      const src = ctx.createBufferSource()
      src.buffer = noise
      src.loop = true
      const band = ctx.createBiquadFilter()
      band.type = 'bandpass'
      band.frequency.value = 900
      band.Q.value = 0.5
      gain = ctx.createGain()
      gain.gain.value = 0
      src.connect(band).connect(gain).connect(out)
      src.start()
    }
    gain.gain.setTargetAtTime(level * AMBIENCE.waterfall, ctx.currentTime, 0.25)
  }
}
