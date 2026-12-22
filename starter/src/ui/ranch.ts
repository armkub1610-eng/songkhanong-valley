// สมุดคอก: รายชื่อสัตว์ อาหารและยา การ์ดรายตัว — รับข้อมูลที่คำนวณแล้ว ไม่แตะสถานะเกม
import { ANIMAL_HEART, SPECIES } from '../data/animals'
import { animalNeed, isAdult, isAway, type Animal } from '../sim/animals'
import { el } from './icons'

export const NEED_TEXT = { sick: 'ป่วย ต้องใช้ยา', collect: 'เก็บผลผลิตได้', feed: 'ยังไม่ได้กิน', pet: 'ยังไม่ได้ลูบ', none: 'สบายดี' } as const

export function animalStatus(a: Animal): string {
  if (isAway(a)) return 'อยู่คอกรักษา'
  return a.pregnant !== null ? `ตั้งท้อง ${a.pregnant} วัน · ${NEED_TEXT[animalNeed(a)]}` : NEED_TEXT[animalNeed(a)]
}
export const heartText = (heart: number) => `♥ ${heart}/${ANIMAL_HEART.max}`

export function renderAnimals(body: HTMLElement, animals: Animal[], icon: (a: Animal) => string, onPick: (id: string) => void): void {
  if (!animals.length) return body.append(el('p', { textContent: 'ยังไม่มีสัตว์ · ซื้อไก่ที่เล้าไบรอัน วัวและแกะที่คอกเดซี่ ในทุ่งโคลเวอร์' }))
  body.append(
    el(
      'div',
      { className: 'people-grid', testid: 'animal-list' },
      animals.map((a) => {
        const b = el('button', { type: 'button', className: 'people-card', testid: `animal-${a.id}` }, [
          el('img', { src: icon(a), alt: '', className: 'hud-pic' }),
          el('span', {}, [el('b', { textContent: a.name }), el('small', { textContent: `${heartText(a.heart)} · ${animalStatus(a)}` })]),
        ])
        b.dataset.met = '1'
        b.addEventListener('click', () => onPick(a.id))
        return b
      }),
    ),
  )
}

/** ปุ่มทำงานหนึ่งแถว: ปุ่มที่ทำไม่ได้ยังกดได้เพื่อบอกเหตุผล */
export function actionRow(buttons: { id: string; label: string; run: () => void }[]): HTMLElement {
  return el(
    'div',
    { className: 'hud-panel-row' },
    buttons.map((x) => {
      const b = el('button', { type: 'button', textContent: x.label, testid: x.id })
      b.addEventListener('click', x.run)
      return b
    }),
  )
}

export const ageText = (a: Animal) => (isAdult(a) ? 'โตเต็มวัย' : `ยังเด็ก · อีก ${SPECIES[a.kind].growDays.reduce((n, d) => n + d, 0) - a.age} วันโต`)
