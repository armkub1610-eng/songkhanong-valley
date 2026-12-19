// ตัวตรวจและตัวอ่านบทจาก docs/content/ (เขียนโดยทีมเขียนบท) — ฟังก์ชันล้วน ไม่แต่งบทแทนเมื่อไฟล์ขาดหรือผิดรูปแบบ
// รูปแบบตาม docs/content/README.md และสีหน้า 6 แบบตาม CAST_AND_TOWN 5.1
import { FESTIVALS } from '../data/festivals'
import { VILLAGERS } from '../data/town'

export const FACES = ['normal', 'smile', 'shy', 'sad', 'angry', 'surprised'] as const
export type Face = (typeof FACES)[number]
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const
export const HEARTS = ['black', 'purple', 'blue', 'green', 'yellow', 'orange', 'red'] as const
export type HeartColor = (typeof HEARTS)[number]
/** ช่วงหัวใจ 4 ช่วงของบทจีบ: ดำ–ม่วง, ฟ้า–เขียว, เหลือง–ส้ม, แดง */
export const HEART_BAND: Record<HeartColor, number> = { black: 0, purple: 0, blue: 1, green: 1, yellow: 2, orange: 2, red: 3 }
export const GIFT_LEVELS = ['loved', 'liked', 'neutral', 'disliked', 'hated'] as const
export type GiftLevel = (typeof GIFT_LEVELS)[number]
export const EVENT_LEVELS = ['purple', 'blue', 'yellow', 'orange'] as const
/** เดาสีหน้าจากระดับหัวใจเมื่อบรรทัดไม่มีช่อง face (เจ้าของเกมกำหนด: ม่วง/ฟ้า ปกติ, เหลือง ยิ้ม, ส้ม/แดง เขิน; ดำกับเขียวไม่ได้ระบุ ใช้ปกติ) */
export const FACE_BY_HEART: Record<HeartColor, Face> = { black: 'normal', purple: 'normal', blue: 'normal', green: 'normal', yellow: 'smile', orange: 'shy', red: 'shy' }
export const MAX_LINE = 60
export const CANDIDATES = VILLAGERS.filter((v) => v.candidate).map((v) => v.id)
const VILLAGER_IDS = VILLAGERS.map((v) => v.id)

export interface RomanceFile {
  id: string
  lines: { season: (typeof SEASONS)[number]; heart: HeartColor; text: string; face?: Face }[]
  gift: Record<GiftLevel, string>
  birthday: string
  married: string[]
}
export interface ScriptLine {
  speaker: string
  text: string
  face: Face
}
export interface HeartEvent {
  level: (typeof EVENT_LEVELS)[number]
  place: string
  time: string
  script: ScriptLine[]
  choices: { text: string; delta: number; reply: ScriptLine[] }[]
}
export interface HeartsFile {
  id: string
  events: HeartEvent[]
}
export type FestivalsFile = Record<string, { announce: string; villagers: Record<string, string> }>
export interface EndingsFile {
  spouse: Record<string, string>
  evaluation: Record<string, { pass: string; fail: string }>
}

/** ฉากคู่แข่ง: เหมือนฉากหัวใจแต่ไม่มีตัวเลือก */
export interface RivalsFile {
  id: string
  events: Omit<HeartEvent, 'choices'>[]
}
export interface Letter {
  id: string
  from: string
  trigger: unknown
  text: string
}
export interface RadioFile {
  forecast: Record<string, unknown>
  news: unknown[]
  tips: unknown[]
  drama: unknown[]
}
export interface RandomEvent {
  id: string
  condition: unknown
  script: ScriptLine[]
  reward?: unknown
}
/** บทรับของขวัญของชาวบ้านที่ไม่ใช่คู่จีบ: { "<id>": { loved, liked, neutral, disliked, hated } } */
export type VillagerGiftsFile = Record<string, Partial<Record<GiftLevel, string>>>

export interface Problem {
  file: string
  /** ปัญหาที่ทำให้ใช้ไฟล์ไม่ได้ (error) หรือใช้ได้แต่ไม่ตรงเกณฑ์ (warn) */
  level: 'error' | 'warn'
  message: string
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0

class Checker {
  problems: Problem[] = []
  constructor(readonly file: string) {}
  error(message: string) {
    this.problems.push({ file: this.file, level: 'error', message })
  }
  warn(message: string) {
    this.problems.push({ file: this.file, level: 'warn', message })
  }
  /** ข้อความบทพูด: ต้องไม่ว่าง และไม่เกิน 60 ตัวอักษร (อ่านบนมือถือได้) */
  text(v: unknown, where: string): boolean {
    if (!isText(v)) {
      this.error(`${where}: ข้อความว่างหรือไม่ใช่ข้อความ`)
      return false
    }
    if ([...v].length > MAX_LINE) this.warn(`${where}: ยาว ${[...v].length} ตัวอักษร (เกิน ${MAX_LINE})`)
    return true
  }
  get usable() {
    return !this.problems.some((p) => p.level === 'error')
  }
}

function scriptLines(c: Checker, raw: unknown, where: string, speakers: string[]): boolean {
  if (!Array.isArray(raw)) {
    c.error(`${where}: ต้องเป็นรายการบรรทัด`)
    return false
  }
  raw.forEach((l, i) => {
    const at = `${where}[${i}]`
    if (!isObj(l)) return c.error(`${at}: ไม่ใช่วัตถุ`)
    c.text(l.text, at)
    if (typeof l.speaker !== 'string' || !speakers.includes(l.speaker)) c.error(`${at}: speaker "${String(l.speaker)}" ไม่รู้จัก`)
    if (typeof l.face !== 'string' || !(FACES as readonly string[]).includes(l.face)) c.error(`${at}: face "${String(l.face)}" ไม่อยู่ใน 6 สีหน้า`)
  })
  return true
}

export function checkRomance(file: string, id: string, raw: unknown): { data: RomanceFile | null; problems: Problem[] } {
  const c = new Checker(file)
  if (!isObj(raw)) c.error('ไม่ใช่วัตถุ JSON')
  else {
    if (raw.id !== id) c.error(`id "${String(raw.id)}" ไม่ตรงกับชื่อไฟล์ "${id}"`)
    if (!CANDIDATES.includes(id)) c.error(`"${id}" ไม่ใช่คู่จีบ`)
    const count = new Map<string, number>()
    if (!Array.isArray(raw.lines)) c.error('lines ต้องเป็นรายการ')
    else {
      let noFace = 0
      raw.lines.forEach((l, i) => {
        if (!isObj(l)) return c.error(`lines[${i}]: ไม่ใช่วัตถุ`)
        c.text(l.text, `lines[${i}]`)
        const okSeason = (SEASONS as readonly string[]).includes(l.season as string)
        const okHeart = (HEARTS as readonly string[]).includes(l.heart as string)
        if (!okSeason) c.error(`lines[${i}]: season "${String(l.season)}" ไม่ถูกต้อง`)
        if (!okHeart) c.error(`lines[${i}]: heart "${String(l.heart)}" ไม่ถูกต้อง`)
        if (okSeason && okHeart) {
          const k = `${l.season as string}/${HEART_BAND[l.heart as HeartColor]}`
          count.set(k, (count.get(k) ?? 0) + 1)
        }
        if (l.face === undefined) noFace++
        else if (!(FACES as readonly string[]).includes(l.face as string)) c.error(`lines[${i}]: face "${String(l.face)}" ไม่อยู่ใน 6 สีหน้า`)
      })
      if (raw.lines.length !== 48) c.warn(`lines มี ${raw.lines.length} บรรทัด (กำหนด 48)`)
      for (const s of SEASONS) for (let b = 0; b < 4; b++) if ((count.get(`${s}/${b}`) ?? 0) < 1) c.error(`ไม่มีบทของฤดู ${s} ช่วงหัวใจที่ ${b + 1}`)
      const short = [...SEASONS].flatMap((s) => [0, 1, 2, 3].filter((b) => (count.get(`${s}/${b}`) ?? 0) !== 3).map((b) => `${s}/${b + 1}`))
      if (short.length) c.warn(`ฤดู×ช่วงหัวใจที่ไม่ได้มี 3 บรรทัด: ${short.join(', ')}`)
      if (noFace) c.warn(`lines ${noFace} บรรทัดไม่มีช่อง face (CAST_AND_TOWN 5.1 กำหนดให้ทุกบรรทัดมี) — ระบบเดาจากระดับหัวใจ`)
    }
    if (!isObj(raw.gift)) c.error('gift ต้องเป็นวัตถุ 5 ระดับ')
    else for (const g of GIFT_LEVELS) c.text(raw.gift[g], `gift.${g}`)
    c.text(raw.birthday, 'birthday')
    if (!Array.isArray(raw.married)) c.error('married ต้องเป็นรายการ')
    else {
      raw.married.forEach((t, i) => c.text(t, `married[${i}]`))
      if (raw.married.length !== 10) c.warn(`married มี ${raw.married.length} บรรทัด (กำหนด 10)`)
    }
  }
  return { data: c.usable ? (raw as unknown as RomanceFile) : null, problems: c.problems }
}

export function checkHearts(file: string, id: string, raw: unknown): { data: HeartsFile | null; problems: Problem[] } {
  const c = new Checker(file)
  const speakers = [...VILLAGER_IDS, 'player', 'narration']
  if (!isObj(raw)) c.error('ไม่ใช่วัตถุ JSON')
  else {
    if (raw.id !== id) c.error(`id "${String(raw.id)}" ไม่ตรงกับชื่อไฟล์ "${id}"`)
    if (!Array.isArray(raw.events)) c.error('events ต้องเป็นรายการ')
    else {
      const levels = raw.events.map((e) => (isObj(e) ? e.level : null))
      for (const lv of EVENT_LEVELS) if (levels.filter((x) => x === lv).length !== 1) c.error(`ต้องมีฉากระดับ ${lv} หนึ่งฉาก`)
      raw.events.forEach((e, i) => {
        const at = `events[${i}]`
        if (!isObj(e)) return c.error(`${at}: ไม่ใช่วัตถุ`)
        if (!isText(e.place)) c.error(`${at}: ไม่มี place`)
        if (!isText(e.time)) c.error(`${at}: ไม่มี time`)
        if (scriptLines(c, e.script, `${at}.script`, speakers)) {
          const n = (e.script as unknown[]).length
          if (n < 12 || n > 25) c.warn(`${at}.script มี ${n} บรรทัด (กำหนด 12–25)`)
        }
        if (!Array.isArray(e.choices) || e.choices.length !== 2) c.error(`${at}: ต้องมีตัวเลือก 2 ข้อ`)
        else
          e.choices.forEach((ch, k) => {
            const w = `${at}.choices[${k}]`
            if (!isObj(ch)) return c.error(`${w}: ไม่ใช่วัตถุ`)
            c.text(ch.text, w)
            if (typeof ch.delta !== 'number') c.error(`${w}: delta ต้องเป็นตัวเลข`)
            scriptLines(c, ch.reply, `${w}.reply`, speakers)
          })
      })
    }
  }
  return { data: c.usable ? (raw as unknown as HeartsFile) : null, problems: c.problems }
}

export function checkFestivals(file: string, raw: unknown): { data: FestivalsFile | null; problems: Problem[] } {
  const c = new Checker(file)
  if (!isObj(raw)) c.error('ไม่ใช่วัตถุ JSON')
  else {
    for (const f of FESTIVALS) {
      const e = raw[f.id]
      if (!isObj(e)) {
        c.error(`ไม่มีงาน "${f.id}" (${f.name})`)
        continue
      }
      c.text(e.announce, `${f.id}.announce`)
      if (!isObj(e.villagers)) {
        c.error(`${f.id}.villagers ต้องเป็นวัตถุ`)
        continue
      }
      for (const id of VILLAGER_IDS) if (!(id in e.villagers)) c.error(`${f.id}: ไม่มีบทของ "${id}"`)
      for (const [id, t] of Object.entries(e.villagers)) {
        if (!VILLAGER_IDS.includes(id)) c.warn(`${f.id}: id "${id}" ไม่อยู่ในชาวบ้าน 35 คน`)
        c.text(t, `${f.id}.villagers.${id}`)
      }
    }
    for (const k of Object.keys(raw)) if (!FESTIVALS.some((f) => f.id === k)) c.warn(`งาน "${k}" ไม่อยู่ในปฏิทิน 20 งาน`)
  }
  return { data: c.usable ? (raw as FestivalsFile) : null, problems: c.problems }
}

export function checkEndings(file: string, raw: unknown): { data: EndingsFile | null; problems: Problem[] } {
  const c = new Checker(file)
  if (!isObj(raw)) c.error('ไม่ใช่วัตถุ JSON')
  else {
    if (!isObj(raw.spouse)) c.error('spouse ต้องเป็นวัตถุ')
    else for (const id of CANDIDATES) c.text(raw.spouse[id], `spouse.${id}`)
    if (!isObj(raw.evaluation)) c.error('evaluation ต้องเป็นวัตถุ')
    else
      for (const id of VILLAGER_IDS) {
        const e = raw.evaluation[id]
        if (!isObj(e)) {
          c.error(`evaluation: ไม่มีบทของ "${id}"`)
          continue
        }
        c.text(e.pass, `evaluation.${id}.pass`)
        c.text(e.fail, `evaluation.${id}.fail`)
      }
  }
  // บทส่งท้าย/ประเมินเป็นข้อความยาวได้ (ไม่ใช่บรรทัดบทพูด) จึงไม่นับความยาวเกิน 60 เป็นปัญหา
  const problems = c.problems.filter((p) => !(p.level === 'warn' && p.message.includes('เกิน')))
  return { data: c.usable ? (raw as unknown as EndingsFile) : null, problems }
}

export function checkRivals(file: string, raw: unknown): { data: RivalsFile | null; problems: Problem[] } {
  const c = new Checker(file)
  const speakers = [...VILLAGER_IDS, 'player', 'narration']
  if (!isObj(raw)) c.error('ไม่ใช่วัตถุ JSON')
  else if (!Array.isArray(raw.events)) c.error('events ต้องเป็นรายการ')
  else {
    if (raw.events.length !== 4) c.warn(`มี ${raw.events.length} ฉาก (กำหนด 4)`)
    raw.events.forEach((e, i) => {
      if (!isObj(e)) return c.error(`events[${i}]: ไม่ใช่วัตถุ`)
      scriptLines(c, e.script, `events[${i}].script`, speakers)
    })
  }
  return { data: c.usable ? (raw as unknown as RivalsFile) : null, problems: c.problems }
}

export function checkLetters(file: string, raw: unknown): { data: Letter[] | null; problems: Problem[] } {
  const c = new Checker(file)
  if (!Array.isArray(raw)) c.error('ต้องเป็นรายการจดหมาย')
  else {
    const seen = new Set<string>()
    raw.forEach((l, i) => {
      if (!isObj(l)) return c.error(`[${i}]: ไม่ใช่วัตถุ`)
      if (!isText(l.id)) c.error(`[${i}]: ไม่มี id`)
      else if (seen.has(l.id)) c.error(`[${i}]: id "${l.id}" ซ้ำ`)
      else seen.add(l.id)
      if (!isText(l.from)) c.error(`[${i}]: ไม่มี from`)
      if (!isText(l.text)) c.error(`[${i}]: ข้อความว่าง`)
    })
  }
  return { data: c.usable ? (raw as Letter[]) : null, problems: c.problems }
}

export function checkRadio(file: string, raw: unknown): { data: RadioFile | null; problems: Problem[] } {
  const c = new Checker(file)
  if (!isObj(raw)) c.error('ไม่ใช่วัตถุ JSON')
  else {
    if (!isObj(raw.forecast)) c.error('forecast ต้องเป็นวัตถุ')
    for (const k of ['news', 'tips', 'drama']) if (!Array.isArray(raw[k])) c.error(`${k} ต้องเป็นรายการ`)
  }
  return { data: c.usable ? (raw as unknown as RadioFile) : null, problems: c.problems }
}

export function checkEvents(file: string, raw: unknown): { data: RandomEvent[] | null; problems: Problem[] } {
  const c = new Checker(file)
  if (!Array.isArray(raw)) c.error('ต้องเป็นรายการเหตุการณ์')
  else
    raw.forEach((e, i) => {
      if (!isObj(e)) return c.error(`[${i}]: ไม่ใช่วัตถุ`)
      if (!isText(e.id)) c.error(`[${i}]: ไม่มี id`)
      scriptLines(c, e.script, `[${i}].script`, [...VILLAGER_IDS, 'player', 'narration'])
    })
  return { data: c.usable ? (raw as RandomEvent[]) : null, problems: c.problems }
}

export function checkItems(file: string, raw: unknown): { data: Record<string, string> | null; problems: Problem[] } {
  const c = new Checker(file)
  if (!isObj(raw)) c.error('ไม่ใช่วัตถุ JSON')
  else for (const [id, t] of Object.entries(raw)) if (!isText(t)) c.error(`"${id}": ข้อความว่างหรือไม่ใช่ข้อความ`)
  return { data: c.usable ? (raw as Record<string, string>) : null, problems: c.problems }
}

export function checkVillagerGifts(file: string, raw: unknown): { data: VillagerGiftsFile | null; problems: Problem[] } {
  const c = new Checker(file)
  if (!isObj(raw)) c.error('ไม่ใช่วัตถุ JSON')
  else {
    for (const [id, g] of Object.entries(raw)) {
      if (!VILLAGER_IDS.includes(id)) c.warn(`id "${id}" ไม่อยู่ในชาวบ้าน 35 คน`)
      if (!isObj(g)) c.error(`${id}: ต้องเป็นวัตถุ 5 ระดับ`)
      else for (const lv of GIFT_LEVELS) c.text(g[lv], `${id}.${lv}`)
    }
    const none = VILLAGER_IDS.filter((id) => !CANDIDATES.includes(id) && !(id in raw))
    if (none.length) c.warn(`ยังไม่มีบทของ: ${none.join(', ')}`)
  }
  return { data: c.usable ? (raw as VillagerGiftsFile) : null, problems: c.problems }
}

/** บทตอบรับของขวัญ: คู่จีบจาก romance/, คนอื่นจาก gifts.json — ไม่มีบทคืน null (ไม่แต่งแทน) */
export const giftLine = (c: Content, id: string, level: GiftLevel): string | null => c.romance[id]?.gift[level] ?? c.villagerGifts?.[id]?.[level] ?? null

/** แทน {player} ด้วยชื่อผู้เล่น */
export const fill = (text: string, player: string): string => text.split('{player}').join(player)

/** ไฟล์ที่ README กำหนดไว้ทั้งหมด (ใช้รายงานไฟล์ที่ยังไม่มา) */
export function expectedFiles(): string[] {
  const pairs = ['ploy-it', 'ing-jet', 'rin-phakin', 'june-natee', 'bua-phanadet', 'maprang-saeng']
  return [
    ...CANDIDATES.map((id) => `romance/${id}.json`),
    ...CANDIDATES.map((id) => `hearts/${id}.json`),
    ...pairs.map((p) => `rivals/${p}.json`),
    'festivals.json',
    'letters.json',
    'radio.json',
    'events.json',
    'items.json',
    'gifts.json',
    'endings.json',
  ]
}

export interface Content {
  romance: Record<string, RomanceFile>
  hearts: Record<string, HeartsFile>
  festivals: FestivalsFile | null
  endings: EndingsFile | null
  /** ไฟล์ที่ทยอยตามมา: ยังไม่มี = ว่าง/null ผู้เรียกต้องข้ามได้ */
  rivals: Record<string, RivalsFile>
  letters: Letter[]
  radio: RadioFile | null
  events: RandomEvent[]
  items: Record<string, string>
  villagerGifts: VillagerGiftsFile | null
  problems: Problem[]
  /** ไฟล์ที่ README กำหนดแต่ยังไม่มี (ไฟล์คู่แข่งนับเป็นกลุ่ม: ชื่อไฟล์จริงอาจต่างจากที่คาด) */
  missing: string[]
}

/** สร้างชุดบทจากไฟล์ดิบ (key = เส้นทางใต้ docs/content เช่น "romance/ploy.json"; ค่า = JSON ที่ parse แล้ว หรือ Error ถ้า parse ไม่ได้) */
export function buildContent(files: Record<string, unknown>): Content {
  const out: Content = {
    romance: {},
    hearts: {},
    festivals: null,
    endings: null,
    rivals: {},
    letters: [],
    radio: null,
    events: [],
    items: {},
    villagerGifts: null,
    problems: [],
    missing: [],
  }
  for (const [file, raw] of Object.entries(files)) {
    if (raw instanceof Error) {
      out.problems.push({ file, level: 'error', message: `อ่าน JSON ไม่ได้: ${raw.message}` })
      continue
    }
    const m = /^(romance|hearts)\/([a-z]+)\.json$/.exec(file)
    if (m?.[1] === 'romance') {
      const r = checkRomance(file, m[2], raw)
      if (r.data) out.romance[m[2]] = r.data
      out.problems.push(...r.problems)
    } else if (m?.[1] === 'hearts') {
      const r = checkHearts(file, m[2], raw)
      if (r.data) out.hearts[m[2]] = r.data
      out.problems.push(...r.problems)
    } else if (file === 'festivals.json') {
      const r = checkFestivals(file, raw)
      out.festivals = r.data
      out.problems.push(...r.problems)
    } else if (file === 'endings.json') {
      const r = checkEndings(file, raw)
      out.endings = r.data
      out.problems.push(...r.problems)
    }
    else if (/^rivals\/[a-z-]+\.json$/.test(file)) {
      const r = checkRivals(file, raw)
      if (r.data) out.rivals[file.slice('rivals/'.length, -'.json'.length)] = r.data
      out.problems.push(...r.problems)
    } else if (file === 'letters.json') {
      const r = checkLetters(file, raw)
      out.letters = r.data ?? []
      out.problems.push(...r.problems)
    } else if (file === 'radio.json') {
      const r = checkRadio(file, raw)
      out.radio = r.data
      out.problems.push(...r.problems)
    } else if (file === 'events.json') {
      const r = checkEvents(file, raw)
      out.events = r.data ?? []
      out.problems.push(...r.problems)
    } else if (file === 'items.json') {
      const r = checkItems(file, raw)
      out.items = r.data ?? {}
      out.problems.push(...r.problems)
    } else if (file === 'gifts.json') {
      const r = checkVillagerGifts(file, raw)
      out.villagerGifts = r.data
      out.problems.push(...r.problems)
    } else out.problems.push({ file, level: 'warn', message: 'ไม่รู้จักไฟล์นี้ (ไม่ได้ใช้)' })
  }
  const have = Object.keys(files)
  const rivals = have.some((f) => f.startsWith('rivals/'))
  out.missing = expectedFiles().filter((f) => (f.startsWith('rivals/') ? !rivals : !have.includes(f)))
  return out
}

/** บทจีบของวันนี้ตามฤดูและสีหัวใจ (คืนทุกบรรทัดที่เข้าเงื่อนไข) */
export function romanceLines(c: Content, id: string, season: string, heart: HeartColor): { text: string; face: Face }[] {
  const f = c.romance[id]
  if (!f) return []
  return f.lines.filter((l) => l.season === season && HEART_BAND[l.heart] === HEART_BAND[heart]).map((l) => ({ text: l.text, face: l.face ?? FACE_BY_HEART[l.heart] }))
}

/** บทของชาวบ้านในงานเทศกาล */
export const festivalLine = (c: Content, festivalId: string, villagerId: string): string | null => c.festivals?.[festivalId]?.villagers[villagerId] ?? null
