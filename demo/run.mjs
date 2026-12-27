/**
 * npm run demo: the whole site and admin with example products, on this computer only.
 * It uses the test stand-ins for the database, Stripe and email, so nothing here can reach a live
 * service. Changes made in admin last until it stops. Add --no-build to reuse the last build.
 */
import { spawnSync } from 'node:child_process'
import http from 'node:http'
import { localEnv } from '../tests/support/env.mjs'
import { SITE, SUPABASE_PORT } from '../tests/support/ports.mjs'

// A key exported in this terminal lets you try the assistant on Claude against the example shop
const env = { ...localEnv, ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY ?? '', MOBILE_SERVICE_LIVE: '', NEXT_PUBLIC_GA_MEASUREMENT_ID: '' }
Object.assign(process.env, env)

if (!process.argv.includes('--no-build')) {
  const { status } = spawnSync('npx', ['next', 'build'], { stdio: 'inherit', env })
  if (status !== 0) process.exit(status ?? 1)
}

const { startSite } = await import('../tests/support/site.mjs')
const { EXAMPLE_PRODUCTS } = await import('./products.mjs')
const { pictureOf } = await import('./pictures.mjs')
const { loadExamples } = await import('./load.mjs')

const pictures = `http://127.0.0.1:${SUPABASE_PORT}/storage/v1/object/public/examples`
const site = await startSite({ workshop: true, sessionHours: 24 * 7, seed: (db) => loadExamples(db, pictures) })
for (const product of EXAMPLE_PRODUCTS) site.supabase.files.set(`examples/${product.slug}.svg`, { type: 'image/svg+xml', body: pictureOf(product) })

// Cookies ignore the port, so this page can sign the browser in as the made-up member of staff
const STAFF_PORT = 3198
http.createServer((req, res) => {
  res.writeHead(302, { 'Set-Cookie': `${site.adminCookie}; Path=/; SameSite=Lax`, Location: `${SITE}/admin` })
  res.end()
}).listen(STAFF_PORT, '127.0.0.1')

console.log(`\nShop:   ${SITE}\nAdmin:  http://127.0.0.1:${STAFF_PORT}  (signs you in as test staff)\n\nPress Ctrl+C to stop. Changes are not kept.`)
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { site.stop(); process.exit(0) })
