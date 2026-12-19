// สัตว์เลี้ยง (HARVEST_PLAN 7): วงจรถึงผลผลิตเกรดดี ป่วย-รักษา ผสมพันธุ์
import { describe, expect, it } from 'vitest'
import { PRODUCT_PRICE, SPECIES, type AnimalKind } from '../../src/data/animals'
import * as R from '../../src/sim/animals'

const DAY = 10
const night = (r: R.Ranch, weather: 'sun' | 'rain' = 'sun', tomorrow = DAY, hard = false) => R.ranchOvernight(r, { weather, tomorrow, hard })
const buy = (kind: AnimalKind, r = R.createRanch()) => {
  const b = R.buyAnimal(r, kind, 99_999)
  if (!b.ok) throw new Error(b.error)
  return b.ranch
}
const house = (k: AnimalKind) => SPECIES[k].house
/** ดูแลครบ 1 วัน: ให้อาหาร ลูบ แปรง ปล่อยออกแดด แล้วข้ามคืน */
const care = (r: R.Ranch, day = DAY) => {
  for (const a of r.animals) r = R.setOutside(R.brushAnimal(R.petAnimal(R.feedHouse(r, house(a.kind), 99).ranch, a.id), a.id), house(a.kind), true)
  return night(r, 'sun', day).ranch
}

describe('ซื้อ ขาย และความจุ', () => {
  it('ราคาตามแผน เงินไม่พอ/เต็มซื้อไม่ได้ ม้าไม่ขาย', () => {
    expect(R.buyAnimal(R.createRanch(), 'cow', 5500)).toMatchObject({ ok: true, money: 0 })
    expect(R.buyAnimal(R.createRanch(), 'cow', 5499)).toEqual({ ok: false, error: 'money' })
    expect(R.buyAnimal(R.createRanch(), 'horse', 99_999)).toEqual({ ok: false, error: 'not-sold' })
    let r = R.createRanch()
    for (let i = 0; i < 5; i++) r = buy('hen', r)
    expect(R.buyAnimal(r, 'hen', 99_999)).toEqual({ ok: false, error: 'room' })
    expect(R.buyAnimal({ ...r, level: { coop: 2, barn: 1 } }, 'hen', 99_999).ok).toBe(true)
    expect(new Set(r.animals.map((a) => a.id)).size).toBe(5)
  })
  it('วัวกับแกะใช้โรงนาร่วมกัน 10 ตัว', () => {
    let r = R.createRanch()
    for (let i = 0; i < 10; i++) r = buy(i % 2 ? 'cow' : 'sheep', r)
    expect(R.hasRoom(r, 'cow')).toBe(false)
    expect(R.hasRoom(r, 'hen')).toBe(true)
  })
  it('ขายคืนราคาตามหัวใจ; ตัวป่วยหรือท้องขายไม่ได้', () => {
    const r = buy('cow')
    expect(R.sellAnimal(r, 'a1')?.paid).toBe(2750)
    r.animals[0].heart = 10
    expect(R.sellAnimal(r, 'a1')).toMatchObject({ paid: 5500, ranch: { animals: [] } })
    expect(R.sellAnimal(R.breed(r, 'a1')!, 'a1')).toBeNull()
  })
})

describe('ผลผลิตและเกรด', () => {
  it('ไก่: ไข่ทุกเช้าเมื่อได้อาหารวันก่อน ไม่ให้ = ไม่มีไข่', () => {
    let r = night(buy('hen')).ranch
    const got = R.collect(r, 'a1')!
    expect(got.item).toBe('egg')
    expect(R.collect(got.ranch, 'a1')).toBeNull()
    r = night(got.ranch).ranch
    expect(R.collect(r, 'a1')).toBeNull()
  })
  it('แกะ: ขนทุก 7 วัน; ขนที่พร้อมแล้วไม่หายเมื่อยังไม่ตัด', () => {
    let r = buy('sheep')
    for (let d = 0; d < 6; d++) r = care(r)
    expect(r.animals[0].ready).toBe(false)
    r = care(care(r))
    expect(R.collect(r, 'a1')?.item).toMatch(/^wool/)
  })
  it('ดูแลครบวงจร: ไก่ วัว แกะ ถึงเกรดดีแล้วเกรดเยี่ยม; ชนะประกวดเป็นเกรดทอง', () => {
    for (const kind of ['hen', 'cow', 'sheep'] as const) {
      let r = buy(kind)
      let good = 0
      for (let d = 1; d <= 30 && R.grade(r.animals[0]) !== 'excellent'; d++) {
        r = care(r)
        if (!good && R.grade(r.animals[0]) === 'good') good = d
      }
      expect(good, kind).toBeGreaterThan(0)
      expect(R.grade(r.animals[0]), kind).toBe('excellent')
      expect(R.grade(R.winContest(r, 'a1').animals[0]), kind).toBe('gold')
    }
    expect([R.productItem('egg', 'excellent'), R.productItem('egg', 'gold'), R.productItem('milk', 'normal'), R.productItem('wool', 'good')]).toEqual(['egg', 'egg-gold', 'milk', 'wool-good'])
    expect(PRODUCT_PRICE.milk).toEqual({ normal: 90, good: 140, excellent: 190, gold: 280 })
  })
  it('ลูบและแปรงนับวันละครั้ง; รางอาหารแบ่งตามจำนวนที่มี', () => {
    let r = buy('cow', buy('cow'))
    r = R.petAnimal(R.petAnimal(r, 'a1'), 'a1')
    expect(r.animals[0].heart).toBe(0.2)
    r = night(r).ranch
    const f = R.feedHouse(r, 'barn', 1)
    expect(f.used).toBe(1)
    expect(f.ranch.animals.map((a) => a.fed)).toEqual([true, false])
  })
  it('ปล่อยกินหญ้าวันแดด = อิ่มโดยไม่ต้องให้อาหาร', () => {
    const r = night(buy('cow')).ranch
    const out = night(R.setOutside(r, 'barn', true)).ranch.animals[0]
    expect(out).toMatchObject({ hungryDays: 0, sickDays: 0, ready: true })
  })
})

describe('ป่วยและรักษา', () => {
  const starved = () => night(night(night(buy('cow')).ranch).ranch)
  it('หิว 2 วันหรือตากฝนป่วย ผลผลิตหยุด ยารักษาหาย', () => {
    const { ranch, night: n } = starved()
    expect(n.sick).toEqual(['a1'])
    const fed = night(R.feedHouse(ranch, 'barn', 1).ranch).ranch
    expect(fed.animals[0].productDays).toBe(ranch.animals[0].productDays)
    expect(R.cure(fed, 'a1').animals[0].sickDays).toBe(0)
    expect(night(R.setOutside(buy('sheep'), 'barn', true), 'rain').night.sick).toEqual(['a1'])
    expect(night(buy('sheep'), 'rain').night.sick).toEqual([]) // อยู่ในโรงนาไม่เป็นไร
  })
  it('โหมดง่าย: ป่วยเกิน 4 วันถูกรับไปรักษา 3 วัน กลับมาหายดี หัวใจ −3 ไม่ตาย', () => {
    let r = starved().ranch
    r.animals[0].heart = 9
    let day = 20
    let taken: string[] = []
    while (!taken.length) {
      const x = night(R.feedHouse(r, 'barn', 1).ranch, 'sun', ++day)
      r = x.ranch
      taken = x.night.taken
    }
    expect(day).toBe(24) // วันที่ 5 ของการป่วย
    expect(r.animals[0].awayUntil).toBe(27)
    expect(R.petAnimal(r, 'a1')).toEqual(r) // อยู่คอกรักษา ทำอะไรกับมันไม่ได้
    r = night(r, 'sun', 25).ranch
    r = night(r, 'sun', 26).ranch
    const back = night(r, 'sun', 27)
    expect(back.night.returned).toEqual(['a1'])
    expect(back.ranch.animals[0]).toMatchObject({ awayUntil: null, sickDays: 0, heart: 6 })
  })
  it('โหมดยาก: ไม่รักษาแล้วตาย', () => {
    let r = starved().ranch
    const died: string[] = []
    for (let d = 0; d < 6; d++) {
      const x = night(r, 'sun', DAY + d, true)
      r = x.ranch
      died.push(...x.night.died)
    }
    expect(died).toEqual(['a1'])
    expect(r.animals).toEqual([])
  })
})

describe('ขยายพันธุ์ ม้า หมา บ่อปลา', () => {
  it('ไข่ฟัก 3 วันเป็นลูกเจี๊ยบหัวใจ 3 โตใน 7 วัน', () => {
    let r = R.incubate(R.createRanch())!
    const born: string[] = []
    for (let d = 0; d < 3; d++) {
      const x = night(r)
      r = x.ranch
      born.push(...x.night.born)
    }
    expect(born).toEqual(['a1'])
    expect(r.animals[0]).toMatchObject({ kind: 'hen', heart: 3, age: 0 })
    expect(r.incubator).toEqual([])
    for (let d = 0; d < 6; d++) r = care(r)
    expect(R.isAdult(r.animals[0])).toBe(false)
    expect(R.isAdult(care(r).animals[0])).toBe(true)
  })
  it('ผสมพันธุ์: ท้อง 20 วัน ลูกโต 2 ระยะ ระยะละ 14 วัน; ลูกในท้องจองที่ในโรงนา', () => {
    let r = R.breed(buy('cow'), 'a1')!
    expect(R.occupancy(r, 'barn')).toBe(2)
    expect(R.breed(r, 'a1')).toBeNull()
    for (let d = 0; d < 19; d++) r = care(r)
    expect(r.animals).toHaveLength(1)
    r = care(r)
    expect(r.animals[1]).toMatchObject({ kind: 'cow', heart: 3, age: 0 })
    expect(r.animals[0].pregnant).toBeNull()
    for (let d = 0; d < 14; d++) r = care(r)
    expect(R.growthStage(r.animals[1])).toBe(1)
    for (let d = 0; d < 14; d++) r = care(r)
    expect(R.isAdult(r.animals[1])).toBe(true)
    expect(R.breed(buy('hen'), 'a1')).toBeNull()
  })
  it('ลมใต้: ฝากตัวเดียว โตใน 120 วัน ปล่อยหิวติดกันถูกเอาคืน', () => {
    let r = R.adoptHorse(R.createRanch())
    expect(R.adoptHorse(r)).toBe(r)
    let grown = r
    for (let d = 0; d < 120; d++) grown = care(grown)
    expect(R.isAdult(grown.animals[0])).toBe(true)
    let back = false
    for (let d = 0; d < 5; d++) {
      const x = night(r)
      r = x.ranch
      back ||= x.night.horseReturned
    }
    expect(back).toBe(true)
    expect(r.animals).toEqual([])
  })
  it('ข้าวตังเล่นได้วันละครั้ง; ปลาเพิ่มเมื่อให้อาหาร ครบ 50 มีเหตุการณ์ครั้งเดียว', () => {
    let r = R.playWithDog(R.playWithDog(R.createRanch()))
    expect(r.dog.heart).toBe(0.2)
    r = R.addFish(r)
    expect(night(R.feedFish(r)).ranch.pond.fish).toBe(1)
    r = { ...r, pond: { ...r.pond, fish: 46 } }
    expect(night(r).ranch.pond.fish).toBe(46)
    const x = night(R.feedFish(r))
    expect(x.ranch.pond.fish).toBe(51)
    expect(x.night.pondEvent).toBe(true)
    expect(night(x.ranch).night.pondEvent).toBe(false)
  })
  it('ไม่แก้สถานะเดิม และเก็บลงเซฟเป็น JSON ได้', () => {
    const r = buy('cow', buy('hen'))
    const copy = structuredClone(r)
    care(r)
    expect(r).toEqual(copy)
    expect(JSON.parse(JSON.stringify(r))).toEqual(r)
  })
})
