// เรนเดอร์เพลงจาก score.ts เป็นตัวอย่างเสียงโดยตรง (ไม่พึ่ง Web Audio จึงรันใน node ได้ และได้ผลเดิมทุกครั้ง)
// เครื่องดนตรี: กีตาร์ดีด (Karplus–Strong) เปียโนนุ่ม (บวกฮาร์มอนิกส์) กล่องดนตรี ฟลุต เบส
// ปลายทาง: เสียงก้องเบา ๆ (Freeverb ย่อ) → ตัดย่านแหลม (โลว์พาส 2 ชั้น) → ปรับความดังเฉลี่ยให้เท่ากันทุกเพลง
import { seeded, songNotes, songSeconds, type Inst, type Note, type Song } from './score'

export interface Rendered {
  sampleRate: number
  left: Float32Array
  right: Float32Array
}

/** ค่าปรับเสียงรวม (ทดสอบได้) */
export const MIX = {
  /** หางเสียงก้องหลังโน้ตสุดท้าย (วินาที) */
  tail: 3.5,
  /** ความดังเสียงก้องเทียบเสียงตรง (RMS) */
  reverb: 0.32,
  /** ตัดย่านแหลมเหนือราว ๆ นี้ (Hz) */
  lowpass: 5200,
  /** ความดังเฉลี่ยเป้าหมาย (RMS) และยอดสูงสุด */
  rms: 0.075,
  peak: 0.8,
} as const

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)
const TAU = Math.PI * 2

type Draw = (out: Float32Array, n: number, sr: number, f: number, dur: number) => void

/** ตัวกำเนิดคลื่นไซน์แบบหมุนเวกเตอร์ (เร็วกว่า Math.sin ทุกตัวอย่าง) บวกเข้า out พร้อมซองเสียง env */
function partial(out: Float32Array, n: number, sr: number, f: number, amp: number, t60: number, attack: number, release: { at: number; len: number } | null): void {
  if (f >= sr * 0.45 || amp <= 0) return
  const w = (TAU * f) / sr
  const c = Math.cos(w)
  const s = Math.sin(w)
  let x = 1
  let y = 0
  const decay = Math.pow(0.001, 1 / (t60 * sr))
  const att = Math.max(1, Math.round(attack * sr))
  const relAt = release ? Math.round(release.at * sr) : n
  const relLen = release ? Math.max(1, Math.round(release.len * sr)) : 1
  let g = amp
  for (let i = 0; i < n; i++) {
    let e = g * (i < att ? i / att : 1)
    if (i >= relAt) e *= Math.max(0, 1 - (i - relAt) / relLen)
    out[i] += y * e
    const nx = x * c - y * s
    y = x * s + y * c
    x = nx
    g *= decay
  }
}

const DRAW: Record<Inst, Draw> = {
  // เปียโนนุ่ม: ฮาร์มอนิกส์ลดหลั่น เพี้ยนสูงนิด ๆ แบบสายจริง โน้ตสูงจางเร็วกว่า ยกนิ้วแล้วเงียบ (แดมเปอร์)
  piano(out, n, sr, f, dur) {
    const midi = 69 + 12 * Math.log2(f / 440)
    const t0 = Math.min(5, Math.max(1.6, 4.2 - (midi - 60) * 0.06))
    const rel = { at: dur + 0.05, len: 0.35 }
    for (let k = 1; k <= 6; k++) {
      const fk = k * f * Math.sqrt(1 + 0.0003 * k * k)
      partial(out, n, sr, fk, 0.55 / Math.pow(k, 1.6), t0 / (1 + 0.7 * (k - 1)), 0.004, rel)
    }
    partial(out, n, sr, f * 1.0006, 0.18, t0 * 1.1, 0.004, rel)
  },
  // กล่องดนตรี: ลิ้นเหล็กดีด ยอดฐานชัด เสียงโลหะจาง ๆ หายเร็ว ปล่อยให้ก้องจนจบเอง
  musicbox(out, n, sr, f) {
    partial(out, n, sr, f, 0.42, 2.2, 0.002, null)
    partial(out, n, sr, f * 2, 0.05, 0.8, 0.002, null)
    partial(out, n, sr, f * 5.93, 0.025, 0.22, 0.001, null)
  },
  // ฟลุตเบา ๆ: เข้าช้า สั่นเสียงเล็กน้อยหลังผ่านไปครู่หนึ่ง ไม่มีเสียงลม
  flute(out, n, sr, f, dur) {
    const att = Math.round(0.09 * sr)
    const end = Math.round(dur * sr)
    const rel = Math.round(0.16 * sr)
    let ph = 0
    for (let i = 0; i < n; i++) {
      const t = i / sr
      const vib = 1 + 0.0028 * Math.min(1, Math.max(0, (t - 0.3) / 0.4)) * Math.sin(TAU * 4.8 * t)
      ph += (TAU * f * vib) / sr
      let e = i < att ? i / att : 1 - 0.12 * Math.min(1, t / Math.max(0.2, dur))
      if (i >= end) e *= Math.max(0, 1 - (i - end) / rel)
      out[i] += e * 0.3 * (Math.sin(ph) + 0.2 * Math.sin(2 * ph) + 0.06 * Math.sin(3 * ph))
    }
  },
  // เบสดีดนุ่ม
  bass(out, n, sr, f, dur) {
    const rel = { at: dur, len: 0.18 }
    partial(out, n, sr, f, 0.5, 1.8, 0.008, rel)
    partial(out, n, sr, f * 2, 0.12, 0.9, 0.008, rel)
  },
  // มาริมบา: ไม้ตีนุ่ม ยอดฐานกลม เสียงไม้ช่วงบนหายเร็วมาก (ไม่มีเสียงแหลม)
  marimba(out, n, sr, f) {
    const midi = 69 + 12 * Math.log2(f / 440)
    const t0 = Math.min(1.4, Math.max(0.45, 1.1 - (midi - 60) * 0.02))
    partial(out, n, sr, f, 0.5, t0, 0.003, null)
    partial(out, n, sr, f * 3.93, 0.06, t0 * 0.18, 0.002, null)
    partial(out, n, sr, f * 2, 0.04, t0 * 0.3, 0.003, null)
  },
  // แอคคอร์เดียนนุ่ม: ลิ้นสองลิ้นเพี้ยนกันนิด ๆ (เสียงหวานแบบมิวเซตต์) เข้าออกนุ่ม ฮาร์มอนิกส์ลดเร็ว
  accordion(out, n, sr, f, dur) {
    const rel = { at: dur, len: 0.12 }
    for (const d of [0.9985, 1.0015]) for (let k = 1; k <= 5 && f * k < 4500; k++) partial(out, n, sr, f * d * k, 0.16 / Math.pow(k, 1.5), 60, 0.05, rel)
  },
  // กีตาร์ดีด Karplus–Strong: สัญญาณสุ่มกรองนุ่มวนในวงหน่วงเวลา
  guitar(out, n, sr, f, dur) {
    const period = Math.max(2, Math.round(sr / f - 0.5))
    const buf = new Float32Array(period)
    const rnd = seeded(Math.round(f * 1000))
    // ดีดด้วยนิ้ว (ไม่ใช่ปิ๊ก): กรองสัญญาณเริ่มต้นสองชั้นให้หัวเสียงนุ่ม ไม่มีเสียงแตกแหลม
    for (let i = 0; i < period; i++) buf[i] = rnd() * 2 - 1
    for (let pass = 0; pass < 3; pass++) {
      let prev = buf[period - 1]
      for (let i = 0; i < period; i++) {
        prev = prev * 0.6 + buf[i] * 0.4
        buf[i] = prev
      }
    }
    const loss = Math.pow(0.001, 1 / (3.2 * sr)) // นอกจากการเฉลี่ยในวง
    const end = Math.round((dur + Math.min(0.6, dur * 1.5)) * sr) // ดีดสั้น (คอร์ดจังหวะยก) อุดสายเร็ว
    const rel = Math.round(0.4 * sr)
    let p = 0
    for (let i = 0; i < n; i++) {
      const a = buf[p]
      const b = buf[(p + 1) % period]
      const v = 0.5 * (a + b) * loss
      buf[p] = v
      p = (p + 1) % period
      let e = 0.5
      if (i >= end) e *= Math.max(0, 1 - (i - end) / rel)
      out[i] += a * e
    }
  },
}

/** ความยาวที่เรนเดอร์ต่อโน้ต (วินาที): โน้ตยาวเท่าไร + ให้หางจางหมด */
function ringOf(note: Note): number {
  switch (note.inst) {
    case 'musicbox': return 2.6
    case 'guitar': return Math.min(note.dur + 1.1, 4)
    case 'piano': return note.dur + 0.45
    case 'flute': return note.dur + 0.2
    case 'bass': return note.dur + 0.25
    case 'marimba': return 1.5
    case 'accordion': return note.dur + 0.15
  }
}

const LEVEL: Record<Inst, number> = { piano: 0.9, musicbox: 0.75, flute: 0.6, bass: 0.8, guitar: 0.55, marimba: 0.85, accordion: 0.6 }

/** Freeverb ย่อ: 4 คอมบ์ + 2 ออลพาส ต่อข้าง ขวาเลื่อนความยาวให้กว้าง */
function reverb(input: Float32Array, sr: number, spread: number): Float32Array {
  const k = sr / 44100
  const combs = [1116, 1188, 1277, 1356].map((l) => ({ buf: new Float32Array(Math.round((l + spread) * k)), i: 0, store: 0 }))
  const alls = [556, 441].map((l) => ({ buf: new Float32Array(Math.round((l + spread) * k)), i: 0 }))
  const out = new Float32Array(input.length)
  const feedback = 0.8
  const damp = 0.4
  for (let n = 0; n < input.length; n++) {
    const x = input[n] * 0.25
    let sum = 0
    for (const c of combs) {
      const y = c.buf[c.i]
      c.store = y * (1 - damp) + c.store * damp
      c.buf[c.i] = x + c.store * feedback
      c.i = (c.i + 1) % c.buf.length
      sum += y
    }
    for (const a of alls) {
      const b = a.buf[a.i]
      const y = -sum + b
      a.buf[a.i] = sum + b * 0.5
      a.i = (a.i + 1) % a.buf.length
      sum = y
    }
    out[n] = sum
  }
  return out
}

function lowpass(x: Float32Array, sr: number, cutoff: number): void {
  const a = 1 - Math.exp((-TAU * cutoff) / sr)
  for (let pass = 0; pass < 2; pass++) {
    let y = 0
    for (let i = 0; i < x.length; i++) {
      y += a * (x[i] - y)
      x[i] = y
    }
  }
}

const rmsOf = (...xs: Float32Array[]) => {
  let s = 0
  let n = 0
  for (const x of xs) for (let i = 0; i < x.length; i++, n++) s += x[i] * x[i]
  return Math.sqrt(s / Math.max(1, n))
}

/** เรนเดอร์ทั้งเพลง */
export function renderSong(song: Song, sampleRate = 44100): Rendered {
  const total = Math.ceil((songSeconds(song) + MIX.tail) * sampleRate)
  const left = new Float32Array(total)
  const right = new Float32Array(total)
  for (const note of songNotes(song)) {
    const n = Math.min(Math.ceil(ringOf(note) * sampleRate), total - Math.floor(note.at * sampleRate))
    if (n <= 0) continue
    const voice = new Float32Array(n)
    DRAW[note.inst](voice, n, sampleRate, hz(note.midi), note.dur)
    const th = ((note.pan + 1) * Math.PI) / 4
    const gl = Math.cos(th) * note.vel * LEVEL[note.inst]
    const gr = Math.sin(th) * note.vel * LEVEL[note.inst]
    const at = Math.floor(note.at * sampleRate)
    for (let i = 0; i < n; i++) {
      left[at + i] += voice[i] * gl
      right[at + i] += voice[i] * gr
    }
  }
  // เสียงก้องเบา ๆ ปรับให้ได้สัดส่วนเท่าเดิมทุกเพลง
  const mono = new Float32Array(total)
  for (let i = 0; i < total; i++) mono[i] = (left[i] + right[i]) * 0.5
  const wl = reverb(mono, sampleRate, 0)
  const wr = reverb(mono, sampleRate, 23)
  const wet = (MIX.reverb * rmsOf(left, right)) / Math.max(1e-9, rmsOf(wl, wr))
  for (let i = 0; i < total; i++) {
    left[i] += wl[i] * wet
    right[i] += wr[i] * wet
  }
  lowpass(left, sampleRate, MIX.lowpass)
  lowpass(right, sampleRate, MIX.lowpass)
  // ความดัง: เฉลี่ยตามเป้า ไม่เกินยอด แล้วจางท้าย
  let peak = 0
  for (let i = 0; i < total; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
  const gain = Math.min(MIX.rms / Math.max(1e-9, rmsOf(left, right)), MIX.peak / Math.max(1e-9, peak))
  const fade = Math.round(2.5 * sampleRate)
  for (let i = 0; i < total; i++) {
    const f = i > total - fade ? (total - i) / fade : 1
    left[i] *= gain * f
    right[i] *= gain * f
  }
  return { sampleRate, left, right }
}

/** สเตอริโอ 16 บิต WAV */
export function toWav(r: Rendered): Uint8Array {
  const n = r.left.length
  const buf = new ArrayBuffer(44 + n * 4)
  const v = new DataView(buf)
  const str = (o: number, s: string) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)))
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); str(8, 'WAVE'); str(12, 'fmt ')
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, r.sampleRate, true)
  v.setUint32(28, r.sampleRate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 4, true)
  for (let i = 0; i < n; i++) {
    v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, r.left[i])) * 32767, true)
    v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, r.right[i])) * 32767, true)
  }
  return new Uint8Array(buf)
}
