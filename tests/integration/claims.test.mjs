/** Walks the built site as a customer sees it, with the mobile service switched off (the default). */
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { UNPROVEN_CLAIMS } from '../../src/config/claims.ts'
import { SITE, SITE_PORT } from '../support/ports.mjs'
import { createTestDatabase, seedCatalogue } from '../support/database.mjs'
import { startFakeSupabase } from '../support/fake-supabase.mjs'

let supabase, server
const get = (path) => fetch(SITE + path, { redirect: 'manual', headers: { 'x-forwarded-for': '10.9.0.1' } })

before(async () => {
  const db = await createTestDatabase()
  await seedCatalogue(db)
  for (const [slug, name] of [['shimano', 'Shimano'], ['dt-swiss', 'DT Swiss'], ['renthal', 'Renthal'], ['sram', 'SRAM']]) {
    await db.query(
      `insert into brands (slug, name, is_active, publication_status, description) values ($1,$2,true,'published','Fitted by our Cytech team')
       on conflict (slug) do update set is_active=true, publication_status='published', description=excluded.description`, [slug, name])
  }
  supabase = await startFakeSupabase(db, new Map())
  server = spawn(process.execPath, ['--import', './tests/support/redirect-providers.mjs', 'node_modules/next/dist/bin/next', 'start', '-p', String(SITE_PORT), '-H', '127.0.0.1'],
    { env: { ...process.env, MOBILE_SERVICE_LIVE: '' }, stdio: 'ignore' })
  for (let i = 0; i < 60; i++) {
    if (await get('/robots.txt').then((r) => r.ok, () => false)) return
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error('Server did not start')
})
after(async () => {
  // Keeps the site up for screenshots when asked.
  await new Promise((r) => setTimeout(r, Number(process.env.HOLD_SECONDS || 0) * 1000))
  server?.kill()
  supabase?.server.close()
})

test('unknown and withdrawn pages return a real 404', async () => {
  for (const path of ['/info/finance', '/info/cycle-to-work', '/info/nonsense', '/info/constructor',
    '/legal/finance-cycle-to-work', '/legal/modern-slavery', '/legal/nonsense', '/brands/sram', '/brands/fox', '/brands/nonsense']) {
    assert.equal((await get(path)).status, 404, path)
  }
})

test('old addresses lead to the page that replaced them', async () => {
  for (const [from, to] of [['/info/delivery', '/legal/shipping-delivery'], ['/info/returns', '/legal/returns-refunds'],
    ['/info/warranty', '/legal/warranty'], ['/info/sizing', '/info/advice'], ['/legal/ai', '/legal/automated-assistant'],
    ['/legal/warranty-crash-replacement', '/legal/warranty'], ['/legal/pricing-promotions', '/legal/pricing'],
    ['/legal/data-protection', '/legal/privacy']]) {
    const res = await get(from)
    assert.equal(res.status, 308, from)
    assert.equal(new URL(res.headers.get('location'), SITE).pathname, to)
    assert.equal((await get(to)).status, 200, to)
  }
})

test('with the van not running, mobile pages say so and nothing can be booked', async () => {
  assert.match(await (await get('/mobile-bike-shop')).text(), /Mobile bookings are not open yet/)
  for (const page of ['book', 'services', 'service-plans', 'areas', 'how-it-works', 'faq']) {
    const res = await get(`/mobile-bike-shop/${page}`)
    assert.equal(res.status, 307, page)
    assert.match(res.headers.get('location'), /\/mobile-bike-shop$/)
  }
  const tomorrow = new Date(Date.now() + 86400e3).toISOString().slice(0, 10)
  const res = await fetch(SITE + '/api/services/bookings', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.9.0.2' },
    body: JSON.stringify({ channel: 'mobile', customerName: 'Test Rider', customerEmail: 'rider@example.com', customerPhone: '07000000000',
      bikeType: 'Mountain bike', selectedServiceTitle: 'Test service', issueDescription: 'Brakes are squealing badly', requestedDate: tomorrow,
      servicePostcode: 'S40 1AA', serviceAddressLine1: '1 Test Lane', serviceCity: 'Chesterfield' }),
  })
  assert.equal(res.status, 409, await res.clone().text())
})

test('every page and link works, and no page makes an unproven claim', async () => {
  const xml = await (await get('/sitemap.xml')).text()
  const queue = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
  assert.ok(queue.length > 50)
  assert.ok(!queue.some((p) => /finance|cycle-to-work|mobile-bike-shop\/|brands\/sram/.test(p)))
  const seen = new Set(queue)
  const broken = [], claims = []
  const visit = async (path) => {
    const res = await get(path)
    if (res.status === 404 || res.status >= 500) return broken.push(`${res.status} ${path}`)
    if (res.status !== 200) return
    const html = await res.text()
    const text = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')
    const meta = [...html.matchAll(/<(?:title>([^<]*)|meta name="description" content="([^"]*))/g)].map((m) => m[1] ?? m[2]).join(' ')
    for (const claim of UNPROVEN_CLAIMS) {
      const hit = `${text} ${meta}`.match(claim)
      if (hit) claims.push(`${path}: ${hit[0]}`)
    }
    for (const [, href] of html.matchAll(/<a\b[^>]*href="(\/[^"#?]*)/g)) {
      if (!seen.has(href) && !/^\/(api|account|admin|_next|images)/.test(href)) { seen.add(href); queue.push(href) }
    }
  }
  while (queue.length) await Promise.all(queue.splice(0, 6).map(visit))
  assert.deepEqual({ broken, claims }, { broken: [], claims: [] })
})

test('policies show links, not addresses', async () => {
  for (const slug of ['returns-refunds', 'privacy', 'complaints', 'automated-assistant']) {
    const html = await (await get(`/legal/${slug}`)).text()
    const text = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, '')
    assert.doesNotMatch(text, /\(\/(info|legal)\//, slug)
    assert.match(html, /<a [^>]*href="\/info\/contact"[^>]*>contact page<\/a>/, slug)
  }
})
