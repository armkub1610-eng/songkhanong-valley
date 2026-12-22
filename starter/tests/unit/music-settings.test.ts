// sys-music ข้อ 1: เพลงเริ่มต้นเบาลงครึ่งหนึ่ง สวิตช์ปิดเพลงแยกจากเสียงประกอบ ค่าที่ผู้เล่นตั้งเองคงไว้
import { describe, expect, it } from 'vitest'
import { MUSIC_DEFAULT, readSettings } from '../../src/ui/settings'
import { musicWanted } from '../../src/ui/sound'

describe('ระดับเพลงและสวิตช์ปิดเพลง', () => {
  it('เกมใหม่: เพลงเบาลงเหลือครึ่งของเดิม (0.6 → 0.3) เปิดเพลงอยู่', () => {
    const s = readSettings({})
    expect(MUSIC_DEFAULT).toBe(0.3)
    expect(s.music).toBe(0.3)
    expect(s.musicOn).toBe(true)
    expect(s.sfx).toBe(0.8)
  })

  it('ค่าเก่าที่ยังเป็นค่าเริ่มต้นเดิม ลดตาม · ค่าที่ผู้เล่นเลื่อนเอง คงไว้ทุกค่า', () => {
    expect(readSettings({ music: 0.6, sfx: 0.8 }).music).toBe(0.3)
    expect(readSettings({ music: 0.45 }).music).toBe(0.45)
    expect(readSettings({ music: 1 }).music).toBe(1)
    expect(readSettings({ music: 0 }).music).toBe(0)
    expect(readSettings({ music: 0.6, sfx: 0.35 }).sfx).toBe(0.35)
  })

  it('ย้ายค่าแค่ครั้งเดียว: หลังบันทึกแล้วตั้ง 0.6 เองได้โดยไม่ถูกลดอีก', () => {
    const saved = JSON.parse(JSON.stringify({ ...readSettings({ music: 0.6 }), music: 0.6 }))
    expect(readSettings(saved).music).toBe(0.6)
  })

  it('สวิตช์ปิดเพลงจำค่า และไม่แตะเสียงประกอบ', () => {
    const off = readSettings(JSON.parse(JSON.stringify({ ...readSettings({}), musicOn: false })))
    expect(off.musicOn).toBe(false)
    expect(off.sfx).toBe(0.8)
    expect(musicWanted(off)).toBe(false)
    expect(musicWanted({ music: 0.3, musicOn: true })).toBe(true)
    expect(musicWanted({ music: 0, musicOn: true })).toBe(false)
  })
})
