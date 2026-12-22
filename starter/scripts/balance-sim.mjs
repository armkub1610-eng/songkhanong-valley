// จำลองสมดุล: npm run balance → พิมพ์ตารางผู้เล่น 3 แบบ (กติกาจริงจาก src/sim)
// npm run balance -- year → รายงานปีแรก: เงิน พลัง ราคา
import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
  if (process.argv[2] === 'year') console.log((await server.ssrLoadModule('/scripts/balance/year.ts')).yearReport())
  else {
  const { PLAYERS, summarize, report } = await server.ssrLoadModule('/scripts/balance/sim.ts')
  console.log(report(PLAYERS.map((p) => summarize(p))))
  }
} finally {
  await server.close()
}
