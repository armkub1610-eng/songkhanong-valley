// ลูก: ตั้งชื่อ เล่นด้วยวันละครั้ง — กติกาใน sim/family
import { CHILD } from '../data/story'
import { childName, childStage, nameChild, playWithChild, type ChildStage, type FamilyNight } from '../sim/family'
import { el } from '../ui/icons'
import type { Ctx } from './ctx'

const STAGE: Record<ChildStage, string> = { expecting: 'ใกล้คลอด', baby: 'วัยแบเบาะ', crawl: 'คลานได้แล้ว', walk: 'เดินได้แล้ว' }

export function createFamilyScreens(c: Ctx) {
  const child = () => c.state().life.family.child
  const openChild = () =>
    c.open('child', child()?.born == null ? 'ลูก' : childName(child()), (body) => {
      const s = c.state()
      const kid = child()
      if (!kid) return
      const day = s.clock.dayIndex
      body.append(c.note(`${STAGE[childStage(kid, day)]}${kid.born === null ? '' : ` · อายุ ${day - kid.born} วัน`} · หัวใจ ${kid.heart}/${CHILD.heartMax}`, 'child-stage'))
      if (kid.born === null) return
      const name = el('input', { type: 'text', maxLength: 12, value: childName(kid), testid: 'child-name' })
      name.setAttribute('aria-label', 'ชื่อลูก')
      name.addEventListener('change', () => {
        c.adopt(nameChild(c.state(), name.value))
        openChild()
      })
      body.append(el('label', {}, ['ชื่อ', name]))
      const played = kid.played === day
      body.append(
        c.row([
          c.button(played ? 'วันนี้เล่นแล้ว' : 'เล่นด้วยกัน', 'child-play', () => {
            const g = playWithChild(c.state())
            if (!g) {
              c.bad()
              return c.toast('เล่นได้วันละครั้ง')
            }
            c.adopt(g)
            c.good()
            c.toast(`หัวใจ ${g.life.family.child!.heart}/${CHILD.heartMax}`)
            openChild()
          }),
        ]),
      )
    })
  const NEWS: Partial<Record<NonNullable<FamilyNight['child']>, string>> = { news: 'กำลังจะมีลูก', born: 'ลูกเกิดแล้ว ตั้งชื่อได้เลย', crawl: 'ลูกคลานได้แล้ว', walk: 'ลูกเดินได้แล้ว' }
  const morningNote = (n: FamilyNight): string => (n.child && NEWS[n.child] ? ` · ${NEWS[n.child]}` : '')
  /** ลูกคลอดแล้ว เล่นหรือเปลี่ยนชื่อได้ */
  const hasChild = () => child()?.born != null
  return { openChild, hasChild, morningNote }
}
