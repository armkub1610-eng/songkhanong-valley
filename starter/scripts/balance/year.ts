// รายงานปีแรก: เงิน พลัง ราคา (อ่านอย่างเดียว ไม่แก้ตัวเลขเกม) — npm run balance -- year
import { CALENDAR } from '../../src/data/calendar'
import { CROPS } from '../../src/data/crops'
import { SPECIES, RANCH_PRICE } from '../../src/data/animals'
import { EXTRA_BUILDS, WOOD } from '../../src/data/home'
import { ITEMS, SEEDS_PER_POUCH } from '../../src/data/items'
import { WINE, WINE_GRADES } from '../../src/data/wine'
import { median, PLAYERS, SEEDS, simulate } from './sim'

const n = (x: number) => Math.round(x).toLocaleString('en-US')
const S = ['ใบไม้ผลิ', 'ร้อน', 'ใบไม้ร่วง', 'หนาว']
const D = CALENDAR.daysPerSeason

export function yearReport(): string {
  const out: string[] = []
  const table = (head: string[], rows: (string | number)[][]) => out.push(`| ${head.join(' | ')} |`, `|${head.map(() => '---|').join('')}`, ...rows.map((r) => `| ${r.join(' | ')} |`), '')
  const all = PLAYERS.map((p) => ({ p, runs: SEEDS.map((s) => simulate(p, s, 1)) }))

  out.push('### เงินปีแรก (ค่ากลาง 9 seed)', '')
  const at = (runs: (typeof all)[number]['runs'], f: (r: (typeof runs)[number]) => number) => n(median(runs.map(f)))
  table(['', ...all.map((a) => a.p.name)], [
    ...S.map((name, i) => [`รายได้ ${name}`, ...all.map((a) => at(a.runs, (r) => r.income[i]))]),
    ['รายได้ทั้งปี', ...all.map((a) => at(a.runs, (r) => r.income.reduce((x, y) => x + y, 0)))],
    ...[7, 14, 30, 60, 90, 120].map((d) => [`เงินในมือวันที่ ${d}`, ...all.map((a) => at(a.runs, (r) => r.daily[d - 1].money))]),
    ['เงินต่ำสุดหลังวันที่ 10', ...all.map((a) => at(a.runs, (r) => Math.min(...r.daily.slice(10).map((x) => x.money))))],
    ['วันที่เงินต่ำกว่า 100', ...all.map((a) => at(a.runs, (r) => r.daily.filter((x) => x.money < 100).length))],
    ...(['crop', 'animal', 'fish', 'forage', 'ore'] as const).map((k) => [`จาก${{ crop: 'พืช', animal: 'สัตว์', fish: 'ปลา', forage: 'ของป่า', ore: 'แร่' }[k]}`, ...all.map((a) => at(a.runs, (r) => r.by[k]))]),
  ])

  out.push('### พลังปีแรก (เฉพาะวันที่ออกทำงาน)', '')
  const days = (r: (typeof all)[number]['runs'][number], i: number) => r.daily.slice(i * D, (i + 1) * D).filter((x) => x.worked)
  table(['', ...all.map((a) => a.p.name)], S.flatMap((name, i) => [
    [`${name}: พลังเหลือก่อนนอน`, ...all.map((a) => `${at(a.runs, (r) => median(days(r, i).map((x) => (100 * x.energy) / x.max)))}%`)],
    [`${name}: วันที่พลังเกือบหมด (≤5)`, ...all.map((a) => `${at(a.runs, (r) => days(r, i).filter((x) => x.energy <= 5).length)}/${D}`)],
    [`${name}: เวลาทำงานที่เหลือ`, ...all.map((a) => `${at(a.runs, (r) => median(days(r, i).map((x) => (100 * Math.max(0, x.time)) / a.p.work)))}%`)],
  ]))

  out.push('### กำไรพืชต่อช่องต่อฤดู (ปลูกวันที่ 1 รดทุกวัน)', '')
  const crops = CROPS.filter((c) => c.sell && c.kind === 'crop').map((c) => {
    const nights = c.greenhouseOnly ? D * 4 : D - 1
    const seed = c.seedPrice / SEEDS_PER_POUCH
    // เก็บครั้งเดียว = ปลูกซ้ำทั้งฤดู; เก็บซ้ำ = เมล็ดเดียว
    const times = c.regrowDays ? 1 + Math.floor((nights - c.growDays) / c.regrowDays) : Math.floor(nights / c.growDays)
    const profit = times * c.sell! - (c.regrowDays ? 1 : times) * seed
    return { c, times, profit, perDay: profit / nights }
  })
  table(['พืช', 'ฤดู', 'เมล็ด/ซอง', 'ขาย', 'เก็บได้', 'กำไรต่อช่อง', 'กำไรต่อช่องต่อวัน'],
    crops.sort((a, b) => b.perDay - a.perDay).map(({ c, times, profit, perDay }) => [c.name, c.greenhouseOnly ? 'เรือนกระจก' : S[['spring', 'summer', 'autumn', 'winter'].indexOf(c.seasons[0])], c.seedPrice, c.sell!, times, n(profit), perDay.toFixed(1)]))

  out.push('### คืนทุนของชิ้นใหญ่', '')
  const cellar = EXTRA_BUILDS[0]
  const cost = cellar.money + (cellar.wood / WOOD.pack) * WOOD.pack * WOOD.price
  const grapes = WINE.grapes * ITEMS.grape.sell!
  table(['ของ', 'ลงทุน', 'กำไรเพิ่ม', 'คืนทุน'], [
    ...WINE_GRADES.map((g) => {
      const add = g.sell - grapes
      const week = add * WINE.barrels
      return [`ห้องบ่ม ขาย${g.name}`, n(cost), `${n(add)}/ขวด · ${n(week)}/${WINE.days} วัน (3 ถัง)`, `${n((cost / week) * WINE.days + g.from)} วัน`]
    }),
    ...(['hen', 'cow', 'sheep'] as const).flatMap((k) =>
      (['normal', 'good'] as const).flatMap((grade) => {
        if (k === 'hen' && grade === 'good') return [] // ไข่มีแค่ธรรมดากับทอง
        const s = SPECIES[k]
        const feed = s.feed === 'chickenfeed' ? RANCH_PRICE.chickenfeed : RANCH_PRICE.hay
        const day = ITEMS[grade === 'normal' ? s.product! : `${s.product}-${grade}`].sell! / s.every!
        const back = (net: number) => (net > 0 ? `${n(s.price! / net)} วัน` : 'ไม่คืนทุน')
        const name = `${s.name} เกรด${grade === 'normal' ? 'ธรรมดา' : 'ดี'}`
        return [
          [`${name} (ให้อาหารทุกวัน)`, n(s.price!), `${(day - feed).toFixed(0)}/วัน`, back(day - feed)],
          ...(k === 'hen' ? [] : [[`${name} (ปล่อยกินหญ้า)`, n(s.price!), `${day.toFixed(0)}/วัน`, back(day)]]),
        ]
      }),
    ),
  ])
  return out.join('\n')
}
