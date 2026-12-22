// เปลี่ยนชื่อรุ่น Honey Hill (docs/tasks/sys-rename-honey-hill.md ขั้น 1)
// ความสนิทและหัวใจเก็บด้วย id อยู่แล้ว เซฟเก่าไม่ต้องย้ายคะแนน — เทสต์นี้กันไม่ให้ใครเผลอเปลี่ยนไปใช้ชื่อเป็นกุญแจ
import { describe, expect, it } from 'vitest'
import { VILLAGER } from '../../src/data/town'
import { villagerByName } from '../../src/data/villagers'
import { ANIMAL_NAMES, CHILD_NAME_DEFAULT, RANDOM_NAMES, V4_NAME, v4Name, TOWN_NAME } from '../../src/data/names'
import { PLAYER_NAME_DEFAULT } from '../../src/data/gifts'
import { buyAnimal, createRanch, HORSE_NAME, type Ranch } from '../../src/sim/animals'
import { childName } from '../../src/sim/family'
import { cleanName, DOG_NAME_DEFAULT, DOG_NAME_LEGACY, readProfile } from '../../src/sim/profile'
import { loadAnySave, toSave } from '../../src/sim/save'
import { createNewGame } from '../../src/sim/state'
import { applyV4 } from '../../scripts/v4-names.mjs'

describe('ชื่อคนรุ่น Honey Hill', () => {
  it('id เดิม ชื่อใหม่ และชื่อเดิมยังค้นเจอคนเดียวกัน', () => {
    expect(VILLAGER.ploy.name).toBe('เอมมี่')
    expect(VILLAGER.ploy.legacyName).toBe('พลอย')
    expect(VILLAGER.kheng.name).toBe('ลุงวอลเตอร์')
    expect(villagerByName('พลอย')?.name).toBe('เอมมี่')
    expect(villagerByName('เอมมี่')?.name).toBe('เอมมี่')
  })

  it('เซฟเก่า: คะแนนความสนิทผูกกับ id จึงอยู่ครบหลังเปลี่ยนชื่อ', () => {
    const old = villagerByName('ลุงเข่ง')!
    const friendship: Record<string, number> = { [villagerByName('พลอย')!.id]: 120, [old.id]: 45 } // เซฟก่อนเปลี่ยนชื่อ
    expect(villagerByName('ลุงวอลเตอร์')!.id).toBe(old.id)
    expect(friendship[villagerByName('ลุงวอลเตอร์')!.id]).toBe(45)
    expect(friendship[villagerByName('เอมมี่')!.id]).toBe(120)
  })

  it('คนที่เจ้าของตั้งชื่อเพิ่ม (PROPOSAL_V4) และชื่อที่ไม่อยู่ในตารางคงเดิม', () => {
    expect(['ตาผัน', 'เฮียสำเภา', 'คราม'].map(v4Name)).toEqual(['ตาเฟร็ด', 'กัปตันแซม', 'บลู'])
    expect(v4Name('ใครก็ไม่รู้')).toBe('ใครก็ไม่รู้')
    expect(Object.values(V4_NAME)).not.toContain('')
    expect(TOWN_NAME).toBe('ฮันนี่ฮิลล์')
  })

  it('หมา: เกมใหม่ชื่อบิสกิต ชื่อที่ผู้เล่นตั้งเองคงไว้ เซฟเก่าที่ไม่มีชื่อหมายังเป็นข้าวตัง', () => {
    expect(DOG_NAME_DEFAULT).toBe('บิสกิต')
    const base = { player: 'ต้น', farm: 'ลมเย็น', birthday: { season: 'spring', day: 3 } }
    expect(readProfile({ ...base, dog: 'ถั่วแดง' })?.dog).toBe('ถั่วแดง')
    expect(readProfile({ ...base, dog: 'ข้าวตัง' })?.dog).toBe('ข้าวตัง')
    expect(readProfile(base)?.dog).toBe(DOG_NAME_LEGACY)
  })

  it('ชื่อตั้งต้นของผู้เล่น ลูก และสัตว์: ไม่ซ้ำชื่อชาวบ้าน ไม่ซ้ำกันเอง สั้นพอ', () => {
    const names = [PLAYER_NAME_DEFAULT, CHILD_NAME_DEFAULT, DOG_NAME_DEFAULT, HORSE_NAME, ...Object.values(ANIMAL_NAMES).flat().filter((n) => n !== HORSE_NAME)]
    expect(new Set(names).size).toBe(names.length)
    for (const n of names) {
      expect(cleanName(n)).toBe(n)
      expect(Object.values(VILLAGER).some((v) => v.name === n || v.name.endsWith(n)), n).toBe(false)
    }
    for (const n of Object.values(RANDOM_NAMES).flat()) expect(cleanName(n)).toBe(n)
  })

  it('สัตว์ใหม่ได้ชื่อจากรายการ ครบแล้วต่อเลข ไม่ซ้ำ · สัตว์ในเซฟเก่าคงชื่อเดิม', () => {
    let r: Ranch = { ...createRanch(), animals: [], level: { ...createRanch().level, coop: 2 } }
    for (let i = 0; i < 8; i++) {
      const b = buyAnimal(r, 'hen', 1e6)
      if (b.ok) r = b.ranch
    }
    expect(r.animals.map((a) => a.name)).toEqual([...ANIMAL_NAMES.hen, 'เพนนี 2', 'เฮนนี่ 2'])
    const old = JSON.parse(JSON.stringify(toSave({ ...createNewGame([], 'z01-farm', 0, 0, 1), ranch: { ...r, animals: [{ ...r.animals[0], name: 'ไก่ 1' }] } })))
    expect(loadAnySave(old).save.state.ranch.animals[0].name).toBe('ไก่ 1')
  })

  it('ลูกที่ยังไม่ได้ตั้งชื่อแสดงชื่อตั้งต้น ชื่อที่ตั้งเองคงไว้', () => {
    const kid = { news: 1, born: 5, name: '', heart: 0, played: -1 }
    expect(childName(kid)).toBe(CHILD_NAME_DEFAULT)
    expect(childName({ ...kid, name: 'ข้าวหอม' })).toBe('ข้าวหอม')
  })

  it('สคริปต์แก้ข้อมูลที่ดึงมา: ใช้ซ้ำได้ และแก้เฉพาะวลีเต็ม ไม่แตะคำสามัญ', () => {
    const once = applyV4('story.json', '"เช้าวันถัดมา ลุงเข่งเดินมาที่ท่า" "แสงตอนเช้า" "หินก้อนนี้" "who": "ลุงเข่ง"').text
    expect(once).toContain('ลุงวอลเตอร์เดินมาที่ท่า')
    expect(once).toContain('"who": "ลุงวอลเตอร์"')
    expect(once).toContain('แสงตอนเช้า')
    expect(once).toContain('หินก้อนนี้')
    expect(applyV4('story.json', once).text).toBe(once)
  })
})
