// sys-music ข้อ 2–3: เพลงตัวอย่าง 3 เพลง ยาวตามกำหนด หลายท่อน ช้าลง ไม่มีเครื่องเคาะ เรนเดอร์ได้ผลเดิมทุกครั้ง
import { describe, expect, it } from 'vitest'
import { SONGS, barsOf, chordOf, midiOf, songNotes, songSeconds, type SongId } from '../../src/audio/score'
import { MIX, renderSong } from '../../src/audio/synth'
import { MUSIC, MUSIC_NAME } from '../../src/audio'

const IDS = Object.keys(SONGS) as SongId[]

describe('เพลงชุดใหม่ 7 เพลง', () => {
  it('มีครบ 7 เพลงตรงกับรายการเพลงของเกม', () => {
    expect(IDS.sort()).toEqual([...MUSIC].sort())
  })

  it.each(IDS)('%s: 66–92 bpm ยาว 60–90 วิ ท่อน A B A\' C ห้องละ 4 จังหวะ', (id) => {
    const song = SONGS[id]
    expect(song.bpm).toBeGreaterThanOrEqual(66)
    expect(song.bpm).toBeLessThanOrEqual(92)
    expect(songSeconds(song)).toBeGreaterThanOrEqual(60)
    expect(songSeconds(song)).toBeLessThanOrEqual(90)
    expect(song.sections.map((s) => s.name)).toEqual(['A', 'B', "A'", 'C'])
    for (const s of song.sections) expect(s.melody.length).toBe(s.chords.length)
    expect(() => songNotes(song)).not.toThrow()
    expect(barsOf(song)).toBeGreaterThanOrEqual(20)
  })

  it.each(IDS)('%s: ไม่วนท่อนเดียว (ทำนองท่อน B ต่างจาก A) และมีช่องหายใจ', (id) => {
    const song = SONGS[id]
    expect(song.sections[1].melody.join()).not.toBe(song.sections[0].melody.join())
    const rests = song.sections.flatMap((s) => s.melody).filter((bar) => bar.includes('r:') || / [A-G][#b]?\d:(2|3|4)$/.test(bar) || /^[A-G][#b]?\d:4$/.test(bar))
    expect(rests.length).toBeGreaterThanOrEqual(6)
  })

  it.each(IDS)('%s: เครื่องดนตรีอบอุ่นเท่านั้น โน้ตทำนองไม่สูงเกิน D6', (id) => {
    const notes = songNotes(SONGS[id])
    expect(new Set(notes.map((n) => n.inst)).size).toBeGreaterThanOrEqual(2) // night ตั้งใจให้มีแค่เปียโนกับกล่องดนตรี
    for (const n of notes) expect(['guitar', 'piano', 'musicbox', 'flute', 'bass']).toContain(n.inst)
    expect(Math.max(...notes.map((n) => n.midi))).toBeLessThanOrEqual(midiOf('D6'))
  })

  it.each(IDS)('%s: ชื่อเพลงตรงกับในเกม', (id) => expect(SONGS[id].name).toBe(MUSIC_NAME[id]))

  it('แปลงโน้ตและคอร์ด', () => {
    expect(midiOf('C4')).toBe(60)
    expect(midiOf('F#5')).toBe(78)
    expect(midiOf('Bb4')).toBe(70)
    expect(chordOf('G')).toEqual({ root: 43, intervals: [0, 4, 7] })
    expect(chordOf('Am').root).toBe(45)
    expect(chordOf('C7').intervals).toEqual([0, 4, 7, 10])
  })

  it('เรนเดอร์: ยาวเท่าเพลง + หางก้อง ไม่มีค่าเสีย ไม่ดังเกินยอด และได้ผลเดิมทุกครั้ง', () => {
    const sr = 8000
    const a = renderSong(SONGS.night, sr)
    expect(a.left.length).toBe(Math.ceil((songSeconds(SONGS.night) + MIX.tail) * sr))
    let peak = 0
    for (let i = 0; i < a.left.length; i++) {
      expect(Number.isFinite(a.left[i]) && Number.isFinite(a.right[i])).toBe(true)
      peak = Math.max(peak, Math.abs(a.left[i]), Math.abs(a.right[i]))
    }
    expect(peak).toBeLessThanOrEqual(MIX.peak + 1e-6)
    expect(peak).toBeGreaterThan(0.1)
    expect(Math.abs(a.left[a.left.length - 1])).toBeLessThan(1e-3) // จางจนเงียบตอนจบ
    const b = renderSong(SONGS.night, sr)
    expect(b.left.slice(40000, 40100)).toEqual(a.left.slice(40000, 40100))
  })
})
