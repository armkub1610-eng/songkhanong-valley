// หน้าห้องบ่มไวน์และถังโอ๊ก — กติกาใน sim/wine
import { WINE } from '../data/wine'
import { barrelState, bottleBarrel, fillBarrel, rackList, takeBottle, wineOf } from '../sim/wine'
import { countItem } from '../sim/tools'
import type { Ctx } from './ctx'

export function createWineScreens(c: Ctx, changed: () => void) {
  const today = () => c.state().clock.dayIndex
  /** กดที่ถัง: ว่าง = ใส่องุ่น · ได้ที่แล้ว = เก็บขวดเข้าห้องบ่ม · กำลังหมัก = บอกวันที่เหลือ */
  const useBarrel = (i: number) => {
    const s = c.state()
    const b = barrelState(s.home, i, today())
    if (b.state === 'aging') return c.toast(`กำลังหมัก อีก ${b.left} วัน`)
    if (b.state === 'ready') {
      c.adopt({ ...s, home: bottleBarrel(s.home, i, today())! })
      c.toast('ได้ไวน์ 1 ขวด เก็บในห้องบ่มแล้ว')
    } else {
      const r = fillBarrel(s.home, s.inventory, i, today())
      if (!r) {
        c.bad()
        return c.toast(`ต้องมีองุ่น ${WINE.grapes} (มี ${countItem(s.inventory, 'grape')})`)
      }
      c.adopt({ ...s, home: r.home, inventory: r.inv })
      c.toast(`เริ่มหมัก อีก ${WINE.days} วันได้ไวน์ 1 ขวด`)
    }
    c.good()
    changed()
  }
  const openCellar = () =>
    c.open('cellar', 'ห้องบ่มไวน์', (body) => {
      const s = c.state()
      body.append(c.note(`องุ่นในกระเป๋า ${countItem(s.inventory, 'grape')} · องุ่น ${WINE.grapes} ได้ไวน์ 1 ขวดใน ${WINE.days} วัน`, 'cellar-grapes'))
      body.append(
        c.row(
          wineOf(s.home).barrels.map((_, i) => {
            const b = barrelState(s.home, i, today())
            const text = b.state === 'empty' ? 'ใส่องุ่น' : b.state === 'aging' ? `อีก ${b.left} วัน` : 'เก็บขวด'
            return c.button(`ถัง ${i + 1} · ${text}`, `barrel-${i}`, () => {
              useBarrel(i)
              openCellar()
            })
          }),
        ),
      )
      const rack = rackList(s.home, today())
      if (!rack.length) return void body.append(c.note('ยังไม่มีไวน์บนชั้น', 'rack-empty'))
      for (const r of rack) body.append(c.note(`${r.grade.name} ${r.count} ขวด · ขาย ${r.grade.sell.toLocaleString('en-US')}${r.next === null ? '' : ` · อีก ${r.next} วันราคาขึ้น`}`, `rack-${r.grade.id}`))
      body.append(
        c.row(
          rack.map((r) =>
            c.button(`หยิบ${r.grade.name}`, `take-${r.grade.id}`, () => {
              const now = c.state()
              const t = takeBottle(now.home, now.inventory, r.grade.id, today())
              if (!t) {
                c.bad()
                return c.toast('กระเป๋าเต็ม')
              }
              c.adopt({ ...now, home: t.home, inventory: t.inv })
              c.good()
              openCellar()
            }),
          ),
        ),
      )
    })
  return { openCellar, useBarrel }
}
