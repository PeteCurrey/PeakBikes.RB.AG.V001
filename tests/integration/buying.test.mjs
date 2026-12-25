import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import Stripe from 'stripe'
import { chromium } from '@playwright/test'
import { SITE } from '../support/ports.mjs'
import { basket, openPage, startSite } from '../support/site.mjs'

let site, cat, supabase, providers, adminCookie, q, one, api, webhook, sessionOf, intent, pay, emails, orderRow, held, customer

before(async () => {
  site = await startSite()
  ;({ cat, supabase, providers, adminCookie, q, one, api, webhook, sessionOf, intent, pay, emails, orderRow, held, customer } = site)
})
after(() => site?.stop())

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

test('goods with no VAT rate are refused, and nothing is held', async () => {
  const before = await held(cat.helmet)
  const setClass = (code) => q(`update products set tax_class=$1 where id=(select product_id from product_variants where id=$2)`, [code, cat.helmet])
  await setClass('zero_rated')
  try {
    const r = await api('/api/checkout', basket([{ variantId: cat.small, qty: 1 }, { variantId: cat.helmet, qty: 1 }]))
    assert.deepEqual([r.status, r.code], [422, 'not_for_sale'])
    assert.match(r.error, /Test Helmet/)
    assert.equal(await held(cat.helmet), before)
  } finally {
    await setClass('zero_rated_0')
  }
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

test('the till: right VAT, a hold that ends, and nothing held when the reader is off', async () => {
  const sell = (items, key = randomUUID()) => api('/api/admin/pos/checkout', { idempotencyKey: key, readerId: 'tmr_1', items }, { cookie: adminCookie })
  await q('update inventory_levels set on_hand = on_hand + 5')
  const before = [await held(cat.small), await held(cat.helmet)]
  const key = randomUUID()
  const items = [{ variantId: cat.small, qty: 1 }, { variantId: cat.helmet, qty: 1 }]
  const sale = await sell(items, key)
  assert.equal(sale.status, 201, sale.error)
  // £20 jersey at 20% and a £30 zero-rated helmet
  assert.deepEqual([Number(sale.order.total_gbp), Number(sale.order.vat_total_gbp)], [50, 3.33])
  assert.equal(providers.state.tillPayments.at(-1).amount, 5000)
  assert.ok(new Date(sale.order.reservation_expires_at) > new Date())
  assert.equal((await sell(items, key)).order.id, sale.order.id)
  assert.equal(providers.state.tillPayments.length, 1)

  providers.state.failReader = true
  const failed = await sell([{ variantId: cat.small, qty: 1 }])
  providers.state.failReader = false
  assert.equal(failed.status, 502)
  assert.match(failed.error, /nothing was charged/)
  assert.equal(providers.state.tillPayments.at(-1).status, 'canceled')
  assert.equal(await held(cat.small), before[0] + 1)

  // Nobody presents a card: the stock comes back
  await q(`update orders set reservation_expires_at = now() - interval '1 minute' where id=$1`, [sale.order.id])
  await one('select release_expired_order_reservations(10)')
  assert.deepEqual([await held(cat.small), await held(cat.helmet)], before)

  const draft = await one(`insert into products (slug, name, product_type, price_gbp) values ('draft-pump', 'Draft Pump', 'accessory', 9) returning id`)
  const variant = await one(`insert into product_variants (product_id, sku, title, price_gbp) values ($1, 'DP-1', 'Default', 9) returning id`, [draft])
  assert.match((await sell([{ variantId: variant, qty: 1 }])).error, /Draft Pump is not on sale/)
})

test('Peak Club: renewals, failed payments and a change of plan are recorded', async () => {
  const member = await customer('member@example.com')
  await q(`update membership_plans set stripe_price_id = 'price_' || billing_interval`)
  const [plan] = await q(`select id from membership_plans where billing_interval='month'`)
  let n = 0
  const send = (type, object) => {
    const payload = JSON.stringify({ id: `evt_club_${++n}`, object: 'event', type, created: Math.floor(Date.now() / 1000) + n, data: { object } })
    const signature = new Stripe('sk_test_local').webhooks.generateTestHeaderString({ payload, secret: 'whsec_local' })
    return api('/api/webhooks/subscriptions', payload, { headers: { 'stripe-signature': signature } })
  }
  const record = async () => (await q(`select status, billing_interval, gross_amount_gbp::float price, current_period_end from customer_subscriptions where customer_id=$1`, [member.id]))[0]
  const session = (planId) => ({ id: 'cs_club', object: 'checkout.session', mode: 'subscription', payment_status: 'paid', subscription: 'sub_1', customer: 'cus_1', metadata: { peak_customer_id: member.id, peak_plan_id: planId } })
  assert.equal((await send('checkout.session.completed', session(randomUUID()))).status, 400)
  assert.equal((await send('checkout.session.completed', session(plan.id))).ok, true)
  assert.deepEqual(await record(), { status: 'active', billing_interval: 'month', price: 7.99, current_period_end: null })

  const invoice = { id: 'in_1', object: 'invoice', amount_paid: 799, parent: { type: 'subscription_details', subscription_details: { subscription: 'sub_1' } } }
  await send('invoice.payment_failed', { ...invoice, amount_paid: 0 })
  assert.equal((await record()).status, 'past_due')
  await send('invoice.paid', invoice)
  assert.equal((await record()).status, 'active')

  const end = Math.floor(Date.now() / 1000) + 365 * 86_400
  await send('customer.subscription.updated', { id: 'sub_1', object: 'subscription', status: 'active', metadata: {}, items: { data: [{ id: 'si_1', price: { id: 'price_year' }, current_period_start: end - 100, current_period_end: end }] } })
  const now = await record()
  assert.deepEqual([now.billing_interval, now.price, new Date(now.current_period_end).getTime()], ['year', 79, end * 1000])
})

test('in the browser: choose, add, pay, and the basket empties', async (t) => {
  await q('update inventory_levels set reserved=0, on_hand=2 where variant_id=$1', [cat.small])
  await q('update inventory_levels set reserved=0, on_hand=0 where variant_id=$1', [cat.large])
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await openPage(browser)

  await page.goto(`${SITE}/products/test-jersey`)
  await page.getByRole('button', { name: 'Choose an option' }).waitFor()
  assert.equal(await page.getByRole('button', { name: 'XL' }).count(), 0)
  assert.equal(await page.getByRole('button', { name: 'L, sold out' }).isDisabled(), true)
  assert.equal(await page.getByText('height guide').count(), 0)
  await page.getByRole('button', { name: 'S', exact: true }).click()
  await page.getByText('Product code TJ-S').waitFor()
  await page.getByText('In stock in Chesterfield: 2 left').waitFor()
  await page.getByRole('button', { name: 'Increase quantity' }).first().click()
  assert.equal(await page.getByRole('button', { name: 'Increase quantity' }).first().isDisabled(), true)
  await page.getByRole('button', { name: 'Add to basket', exact: true }).click()
  await page.waitForFunction(() => JSON.parse(localStorage.pb_cart || '[]')[0]?.quantity === 2)

  await page.goto(`${SITE}/checkout`)
  await page.getByText('Total before delivery').waitFor()
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/checkout.png`, fullPage: true })
  await page.getByLabel('Full Name').fill('Bea Rider')
  await page.getByLabel('Email Address').fill('bea@example.com')
  await page.getByLabel('Address Line 1').fill('2 Test Lane')
  await page.getByLabel('City').fill('Chesterfield')
  await page.getByLabel('UK Postcode').fill('S41 1AA')
  await page.getByText('£44.99').waitFor()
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
  assert.deepEqual(page.problems, [])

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
