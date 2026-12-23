import { spawn } from 'node:child_process'
import { SITE, SITE_PORT } from './ports.mjs'

/** Public pages are stored, so a change made straight to the database needs this before it shows. */
export async function refreshPages() {
  const res = await fetch(`${SITE}/api/internal/revalidate`, { method: 'POST', headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } })
  if (!res.ok) throw new Error(`Could not refresh pages: ${res.status}`)
}

/** Starts the built site. The build ran without a database, so its stored pages are cleared first. */
export async function startServer(env = {}) {
  const server = spawn(process.execPath, ['--import', './tests/support/redirect-providers.mjs', 'node_modules/next/dist/bin/next', 'start', '-p', String(SITE_PORT), '-H', '127.0.0.1'],
    { env: { ...process.env, ISR_FLUSH_TO_DISK: 'false', ...env }, stdio: ['ignore', 'pipe', 'pipe'] })
  let log = ''
  server.stdout.on('data', (d) => (log += d)); server.stderr.on('data', (d) => (log += d))
  server.log = () => log
  for (let i = 0; i < 80; i++) {
    if (await fetch(SITE + '/robots.txt').then((r) => r.ok, () => false)) {
      await refreshPages()
      return server
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  server.kill()
  throw new Error('Server did not start:\n' + log)
}
