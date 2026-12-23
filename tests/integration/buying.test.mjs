import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import Stripe from 'stripe'
import { chromium } from '@playwright/test'
import { SITE, SITE_PORT } from '../support/ports.mjs'
import { createTestDatabase, seedCatalogue } from '../support/database.mjs'
import { startFakeSupabase } from '../support/fake-supabase.mjs'
import { startFakeProviders } from '../support/fake-providers.mjs'

const stripe = new Stripe('sk_test_local')
let db, cat, supabase, providers, server, adminCookie
let ip = 0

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

const basket = (items, extra = {}) => ({
  idempotencyKey: randomUUID(), customerEmail: 'rider@example.com', customerName: 'Test Rider',
  shippingAddress: { line1: '1 Test Lane', city: 'Chesterfield', postcode: 'S40 1AA' }, items, ...extra,
})

let events = 0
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

before(async () => {
  db = await createTestDatabase()
  cat = await seedCatalogue(db)
  const users = new Map()
  supabase = await startFakeSupabase(db, users)
  providers = await startFakeProviders()

  // A staff member with every permission, signed in with MFA
  const userId = randomUUID()
  await q('insert into auth.users (id, email) values ($1,$2)', [userId, 'staff@example.com'])
  await q('insert into admin_users (id, email, full_name) values ($1,$2,$3)', [userId, 'staff@example.com', 'Test Staff'])
  await q(`insert into admin_user_roles (admin_user_id, role_id) select $1, id from roles where slug='owner'`, [userId])
  const b64 = (v) => Buffer.from(JSON.stringify(v)).toString('base64url')
  const exp = Math.floor(Date.now() / 1000) + 3600
  const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: userId, exp, aal: 'aal2', amr: [] })}.c2ln`
  const user = { id: userId, email: 'staff@example.com', aud: 'authenticated', factors: [] }
  users.set(token, user)
  adminCookie = `sb-127-auth-token=base64-${b64({ access_token: token, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: exp, user })}`

  server = spawn(process.execPath, ['--import', './tests/support/redirect-providers.mjs', 'node_modules/next/dist/bin/next', 'start', '-p', String(SITE_PORT), '-H', '127.0.0.1'], { env: process.env, stdio: ['ignore', 'pipe', 'pipe'] })
  let log = ''
  server.stdout.on('data', (d) => (log += d)); server.stderr.on('data', (d) => (log += d))
  server.log = () => log
  for (let i = 0; i < 60; i++) {
    if (await fetch(SITE + '/robots.txt').then((r) => r.ok, () => false)) return
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error('Server did not start:\n' + log)
})

after(() => {
  server?.kill()
  supabase?.server.close()
  providers?.server.close()
})

test('success: paid once, stock held, both emails sent once', async () => {
  const r = await api('/api/checkout', basket([{ variantId: cat.small, qty: 1 }]))
  assert.equal(r.status, 201, r.error)
  assert.ok(r.clientSecret)
  assert.equal(r.order.checkout_fingerprint, undefined)
  assert.equal(Number(r.order.total_gbp), 24.99)
  assert.equal(Number(r.order.vat_total_gbp), 4.16)
  const [first, second] = await pay(r.order.id)
  assert.equal(first.status, 200); assert.equal(second.status, 200)
  const o = await orderRow(r.order.id)
  assert.deepEqual([o.status, o.payment_status], ['confirmed', 'paid'])
  assert.equal(await one('select count(*)::int from order_payments where order_id=$1', [o.id]), 1)
  assert.equal(await held(cat.small), 1)
  assert.equal((await emails(`Order ${o.order_number} confirmed`)).length, 1)
  assert.equal((await emails(`New order ${o.order_number}`)).length, 1)
  // Outside the live site, nothing goes to the customer
  assert.ok(providers.state.emails.every((e) => e.to[0] === 'inbox@example.com' && e.subject.startsWith('[TEST]')))
})

test('declined card, then 3D Secure or another card succeeds: the order survives', async () => {
  const { order } = await api('/api/checkout', basket([{ variantId: cat.small, qty: 1 }]))
  await webhook('payment_intent.payment_failed', intent(order.id, 2499))
  assert.deepEqual([(await orderRow(order.id)).status, await held(cat.small)], ['pending_payment', 2])
  await pay(order.id)
  assert.equal((await orderRow(order.id)).status, 'confirmed')
})

test('abandoned session releases the stock', async () => {
  const before = await held(cat.small)
  const { order } = await api('/api/checkout', basket([{ variantId: cat.small, qty: 1 }]))
  assert.equal(await held(cat.small), before + 1)
  await webhook('checkout.session.expired', { ...sessionOf(order.id), status: 'expired' })
  assert.equal(await held(cat.small), before)
  assert.equal((await orderRow(order.id)).cancellation_reason, 'reservation_expired')
})

test('retry resumes the same session; a changed basket replaces it', async () => {
  const body = basket([{ variantId: cat.large, qty: 1 }])
  const a = await api('/api/checkout', body)
  const b = await api('/api/checkout', body)
  assert.equal(b.clientSecret, a.clientSecret)
  assert.equal(b.order.id, a.order.id)
  assert.equal((await api('/api/checkout', { ...body, customerName: 'Someone Else' })).code, 'checkout_changed')
  // The only large is held by this customer's own first attempt
  const c = await api('/api/checkout', basket([{ variantId: cat.large, qty: 1 }], { replacesKey: body.idempotencyKey, customerName: 'New Name' }))
  assert.equal(c.status, 201, c.error)
  assert.equal(sessionOf(a.order.id).status, 'expired')
  assert.equal((await orderRow(a.order.id)).status, 'cancelled')
  assert.equal(await held(cat.large), 1)
  await webhook('checkout.session.expired', sessionOf(c.order.id))
})

test('two identical requests at once make one order', async () => {
  const body = basket([{ variantId: cat.helmet, qty: 1 }])
  const results = await Promise.all([api('/api/checkout', body), api('/api/checkout', body)])
  assert.ok(results.every((r) => r.ok), JSON.stringify(results))
  assert.equal(await one('select count(*)::int from orders where idempotency_key=$1', [body.idempotencyKey]), 1)
  await webhook('checkout.session.expired', sessionOf(results[0].order.id))
})

test('last item: second customer is refused; late payment is flagged, not oversold', async () => {
  const first = await api('/api/checkout', basket([{ variantId: cat.large, qty: 1 }]))
  const refused = await api('/api/checkout', basket([{ variantId: cat.large, qty: 1 }]))
  assert.deepEqual([refused.status, refused.code], [409, 'out_of_stock'])
  assert.match(refused.error, /Test Jersey \(L\)/)
  await q(`update orders set reservation_expires_at = now() - interval '1 minute' where id=$1`, [first.order.id])
  // Expired stock is freed by the next customer's checkout, without waiting for a scheduled job
  const second = await api('/api/checkout', basket([{ variantId: cat.large, qty: 1 }]))
  assert.equal(second.status, 201, second.error)
  await pay(first.order.id)
  assert.equal((await orderRow(first.order.id)).reconciliation_status, 'delayed_payment_after_expiry_needs_review')
  assert.equal((await emails(`paid order ${first.order.order_number} has no stock`)).length, 1)
  // Staff can give the money back without any goods being returned
  const back = await api('/api/admin/returns', { orderId: first.order.id, reason: 'No stock left', refundAmountGbp: Number(first.order.total_gbp), items: [] }, { cookie: adminCookie })
  assert.equal(back.status, 201, back.error)
  assert.equal(back.refundRecord.status, 'succeeded')
  assert.equal(await held(cat.large), 1)
  await pay(second.order.id)
  assert.equal((await orderRow(second.order.id)).status, 'confirmed')
})

test('discount code: VAT is recalculated and Stripe is asked for the same total', async () => {
  await q(`insert into discounts (code,title,discount_type,value,max_uses) values ('SAVE10','Ten','percentage',10,1)`)
  const r = await api('/api/checkout', basket([{ variantId: cat.small, qty: 1 }], { discountCode: 'save10' }))
  assert.equal(r.status, 201, r.error)
  assert.deepEqual([r.order.discount_total_gbp, r.order.total_gbp, r.order.vat_total_gbp].map(Number), [2, 22.99, 3.83])
  assert.equal(sessionOf(r.order.id).amount_total, 2299)
  const again = await api('/api/checkout', basket([{ variantId: cat.helmet, qty: 1 }], { discountCode: 'SAVE10' }))
  assert.equal(again.code, 'invalid_discount')
  assert.equal((await api('/api/checkout', basket([{ variantId: cat.helmet, qty: 1 }], { discountCode: 'NOPE' }))).code, 'invalid_discount')
  await webhook('checkout.session.expired', sessionOf(r.order.id))
  assert.equal(await one(`select uses_count from discounts where code='SAVE10'`), 0)
})

test('zero-rated goods carry no VAT', async () => {
  const r = await api('/api/checkout', basket([{ variantId: cat.helmet, qty: 1 }]))
  assert.equal(Number(r.order.vat_total_gbp), 0)
  await webhook('checkout.session.expired', sessionOf(r.order.id))
})

test('Stripe failure: clear error, nothing held', async () => {
  const before = await held(cat.helmet)
  providers.state.failStripe = true
  const r = await api('/api/checkout', basket([{ variantId: cat.helmet, qty: 1 }]))
  providers.state.failStripe = false
  assert.deepEqual([r.status, r.code], [502, 'payment_unavailable'])
  assert.match(r.error, /not been charged/)
  assert.equal(await held(cat.helmet), before)
})

test('a guest cannot change an existing customer', async () => {
  await q(`insert into customers (email, first_name, phone) values ('owner@example.com','Real','07000')`)
  const r = await api('/api/checkout', basket([{ variantId: cat.helmet, qty: 1 }], { customerEmail: 'owner@example.com', customerName: 'Fake Name', customerPhone: '999' }))
  assert.deepEqual(await q(`select first_name, phone from customers where email='owner@example.com'`), [{ first_name: 'Real', phone: '07000' }])
  const o = await orderRow(r.order.id)
  assert.deepEqual([o.customer_name, o.customer_phone], ['Fake Name', '999'])
  await webhook('checkout.session.expired', sessionOf(r.order.id))
})

test('dispatch, then part and full refund: Stripe is asked, status and emails agree', async () => {
  const { order } = await api('/api/checkout', basket([{ variantId: cat.helmet, qty: 2 }]))
  await pay(order.id)
  const item = (await q('select id from order_items where order_id=$1', [order.id]))[0].id
  const sent = await api('/api/admin/orders', { orderId: order.id, carrier: 'Test Carrier', trackingNumber: 'T1', items: [{ orderItemId: item, qtyToFulfil: 2 }] }, { method: 'PATCH', cookie: adminCookie })
  assert.equal(sent.status, 200, sent.error)
  assert.match((await emails(`${order.order_number} is on its way`))[0].text, /Tracking number: T1/)
  const level = (await q('select on_hand, reserved from inventory_levels where variant_id=$1', [cat.helmet]))[0]
  assert.deepEqual(level, { on_hand: 3, reserved: 0 })

  const refund = (amount, qty) => api('/api/admin/returns', { orderId: order.id, reason: 'Test return', refundAmountGbp: amount, items: [{ orderItemId: item, qtyReturned: qty, disposition: 'restock' }] }, { cookie: adminCookie })
  const charge = (refunded) => webhook('charge.refunded', { id: 'ch_1', object: 'charge', payment_intent: `pi_${order.id}`, amount_refunded: refunded, metadata: { order_id: order.id } })
  // Refused by Stripe: no stock moves, so trying again is safe
  providers.state.failStripe = true
  assert.equal((await refund(30, 1)).status, 502)
  providers.state.failStripe = false
  assert.equal(await one('select on_hand from inventory_levels where variant_id=$1', [cat.helmet]), 3)
  assert.equal((await refund(30, 3)).status, 400)
  assert.equal((await refund(9999, 1)).status, 400)
  const part = await refund(30, 1)
  assert.equal(part.status, 201, part.error)
  await charge(3000)
  assert.equal((await orderRow(order.id)).payment_status, 'partially_refunded')
  const total = Math.round(Number(order.total_gbp) * 100)
  assert.equal((await refund((total - 3000) / 100, 1)).status, 201)
  await charge(total)
  await charge(3000)
  assert.equal((await orderRow(order.id)).payment_status, 'refunded')
  assert.deepEqual(providers.state.refunds.filter((r) => r.payment_intent === `pi_${order.id}`).map((r) => r.amount), [3000, total - 3000])
  assert.equal((await emails(`Refund for order ${order.order_number}`, 2)).length, 2)
  assert.equal(await one('select on_hand from inventory_levels where variant_id=$1', [cat.helmet]), 5)
})

const booking = (extra) => ({
  channel: 'workshop', customerName: 'Sam Rider', customerEmail: 'sam@example.com', customerPhone: '07000000000',
  bikeType: 'Mountain bike', selectedServiceTitle: 'Test service', issueDescription: 'Brakes are squealing badly', ...extra,
})
const setBooking = (id, status, extra = {}) =>
  api('/api/admin/services', { action: 'update_booking', bookingId: id, status, ...extra }, { method: 'PATCH', cookie: adminCookie })

test('workshop booking: request to ready to collect, one email per step', async () => {
  const r = await api('/api/services/bookings', booking({ requestedDate: '2027-02-01' }))
  assert.equal(r.status, 200, r.error)
  const { id, bookingReference: ref } = r.booking
  assert.match((await emails(`booking request ${ref}`))[0].text, /not a confirmed appointment/)
  assert.equal((await emails(`New workshop booking ${ref}`)).length, 1)
  assert.equal((await setBooking(id, 'confirmed')).status, 200)
  assert.equal((await setBooking(id, 'confirmed')).status, 200)
  assert.equal((await emails(`Booking ${ref} confirmed`)).length, 1)
  const send = (kind) => api('/api/admin/services', { action: 'email_booking', bookingId: id, kind }, { method: 'PATCH', cookie: adminCookie })
  assert.equal((await send('estimate')).status, 400)
  await setBooking(id, 'in_progress', { quotedLabourGbp: 40, partsEstimateGbp: 12.5 })
  assert.equal((await send('estimate')).status, 200)
  assert.match((await emails(`Estimate to approve for ${ref}`))[0].text, /£52\.50/)
  await send('awaiting_parts')
  assert.equal((await emails(`Waiting for parts: ${ref}`)).length, 1)
  await setBooking(id, 'completed')
  assert.equal((await emails(`ready to collect (${ref})`)).length, 1)
})

test('mobile booking with a live slot confirms at once, and gets a reminder the day before', async () => {
  await q(`insert into mobile_service_areas (postcode_prefix, zone_name) values ('S40','Test zone') on conflict do nothing`)
  const tomorrow = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date(Date.now() + 864e5))
  const slot = await one(`insert into service_availability_slots (channel, slot_date, start_time, end_time, window_label, capacity) values ('mobile',$1,'09:00','12:00','Morning',1) returning id`, [tomorrow])
  const mobile = booking({ channel: 'mobile', slotId: slot, servicePostcode: 'S40 1AA', serviceAddressLine1: '1 Test Lane', serviceCity: 'Chesterfield' })
  const r = await api('/api/services/bookings', mobile)
  assert.equal(r.status, 200, r.error)
  assert.equal(r.booking.status, 'confirmed')
  const ref = r.booking.bookingReference
  assert.equal((await emails(`Booking ${ref} confirmed`)).length, 1)
  assert.equal((await api('/api/services/bookings', { ...mobile, customerEmail: 'other@example.com' })).status, 409)
  const cron = () => api('/api/internal/cron/orchestrator', undefined, { headers: { authorization: 'Bearer local-cron' } })
  assert.equal((await cron()).status, 200)
  await cron()
  assert.equal((await emails(`tomorrow (${ref})`)).length, 1)
})

test('enquiry emails both sides without repeating the message', async () => {
  const r = await api('/api/inquiries', { name: 'Eve', email: 'eve@example.com', subject: 'Forks', message: 'SPAM-TEXT' })
  assert.equal(r.status, 200, r.error)
  assert.ok(!(await emails('received your enquiry'))[0].text.includes('SPAM-TEXT'))
  assert.equal((await emails('New enquiry: Forks')).length, 1)
})

test('newsletter needs consent and confirmation', async () => {
  assert.equal((await api('/api/newsletter', { email: 'news@example.com' })).status, 400)
  assert.equal((await api('/api/newsletter', { email: 'news@example.com', consent: true })).status, 200)
  const status = () => one(`select status from newsletter_subscribers where email='news@example.com'`)
  const token = (await emails('confirm your email address'))[0].text.match(/token=([\w-]+)/)[1]
  assert.equal(await status(), 'pending')
  assert.equal((await api('/api/newsletter', { token, action: 'confirm' }, { method: 'PATCH' })).status, 200)
  assert.equal(await status(), 'confirmed')
  assert.equal((await api('/api/newsletter', { token, action: 'unsubscribe' }, { method: 'PATCH' })).status, 200)
  assert.equal(await status(), 'unsubscribed')
})

test('a failed email is retried, and never undoes the enquiry', async () => {
  providers.state.failEmail = true
  assert.equal((await api('/api/inquiries', { name: 'Ann', email: 'ann@example.com', subject: 'Retry me', message: 'Hello' })).status, 200)
  for (let i = 0; i < 30 && !(await one(`select count(*)::int from email_outbox where last_error is not null`)); i++) await new Promise((r) => setTimeout(r, 100))
  providers.state.failEmail = false
  await q(`update email_outbox set next_attempt_at = now() where status='pending'`)
  await api('/api/internal/cron/orchestrator', undefined, { headers: { authorization: 'Bearer local-cron' } })
  assert.equal((await emails('New enquiry: Retry me')).length, 1)
})

test('rate limits hold', async () => {
  const headers = { 'x-forwarded-for': '10.9.9.9' }
  let last
  for (let i = 0; i < 6; i++) last = await api('/api/inquiries', { name: 'A', email: `r${i}@example.com`, subject: `S${i}`, message: 'M' }, { headers })
  assert.equal(last.status, 429)
})

test('in the browser: choose, add, pay, and the basket empties', async (t) => {
  await q('update inventory_levels set reserved=0, on_hand=2 where variant_id=$1', [cat.small])
  await q('update inventory_levels set reserved=0, on_hand=0 where variant_id=$1', [cat.large])
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  page.setDefaultTimeout(10_000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route(/^https:\/\//, (route) => route.request().url().includes('js.stripe.com')
    ? route.fulfill({ contentType: 'text/javascript', body: `window.Stripe=()=>({elements(){},createToken(){},createPaymentMethod(){},confirmCardPayment(){},_registerWrapper(){},registerAppInfo(){},createEmbeddedCheckoutPage:async(o)=>{const s=o.clientSecret||await o.fetchClientSecret();return{mount(el){(typeof el==='string'?document.querySelector(el):el).textContent='PAY '+s},unmount(){},destroy(){}}}})` })
    : route.abort())

  await page.goto(`${SITE}/products/test-jersey`)
  await page.getByRole('button', { name: 'Choose an option' }).waitFor()
  assert.equal(await page.getByRole('button', { name: 'XL' }).count(), 0)
  assert.equal(await page.getByRole('button', { name: 'L, sold out' }).isDisabled(), true)
  assert.equal(await page.getByText('height guide').count(), 0)
  await page.getByRole('button', { name: 'S', exact: true }).click()
  await page.getByText('Product code TJ-S').waitFor()
  await page.getByText('In stock: 2 left').waitFor()
  await page.getByRole('button', { name: 'Increase quantity' }).first().click()
  assert.equal(await page.getByRole('button', { name: 'Increase quantity' }).first().isDisabled(), true)
  await page.getByRole('button', { name: 'Add to basket', exact: true }).click()
  await page.waitForFunction(() => JSON.parse(localStorage.pb_cart || '[]')[0]?.quantity === 2)

  await page.goto(`${SITE}/checkout`)
  await page.getByText('£44.99').waitFor()
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/checkout.png`, fullPage: true })
  await page.getByLabel('Full Name').fill('Bea Rider')
  await page.getByLabel('Email Address').fill('bea@example.com')
  await page.getByLabel('Address Line 1').fill('2 Test Lane')
  await page.getByLabel('City').fill('Chesterfield')
  await page.getByLabel('UK Postcode').fill('S41 1AA')
  await page.getByRole('button', { name: 'Continue to payment' }).click()
  const secret = await page.getByText(/^PAY cs_test/).textContent()

  // Reload resumes the same session
  await page.reload()
  for (const [label, value] of [['Full Name', 'Bea Rider'], ['Email Address', 'bea@example.com'], ['Address Line 1', '2 Test Lane'], ['City', 'Chesterfield'], ['UK Postcode', 'S41 1AA']]) await page.getByLabel(label).fill(value)
  await page.getByRole('button', { name: 'Continue to payment' }).click()
  assert.equal(await page.getByText(/^PAY cs_test/).textContent(), secret)

  const session = providers.state.sessions.get(secret.match(/cs_test_\d+/)[0])
  await pay(session.metadata.order_id)
  await page.goto(`${SITE}/checkout/return?session_id=${session.id}`)
  await page.getByText('Payment Confirmed').waitFor()
  await page.waitForFunction(() => localStorage.pb_cart === '[]')
  await page.goto(`${SITE}/checkout`)
  await page.getByText('Your basket is empty.').waitFor()
  assert.equal(await page.getByText('£4.99').count(), 0)
  assert.deepEqual(errors, [])

  if (process.env.SCREENSHOTS) {
    await q('update inventory_levels set reserved=0, on_hand=2 where variant_id=$1', [cat.small])
    await page.goto(`${SITE}/products/test-jersey`)
    await page.getByRole('button', { name: 'S', exact: true }).click()
    await page.waitForTimeout(600)
    await page.screenshot({ path: `${process.env.SCREENSHOTS}/product.png`, fullPage: false })
  }
})

test('the stand-in database met no query it could not run', () => {
  assert.deepEqual(supabase.problems, [])
})
