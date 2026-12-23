/** Builds the site against local stand-ins and runs the purchase, booking and content tests. Needs no keys. */
import { spawnSync } from 'node:child_process'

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
}
const steps = [['npx', ['next', 'build']], [process.execPath, ['--test', 'tests/integration/buying.test.mjs']],
  [process.execPath, ['--test', 'tests/integration/claims.test.mjs']], [process.execPath, ['tests/integration/browser.mjs']]]
for (const [cmd, args] of steps.slice(process.argv.includes('--no-build') ? 1 : 0)) {
  const { status } = spawnSync(cmd, args, { stdio: 'inherit', env })
  if (status !== 0) process.exit(status ?? 1)
}
