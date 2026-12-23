/** Starts the built site against local stand-ins for the database, Stripe and email. One per test file. */
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import Stripe from 'stripe'
import { createTestDatabase, seedCatalogue } from './database.mjs'
import { startFakeProviders } from './fake-providers.mjs'
import { startFakeSupabase } from './fake-supabase.mjs'
import { SITE, SITE_PORT } from './ports.mjs'

const stripe = new Stripe('sk_test_local')

export async function startSite({ workshop = false } = {}) {
  let ip = 0
  let events = 0
  let server, adminCookie
  const db = await createTestDatabase()
  const cat = await seedCatalogue(db)
  if (workshop) await openWorkshop(db)
  const users = new Map()
  const supabase = await startFakeSupabase(db, users)
  const providers = await startFakeProviders()

  const q = async (sql, args) => (await db.query(sql, args)).rows
  const one = async (sql, args) => Object.values((await q(sql, args))[0])[0]
  const orderRow = async (id) => (await q('select to_jsonb(o) o from orders o where id=$1', [id]))[0].o
  const held = (v) => one('select reserved from inventory_levels where variant_id=$1', [v])

  async function api(path, body, { method = 'POST', cookie, headers = {} } = {}) {
    ip += 1
    const res = await fetch(SITE + path, {
      method,
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `10.0.${ip >> 8}.${ip & 255}`, ...(cookie ? { cookie } : {}), ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
    return { ...(await res.json().catch(() => ({}))), status: res.status }
  }

  async function webhook(type, object, id = `evt_${++events}`) {
    const payload = JSON.stringify({ id, object: 'event', type, data: { object } })
    const signature = stripe.webhooks.generateTestHeaderString({ payload, secret: 'whsec_local' })
    return api('/api/webhooks/payments', payload, { headers: { 'stripe-signature': signature } })
  }
  const sessionOf = (orderId) => [...providers.state.sessions.values()].filter((s) => s.metadata.order_id === orderId).at(-1)
  const intent = (orderId, amount) => ({ id: `pi_${orderId}`, object: 'payment_intent', amount, amount_received: amount, metadata: { order_id: orderId } })

  async function pay(orderId) {
    const s = sessionOf(orderId)
    Object.assign(s, { status: 'complete', payment_status: 'paid', payment_intent: `pi_${orderId}` })
    const first = await webhook('payment_intent.succeeded', intent(orderId, s.amount_total))
    const second = await webhook('checkout.session.completed', s)
    return [first, second]
  }

  async function emails(subject, count = 1) {
    for (let i = 0; i < 40; i++) {
      const found = providers.state.emails.filter((e) => e.subject.includes(subject))
      if (found.length >= count) { await new Promise((r) => setTimeout(r, 150)); return providers.state.emails.filter((e) => e.subject.includes(subject)) }
      await new Promise((r) => setTimeout(r, 100))
    }
    return providers.state.emails.filter((e) => e.subject.includes(subject))
  }

  // A staff member with every permission, signed in with MFA
  const userId = randomUUID()
  await q('insert into auth.users (id, email) values ($1,$2)', [userId, 'staff@example.com'])
  await q('insert into admin_users (id, email, full_name) values ($1,$2,$3)', [userId, 'staff@example.com', 'Test Staff'])
  await q(`insert into admin_user_roles (admin_user_id, role_id) select $1, id from roles where slug='owner'`, [userId])
  const b64 = (v) => Buffer.from(JSON.stringify(v)).toString('base64url')
  const exp = Math.floor(Date.now() / 1000) + 3600
  const signIn = (id, email, aal = 'aal1') => {
    const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: id, exp, aal, amr: [] })}.c2ln`
    const user = { id, email, aud: 'authenticated', factors: [], email_confirmed_at: new Date().toISOString() }
    users.set(token, user)
    return `sb-127-auth-token=base64-${b64({ access_token: token, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: exp, user })}`
  }
  adminCookie = signIn(userId, 'staff@example.com', 'aal2')
  /** A customer with a verified email address and one saved bike. */
  async function customer(email) {
    const authId = randomUUID()
    await q('insert into auth.users (id, email, email_confirmed_at) values ($1,$2,now())', [authId, email])
    const id = await one('insert into customers (auth_user_id, email, first_name, email_verified_at) values ($1,$2,$3,now()) returning id', [authId, email, 'Ann'])
    const bikeId = await one(`insert into customer_bikes (customer_id, manufacturer, model, ownership_reference) values ($1,'Test','Trail',gen_random_uuid()::text) returning id`, [id])
    return { id, bikeId, cookie: signIn(authId, email) }
  }

  server = spawn(process.execPath, ['--import', './tests/support/redirect-providers.mjs', 'node_modules/next/dist/bin/next', 'start', '-p', String(SITE_PORT), '-H', '127.0.0.1'], { env: process.env, stdio: ['ignore', 'pipe', 'pipe'] })
  let log = ''
  server.stdout.on('data', (d) => (log += d)); server.stderr.on('data', (d) => (log += d))
  server.log = () => log
  for (let i = 0; i < 60; i++) {
    if (await fetch(SITE + '/robots.txt').then((r) => r.ok, () => false)) {
      return { db, cat, supabase, providers, q, one, api, webhook, sessionOf, intent, pay, emails, orderRow, held, adminCookie, customer, log: () => server.log(), stop: () => { server.kill(); supabase.server.close(); providers.server.close() } }
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error('Server did not start:\n' + log)}

export const basket = (items, extra = {}) => ({
  idempotencyKey: randomUUID(), customerEmail: 'rider@example.com', customerName: 'Test Rider',
  shippingAddress: { line1: '1 Test Lane', city: 'Chesterfield', postcode: 'S40 1AA' }, items, ...extra,
})

/** The price list, one mechanic working every day and the call-out areas: what admin sets up before opening. */
export async function openWorkshop(db) {
  await db.exec(fs.readFileSync('supabase/seed/workshop_price_list.sql', 'utf8'))
  const { rows: [mechanic] } = await db.query(`insert into workshop_mechanics (name) values ('Test Mechanic') returning id`)
  await db.query(`insert into workshop_opening_hours (weekday, opens, closes) select d, '09:00', '17:00' from generate_series(0, 6) d`)
  await db.query(`insert into workshop_shifts (mechanic_id, channel, weekday, starts_at, ends_at) select $1, 'workshop', d, '09:00', '17:00' from generate_series(0, 6) d`, [mechanic.id])
}

/** A page of the browser with Stripe's own screen replaced by a line of text. */
export const STRIPE_SCREEN = `window.Stripe=()=>({elements(){},createToken(){},createPaymentMethod(){},confirmCardPayment(){},_registerWrapper(){},registerAppInfo(){},createEmbeddedCheckoutPage:async(o)=>{const s=o.clientSecret||await o.fetchClientSecret();return{mount(el){(typeof el==='string'?document.querySelector(el):el).textContent='PAY '+s},unmount(){},destroy(){}}}})`
export async function openPage(browser, viewport = { width: 390, height: 844 }, cookie) {
  const context = await browser.newContext({ viewport })
  if (cookie) await context.addCookies([{ name: cookie.slice(0, cookie.indexOf('=')), value: cookie.slice(cookie.indexOf('=') + 1), url: SITE }])
  const page = await context.newPage()
  page.setDefaultTimeout(10_000)
  page.problems = []
  page.on('pageerror', (e) => page.problems.push(e.message))
  await page.route(/^https:\/\//, (route) => route.request().url().includes('js.stripe.com') ? route.fulfill({ contentType: 'text/javascript', body: STRIPE_SCREEN }) : route.abort())
  return page
}
