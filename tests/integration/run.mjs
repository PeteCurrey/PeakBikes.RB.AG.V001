/** Builds the site against local stand-ins and runs the purchase, booking and content tests. Needs no keys. */
import { spawn, spawnSync } from 'node:child_process'

const env = {
  ...process.env,
  NEXT_TELEMETRY_DISABLED: '1',
  VERCEL_ENV: '',
  NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54399',
  SUPABASE_URL: '', SUPABASE_DB_URL: '', DATABASE_URL: '',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'local-anon',
  SUPABASE_SERVICE_ROLE_KEY: 'local-service',
  NEXT_PUBLIC_SITE_URL: 'http://127.0.0.1:3199',
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: 'pk_test_local',
  STRIPE_SECRET_KEY: 'sk_test_local',
  STRIPE_WEBHOOK_SECRET: 'whsec_local',
  STRIPE_LIVE_PAYMENTS_ENABLED: '',
  RESEND_API_KEY: 'local',
  EMAIL_FROM: 'Peak Bikes <test@example.com>',
  EMAIL_REPLY_TO: 'staff@example.com',
  STAFF_ALERT_EMAIL: 'staff@example.com',
  EMAIL_TEST_RECIPIENT: 'inbox@example.com',
  CRON_SECRET: 'local-cron',
  MOBILE_SERVICE_LIVE: 'true',
  NEXT_PUBLIC_GA_MEASUREMENT_ID: 'G-TEST',
}
if (!process.argv.includes('--no-build')) {
  const { status } = spawnSync('npx', ['next', 'build'], { stdio: 'inherit', env })
  if (status !== 0) process.exit(status ?? 1)
}

/** The suites share the build but not ports or data, so they run together and print when they finish. */
const suites = [['--test', 'tests/integration/buying.test.mjs'], ['--test', 'tests/integration/workshop.test.mjs'], ['--test', 'tests/integration/claims.test.mjs'],
  ['--test', 'tests/integration/shop.test.mjs'], ['--test', 'tests/integration/search.test.mjs'],
  ['--test', '--test-name-pattern=readable.*half 1', 'tests/integration/design.test.mjs'], ['--test', '--test-name-pattern=readable.*half 2', 'tests/integration/design.test.mjs'], ['--test', '--test-skip-pattern=readable', 'tests/integration/design.test.mjs'], ['tests/integration/browser.mjs']]
const results = await Promise.all(suites.map((args, slot) => new Promise((resolve) => {
  const child = spawn(process.execPath, args, { env: { ...env, TEST_SLOT: String(slot) } })
  let output = ''
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => { output += chunk })
  child.on('exit', (code) => {
    console.log(`\n=== ${args.at(-1)}: ${code === 0 ? 'passed' : 'FAILED'}\n${output}`)
    resolve(code ?? 1)
  })
})))
process.exit(results.some((code) => code !== 0) ? 1 : 0)
