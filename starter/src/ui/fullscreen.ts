// ปุ่มเต็มจอ: ซ่อนแถบของเบราว์เซอร์ และล็อกจอแนวนอนถ้าเครื่องยอม (iPhone ไม่มี API นี้ จึงไม่แสดงปุ่ม ใช้ "เพิ่มไปยังหน้าจอโฮม" แทน)
import { el } from './icons'

export function fullscreenButton(className = ''): HTMLButtonElement | null {
  const root = document.documentElement
  if (!document.fullscreenEnabled || !root.requestFullscreen) return null
  const b = el('button', { type: 'button', className, testid: 'fullscreen' })
  const label = () => (b.textContent = document.fullscreenElement ? 'ออกจากเต็มจอ' : 'เล่นเต็มจอ')
  label()
  document.addEventListener('fullscreenchange', label)
  b.addEventListener('click', (e) => {
    e.stopPropagation()
    if (document.fullscreenElement) return void document.exitFullscreen()
    void root
      .requestFullscreen({ navigationUI: 'hide' })
      .then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape'))
      .catch(() => undefined)
  })
  return b
}
