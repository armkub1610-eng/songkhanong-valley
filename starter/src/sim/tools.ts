// ระดับเครื่องมือ ความชำนาญ การชาร์จ บัวรดน้ำ ช่างบูรณ์ และเครื่องแปรรูป (HARVEST_PLAN 5.3, 7)
import { CAN_CAPACITY, LEVEL_NAME, MACHINE_COST, MACHINES, MAX_LEVEL, PATTERN, SKILL_PER_USE, UPGRADE, UPGRADE_DAYS, type LevelTool, type Machine, type MineId } from '../data/gather'
import { baseItem, ITEMS } from '../data/items'
import type { Ranch } from './animals'
import { cellId, cellOf, isTillable } from './field'
import { addTool, removeTool, type Inventory, type Stack } from './inventory'

export interface ToolState {
  level: number
  /** ความชำนาญ 0–100 ครบแล้วอัปเกรดได้ */
  skill: number
}
/** ความคืบหน้าของงานเก็บเกี่ยวนอกไร่ (เฟส 8) */
export interface Gather {
  tools: Record<LevelTool, ToolState>
  /** น้ำที่เหลือในบัว */
  water: number
  /** เครื่องมือที่ฝากช่างบูรณ์ */
  job: { tool: LevelTool; done: number } | null
  machines: Machine[]
  /** ชั้นลึกสุดที่เคยลง (แยกแต่ละเหมือง) */
  mine: Record<MineId, number>
  /** สมุดปลา: จำนวนที่จับได้และขนาดใหญ่สุด 0–2 */
  fish: Record<string, { count: number; best: number }>
  /** จุดของป่าที่เก็บไปแล้ววันนี้ ("โซน:ลำดับ") */
  forage: { day: number; taken: string[] }
}
const LEVEL_TOOLS = Object.keys(MAX_LEVEL) as LevelTool[]
export const isLevelTool = (id: string): id is LevelTool => Object.hasOwn(MAX_LEVEL, id)

export const createGather = (): Gather => ({
  tools: Object.fromEntries(LEVEL_TOOLS.map((t) => [t, { level: 1, skill: 0 }])) as Record<LevelTool, ToolState>,
  water: CAN_CAPACITY[1],
  job: null,
  machines: [],
  mine: { yard: 0, tide: 0 },
  fish: {},
  forage: { day: -1, taken: [] },
})

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const clampInt = (v: unknown, lo: number, hi: number, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : fallback)
/** อ่านจากเซฟ: ส่วนที่ขาดหรือเสียใช้ค่าเริ่มต้น */
export function readGather(raw: unknown): Gather {
  const g = createGather()
  if (!isObj(raw)) return g
  const tools = isObj(raw.tools) ? raw.tools : {}
  for (const t of LEVEL_TOOLS) {
    const s = tools[t]
    if (isObj(s)) g.tools[t] = { level: clampInt(s.level, 1, MAX_LEVEL[t], 1), skill: clampInt(s.skill, 0, 100, 0) }
  }
  g.water = clampInt(raw.water, 0, canCapacity(g), canCapacity(g))
  if (isObj(raw.job) && isLevelTool(String(raw.job.tool)) && typeof raw.job.done === 'number') g.job = { tool: raw.job.tool as LevelTool, done: raw.job.done }
  if (Array.isArray(raw.machines)) g.machines = (Object.keys(MACHINES) as Machine[]).filter((m) => (raw.machines as unknown[]).includes(m))
  if (isObj(raw.mine)) g.mine = { yard: clampInt(raw.mine.yard, 0, 30, 0), tide: clampInt(raw.mine.tide, 0, 30, 0) }
  if (isObj(raw.fish)) for (const [id, f] of Object.entries(raw.fish)) if (isObj(f)) g.fish[id] = { count: clampInt(f.count, 0, 1e6, 0), best: clampInt(f.best, 0, 2, 0) }
  if (isObj(raw.forage) && Array.isArray(raw.forage.taken)) g.forage = { day: clampInt(raw.forage.day, -1, 1e6, -1), taken: raw.forage.taken.filter((x): x is string => typeof x === 'string') }
  return g
}

// ---------- ใช้เครื่องมือ ----------
export const levelOf = (g: Gather, tool: string): number => (isLevelTool(tool) ? g.tools[tool].level : 1)
export const canCapacity = (g: Gather): number => CAN_CAPACITY[g.tools.can.level]
export const refill = (g: Gather): Gather => ({ ...g, water: canCapacity(g) })
export function practice(g: Gather, tool: string): Gather {
  if (!isLevelTool(tool) || g.tools[tool].level >= MAX_LEVEL[tool]) return g
  const t = g.tools[tool]
  return { ...g, tools: { ...g.tools, [tool]: { ...t, skill: Math.min(100, t.skill + SKILL_PER_USE) } } }
}
/** ขนาดพื้นที่ [กว้าง, ลึก] ของการชาร์จระดับ charge */
export const patternOf = (tool: string, charge: number): readonly [number, number] => (tool in PATTERN ? PATTERN[tool as keyof typeof PATTERN][Math.max(1, Math.min(5, charge)) - 1] : [1, 1])

/** ทิศที่หันหน้า ปัดเป็น 4 ทิศ (heading 0 = +Z) */
export const cardinal = (heading: number): [dx: number, dz: number] => {
  const x = Math.sin(heading)
  const z = Math.cos(heading)
  return Math.abs(x) > Math.abs(z) ? [Math.sign(x), 0] : [0, Math.sign(z) || 1]
}
/** ช่องในไร่ตารางที่โดนเครื่องมือ: เริ่มที่ช่องเป้า ลึกไปตามทิศที่หัน กว้างออกสองข้าง */
export function areaCells(id: string, dir: [number, number], [across, forward]: readonly [number, number]): string[] {
  const c = cellOf(id)
  if (!c) return [id]
  const out: string[] = []
  const half = (across - 1) / 2
  for (let f = 0; f < forward; f++)
    for (let a = -half; a <= half; a++) {
      const col = c.col + dir[0] * f + dir[1] * a
      const row = c.row + dir[1] * f + dir[0] * a
      if (isTillable(col, row)) out.push(cellId(col, row))
    }
  return out
}

// ---------- ช่างบูรณ์ ----------
export type UpgradeError = 'max' | 'busy' | 'skill' | 'ore' | 'money' | 'missing'
export const UPGRADE_ERROR_TEXT: Record<UpgradeError, string> = {
  max: 'ชิ้นนี้ดีที่สุดแล้ว',
  busy: 'ช่างบูรณ์ทำได้ทีละชิ้น รอชิ้นที่ฝากไว้ก่อน',
  skill: 'ยังใช้ไม่ชำนาญพอ ใช้บ่อย ๆ ให้ครบ 100% ก่อน',
  ore: 'ยังไม่มีแร่ที่ต้องใช้ในกระเป๋า',
  money: 'เงินไม่พอ',
  missing: 'ต้องพกเครื่องมือชิ้นนั้นมาด้วย',
}
export const upgradeCost = (g: Gather, tool: LevelTool) => (g.tools[tool].level < MAX_LEVEL[tool] ? UPGRADE[g.tools[tool].level - 1] : null)
export const countItem = (inv: Inventory, id: string): number => [inv.handItem, ...inv.items].reduce((n, s) => n + (s?.id === id ? s.count : 0), 0)
/** หยิบของออกจากกระเป๋าหรือมือ (ผู้เรียกตรวจจำนวนก่อน) */
export function takeItem(inv: Inventory, id: string, count: number): Inventory {
  let left = count
  const cut = (s: Stack | null): Stack | null => {
    if (!s || s.id !== id || left <= 0) return s
    const n = Math.min(left, s.count)
    left -= n
    return s.count > n ? { ...s, count: s.count - n } : null
  }
  const items = inv.items.map(cut)
  return { ...inv, items, handItem: cut(inv.handItem) }
}
const carries = (inv: Inventory, tool: string) => inv.handTool === tool || inv.tools.includes(tool)
export function startUpgrade(g: Gather, inv: Inventory, money: number, tool: LevelTool, today: number): { ok: true; gather: Gather; inv: Inventory; money: number } | { ok: false; error: UpgradeError } {
  const cost = upgradeCost(g, tool)
  if (!cost) return { ok: false, error: 'max' }
  if (g.job) return { ok: false, error: 'busy' }
  if (!carries(inv, tool)) return { ok: false, error: 'missing' }
  if (g.tools[tool].skill < 100) return { ok: false, error: 'skill' }
  if (countItem(inv, cost.ore) < 1) return { ok: false, error: 'ore' }
  if (money < cost.fee) return { ok: false, error: 'money' }
  return { ok: true, money: money - cost.fee, inv: removeTool(takeItem(inv, cost.ore, 1), tool).inv, gather: { ...g, job: { tool, done: today + UPGRADE_DAYS } } }
}
/** เช้าวันใหม่: งานเสร็จแล้วได้เครื่องมือคืน (เข้าตัว ถ้าช่องเต็มเก็บในหีบ) */
export function gatherOvernight(g: Gather, inv: Inventory, chest: string[], tomorrow: number): { gather: Gather; inv: Inventory; chest: string[]; done: { tool: LevelTool; level: number } | null } {
  if (!g.job || g.job.done > tomorrow) return { gather: g, inv, chest, done: null }
  const { tool } = g.job
  const level = Math.min(MAX_LEVEL[tool], g.tools[tool].level + 1)
  let gather: Gather = { ...g, job: null, tools: { ...g.tools, [tool]: { level, skill: 0 } } }
  if (tool === 'can') gather = refill(gather)
  const back = addTool(inv, tool)
  return { gather, inv: back.inv, chest: back.ok ? chest : [...chest, tool], done: { tool, level } }
}
export const levelName = (tool: string, level: number): string => (tool === 'rod' ? `ระดับ ${level}` : LEVEL_NAME[level])

// ---------- เครื่องแปรรูป ----------
export type MachineError = 'owned' | 'house' | 'ore' | 'money'
export const MACHINE_ERROR_TEXT: Record<MachineError, string> = { owned: 'มีเครื่องนี้แล้ว', house: 'ต้องขยายเล้าหรือโรงนากับช่างโต้งก่อน', ore: 'ต้องมีแร่เกล็ดน้ำ 1 ก้อน (เหมืองน้ำลด ฤดูหนาว)', money: 'เงินไม่พอ' }
export function buyMachine(g: Gather, inv: Inventory, ranch: Ranch, money: number, id: Machine): { ok: true; gather: Gather; inv: Inventory; money: number } | { ok: false; error: MachineError } {
  if (g.machines.includes(id)) return { ok: false, error: 'owned' }
  if (ranch.level[MACHINES[id].house] < 2) return { ok: false, error: 'house' }
  if (countItem(inv, MACHINE_COST.ore) < MACHINE_COST.count) return { ok: false, error: 'ore' }
  if (money < MACHINE_COST.money) return { ok: false, error: 'money' }
  return { ok: true, money: money - MACHINE_COST.money, inv: takeItem(inv, MACHINE_COST.ore, MACHINE_COST.count), gather: { ...g, machines: [...g.machines, id] } }
}
/** แปรรูปของในมือและกระเป๋าทั้งหมดที่เครื่องนี้รับ เกรดเดิม (ช่องเดิม จึงไม่ล้น) */
export function process(inv: Inventory, id: Machine): { inv: Inventory; made: number } {
  let made = 0
  const turn = (s: Stack | null): Stack | null => {
    if (!s || ITEMS[s.id]?.kind !== 'product' || baseItem(s.id) !== MACHINES[id].from) return s
    made += s.count
    return { ...s, id: s.id.replace(MACHINES[id].from, id) }
  }
  const next = { ...inv, items: inv.items.map(turn), handItem: turn(inv.handItem) }
  return { inv: next, made }
}
