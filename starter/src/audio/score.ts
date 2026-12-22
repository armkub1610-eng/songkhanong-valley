// โน้ตเพลงชุดใหม่ (docs/tasks/sys-music.md ข้อ 2) — แต่งเองทั้งหมด ไม่ลอกทำนองเพลงหรือเกมอื่น
// แนวชนบทอบอุ่น: กีตาร์ดีด เปียโนนุ่ม กล่องดนตรี ฟลุตเบา ๆ · 66–92 bpm · หลายท่อน A B A' C · ไม่มีเครื่องเคาะ
// ไฟล์นี้เป็นข้อมูลล้วน: แปลงเป็นรายการโน้ต (`songNotes`) แล้วให้ synth.ts เรนเดอร์เป็นเสียง
// เจ้าของเกมฟังตัวอย่าง spring night shop แล้วผ่าน (22 ธ.ค. 2026) จึงแต่งครบ 7 เพลง

export type Inst = 'guitar' | 'piano' | 'musicbox' | 'flute' | 'bass' | 'marimba' | 'accordion'
/** แบบเล่นคลอ: arp = กีตาร์ไล่โน้ตเขบ็ต, arpSoft = ไล่ตัวดำ, broken = เปียโนมือซ้ายช้า ๆ, strum = กีตาร์ดีดคอร์ดจังหวะ 2 กับ 4,
 *  offbeat = กีตาร์ดีดคอร์ดสั้น ๆ บนจังหวะยก (ชุดเพลงสดใส) */
export type Comp = 'arp' | 'arpSoft' | 'broken' | 'strum' | 'offbeat'

export interface Section {
  name: 'A' | 'B' | "A'" | 'C'
  /** คอร์ดต่อห้อง (ห้องละ 4 จังหวะ) เว้นวรรค = แบ่งห้องเท่า ๆ กัน */
  chords: string[]
  /** ทำนองต่อห้อง: "โน้ต:จังหวะ" คั่นด้วยวรรค, r = เงียบ */
  melody: string[]
  lead: Inst
  comp: Comp
  /** มีเบสดีดจังหวะ 1 (และ 3 ถ้า twice) · bounce = เบสเด้ง ราก–ทบ–ห้า–ทบ ทุกจังหวะ */
  bass: 'none' | 'once' | 'twice' | 'bounce'
  /** แอคคอร์เดียนเบา ๆ ค้างคอร์ดรองพื้น */
  pad?: boolean
  /** ความดังของท่อน 0–1 */
  vel: number
}

export interface Song {
  id: string
  name: string
  bpm: number
  /** สวิงโน้ตเขบ็ตตัวหลัง (สัดส่วนของครึ่งจังหวะ) */
  swing: number
  sections: Section[]
}

export interface Note {
  /** เวลาเริ่ม (วินาที) */
  at: number
  /** ความยาว (วินาที) */
  dur: number
  midi: number
  inst: Inst
  vel: number
  /** −1 ซ้าย … 1 ขวา */
  pan: number
}

// ---------- เพลง ----------
const spring: Song = {
  id: 'spring',
  name: 'เช้ากล้าอ่อน',
  bpm: 84,
  swing: 0,
  sections: [
    {
      name: 'A', lead: 'flute', comp: 'arp', bass: 'twice', vel: 0.8,
      chords: ['G', 'D', 'Em', 'C', 'G', 'C', 'Am', 'D'],
      melody: ['B4:1 D5:1 G5:1.5 F#5:0.5', 'E5:1 D5:2 r:1', 'B4:1 C5:0.5 D5:0.5 E5:1 G5:1', 'E5:2 D5:1 r:1', 'B4:1 D5:1 G5:1 A5:1', 'B5:1.5 A5:0.5 G5:1 E5:1', 'C5:1 E5:1 D5:1 C5:1', 'A4:3 r:1'],
    },
    {
      name: 'B', lead: 'piano', comp: 'arp', bass: 'once', vel: 0.72,
      chords: ['C', 'D', 'Bm', 'Em', 'C', 'G', 'Am', 'D7'],
      melody: ['E5:1.5 D5:0.5 C5:2', 'D5:1 E5:0.5 F#5:0.5 A5:2', 'F#5:1 E5:1 D5:1 B4:1', 'E5:3 r:1', 'G5:1.5 E5:0.5 C5:1 E5:1', 'D5:1 B4:1 G4:1 B4:1', 'C5:1 A4:1 C5:1 E5:1', 'D5:3 r:1'],
    },
    {
      name: "A'", lead: 'flute', comp: 'arp', bass: 'twice', vel: 0.82,
      chords: ['G', 'D', 'Em', 'C', 'G', 'C', 'D', 'G'],
      melody: ['B4:1 D5:1 G5:1.5 F#5:0.5', 'E5:1 D5:2 r:1', 'B4:1 C5:0.5 D5:0.5 E5:1 G5:1', 'E5:2 D5:1 r:1', 'B4:1 D5:1 G5:1 B5:1', 'A5:1 G5:1 E5:1 G5:1', 'F#5:1.5 E5:0.5 D5:1 A4:1', 'G4:3 r:1'],
    },
    {
      name: 'C', lead: 'flute', comp: 'arpSoft', bass: 'once', vel: 0.6,
      chords: ['Em', 'C', 'G', 'D', 'C', 'G'],
      melody: ['r:2 B4:2', 'C5:4', 'D5:2 B4:2', 'A4:4', 'E5:2 D5:2', 'G4:4'],
    },
  ],
}

const night: Song = {
  id: 'night',
  name: 'เงาจันทร์',
  bpm: 68,
  swing: 0,
  sections: [
    {
      name: 'A', lead: 'piano', comp: 'broken', bass: 'none', vel: 0.62,
      chords: ['Am', 'F', 'C', 'G', 'Am', 'Em'],
      melody: ['E5:2 C5:1 B4:1', 'A4:3 r:1', 'G4:1 C5:1 E5:2', 'D5:3 r:1', 'E5:1 A5:1 G5:1 E5:1', 'B4:4'],
    },
    {
      name: 'B', lead: 'musicbox', comp: 'broken', bass: 'none', vel: 0.55,
      chords: ['F', 'G', 'Em', 'Am', 'Dm', 'E'],
      melody: ['C6:1 A5:1 F5:2', 'D6:1 B5:1 G5:2', 'B5:1 G5:1 E5:1 G5:1', 'A5:3 r:1', 'F5:1 A5:1 D6:1 C6:1', 'B5:2 G#5:2'],
    },
    {
      name: "A'", lead: 'piano', comp: 'broken', bass: 'none', vel: 0.62,
      chords: ['Am', 'F', 'C', 'G', 'F', 'E'],
      melody: ['E5:2 C5:1 B4:1', 'A4:2 C5:2', 'G4:1 C5:1 E5:1 G5:1', 'F5:2 D5:2', 'C5:1 A4:1 F4:2', 'G#4:4'],
    },
    {
      name: 'C', lead: 'piano', comp: 'broken', bass: 'none', vel: 0.48,
      chords: ['Am', 'F', 'Dm', 'Am'],
      melody: ['A4:2 E5:2', 'C5:4', 'D5:2 F5:2', 'A4:4'],
    },
  ],
}

const shop: Song = {
  id: 'shop',
  name: 'ร้านริมทาง',
  bpm: 92,
  swing: 0.12,
  sections: [
    {
      name: 'A', lead: 'musicbox', comp: 'strum', bass: 'twice', vel: 0.7,
      chords: ['F', 'Dm', 'Gm', 'C', 'F', 'Am', 'Bb', 'C'],
      melody: ['A5:0.5 C6:0.5 A5:1 F5:1 r:1', 'D5:0.5 F5:0.5 A5:1 G5:2', 'G5:0.5 Bb5:0.5 A5:0.5 G5:0.5 F5:1 D5:1', 'E5:3 r:1', 'A5:0.5 C6:0.5 A5:1 F5:1 A5:1', 'C6:1.5 A5:0.5 E5:2', 'D6:1 C6:0.5 Bb5:0.5 A5:1 F5:1', 'G5:3 r:1'],
    },
    {
      name: 'B', lead: 'piano', comp: 'strum', bass: 'twice', vel: 0.66,
      chords: ['Bb', 'C', 'Am', 'Dm', 'Gm', 'C', 'F', 'C7'],
      melody: ['F5:1 D5:1 Bb4:2', 'E5:1 G5:1 C5:2', 'A4:1 C5:1 E5:1 A5:1', 'F5:3 r:1', 'G5:1 F5:0.5 D5:0.5 Bb4:2', 'C5:1 E5:1 G5:2', 'A5:1 G5:0.5 F5:0.5 C5:2', 'Bb4:2 G4:1 r:1'],
    },
    {
      name: "A'", lead: 'musicbox', comp: 'strum', bass: 'twice', vel: 0.7,
      chords: ['F', 'Dm', 'Gm', 'C', 'Bb C', 'F'],
      melody: ['A5:0.5 C6:0.5 A5:1 F5:1 r:1', 'D5:0.5 F5:0.5 A5:1 G5:2', 'G5:0.5 Bb5:0.5 A5:0.5 G5:0.5 F5:1 D5:1', 'E5:3 r:1', 'D6:1 C6:1 A5:1 G5:1', 'F5:3 r:1'],
    },
    {
      name: 'C', lead: 'musicbox', comp: 'arpSoft', bass: 'once', vel: 0.55,
      chords: ['Dm', 'Bb', 'C', 'F'],
      melody: ['A5:2 F5:2', 'D5:2 F5:2', 'E5:2 G5:2', 'F5:4'],
    },
  ],
}

const summer: Song = {
  id: 'summer',
  name: 'ลมจากท่า',
  bpm: 88,
  swing: 0.08,
  sections: [
    {
      name: 'A', lead: 'flute', comp: 'strum', bass: 'twice', vel: 0.78,
      chords: ['D', 'G', 'Bm', 'A', 'D', 'G', 'Em A', 'D'],
      melody: ['F#5:1 A5:1 B5:1 A5:1', 'G5:1.5 F#5:0.5 E5:2', 'D5:1 F#5:1 B5:1 A5:1', 'E5:3 r:1', 'F#5:1 A5:1 D6:1 C#6:1', 'B5:1 A5:0.5 G5:0.5 E5:2', 'G5:1 F#5:1 E5:1 C#5:1', 'D5:3 r:1'],
    },
    {
      name: 'B', lead: 'piano', comp: 'arp', bass: 'once', vel: 0.7,
      chords: ['G', 'A', 'F#m', 'Bm', 'G', 'D', 'Em', 'A7'],
      melody: ['B4:1 D5:1 G5:2', 'C#5:1 E5:1 A5:2', 'A5:1 F#5:1 C#5:2', 'D5:3 r:1', 'G5:1 B5:1 A5:1 G5:1', 'F#5:2 D5:2', 'E5:1 G5:1 B5:1 G5:1', 'A5:3 r:1'],
    },
    {
      name: "A'", lead: 'flute', comp: 'strum', bass: 'twice', vel: 0.8,
      chords: ['D', 'G', 'Bm', 'A', 'G', 'A', 'D', 'D'],
      melody: ['F#5:1 A5:1 B5:1 A5:1', 'G5:1.5 F#5:0.5 E5:2', 'D5:1 F#5:1 B5:1 A5:1', 'E5:3 r:1', 'B5:1 D6:1 B5:1 G5:1', 'A5:1.5 G5:0.5 E5:2', 'F#5:1 E5:1 D5:1 A4:1', 'D5:3 r:1'],
    },
    {
      name: 'C', lead: 'flute', comp: 'arpSoft', bass: 'once', vel: 0.58,
      chords: ['Bm', 'G', 'A', 'D'],
      melody: ['F#5:2 D5:2', 'B4:2 D5:2', 'C#5:2 E5:2', 'D5:4'],
    },
  ],
}

const autumn: Song = {
  id: 'autumn',
  name: 'รวงส้ม',
  bpm: 76,
  swing: 0,
  sections: [
    {
      name: 'A', lead: 'piano', comp: 'arp', bass: 'once', vel: 0.72,
      chords: ['Em', 'C', 'G', 'D', 'Em', 'C', 'Am', 'B7'],
      melody: ['G4:1 B4:1 E5:1.5 D5:0.5', 'C5:1 E5:1 G5:2', 'B4:1 D5:1 G5:1 F#5:1', 'F#5:2 D5:1 r:1', 'E5:1 G5:1 B5:1.5 A5:0.5', 'G5:1 E5:1 C5:2', 'A4:1 C5:1 E5:1 D5:1', 'D#5:3 r:1'],
    },
    {
      name: 'B', lead: 'flute', comp: 'arp', bass: 'once', vel: 0.66,
      chords: ['C', 'D', 'Bm', 'Em', 'Am', 'D'],
      melody: ['E5:2 G5:1 E5:1', 'F#5:2 A5:1 F#5:1', 'D5:1 F#5:1 B5:2', 'G5:3 r:1', 'A5:1 G5:1 E5:1 C5:1', 'D5:3 r:1'],
    },
    {
      name: "A'", lead: 'piano', comp: 'arp', bass: 'once', vel: 0.72,
      chords: ['Em', 'C', 'G', 'D', 'Am B7', 'Em'],
      melody: ['G4:1 B4:1 E5:1.5 D5:0.5', 'C5:1 E5:1 G5:2', 'B4:1 D5:1 G5:1 F#5:1', 'F#5:2 D5:1 r:1', 'C5:1 E5:1 D#5:1 F#5:1', 'E5:3 r:1'],
    },
    {
      name: 'C', lead: 'piano', comp: 'arpSoft', bass: 'once', vel: 0.55,
      chords: ['C', 'Am', 'B7', 'Em'],
      melody: ['E5:2 G4:2', 'C5:2 A4:2', 'B4:2 D#5:2', 'E5:4'],
    },
  ],
}

const winter: Song = {
  id: 'winter',
  name: 'ม่านลำธาร',
  bpm: 66,
  swing: 0,
  sections: [
    {
      name: 'A', lead: 'piano', comp: 'broken', bass: 'none', vel: 0.6,
      chords: ['Dm', 'Bb', 'F', 'C', 'Dm', 'A'],
      melody: ['A4:2 D5:1 E5:1', 'F5:3 r:1', 'C5:1 F5:1 A5:1 G5:1', 'E5:3 r:1', 'D5:1 F5:1 A5:1 F5:1', 'E5:2 C#5:2'],
    },
    {
      name: 'B', lead: 'musicbox', comp: 'broken', bass: 'none', vel: 0.55,
      chords: ['Gm', 'C', 'F', 'Dm', 'Bb', 'A'],
      melody: ['D6:1 Bb5:1 G5:2', 'C6:1 G5:1 E5:2', 'A5:1 C6:1 F5:2', 'D5:3 r:1', 'F5:1 Bb5:1 D6:1 C6:1', 'C#6:2 A5:2'],
    },
    {
      name: "A'", lead: 'piano', comp: 'broken', bass: 'none', vel: 0.6,
      chords: ['Dm', 'Bb', 'Gm A', 'Dm'],
      melody: ['A4:2 D5:1 E5:1', 'F5:2 D5:2', 'Bb4:1 D5:1 C#5:1 E5:1', 'D5:3 r:1'],
    },
    {
      name: 'C', lead: 'piano', comp: 'broken', bass: 'none', vel: 0.48,
      chords: ['Bb', 'F', 'Gm', 'Dm'],
      melody: ['D5:2 F5:2', 'C5:4', 'Bb4:2 D5:2', 'D5:4'],
    },
  ],
}

const festival: Song = {
  id: 'festival',
  name: 'ลานเรือ',
  bpm: 92,
  swing: 0.15,
  sections: [
    {
      name: 'A', lead: 'flute', comp: 'strum', bass: 'twice', vel: 0.8,
      chords: ['C', 'F', 'G', 'C', 'Am', 'F', 'G7', 'C'],
      melody: ['E5:0.5 G5:0.5 C6:1 G5:1 E5:1', 'F5:1 A5:1 C6:1 A5:1', 'G5:1.5 F5:0.5 D5:2', 'E5:2 C5:1 r:1', 'A5:0.5 G5:0.5 E5:1 C5:1 E5:1', 'F5:1 E5:1 D5:1 C5:1', 'D5:1 G5:1 B5:1 D6:1', 'C6:3 r:1'],
    },
    {
      name: 'B', lead: 'musicbox', comp: 'strum', bass: 'twice', vel: 0.72,
      chords: ['F', 'G', 'Em', 'Am', 'Dm', 'G', 'C', 'G7'],
      melody: ['A5:1 C6:1 A5:2', 'B5:1 D6:1 B5:2', 'G5:1 B5:1 E5:2', 'A5:3 r:1', 'F5:1 A5:1 D6:1 A5:1', 'B5:1 G5:1 D5:2', 'E5:1 G5:1 C6:2', 'B5:2 G5:1 r:1'],
    },
    {
      name: "A'", lead: 'flute', comp: 'strum', bass: 'twice', vel: 0.82,
      chords: ['C', 'F', 'G', 'C', 'F', 'G', 'C', 'C'],
      melody: ['E5:0.5 G5:0.5 C6:1 G5:1 E5:1', 'F5:1 A5:1 C6:1 A5:1', 'G5:1.5 F5:0.5 D5:2', 'E5:2 C5:1 r:1', 'A5:1 C6:1 A5:1 F5:1', 'G5:1 B5:1 D6:1 B5:1', 'C6:1 G5:1 E5:1 G5:1', 'C5:3 r:1'],
    },
    {
      name: 'C', lead: 'flute', comp: 'arpSoft', bass: 'once', vel: 0.6,
      chords: ['Am', 'F', 'G', 'C'],
      melody: ['E5:2 C5:2', 'F5:2 A5:2', 'G5:2 D5:2', 'C5:4'],
    },
  ],
}

export const SONGS = { spring, summer, autumn, winter, night, festival, shop } as const
export type SongId = keyof typeof SONGS

// ---------- แปลงโน้ต ----------
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
/** "F#5" → 78 (C4 = 60) */
export function midiOf(name: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name)
  if (!m) throw new Error(`โน้ตผิด: ${name}`)
  return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (Number(m[3]) + 1)
}

const QUALITY: Record<string, number[]> = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11] }
/** "Bm" → { root ช่วง F2–E3, intervals } */
export function chordOf(name: string): { root: number; intervals: number[] } {
  const m = /^([A-G])([#b]?)(m7|maj7|m|7)?$/.exec(name)
  if (!m) throw new Error(`คอร์ดผิด: ${name}`)
  const pc = (PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12
  const root = 48 + pc > 52 ? 36 + pc : 48 + pc
  return { root, intervals: QUALITY[m[3] ?? ''] }
}

/** ตัวสุ่มที่ได้ผลเดิมทุกครั้ง (เวลาและน้ำหนักมือแบบคนเล่น) */
export function seeded(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

export const BEATS_PER_BAR = 4
export const barsOf = (song: Song): number => song.sections.reduce((n, s) => n + s.chords.length, 0)
/** ความยาวเพลงไม่รวมหางเสียงก้อง (วินาที) */
export const songSeconds = (song: Song): number => (barsOf(song) * BEATS_PER_BAR * 60) / song.bpm

/** โน้ตทั้งเพลงเรียงตามเวลา */
export function songNotes(song: Song): Note[] {
  const beat = 60 / song.bpm
  const rnd = seeded(song.bpm * 7919 + song.sections.length)
  const human = (v: number) => v * (0.93 + rnd() * 0.12)
  const swing = (beats: number) => (song.swing && Math.abs((beats % 1) - 0.5) < 1e-6 ? song.swing * 0.5 : 0)
  const notes: Note[] = []
  const add = (beats: number, durBeats: number, midi: number, inst: Inst, vel: number, pan: number, jitter = 0) =>
    notes.push({ at: Math.max(0, (beats + swing(beats)) * beat + (rnd() - 0.5) * jitter), dur: durBeats * beat, midi, inst, vel: human(vel), pan })
  let bar = 0
  for (const sec of song.sections) {
    const leadPan = sec.lead === 'flute' ? 0.12 : sec.lead === 'musicbox' ? 0.2 : 0
    sec.chords.forEach((cell, i) => {
      const start = (bar + i) * BEATS_PER_BAR
      const lastBar = sec === song.sections[song.sections.length - 1] && i === sec.chords.length - 1
      // ทำนอง
      let t = start
      for (const tok of sec.melody[i].split(' ')) {
        const [n, d] = tok.split(':')
        const len = Number(d)
        if (n !== 'r') add(t, len, midiOf(n), sec.lead, sec.vel, leadPan, 0.006)
        t += len
      }
      if (Math.abs(t - start - BEATS_PER_BAR) > 1e-6) throw new Error(`${song.id} ${sec.name} ห้อง ${i + 1} ยาว ${t - start} จังหวะ`)
      // คลอ
      const parts = cell.split(' ')
      parts.forEach((name, p) => {
        const span = BEATS_PER_BAR / parts.length
        const from = start + p * span
        const { root, intervals } = chordOf(name)
        const third = intervals[1]
        const fifth = intervals[2]
        const tones = [root + fifth, root + 12 + third, root + 12, root + 12 + fifth]
        const cv = sec.vel * 0.55
        if (sec.bass === 'bounce') {
          if (lastBar) add(from, span, root, 'bass', sec.vel * 0.7, -0.05)
          else
            for (let k = 0; k < span; k++) {
              const up = k % 2 === 1
              const midi = up ? root + 12 : k === 2 ? root + fifth - (root > 45 ? 12 : 0) : root
              add(from + k, up ? 0.3 : 0.6, midi, 'bass', sec.vel * (up ? 0.45 : 0.68), -0.05, 0.004)
            }
        } else if (sec.bass !== 'none') {
          add(from, lastBar ? span : Math.min(2, span), root, 'bass', sec.vel * 0.7, -0.05)
          if (sec.bass === 'twice' && span >= 4) add(from + 2, 2, root + (rnd() < 0.5 ? fifth - 12 : 0), 'bass', sec.vel * 0.55, -0.05)
        }
        if (sec.pad) {
          for (const m of [root + 12, root + 12 + third, root + 12 + fifth]) add(from, lastBar ? span : span + 0.1, m, 'accordion', cv * 0.32, 0.22)
        }
        if (sec.comp === 'offbeat') {
          // ดีดสั้น ๆ บนจังหวะยก ไล่สายห่างกันนิดเดียว (สวิงตามเพลง)
          for (let b = 0.5; b < span; b += 1) {
            if (lastBar && b > 2) break
            tones.slice(1).forEach((m, s) => add(from + b + s * 0.012, 0.3, m, 'guitar', cv * (b % 2 < 1 ? 0.62 : 0.52), -0.28 + s * 0.08, 0.003))
          }
        } else if (sec.comp === 'arp' || sec.comp === 'arpSoft') {
          const step = sec.comp === 'arp' ? 0.5 : 1
          const order = sec.comp === 'arp' ? [0, 1, 2, 1, 3, 1, 2, 1] : [0, 1, 2, 3]
          for (let k = 0; k * step < span; k++) {
            if (lastBar && k * step >= 2) break
            add(from + k * step, step * 3, tones[order[k % order.length]], 'guitar', cv * (k % 2 ? 0.8 : 1), -0.25, 0.012)
          }
        } else if (sec.comp === 'broken') {
          add(from, span, root, 'piano', cv * 0.9, -0.15)
          if (!lastBar || span < 4) {
            add(from + 1, span - 1, root + fifth, 'piano', cv * 0.6, -0.1)
            add(from + 2, span - 2, root + 12 + third, 'piano', cv * 0.6, -0.05)
          }
        } else {
          // strum: จังหวะ 2 และ 4 ไล่สายห่างกันนิดเดียว
          for (const b of [1, 3]) {
            if (b >= span || (lastBar && b > 1)) continue
            tones.slice(0, 3).forEach((m, s) => add(from + b + s * 0.03, 1, m, 'guitar', cv * 0.7, -0.3 + s * 0.1, 0.004))
          }
        }
      })
    })
    bar += sec.chords.length
  }
  return notes.sort((a, b) => a.at - b.at)
}
