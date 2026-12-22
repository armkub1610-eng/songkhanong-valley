// จุดถ่ายภาพตรวจของแต่ละโซน ใช้โดย tour.mjs และ v5shots.mjs
/** โซน → จุดยืน [ชื่อ, x, z, ชั่วโมง] */
export const ZONES = {
  farm: ['z01-farm', [['home', -1.3, 1, 10], ['barn', -21, 1.4, 16.8], ['west', -39, 0.6, 10], ['south', 1, 31, 10], ['bridge-w', -42.5, 0.6, 10], ['bridge-e', 9.5, 4.6, 10], ['bridge-s', 1, 36, 10], ['exit-s', 1, 41, 10]]],
  town: ['z02-riverside', [['gate', 39, -5.5, 10], ['apple', 0.6, 5.4, 10], ['kitchen', 0, 16, 17.4], ['library', -33, -5, 10], ['hall', 16.8, 16, 10], ['church', -36, 16.4, 20], ['bus', -13.6, 21.6, 10]]],
  plaza: ['z03-plaza', [['centre', 0, 5, 10], ['market', 22, 3.4, 10], ['harold', -22, 4, 16.8], ['stairs', 0, 17, 10]]],
  hill: ['z05-nipa-forest', [['spring', -13, 2.6, 10], ['mine', 3.4, 1, 10], ['bridge', 17, 4, 10], ['footbath', -9.6, 10.6, 10], ['south', -5, 15, 16.8]]],
  forest: ['z04-forest', [['bridge', -22, 2, 10], ['meadow', 14, -5, 10], ['carpenter', 7, 15.8, 10], ['stumps', 21.6, 9, 16.8]]],
  mountain: ['z06-mountain', [['foot', 20, 14, 10], ['lake', -4, 5.4, 10], ['cave', 9, 4, 10], ['summit', -2, -13, 16.8], ['view', 16, -12.6, 10], ['west', -26, 15, 10]]],
  ranch: ['z07-ranch', [['barns', -6, -6.6, 10], ['arena', 26, 2.4, 16.8], ['coop', -22, 3, 10], ['bridge', 38, 2.4, 10], ['north', 1.6, -12, 10]]],
  beach: ['z08-mudflat', [['shop', -11, -1.4, 10], ['pier', -9, 11, 17], ['stairs', 1.5, -14, 10], ['boat', 3, 12, 10]]],
}
