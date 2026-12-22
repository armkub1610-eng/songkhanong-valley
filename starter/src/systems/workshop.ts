// ขายแร่ให้คนเฝ้าเหมือง และขุดพื้นเหมืองหาของซ่อน — กติกาใน sim/workshop
import { ORES } from '../data/gather'
import { VILLAGER } from '../data/town'
import { itemName } from '../data/items'
import { mineLayout } from '../sim/mine'
import type { ZoneData } from '../world/types'
import { countItem } from '../sim/tools'
import { digCells, digFloor, orePrice, sellOres } from '../sim/workshop'
import type { Ctx } from './ctx'

type MineRef = NonNullable<ZoneData['mine']>

export function createWorkshopScreens(c: Ctx) {
  /** ปุ่มขายแร่หน้าปากเหมือง (back = กลับหน้าเหมือง) */
  const openOres = (back: () => void) =>
    c.open('ores', `${VILLAGER.hin.name} · รับซื้อแร่`, (body) => {
      const s = c.state()
      const have = ORES.filter((o) => countItem(s.inventory, o.id) > 0)
      for (const o of have) body.append(c.note(`${itemName(o.id)} ${countItem(s.inventory, o.id)} ก้อน · ก้อนละ ${orePrice(o.id).toLocaleString('en-US')}`, `ore-${o.id}`))
      if (!have.length) body.append(c.note('ไม่มีแร่ในกระเป๋า', 'ore-none'))
      const total = sellOres(s.inventory)
      const sell = c.button(`ขายทั้งหมด ${total.paid.toLocaleString('en-US')} เหรียญ`, 'ore-sell', () => {
        const now = c.state()
        const r = sellOres(now.inventory)
        c.adopt({ ...now, inventory: r.inv, money: now.money + r.paid })
        c.good()
        c.toast(`ขายแร่ ${r.sold} ก้อน ได้ ${r.paid.toLocaleString('en-US')} เหรียญ`)
        openOres(back)
      })
      body.append(c.row([...(have.length ? [sell] : []), c.button('กลับ', 'ore-back', back)]))
    })
  return { openOres }
}

/** ช่องพื้นที่ขุดได้ซึ่งใกล้จุดนี้ที่สุด (ในระยะ reach) */
export function digCellNear(mine: MineRef, x: number, z: number, reach: number): [number, number] | null {
  let best: [number, number] | null = null
  let bestD = reach
  for (const cell of digCells(mineLayout(mine.level, mine.seed))) {
    const d = Math.hypot(cell[0] - x, cell[1] - z)
    if (d <= bestD) [best, bestD] = [cell, d]
  }
  return best
}
export const digFind = (mine: MineRef, cell: [number, number]): string | null => digFloor(mine.id, mine.level, mine.seed, cell)
/** ทุกช่องที่ขุดได้ของชั้นนี้และของที่ซ่อน (ดีบัก/เทสต์) */
export const digSpots = (mine: MineRef) => digCells(mineLayout(mine.level, mine.seed)).map((at) => ({ at, found: digFind(mine, at) }))
