// บทจาก docs/content (ทีมเขียนบท) + มิตรภาพ ของขวัญ สีหน้า (CAST_AND_TOWN 5.1)
import { describe, expect, it } from 'vitest'
import { FESTIVAL_DAYS } from '../../src/data/calendar'
import { CONTENT } from '../../src/data/content'
import { FESTIVALS } from '../../src/data/festivals'
import { FRIENDSHIP, GIFT_PREFS, GIFT_REACTION, GIFT_REPEAT } from '../../src/data/gifts'
import { VILLAGERS } from '../../src/data/town'
import { dayIndexOf } from '../../src/sim/clock'
import { buildContent, CANDIDATES, checkHearts, checkRomance, expectedFiles, FACES, festivalLine, fill, romanceLines } from '../../src/sim/content'
import { pickFrom } from '../../src/sim/dialogue'
import { giftLevel, giveGift, heartColor, isBirthday, maxPoints, talkBonus } from '../../src/sim/friendship'
import { validateSave, toSave } from '../../src/sim/save'
import { createNewGame } from '../../src/sim/state'

describe('ตัวโหลดบทจาก docs/content', () => {
  it('ไฟล์ที่มีอยู่โหลดได้ครบและไม่มีข้อผิดพลาดระดับใช้ไม่ได้', () => {
    expect(Object.keys(CONTENT.romance).sort()).toEqual([...CANDIDATES].sort())
    expect(Object.keys(CONTENT.hearts).sort()).toEqual([...CANDIDATES].sort())
    expect(CONTENT.festivals).not.toBeNull()
    expect(CONTENT.endings).not.toBeNull()
    expect(CONTENT.problems.filter((p) => p.level === 'error')).toEqual([])
  })
  it('สิ่งที่ยังขาด/ไม่ตรงรูปแบบ ตรงกับที่จดใน docs/PROGRESS.md (เปลี่ยนเมื่อไรเทสต์นี้บอก)', () => {
    // ยังไม่มา: ฉากคู่แข่ง จดหมาย วิทยุ เหตุการณ์สุ่ม คำอธิบายของ
    expect(CONTENT.missing).toEqual([...expectedFiles().filter((f) => f.startsWith('rivals/')), 'letters.json', 'radio.json', 'events.json', 'items.json'])
    // ไม่ตรง CAST_AND_TOWN 5.1: บทจีบ 6 ไฟล์ยังไม่มีช่อง face ต่อบรรทัด (ระบบใช้ normal)
    const warns = CONTENT.problems.filter((p) => p.level === 'warn')
    expect(warns.map((p) => p.file).sort()).toEqual(CANDIDATES.map((id) => `romance/${id}.json`).sort())
    expect(warns.every((p) => p.message.includes('ไม่มีช่อง face'))).toBe(true)
  })
  it('บทจีบ: 4 ฤดู × 4 ช่วงหัวใจ ช่วงละ 3 บรรทัด; ฉากหัวใจ 4 ฉาก มีสีหน้าทุกบรรทัด', () => {
    for (const id of CANDIDATES) {
      for (const season of ['spring', 'summer', 'autumn', 'winter'])
        for (const heart of ['black', 'blue', 'yellow', 'red'] as const) expect(romanceLines(CONTENT, id, season, heart), `${id} ${season} ${heart}`).toHaveLength(3)
      expect(romanceLines(CONTENT, id, 'spring', 'purple')).toEqual(romanceLines(CONTENT, id, 'spring', 'black')) // ดำ–ม่วงใช้ชุดเดียวกัน
      const events = CONTENT.hearts[id].events
      expect(events.map((e) => e.level).sort()).toEqual(['blue', 'orange', 'purple', 'yellow'])
      for (const e of events) {
        for (const l of e.script) expect(FACES).toContain(l.face)
        expect(e.choices).toHaveLength(2)
      }
    }
  })
  it('เทศกาล 20 งานตรงกับปฏิทิน และมีบทของชาวบ้านครบ 35 คนทุกงาน', () => {
    expect(FESTIVALS).toHaveLength(20)
    for (const season of ['spring', 'summer', 'autumn', 'winter'] as const)
      expect(FESTIVALS.filter((f) => f.season === season).map((f) => f.day)).toEqual(FESTIVAL_DAYS[season])
    for (const f of FESTIVALS) for (const v of VILLAGERS) expect(festivalLine(CONTENT, f.id, v.id), `${f.id}/${v.id}`).toBeTruthy()
    expect(festivalLine(CONTENT, 'nope', 'chan')).toBeNull()
  })
  it('แทน {player} ด้วยชื่อผู้เล่น', () => {
    expect(fill('คุณ {player} ช่วยจับฝาหน่อยค่ะ {player}', 'ต้นกล้า')).toBe('คุณ ต้นกล้า ช่วยจับฝาหน่อยค่ะ ต้นกล้า')
    const withName = CONTENT.hearts.ploy.events.flatMap((e) => e.script).filter((l) => l.text.includes('{player}'))
    expect(withName.length).toBeGreaterThan(0)
    expect(fill(withName[0].text, 'ต้นกล้า')).not.toContain('{player}')
  })
  it('ไฟล์เสีย/ผิดรูปแบบ: รายงานปัญหา ไม่ใช้ไฟล์นั้น และไม่แต่งบทแทน', () => {
    const c = buildContent({
      'romance/ploy.json': new Error('Unexpected token'),
      'romance/ing.json': { id: 'ploy', lines: [{ season: 'monsoon', heart: 'pink', text: '' }], gift: {}, birthday: '', married: 'x' },
      'hearts/rin.json': { id: 'rin', events: [{ level: 'purple', place: 'คลินิก', time: 'เช้า', script: [{ speaker: 'nobody', text: 'x', face: 'grin' }], choices: [] }] },
      'festivals.json': { newyear: { announce: 'a', villagers: { chan: 'b' } } },
    })
    expect(c.romance).toEqual({})
    expect(c.hearts).toEqual({})
    expect(c.festivals).toBeNull()
    expect(c.endings).toBeNull()
    const msgs = c.problems.map((p) => `${p.file}: ${p.message}`)
    expect(msgs).toContain('romance/ploy.json: อ่าน JSON ไม่ได้: Unexpected token')
    expect(msgs).toContain('romance/ing.json: id "ploy" ไม่ตรงกับชื่อไฟล์ "ing"')
    expect(msgs).toContain('romance/ing.json: lines[0]: season "monsoon" ไม่ถูกต้อง')
    expect(msgs).toContain('hearts/rin.json: events[0].script[0]: face "grin" ไม่อยู่ใน 6 สีหน้า')
    expect(msgs).toContain('hearts/rin.json: events[0].script[0]: speaker "nobody" ไม่รู้จัก')
    expect(msgs.some((m) => m.startsWith('festivals.json: ไม่มีงาน "tea"'))).toBe(true)
    expect(c.missing).toContain('endings.json')
    expect(romanceLines(c, 'ploy', 'spring', 'black')).toEqual([]) // ไม่มีบท = ไม่มีบท
    expect(checkRomance('romance/x.json', 'chan', { id: 'chan' }).problems.some((p) => p.message.includes('ไม่ใช่คู่จีบ'))).toBe(true)
    expect(checkHearts('hearts/ploy.json', 'ploy', null).data).toBeNull()
  })
  it('เลือกบทจากชุดบท: คงที่ทั้งวัน ไม่ซ้ำกับเมื่อวาน', () => {
    const lines = romanceLines(CONTENT, 'ploy', 'spring', 'black')
    let last: string | undefined
    for (let d = 0; d < 10; d++) {
      const a = pickFrom(lines, 'ploy', d, 5, last)!
      expect(pickFrom(lines, 'ploy', d, 5, last)).toEqual(a)
      expect(a.text).not.toBe(last)
      last = a.text
    }
    expect(pickFrom([], 'ploy', 1, 5)).toBeNull()
  })
})

describe('มิตรภาพและของขวัญ 5 ระดับ (CAST_AND_TOWN 5.1)', () => {
  const day = dayIndexOf(1, 0, 5)
  const empty = { points: {}, gifted: {} }
  it('สีหัวใจ 7 สีตามแต้ม และเพดานแต้ม (คู่จีบ 700 คนอื่น 100)', () => {
    expect([0, 99, 100, 250, 300, 450, 500, 600, 700].map(heartColor)).toEqual(['black', 'black', 'purple', 'blue', 'green', 'yellow', 'orange', 'red', 'red'])
    expect(maxPoints('ploy')).toBe(700)
    expect(maxPoints('chan')).toBe(100)
  })
  it('ระดับความชอบตามตารางคู่จีบ', () => {
    expect(giftLevel('maprang', 'tomato')).toBe('loved')
    expect(giftLevel('maprang', 'eggplant')).toBe('liked') // ผักทุกชนิดที่ปลูกเอง
    expect(giftLevel('ploy', 'jasmine')).toBe('liked') // ดอกไม้ทุกชนิด
    expect(giftLevel('ploy', 'chili')).toBe('disliked')
    expect(giftLevel('rin', 'marigold')).toBe('disliked') // หมอรินไม่ชอบดอกไม้
    expect(giftLevel('june', 'eggplant')).toBe('liked')
    expect(giftLevel('chan', 'radish')).toBe('neutral')
    expect(Object.keys(GIFT_PREFS).sort()).toEqual([...CANDIDATES].sort())
  })
  it('ให้หญ้า/วัชพืช/หิน/กิ่งไม้/ขยะ/ของเน่า: ทุกคนเกลียด (โกรธ) ยกเว้นบัวผันกับเดช = เฉย ๆ', () => {
    for (const item of ['weed', 'wildgrass', 'stone', 'twig', 'trash', 'rotten']) {
      for (const v of VILLAGERS) {
        const want = v.id === 'bua' || v.id === 'phanadet' ? (item === 'trash' && v.id === 'bua' ? 'hated' : 'neutral') : 'hated'
        expect(giftLevel(v.id, item), `${v.id}/${item}`).toBe(want)
      }
    }
    const r = giveGift({ points: { chan: 50 }, gifted: {} }, 'chan', 'weed', day)
    expect(r).toMatchObject({ level: 'hated', face: 'angry', bubble: 'anger', delta: -16, taken: true })
    expect(r.friendship.points.chan).toBe(34)
  })
  it('ปฏิกิริยา 5 ระดับ: สีหน้า ฟอง และแต้ม', () => {
    expect(Object.fromEntries(Object.entries(GIFT_REACTION).map(([k, v]) => [k, [v.face, v.bubble]]))).toEqual({
      loved: ['shy', 'heart'],
      liked: ['smile', 'note'],
      neutral: ['normal', 'dots'],
      disliked: ['sad', 'sweat'],
      hated: ['angry', 'anger'],
    })
    expect(giveGift(empty, 'maprang', 'tomato', day)).toMatchObject({ level: 'loved', face: 'shy', bubble: 'heart', delta: FRIENDSHIP.gift.loved })
    expect(giveGift(empty, 'maprang', 'carrot', day)).toMatchObject({ level: 'liked', face: 'smile', bubble: 'note', delta: 6 })
    expect(giveGift(empty, 'chan', 'carrot', day)).toMatchObject({ level: 'neutral', face: 'normal', bubble: 'dots', delta: 2 })
    expect(giveGift({ points: { ploy: 3 }, gifted: {} }, 'ploy', 'chili', day)).toMatchObject({ level: 'disliked', face: 'sad', bubble: 'sweat', delta: -3 }) // ไม่ต่ำกว่า 0
  })
  it('ให้ซ้ำคนเดิมวันเดียวกัน: ตกใจ ไม่ได้แต้ม ของไม่ถูกรับ; วันถัดไปให้ได้อีก', () => {
    const a = giveGift(empty, 'maprang', 'tomato', day)
    const b = giveGift(a.friendship, 'maprang', 'tomato', day)
    expect(b).toMatchObject({ level: null, face: 'surprised', bubble: 'surprise', delta: 0, taken: false })
    expect(b.friendship).toBe(a.friendship)
    expect(GIFT_REPEAT.line).toBe('วันนี้ให้แล้วนี่')
    expect(giveGift(a.friendship, 'maprang', 'tomato', day + 1).taken).toBe(true)
    expect(giveGift(a.friendship, 'ploy', 'jasmine', day).taken).toBe(true) // คนอื่นยังให้ได้
  })
  it('วันเกิด: ผลบวกคูณ 2 และระดับชอบขึ้นไปเป็นเขิน + หัวใจเสมอ; ผลลบไม่คูณ', () => {
    const bday = dayIndexOf(1, 3, 8) // มะปราง หนาว 8
    expect(isBirthday('maprang', bday)).toBe(true)
    expect(isBirthday('maprang', bday + 1)).toBe(false)
    expect(isBirthday('chan', bday)).toBe(false)
    expect(giveGift(empty, 'maprang', 'carrot', bday)).toMatchObject({ level: 'liked', delta: 12, face: 'shy', bubble: 'heart', birthday: true })
    expect(giveGift(empty, 'maprang', 'tomato', bday).delta).toBe(32)
    expect(giveGift({ points: { maprang: 100 }, gifted: {} }, 'maprang', 'weed', bday)).toMatchObject({ delta: -16, face: 'angry' })
  })
  it('คุยครั้งแรกของวัน +1 (คู่จีบ +2) และไม่เกินเพดาน', () => {
    expect(talkBonus(empty, 'chan', true).points.chan).toBe(1)
    expect(talkBonus(empty, 'ploy', true).points.ploy).toBe(2)
    expect(talkBonus(empty, 'ploy', false)).toBe(empty)
    expect(talkBonus({ points: { chan: 100 }, gifted: {} }, 'chan', true).points.chan).toBe(100)
    expect(giveGift({ points: { ploy: 695 }, gifted: {} }, 'ploy', 'jasmine', day).friendship.points.ploy).toBe(700)
  })
  it('เซฟเก็บวันที่ให้ของและบทที่คุยล่าสุด; เซฟรุ่นก่อนไม่มีก็โหลดได้', () => {
    const g = createNewGame([], 'z01-farm', 0, 6, 1)
    g.gifted = { ploy: 4 }
    g.talk = { ploy: { day: 4, line: 'x' } }
    const back = validateSave(JSON.parse(JSON.stringify(toSave(g))))
    expect(back.state.gifted).toEqual({ ploy: 4 })
    expect(back.state.talk).toEqual({ ploy: { day: 4, line: 'x' } })
    const old = JSON.parse(JSON.stringify(toSave(createNewGame([], 'z01-farm', 0, 6, 1))))
    delete old.state.gifted
    delete old.state.talk
    expect(validateSave(old).state.gifted).toEqual({})
  })
})
