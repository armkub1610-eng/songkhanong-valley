// เสียงของเกม: โหลดตัวเล่นเสียงหลังแตะจอครั้งแรก (ข้อกำหนดเบราว์เซอร์มือถือ) แล้วเลือกเพลง/เสียงฝนตามสถานการณ์
import type { GameAudio, MusicId, SfxId } from '../audio'
import type { AmbienceKind } from '../audio/ambience'
import { CUES, SOUND, type CueId } from '../data/sound'
import { voiceOf } from '../data/voices'
import type { Season } from '../data/calendar'
import type { Weather } from '../data/weather'
import type { Settings } from './settings'

export interface Scene {
  season: Season
  hour: number
  weather: Weather
  indoor: boolean
  shop: boolean
  festival: boolean
}

/** เพลงของฉาก: พายุไม่มีเพลง (มีแต่ลมฝน) → เทศกาล → ร้าน → กลางคืน → ฤดู */
export function musicFor(s: Scene): MusicId | null {
  if (!s.indoor && (s.weather === 'storm' || s.weather === 'blizzard')) return null
  if (s.festival && !s.indoor) return 'festival'
  if (s.shop) return 'shop'
  if (s.hour >= SOUND.nightFrom || s.hour < SOUND.nightTo) return 'night'
  return s.season
}

/** เสียงธรรมชาติช่วงเงียบระหว่างเพลง: ในบ้านไม่ได้ยิน · ฝนมีแต่ลม (เสียงฝนเล่นแยก) · กลางคืนจิ้งหรีด · กลางวันนก */
export function ambienceFor(s: Scene): AmbienceKind {
  if (s.indoor) return 'none'
  if (s.weather === 'rain' || s.weather === 'storm' || s.weather === 'blizzard') return 'rain'
  return s.hour >= SOUND.nightFrom || s.hour < SOUND.nightTo ? 'night' : 'day'
}

/** ติ๊ดตัวอักษรได้ไหม ณ เวลา now (ห่างจากครั้งก่อนอย่างน้อย blipGap) */
export const blipDue = (last: number, now: number): boolean => now - last >= SOUND.blipGap

/** เปิดเพลงไหม: สวิตช์ปิดเพลงแยกจากเสียงประกอบ และระดับ 0 ก็คือปิด */
export const musicWanted = (s: Pick<Settings, 'music' | 'musicOn'>): boolean => s.musicOn !== false && s.music > 0

export function createSound(settings: () => Settings) {
  let audio: GameAudio | null = null
  let known = new Set<string>()
  let loading = false
  let rainAt = 0
  let duck = 1
  let lastBlip = -1
  let falls = 0
  const applyVolume = () => {
    const s = settings()
    audio?.setVolume({ sfx: s.sfx, music: s.music * 0.8 * duck })
  }
  const unlock = () => {
    if (loading) return
    loading = true
    import('../audio')
      .then((m) => {
        audio = m.createAudio()
        known = new Set<string>(m.SFX)
        void audio.resume()
        applyVolume()
      })
      .catch((err) => console.warn('เปิดเสียงไม่ได้ เล่นต่อแบบไม่มีเสียง', err))
  }
  for (const type of ['pointerup', 'keydown'] as const) window.addEventListener(type, unlock, { once: true })
  const sfx = (id: SfxId, volume = 1) => {
    if (audio?.context.state === 'running' && settings().sfx > 0) audio.sfx(id, volume)
  }
  return {
    sfx,
    /** เสียงเหตุการณ์ (data/sound CUES): ของจริงก่อน ไม่มีใช้ตัวแทน */
    cue(id: CueId) {
      const c = CUES[id]
      const use = c.ids.find((x) => known.has(x))
      if (use) sfx(use as SfxId, c.volume)
    },
    applyVolume,
    /** เสียงน้ำตก 0–1 ตามระยะ (เรียกทุกเฟรม) */
    waterfall(level: number) {
      falls = level
    },
    /** เรียกทุกเฟรม: เพลงและเสียงฝน */
    update(scene: Scene) {
      if (!audio || audio.context.state !== 'running') return
      const wet = !scene.indoor && (scene.weather === 'rain' || scene.weather === 'storm' || scene.weather === 'blizzard')
      const want = scene.indoor ? SOUND.indoorMusic : wet ? SOUND.rainMusic : 1
      if (want !== duck) {
        duck = want
        applyVolume()
      }
      audio.waterfall(falls)
      audio.ambience(ambienceFor(scene))
      audio.music(musicWanted(settings()) ? musicFor(scene) : null)
      const now = audio.context.currentTime
      if (wet && now >= rainAt) {
        rainAt = now + SOUND.rainEvery
        sfx('rain', SOUND.rainVolume)
      }
    },
    /** เสียงติ๊ดของตัวอักษร ตามโปรไฟล์ของคนพูด */
    blip(id: string) {
      const s = settings()
      if (!audio || audio.context.state !== 'running' || !s.voice || s.sfx <= 0) return
      const v = voiceOf(id)
      const ctx = audio.context
      if (!blipDue(lastBlip, ctx.currentTime)) return
      lastBlip = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const t = ctx.currentTime
      osc.type = v.wave
      osc.frequency.value = v.pitch * (1 + (Math.random() * 2 - 1) * v.range)
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.linearRampToValueAtTime(SOUND.voiceVolume * s.sfx, t + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + v.length)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + v.length + 0.01)
      osc.onended = () => gain.disconnect()
    },
    /** สลับแท็บ/มีสายเข้า: หยุดเสียงทั้งหมด */
    pause(on: boolean) {
      if (audio) void (on ? audio.context.suspend() : audio.resume())
    },
    state: () => ({ ready: !!audio, music: audio?.playing() ?? null, context: audio?.context.state ?? 'none' }),
  }
}
