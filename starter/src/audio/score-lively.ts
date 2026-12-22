// ร่างเพลงชุดสดใส (รอเจ้าของฟังก่อนใส่ในเกม) — spring summer autumn festival แต่งใหม่ทั้งหมด
// แนว: เกมฟาร์มยุคปลาย 90 ที่ร่าเริง (เฉพาะอารมณ์โดยรวม) · ไม่ลอกหรือเลียนทำนองจาก Harvest Moon หรือเกมใด
// เบสเด้ง คอร์ดดีดจังหวะยก ทำนองสั้นจำง่ายมีวลีถามตอบ 96–112 bpm · มาริมบา แอคคอร์เดียน ฟลุต กีตาร์โปร่ง
// ไม่มีเครื่องเคาะ เสียงสูงถูกตัดเหมือนเดิม · winter night shop ใช้ชุดเดิม (สงบ)
// ใช้: SONGS_LIVELY แทน SONGS ได้ทั้งชุดเมื่อเจ้าของรับ (ตอนนี้เกมยังเล่นชุดเดิมใน score.ts)
import { SONGS, type Song } from './score'

const spring: Song = {
  id: 'spring',
  name: 'เช้ากล้าอ่อน',
  bpm: 104,
  swing: 0.06,
  sections: [
    {
      name: 'A', lead: 'marimba', comp: 'offbeat', bass: 'bounce', vel: 0.8,
      chords: ['D', 'G', 'A', 'D', 'D', 'G', 'A7', 'D'],
      melody: [
        'F#5:0.5 A5:0.5 A5:1 F#5:0.5 E5:0.5 D5:1', 'B4:0.5 D5:0.5 E5:1 D5:2', // ถาม
        'E5:0.5 F#5:0.5 G5:1 F#5:0.5 E5:0.5 C#5:1', 'D5:1 A4:1 D5:1 r:1', // ตอบ
        'F#5:0.5 A5:0.5 B5:1 A5:0.5 F#5:0.5 D5:1', 'G5:0.5 F#5:0.5 E5:1 B4:2',
        'C#5:0.5 E5:0.5 G5:1 F#5:0.5 E5:0.5 A4:1', 'D5:3 r:1',
      ],
    },
    {
      name: 'B', lead: 'flute', comp: 'offbeat', bass: 'bounce', pad: true, vel: 0.72,
      chords: ['G', 'A', 'F#m', 'Bm', 'G', 'A', 'Em', 'A7'],
      melody: [
        'B4:1 D5:0.5 G5:0.5 G5:2', 'A5:1 G5:0.5 F#5:0.5 E5:2',
        'F#5:0.5 E5:0.5 C#5:1 A4:2', 'B4:1 C#5:1 D5:1 r:1',
        'B4:1 D5:0.5 G5:0.5 B5:2', 'A5:1 F#5:0.5 E5:0.5 C#5:2',
        'B4:0.5 C#5:0.5 D5:1 E5:1 G5:1', 'F#5:1 E5:1 r:2',
      ],
    },
    {
      name: "A'", lead: 'marimba', comp: 'offbeat', bass: 'bounce', vel: 0.82,
      chords: ['D', 'G', 'A', 'D', 'D', 'G', 'A7', 'D'],
      melody: [
        'F#5:0.5 A5:0.5 A5:1 F#5:0.5 E5:0.5 D5:1', 'B4:0.5 D5:0.5 E5:1 D5:2',
        'E5:0.5 F#5:0.5 G5:1 F#5:0.5 E5:0.5 C#5:1', 'D5:1 A4:1 D5:1 r:1',
        'F#5:0.5 A5:0.5 B5:1 A5:0.5 F#5:0.5 D5:1', 'G5:0.5 F#5:0.5 E5:1 B4:2',
        'C#5:0.5 E5:0.5 A5:1 G5:0.5 E5:0.5 C#5:1', 'D5:2 r:2',
      ],
    },
    {
      name: 'C', lead: 'flute', comp: 'arpSoft', bass: 'once', vel: 0.6,
      chords: ['G', 'D', 'Em', 'A', 'G', 'D'],
      melody: ['r:2 B4:2', 'A4:4', 'r:2 G4:1 A4:1', 'C#5:4', 'B4:2 D5:2', 'D5:4'],
    },
  ],
}

const summer: Song = {
  id: 'summer',
  name: 'ลมจากท่า',
  bpm: 108,
  swing: 0.1,
  sections: [
    {
      name: 'A', lead: 'marimba', comp: 'offbeat', bass: 'bounce', vel: 0.8,
      chords: ['G', 'C', 'G', 'D', 'G', 'C', 'D', 'G'],
      melody: [
        'D5:0.5 G5:0.5 B5:0.5 A5:0.5 G5:1 D5:1', 'E5:0.5 G5:0.5 E5:0.5 D5:0.5 C5:2',
        'B4:0.5 D5:0.5 G5:1 A5:0.5 B5:0.5 G5:1', 'A5:1 F#5:1 D5:1 r:1',
        'D5:0.5 G5:0.5 B5:0.5 A5:0.5 G5:1 B5:1', 'C6:1 B5:0.5 A5:0.5 G5:1 E5:1',
        'D5:0.5 E5:0.5 F#5:1 A5:1 F#5:1', 'G5:3 r:1',
      ],
    },
    {
      name: 'B', lead: 'accordion', comp: 'offbeat', bass: 'bounce', vel: 0.75,
      chords: ['Em', 'C', 'D', 'G', 'Em', 'C', 'Am', 'D'],
      melody: [
        'B4:1 E5:1 G5:1.5 F#5:0.5', 'E5:1 C5:1 r:2',
        'D5:0.5 E5:0.5 F#5:1 A5:1.5 G5:0.5', 'G5:2 D5:2',
        'B4:1 E5:1 G5:1.5 A5:0.5', 'B5:1 G5:1 E5:2',
        'C5:0.5 E5:0.5 A5:1 G5:1 E5:1', 'F#5:2 r:2',
      ],
    },
    {
      name: "A'", lead: 'marimba', comp: 'offbeat', bass: 'bounce', vel: 0.82,
      chords: ['G', 'C', 'G', 'D', 'G', 'C', 'D', 'G'],
      melody: [
        'D5:0.5 G5:0.5 B5:0.5 A5:0.5 G5:1 D5:1', 'E5:0.5 G5:0.5 E5:0.5 D5:0.5 C5:2',
        'B4:0.5 D5:0.5 G5:1 A5:0.5 B5:0.5 G5:1', 'A5:1 F#5:1 D5:1 r:1',
        'D5:0.5 G5:0.5 B5:0.5 A5:0.5 G5:1 B5:1', 'C6:1 B5:0.5 A5:0.5 G5:1 E5:1',
        'D5:0.5 F#5:0.5 A5:1 C6:1 A5:1', 'G5:2 r:2',
      ],
    },
    {
      name: 'C', lead: 'flute', comp: 'arpSoft', bass: 'once', vel: 0.6,
      chords: ['C', 'G', 'Am', 'D', 'C', 'G'],
      melody: ['E5:2 D5:2', 'B4:4', 'C5:2 A4:2', 'F#4:4', 'E4:2 G4:2', 'G4:4'],
    },
  ],
}

const autumn: Song = {
  id: 'autumn',
  name: 'รวงส้ม',
  bpm: 96,
  swing: 0.08,
  sections: [
    {
      name: 'A', lead: 'flute', comp: 'offbeat', bass: 'bounce', pad: true, vel: 0.78,
      chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G7'],
      melody: [
        'E5:1 G5:0.5 E5:0.5 C5:2', 'A4:0.5 C5:0.5 E5:1 D5:1 C5:1',
        'F5:1 A5:0.5 G5:0.5 F5:1 C5:1', 'D5:1.5 E5:0.5 D5:1 r:1',
        'E5:1 G5:0.5 E5:0.5 C6:2', 'A5:1 G5:0.5 E5:0.5 C5:2',
        'F5:0.5 E5:0.5 D5:1 A5:1 F5:1', 'G5:2 r:2',
      ],
    },
    {
      name: 'B', lead: 'marimba', comp: 'offbeat', bass: 'bounce', vel: 0.72,
      chords: ['F', 'G', 'Em', 'Am', 'Dm', 'G', 'C', 'G7'],
      melody: [
        'A4:0.5 C5:0.5 F5:1 E5:0.5 F5:0.5 A5:1', 'G5:2 D5:2',
        'E5:0.5 G5:0.5 B5:1 G5:1 E5:1', 'A5:2 r:2',
        'F5:0.5 E5:0.5 D5:1 F5:1 A5:1', 'G5:1 B4:1 D5:2',
        'E5:0.5 D5:0.5 C5:1 E5:1 G5:1', 'G5:1 F5:1 D5:1 r:1',
      ],
    },
    {
      name: "A'", lead: 'flute', comp: 'offbeat', bass: 'bounce', pad: true, vel: 0.8,
      chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'G', 'C'],
      melody: [
        'E5:1 G5:0.5 E5:0.5 C5:2', 'A4:0.5 C5:0.5 E5:1 D5:1 C5:1',
        'F5:1 A5:0.5 G5:0.5 F5:1 C5:1', 'D5:1.5 E5:0.5 D5:1 r:1',
        'E5:1 G5:0.5 E5:0.5 C6:2', 'A5:1 G5:0.5 E5:0.5 C5:2',
        'F5:0.5 A5:0.5 G5:1 E5:1 D5:1', 'C5:3 r:1',
      ],
    },
    {
      name: 'C', lead: 'flute', comp: 'arpSoft', bass: 'once', vel: 0.55,
      chords: ['F', 'C', 'Dm', 'G', 'F', 'C'],
      melody: ['A4:2 C5:2', 'E5:4', 'D5:2 F5:2', 'D5:4', 'C5:2 A4:2', 'C5:4'],
    },
  ],
}

const festival: Song = {
  id: 'festival',
  name: 'ลานเรือ',
  bpm: 112,
  swing: 0.12,
  sections: [
    {
      name: 'A', lead: 'accordion', comp: 'offbeat', bass: 'bounce', vel: 0.82,
      chords: ['A', 'D', 'E', 'A', 'A', 'D', 'E7', 'A'],
      melody: [
        'E5:0.5 A5:0.5 A5:0.5 G#5:0.5 A5:1 E5:1', 'F#5:0.5 A5:0.5 F#5:0.5 E5:0.5 D5:2',
        'E5:0.5 G#5:0.5 B5:1 G#5:0.5 E5:0.5 B4:1', 'C#5:1 E5:1 A4:1 r:1',
        'E5:0.5 A5:0.5 A5:0.5 B5:0.5 C#6:1 A5:1', 'D6:1 C#6:0.5 B5:0.5 A5:1 F#5:1',
        'E5:0.5 F#5:0.5 G#5:1 B5:1 G#5:1', 'A5:2 r:2',
      ],
    },
    {
      name: 'B', lead: 'marimba', comp: 'offbeat', bass: 'bounce', pad: true, vel: 0.78,
      chords: ['F#m', 'D', 'E', 'A', 'F#m', 'D', 'Bm', 'E7'],
      melody: [
        'C#5:1 F#5:1 A5:1.5 G#5:0.5', 'F#5:1 D5:1 r:2',
        'E5:0.5 F#5:0.5 G#5:1 B5:1.5 A5:0.5', 'A5:2 E5:2',
        'C#5:1 F#5:1 A5:1.5 B5:0.5', 'C#6:1 A5:1 F#5:2',
        'D5:0.5 F#5:0.5 B5:1 A5:1 F#5:1', 'G#5:2 r:2',
      ],
    },
    {
      name: "A'", lead: 'accordion', comp: 'offbeat', bass: 'bounce', vel: 0.84,
      chords: ['A', 'D', 'E', 'A', 'A', 'D', 'E7', 'A'],
      melody: [
        'E5:0.5 A5:0.5 A5:0.5 G#5:0.5 A5:1 E5:1', 'F#5:0.5 A5:0.5 F#5:0.5 E5:0.5 D5:2',
        'E5:0.5 G#5:0.5 B5:1 G#5:0.5 E5:0.5 B4:1', 'C#5:1 E5:1 A4:1 r:1',
        'E5:0.5 A5:0.5 A5:0.5 B5:0.5 C#6:1 A5:1', 'D6:1 C#6:0.5 B5:0.5 A5:1 F#5:1',
        'E5:0.5 G#5:0.5 B5:1 D6:1 B5:1', 'A5:3 r:1',
      ],
    },
    {
      name: 'C', lead: 'flute', comp: 'arpSoft', bass: 'once', vel: 0.6,
      chords: ['D', 'A', 'Bm', 'E', 'D', 'A', 'E', 'A'],
      melody: ['F#5:2 E5:2', 'C#5:4', 'D5:2 F#5:2', 'E5:4', 'A5:2 F#5:2', 'E5:4', 'B4:2 G#4:2', 'A4:4'],
    },
  ],
}

/** ชุดเต็ม 7 เพลง: 4 เพลงสดใสใหม่ + winter night shop ชุดเดิม */
export const SONGS_LIVELY = { ...SONGS, spring, summer, autumn, festival } as const
/** เพลงที่ต้องร่าเริง (96–112 bpm) และเพลงที่ต้องสงบ (ไม่เกิน 92 bpm) */
export const LIVELY_IDS = ['spring', 'summer', 'autumn', 'festival'] as const
export const CALM_IDS = ['winter', 'night'] as const
