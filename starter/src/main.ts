import { DEBUG_ENABLED, parseDebugParams } from './debug'
import { createGame, type Game } from './game'

declare global {
  interface Window {
    __valley?: Game
  }
}

const boot = document.querySelector<HTMLElement>('#boot')!

// ฉากตรวจของฝั่งงานภาพ (?review=assets ชิ้นงาน, ?review=icons ไอคอน) — โค้ดอยู่ใน src/art/review โหลดเฉพาะเมื่อเรียก
const reviewing = DEBUG_ENABLED && new URLSearchParams(location.search).has('review')
const reviewKind = new URLSearchParams(location.search).get('review')
if (reviewing && reviewKind === 'bake2d') void import('./farm2d/bake/page').then((m) => m.startBake2d())
else if (reviewing) void import('./art/review').then((m) => m.startReview())

if (!reviewing) createGame(parseDebugParams(location.search))
  .then((game) => {
    if (DEBUG_ENABLED) window.__valley = game
    game.start()
    boot.hidden = true
    document.documentElement.dataset.ready = '1'
  })
  .catch((err) => {
    console.error(err)
    boot.textContent = 'เปิดเกมไม่สำเร็จ: เบราว์เซอร์นี้อาจไม่รองรับ WebGL 2'
  })
