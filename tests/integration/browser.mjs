/** Runs the storefront browser specs against the built site and a local stand-in database. */
import { spawn } from 'node:child_process'
import { SITE } from '../support/ports.mjs'
import { createTestDatabase, seedCatalogue } from '../support/database.mjs'
import { startServer } from '../support/server.mjs'
import { startFakeSupabase } from '../support/fake-supabase.mjs'

const finished = (child) => new Promise((resolve) => child.on('exit', (code) => resolve(code ?? 1)))
let failed = false

for (const { spec, stocked } of [
  { spec: 'ai-assistant', stocked: true },
  { spec: 'directive-022-full-qa', stocked: false },
]) {
  const db = await createTestDatabase()
  if (stocked) await seedCatalogue(db)
  const supabase = await startFakeSupabase(db, new Map())
  const server = await startServer({ MOBILE_SERVICE_LIVE: '' })
  const stopped = finished(server)
  const run = spawn('npx', ['playwright', 'test', `tests/e2e/${spec}.spec.ts`, '--config', 'playwright.config.ts', '--reporter', 'line', '--timeout', '90000'],
    { env: { ...process.env, PLAYWRIGHT_BASE_URL: SITE }, stdio: 'inherit' })
  if ((await finished(run)) !== 0) failed = true
  server.kill()
  await stopped
  supabase.server.closeAllConnections?.()
  await new Promise((resolve) => supabase.server.close(resolve))
}
process.exit(failed ? 1 : 0)
