// จำลองสมดุล: npm run balance → พิมพ์ตารางผู้เล่น 3 แบบ (กติกาจริงจาก src/sim)
import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
  const { PLAYERS, summarize, report } = await server.ssrLoadModule('/scripts/balance/sim.ts')
  console.log(report(PLAYERS.map((p) => summarize(p))))
} finally {
  await server.close()
}
