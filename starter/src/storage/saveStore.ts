// ที่เก็บเซฟใน IndexedDB — ใช้ฐานข้อมูลเดียวกับเกมต้นฉบับ ("songkhanong" / "slots") เพื่ออ่านเซฟรุ่น 2 ได้
// คีย์ของต้นฉบับ: 1, 2, 3 (ข้อความ JSON รุ่น 1–2) — ของเรา: "v3-1".."v3-3", "v3-auto" และสำรอง "v2-backup-<ช่อง>"
import { loadAnySave, toSave, type SaveV3 } from '../sim/save'
import type { GameState } from '../sim/state'

export const SLOTS = [1, 2, 3] as const
export type SlotId = (typeof SLOTS)[number] | 'auto'

const DB = 'songkhanong'
const STORE = 'slots'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await open()
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const t = db.transaction(STORE, mode)
      const req = run(t.objectStore(STORE))
      t.oncomplete = () => resolve(req ? req.result : undefined)
      t.onabort = t.onerror = () => reject(t.error)
    })
  } finally {
    db.close()
  }
}

const key = (slot: SlotId) => `v3-${slot}`

export interface SlotInfo {
  slot: SlotId
  save: SaveV3 | null
  /** มีเซฟรุ่น 1–2 ของเกมต้นฉบับในช่องนี้ที่ยังไม่ได้ย้าย */
  legacy: boolean
  error?: string
}

export async function writeSlot(slot: SlotId, state: GameState, v2?: Record<string, unknown>): Promise<SaveV3> {
  const save = toSave(state, v2)
  await tx('readwrite', (s) => s.put(JSON.stringify(save), key(slot)))
  return save
}

/** อ่านช่องเซฟ: ถ้ามีเฉพาะเซฟเดิมรุ่น 1–2 จะย้ายเป็นรุ่น 3 ให้ โดยสำรองของเดิมไว้ก่อนและไม่แตะคีย์เดิม */
export async function readSlot(slot: SlotId): Promise<SlotInfo> {
  try {
    const mine = await tx<string>('readonly', (s) => s.get(key(slot)) as IDBRequest<string>)
    if (mine) return { slot, save: loadAnySave(mine).save, legacy: false }
    if (slot === 'auto') return { slot, save: null, legacy: false }
    const old = await tx<string>('readonly', (s) => s.get(slot) as IDBRequest<string>)
    if (!old) return { slot, save: null, legacy: false }
    const { save } = loadAnySave(old)
    await tx('readwrite', (s) => {
      s.put(old, `v2-backup-${slot}`) // สำรองก่อนย้าย
      s.put(JSON.stringify(save), key(slot))
    })
    return { slot, save, legacy: true }
  } catch (err) {
    return { slot, save: null, legacy: false, error: err instanceof Error ? err.message : String(err) }
  }
}

export async function listSlots(): Promise<SlotInfo[]> {
  return Promise.all([...SLOTS, 'auto' as const].map(readSlot))
}

/** ส่งออก/นำเข้าไฟล์เซฟ (ข้อความ JSON) */
export const exportSave = (save: SaveV3): string => JSON.stringify(save, null, 1)
export const importSave = (text: string): SaveV3 => loadAnySave(text).save
