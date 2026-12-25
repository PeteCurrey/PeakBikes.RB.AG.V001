/** Phase 4: finding, buying, collecting and fitting. Real site, stand-in database, Stripe and email. */
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { SITE } from '../support/ports.mjs'
import { basket, openPage, startSite } from '../support/site.mjs'

let q, one, api, pay, emails, customer, providers, supabase, adminCookie, stop, log
const id = (n) => `50000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const TYRE = id(1), CHAIN = id(2), BIKE = id(3), CHAIN_SUPPLIER = id(9)
const person = { customerPhone: '07700 900123' }
const visit = (startsAt, extra = {}) => ({ startsAt, bikeType: 'mtb', bikeName: 'Test Trail', ...extra })
const quote = (items, extra = {}) => api('/api/checkout/quote', { items, method: 'delivery', ...extra })
const staff = (path, body, method = 'POST') => api(path, body, { method, cookie: adminCookie })
const stock = async (variant) => (await q('select on_hand, reserved from inventory_levels where variant_id=$1', [variant]))[0]
const bookingOf = async (orderId) => (await q('select * from service_bookings where order_id=$1', [orderId]))[0]
const orderOf = async (orderId) => (await q('select status, payment_status, delivery_method, subtotal_gbp::float, shipping_total_gbp::float, total_gbp::float from orders where id=$1', [orderId]))[0]
const shot = (page, name) => process.env.SCREENSHOTS && page.screenshot({ path: `${process.env.SCREENSHOTS}/${name}.png`, fullPage: true })

before(async () => {
  ;({ q, one, api, pay, emails, customer, providers, supabase, adminCookie, stop, log } = await startSite({ workshop: true }))
  const location = await one('select id from stock_locations where is_default')
  const brand = await one(`insert into brands (slug, name) values ('test-brand', 'Test Brand') on conflict (slug) do update set name = excluded.name returning id`)
  const add = async (product, slug, name, type, subtype, variants, specs = {}) => {
    await q(`insert into products (id, slug, name, brand_id, product_type, subtype, status, price_gbp, in_stock, tax_class, specs) values ($1,$2,$3,$4,$5,$6,'published',$7,true,'standard_vat_20',$8)`,
      [product, slug, name, brand, type, subtype, variants[0].price, specs])
    for (const v of variants) {
      await q(`insert into product_variants (id, product_id, sku, title, price_gbp, option_values, shipping_class) values ($1,$2,$3,$4,$5,$6,$7)`, [v.id, product, v.sku, v.title ?? 'Default', v.price, v.options ?? {}, v.size ?? 'standard'])
      if (v.stock) await q(`insert into inventory_levels (variant_id, location_id, on_hand) values ($1,$2,$3) on conflict (variant_id, location_id) do update set on_hand = excluded.on_hand`, [v.id, location, v.stock])
    }
  }
  await add(id(101), 'test-tyre', 'Test Tyre', 'component', 'tyres', [{ id: TYRE, sku: 'TY-1', price: 40, stock: 6 }], { 'Wheel Size': '29"' })
  await add(id(102), 'test-chain', 'Test Chain', 'component', 'chains', [{ id: CHAIN, sku: 'CH-1', price: 30 }])
  await add(id(103), 'test-hardtail', 'Test Hardtail', 'bicycle', 'hardtail', [{ id: BIKE, sku: 'HT-M', title: 'M', price: 900, stock: 2, size: 'bike_freight', options: { size: 'M' } }], { 'Wheel Size': '29"' })
  for (let n = 1; n <= 30; n++) await add(id(200 + n), `test-tool-${n}`, `Test Tool ${String(n).padStart(2, '0')}`, 'accessory', 'tools', [{ id: id(300 + n), sku: `TL-${n}`, price: n, stock: n % 3 }])
  const supplier = await one(`insert into suppliers (name, lead_time_days, sells_online) values ('Hidden Supplier Ltd', 7, true) returning id`)
  await q(`insert into supplier_products (id, supplier_id, variant_id, last_cost_gbp, stock_level, stock_checked_at, lead_time_days) values ($1,$2,$3,11.11,5,now(),3)`, [CHAIN_SUPPLIER, supplier, CHAIN])
})
after(() => stop?.())

test('lists filter, sort and page on the server, and never repeat or lose a product', async () => {
  const names = async (path) => [...(await (await fetch(SITE + path)).text()).matchAll(/href="\/products\/(test-tool-\d+)"/g)].map((m) => m[1])
  const first = new Set(await names('/accessories/tools?sort=price-asc'))
  const second = new Set(await names('/accessories/tools?sort=price-asc&page=2'))
  assert.deepEqual([first.size, second.size], [24, 6])
  assert.equal([...first].some((name) => second.has(name)), false)
  assert.ok(first.has('test-tool-1') && second.has('test-tool-30'))
  assert.equal(new Set(await names('/accessories/tools?min=5&max=7')).size, 3)
  assert.equal(new Set(await names('/components/forks')).size, 0)
  const html = await (await fetch(`${SITE}/products/test-tyre`)).text()
  assert.match(html, /Tyres and tubeless/)
  assert.equal((await fetch(`${SITE}/products/no-such-thing`)).status, 404)
})

test('nothing about the supplier or its costs reaches the browser', async () => {
  for (const path of ['/products/test-chain', '/components/groupsets', '/api/catalogue?q=chain']) {
    const text = await (await fetch(SITE + path)).text()
    assert.match(text, /Test Chain/)
    assert.doesNotMatch(text, /Hidden Supplier|11\.11|cost_price|last_cost|supplier_product/i, path)
  }
  assert.doesNotMatch(JSON.stringify(await quote([{ variantId: CHAIN, qty: 1, fit: true }])), /Hidden Supplier|11\.11|supplierProduct/i)
})

test('delivery is priced by postcode, and refused where no price is set', async () => {
  const tyre = [{ variantId: TYRE, qty: 1 }]
  assert.equal((await quote(tyre, { postcode: 'S41 7JD' })).delivery.priceGbp, 4.99)
  assert.equal((await quote([{ variantId: TYRE, qty: 2 }], { postcode: 'S41 7JD' })).delivery.priceGbp, 0)
  assert.equal((await quote(tyre, { postcode: 'BT1 1AA' })).delivery.available, false)
  assert.equal((await quote([{ variantId: BIKE, qty: 1 }], { postcode: 'S41 7JD' })).delivery.available, false)
  const refused = await api('/api/checkout', basket(tyre, { shippingAddress: { line1: '1 Test Lane', city: 'Belfast', postcode: 'BT1 1AA' } }))
  assert.deepEqual([refused.status, refused.code], [422, 'no_delivery'])
  assert.equal((await stock(TYRE)).reserved, 0)

  // Staff set a price, and it applies at once
  const zone = await one(`select id from shipping_zones where code='northern-ireland'`)
  const price = { action: 'rate', id: null, zoneId: zone, name: 'Northern Ireland parcel', priceGbp: 12, freeFromGbp: null, classes: ['standard'], perItem: false, daysMin: 2, daysMax: 4 }
  assert.equal((await api('/api/admin/delivery', price)).status, 401)
  assert.equal((await staff('/api/admin/delivery', price)).ok, true)
  assert.equal((await staff('/api/admin/delivery', price)).status, 409)
  const now = await quote(tyre, { postcode: 'BT1 1AA' })
  assert.deepEqual([now.delivery.priceGbp, now.delivery.estimate], [12, '2 to 4 days'])
})

test('collection: no address, no delivery charge, and the right emails', async () => {
  const r = await api('/api/checkout', basket([{ variantId: TYRE, qty: 1 }], { method: 'collection', shippingAddress: undefined, customerEmail: 'collect@example.com' }))
  assert.equal(r.ok, true, JSON.stringify(r))
  assert.equal(r.order.total_gbp, 40)
  await pay(r.order.id)
  const [mail] = await emails(`Order ${r.order.order_number} confirmed`)
  assert.match(mail.text, /ready to collect/)
  assert.doesNotMatch(mail.text, /Delivering to|on its way/)
  assert.equal((await staff('/api/admin/orders', { action: 'ready_to_collect', orderId: r.order.id }, 'PATCH')).ok, true)
  const item = await one('select id from order_items where order_id=$1', [r.order.id])
  assert.equal((await staff('/api/admin/orders', { orderId: r.order.id, items: [{ orderItemId: item, qtyToFulfil: 1 }] }, 'PATCH')).status, 200)
  assert.deepEqual(await stock(TYRE), { on_hand: 5, reserved: 0 })
  assert.equal((await emails(`${r.order.order_number} is on its way`, 0)).length, 0)
})

test('two tyres with fitting: one payment, one slot, and finishing the job completes the order', async () => {
  const items = [{ variantId: TYRE, qty: 2, fit: true }]
  const seen = await quote(items)
  assert.equal(seen.method, 'collection')
  const labour = seen.visit.quote.labourGbp
  assert.equal(seen.visit.quote.lines.length, 1)
  assert.ok(labour > 0 && seen.visit.slots.length > 0)
  const startsAt = seen.visit.slots[0]

  const wrong = async (extra, code) => assert.equal((await api('/api/checkout', basket(items, { ...person, ...extra }))).code, code)
  await wrong({}, 'visit_needed')
  await wrong({ visit: visit(null) }, 'time_needed')
  await wrong({ visit: visit('2020-01-01T09:00:00.000Z') }, 'slot_taken')
  await wrong({ visit: visit(startsAt), customerPhone: undefined }, 'phone_needed')
  assert.equal((await stock(TYRE)).reserved, 0)

  const r = await api('/api/checkout', basket(items, { ...person, visit: visit(startsAt) }))
  assert.equal(r.ok, true, JSON.stringify(r))
  assert.equal(r.order.total_gbp, 80 + labour)
  assert.equal((await stock(TYRE)).reserved, 2)
  assert.equal((await bookingOf(r.order.id)).status, 'pending_payment')
  assert.equal((await quote(items)).visit.slots.includes(startsAt), false, 'the slot is held')
  await pay(r.order.id)

  const job = await bookingOf(r.order.id)
  assert.equal(job.status, 'confirmed')
  assert.equal((await emails(`Booking ${job.booking_reference} confirmed`)).length, 1)
  assert.match((await emails(`Order ${r.order.order_number} confirmed`))[0].text, /fit your parts/)
  const page = await (await fetch(`${SITE}/workshop/job/${job.access_token}`)).text()
  assert.match(page, /Test Tyre/)

  const act = (action, extra = {}) => staff('/api/admin/workshop', { action, jobId: job.id, ...extra })
  assert.equal((await act('stage', { stage: 'in_progress' })).ok, true)
  // Started work cannot be cancelled from the order screen
  assert.equal((await staff('/api/admin/orders', { action: 'cancel', orderId: r.order.id }, 'PATCH')).status, 409)
  await act('save_job', { mechanicId: null, checkInCondition: '', checkInPhotos: [], serviceNotes: '', workDone: 'Fitted two tyres.', minutesSpent: 30 })
  const done = await act('stage', { stage: 'collected' })
  assert.equal(done.ok, true, JSON.stringify(done))
  assert.deepEqual(await stock(TYRE), { on_hand: 3, reserved: 0 })
  assert.equal((await orderOf(r.order.id)).status, 'fulfilled')
})

test('payment that fails or runs out frees the part and the slot together', async () => {
  const items = [{ variantId: TYRE, qty: 1, fit: true }]
  const startsAt = (await quote(items)).visit.slots[0]
  const r = await api('/api/checkout', basket(items, { ...person, visit: visit(startsAt) }))
  assert.equal(r.ok, true, JSON.stringify(r))
  await q(`update orders set reservation_expires_at = now() - interval '1 minute' where id=$1`, [r.order.id])
  await q('select release_expired_order_reservations(50)')
  assert.equal((await stock(TYRE)).reserved, 0)
  assert.equal((await bookingOf(r.order.id)).status, 'cancelled')
  assert.equal((await quote(items)).visit.slots.includes(startsAt), true)
})

test('two people want the same slot: one gets it, and the other holds no stock', async () => {
  const items = [{ variantId: TYRE, qty: 1, fit: true }]
  const startsAt = (await quote(items)).visit.slots[0]
  const both = await Promise.all([1, 2].map((n) => api('/api/checkout', basket(items, { ...person, customerEmail: `race${n}@example.com`, visit: visit(startsAt) }))))
  assert.deepEqual(both.map((r) => r.ok).sort(), [false, true])
  assert.equal(both.find((r) => !r.ok).code, 'slot_taken')
  assert.equal((await stock(TYRE)).reserved, 1)
  await q(`select cancel_unpaid_order($1, 'test')`, [both.find((r) => r.ok).order.id])
})

test('a package fits some parts free, as the price list says', async () => {
  const items = [{ variantId: CHAIN, qty: 1, fit: true }]
  const seen = await quote(items)
  const free = seen.visit.packages.find((item) => item.fitsFree)
  assert.ok(free, 'a package that fits chains free')
  assert.ok(seen.visit.quote.labourGbp > 0)
  assert.equal((await quote(items, { packageSlug: free.slug })).visit.quote.labourGbp, free.priceGbp)
  assert.equal(seen.visit.packages.some((item) => /e-?bike/i.test(item.name)), false, 'e-bike packages need a motor check first')
})

test('a supplier part: fitted only after it is due, ordered in on payment, and booked in before the job can finish', async () => {
  const items = [{ variantId: CHAIN, qty: 1, fit: true }]
  const seen = await quote(items)
  assert.deepEqual([seen.lines[0].supply, seen.lines[0].leadTimeDays], ['supplier', 3])
  const earliest = await one(`select to_char((now() at time zone 'Europe/London')::date + 4, 'YYYY-MM-DD')`)
  assert.equal(seen.visit.from, earliest)
  assert.ok(seen.visit.slots.every((slot) => slot.slice(0, 10) >= earliest))

  const r = await api('/api/checkout', basket(items, { ...person, visit: visit(seen.visit.slots[0]) }))
  assert.equal(r.ok, true, JSON.stringify(r))
  await pay(r.order.id)
  const po = await q(`select p.id, p.status, i.qty_ordered from purchase_orders p join purchase_order_items i on i.purchase_order_id=p.id where i.variant_id=$1`, [CHAIN])
  assert.deepEqual(po.map((row) => [row.status, row.qty_ordered]), [['draft', 1]])

  const job = await bookingOf(r.order.id)
  const act = (action, extra = {}) => staff('/api/admin/workshop', { action, jobId: job.id, ...extra })
  await act('stage', { stage: 'in_progress' })
  await act('save_job', { mechanicId: null, checkInCondition: '', checkInPhotos: [], serviceNotes: '', workDone: 'New chain.', minutesSpent: 30 })
  const early = await act('stage', { stage: 'collected' })
  assert.equal(early.status, 409)
  assert.match(early.error, /not been booked in/)
  const location = await one('select id from stock_locations where is_default')
  await q(`select adjust_inventory_stock($1, $2, 'goods_received', 1, 'delivery', null, 'purchase_order', 'x')`, [CHAIN, location])
  assert.equal((await act('stage', { stage: 'collected' })).ok, true)
  assert.deepEqual(await stock(CHAIN), { on_hand: 0, reserved: 0 })
  assert.equal((await orderOf(r.order.id)).status, 'fulfilled')
})

const buyFitted = async (email) => {
  const items = [{ variantId: TYRE, qty: 1, fit: true }]
  const seen = await quote(items)
  const r = await api('/api/checkout', basket(items, { ...person, customerEmail: email, visit: visit(seen.visit.slots[0]) }))
  assert.equal(r.ok, true, JSON.stringify(r))
  await pay(r.order.id)
  return { order: r.order, labour: seen.visit.quote.labourGbp, slot: seen.visit.slots[0], items, job: await bookingOf(r.order.id) }
}

test('customer cancels the fitting but keeps the part', async () => {
  const { order, labour, slot, items, job } = await buyFitted('keep@example.com')
  assert.equal((await api(`/api/services/job/${job.access_token}`, { action: 'cancel' })).ok, true)
  const after = await bookingOf(order.id)
  assert.deepEqual([after.status, Number(after.refund_due_gbp)], ['cancelled', labour])
  assert.equal((await quote(items)).visit.slots.includes(slot), true)
  assert.equal((await stock(TYRE)).reserved, 1, 'the part is still theirs')
  assert.equal((await orderOf(order.id)).status, 'confirmed')

  const refund = await staff('/api/admin/returns', { orderId: order.id, reason: 'Fitting cancelled', refundAmountGbp: labour, items: [] })
  assert.equal(refund.refundRecord.status, 'succeeded')
  assert.equal((await staff('/api/admin/orders', { orderId: order.id, items: [{ orderItemId: await one(`select id from order_items where order_id=$1 and line_kind='product'`, [order.id]), qtyToFulfil: 1 }] }, 'PATCH')).ok, true)
  assert.equal((await orderOf(order.id)).status, 'fulfilled')
  assert.deepEqual([(await orderOf(order.id)).payment_status, (await stock(TYRE)).reserved], ['partially_refunded', 0])
})

test('staff take the part off: its fitting, slot and money all follow', async () => {
  const { order, labour, job } = await buyFitted('drop@example.com')
  const before = await stock(TYRE)
  const part = await one(`select id from order_items where order_id=$1 and line_kind='product'`, [order.id])
  const r = await staff('/api/admin/orders', { action: 'cancel', orderId: order.id, itemIds: [part] }, 'PATCH')
  assert.deepEqual([r.refundGbp, r.bookingCancelled, (await orderOf(order.id)).status], [40 + labour, true, 'cancelled'], JSON.stringify(r))
  assert.deepEqual(await stock(TYRE), { on_hand: before.on_hand, reserved: before.reserved - 1 })
  assert.equal((await emails(`Booking ${job.booking_reference} cancelled`)).length, 1)
})

test('a bike is collected at a booked set-up time', async () => {
  const items = [{ variantId: BIKE, qty: 1 }]
  const seen = await quote(items, { method: 'collection' })
  assert.deepEqual([seen.visit.minutes, seen.visit.handover], [30, true])
  const r = await api('/api/checkout', basket(items, { ...person, method: 'collection', shippingAddress: undefined, visit: visit(seen.visit.slots[0], { bikeType: 'New bike' }) }))
  assert.equal(r.ok, true, JSON.stringify(r))
  assert.equal(r.order.total_gbp, 900)
  await pay(r.order.id)
  assert.equal((await bookingOf(r.order.id)).status, 'confirmed')
})

test('admin: opening stock is saved, and lists show real stock and parent categories', async () => {
  const size = (sku, title, stock) => ({ sku, title, price_gbp: 10, stock_count: stock, option_values: { size: title } })
  const body = { name: 'Admin Made Glove', slug: 'admin-made-glove', product_type: 'accessory', subtype: 'gloves', price_gbp: 10, status: 'draft' }
  const made = await api('/api/admin/products', { ...body, variants: [size('AG-S', 'S', 4), size('AG-M', 'M', 0)] }, { cookie: adminCookie })
  assert.equal(made.status, 201, JSON.stringify(made))
  const stock = (sku) => one('select coalesce(sum(l.on_hand),0)::int from product_variants v left join inventory_levels l on l.variant_id=v.id where v.sku=$1', [sku])
  assert.deepEqual([await stock('AG-S'), await stock('AG-M')], [4, 0])

  const saved = await q('select id, sku, title from product_variants where product_id=$1 order by sku desc', [made.product.id])
  const kept = saved.map((v) => ({ ...size(v.sku, v.title, 99), id: v.id }))
  const changed = await api(`/api/admin/products/${made.product.id}`, { ...body, variants: [...kept, size('AG-L', 'L', 3)] }, { method: 'PATCH', cookie: adminCookie })
  assert.equal(changed.ok, true, JSON.stringify(changed))
  // Saving a product never changes the stock of a size it already had
  assert.deepEqual([await stock('AG-S'), await stock('AG-L')], [4, 3])

  const parent = await one(`insert into categories (slug, name) values ('hand-wear', 'Hand Wear') returning id`)
  await q(`insert into categories (slug, name, parent_id) values ('warm-gloves', 'Warm Gloves', $1)`, [parent])
  const read = async (path) => (await (await fetch(SITE + path, { headers: { cookie: adminCookie } })).text()).replace(/<!-- -->/g, '')
  assert.match(await read('/admin/products'), /Admin Made Glove[\s\S]*?>7 units</)
  assert.match(await read('/admin/inventory'), /AG-M · M/)
  // As an import leaves it. Saving would clear a category that is not ticked.
  await q(`update products set category_id=(select id from categories where slug='warm-gloves') where id=$1`, [made.product.id])
  assert.match(await read(`/admin/products/${made.product.id}`), /checked=""[^>]*>\s*(<span>)?Warm Gloves/)
  assert.match(await read('/admin/categories'), /Warm Gloves<\/td>[\s\S]*?>Hand Wear<\/td>/)
})

test('back in stock: one email, then the address is gone', async () => {
  const tool = id(303) // none in stock
  assert.equal((await api('/api/catalogue/alerts', { variantId: tool, email: 'wait@example.com', consent: false })).status, 400)
  assert.equal((await api('/api/catalogue/alerts', { variantId: tool, email: 'wait@example.com', consent: true })).ok, true)
  const run = () => api('/api/internal/cron/orchestrator', undefined, { method: 'GET', cookie: adminCookie })
  assert.equal((await run()).stockAlertsQueued, 0)
  const location = await one('select id from stock_locations where is_default')
  await q(`insert into inventory_levels (variant_id, location_id, on_hand) values ($1,$2,2) on conflict (variant_id, location_id) do update set on_hand=2`, [tool, location])
  assert.equal((await run()).stockAlertsQueued, 1)
  assert.equal((await emails('Test Tool 03 is available again')).length, 1)
  assert.equal(await one('select count(*)::int from back_in_stock_subscriptions'), 0)
})

test('scheduled products go on sale when due, and an incomplete one goes back to draft', async () => {
  const run = () => api('/api/internal/cron/orchestrator', undefined, { method: 'GET', cookie: adminCookie })
  const add = async (n, slug, when, complete) => {
    await q(`insert into products (id, slug, name, brand_id, product_type, status, price_gbp, compare_at_gbp, scheduled_publish_at, specs) values ($1,$2,$2,(select id from brands where slug='test-brand'),'accessory','scheduled',10,12,now() + $3::interval,'{"MPN":"M1","Colour":"Red"}')`, [id(n), slug, when])
    await q(`insert into product_variants (id, product_id, sku, title, price_gbp, cost_price_gbp, shipping_class) values ($1,$2,$3,'Default',10,4,'standard')`, [id(n + 10), id(n), slug])
    if (complete) await q(`insert into product_media (product_id, url, media_type, rights_basis) values ($1,'https://example.com/a.jpg','image','own')`, [id(n)])
  }
  await add(801, 'sched-ready', '-1 hour', true)
  await add(802, 'sched-incomplete', '-1 hour', false)
  await add(803, 'sched-later', '1 day', true)
  assert.equal((await fetch(`${SITE}/products/sched-ready`)).status, 404)
  assert.deepEqual((await run()).products, { published: 1, returnedToDraft: 1 })
  assert.equal((await fetch(`${SITE}/products/sched-ready`)).status, 200)
  assert.deepEqual((await q(`select status from products where slug like 'sched-%' order by slug`)).map((p) => p.status), ['draft', 'scheduled', 'published'])
  assert.deepEqual((await run()).products, { published: 0, returnedToDraft: 0 })

  const home = await (await fetch(`${SITE}/admin`, { headers: { cookie: adminCookie } })).text()
  assert.match(home, /Not put on sale: sched-incomplete/)
  assert.match(home, /New order: /)
  assert.match(await (await fetch(`${SITE}/admin/notifications`, { headers: { cookie: adminCookie } })).text(), /Not put on sale: sched-incomplete/)
  assert.doesNotMatch(await (await fetch(`${SITE}/admin`, { headers: { RSC: '1' } })).text(), /New order: /)
})

test('a signed-in customer sees the order, the booking and what was fitted', async () => {
  await q('update inventory_levels set on_hand=9, reserved=0 where variant_id=$1', [TYRE])
  const rider = await customer('ann@example.com')
  const items = [{ variantId: TYRE, qty: 1, fit: true }]
  const seen = await quote(items)
  const r = await api('/api/checkout', basket(items, { ...person, customerEmail: 'ann@example.com', visit: visit(seen.visit.slots[0], { bikeId: rider.bikeId }) }), { cookie: rider.cookie })
  assert.equal(r.ok, true, JSON.stringify(r))
  await pay(r.order.id)
  const job = await bookingOf(r.order.id)
  assert.equal(job.bike_id, rider.bikeId)
  const read = async (path) => {
    const res = await fetch(SITE + path, { headers: { cookie: rider.cookie } })
    assert.equal(res.status, 200, path)
    return (await res.text()).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--.*?-->/g, '')
  }
  const order = await read(`/account/orders/${r.order.id}`)
  for (const text of ['Fitted in our workshop', job.booking_reference, 'See this booking', 'Collect from']) assert.ok(order.includes(text), text)
  assert.doesNotMatch(order, /Tracking has not yet/)
  assert.doesNotMatch(await read(`/account/bikes/${rider.bikeId}`), /Parts we have fitted/)

  const act = (action, extra = {}) => staff('/api/admin/workshop', { action, jobId: job.id, ...extra })
  await act('stage', { stage: 'in_progress' })
  await act('save_job', { mechanicId: null, checkInCondition: '', checkInPhotos: [], serviceNotes: '', workDone: 'Fitted a tyre.', minutesSpent: 30 })
  assert.equal((await act('stage', { stage: 'collected' })).ok, true)
  const bike = await read(`/account/bikes/${rider.bikeId}`)
  for (const text of ['Parts we have fitted', 'Test Tyre', 'Buy it again']) assert.ok(bike.includes(text), text)

  // The tyre can be returned; the labour cannot
  const lines = await q('select id, line_kind from order_items where order_id=$1', [r.order.id])
  const back = (kind) => api('/api/account/returns', { orderId: r.order.id, reason: 'changed_mind', items: [{ orderItemId: lines.find((l) => l.line_kind === kind).id, qty: 1 }], customerNotes: 'It is the wrong width.' }, { cookie: rider.cookie })
  assert.match((await back('fitting')).error, /do not belong/)
  const returned = await back('product')
  assert.equal(returned.ok, true, JSON.stringify(returned))
  const mine = await fetch(`${SITE}/account/orders/${r.order.id}`, { headers: { cookie: (await customer('other@example.com')).cookie } })
  assert.equal(/Test Tyre/.test(await mine.text()), false, 'another customer cannot open it')
})

test('repairs link to parts only when the shop sells them', async () => {
  const text = await (await fetch(`${SITE}/services/repairs`)).text()
  assert.match(text, /components\/tyres/)
  assert.doesNotMatch(text, /partsLinks[^}]*components\/forks/)
})

test('in the browser: a phone buys a tyre with fitting, and staff see the job', async (t) => {
  await q('update inventory_levels set on_hand=9, reserved=0 where variant_id=$1', [TYRE])
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await openPage(browser)
  await page.goto(`${SITE}/components/tyres`)
  await shot(page, 'p4-list')
  await page.goto(`${SITE}/products/test-tyre`)
  await page.getByText('In stock in Chesterfield').first().waitFor()
  await page.getByText('Next free time').waitFor()
  await shot(page, 'p4-product')
  await page.getByLabel(/Fit it for me/).check()
  await page.getByRole('button', { name: 'Add with fitting' }).click()
  await page.getByText('Collect with your bike').waitFor()
  await shot(page, 'p4-basket')
  await page.getByRole('link', { name: 'Checkout' }).click()
  await page.getByLabel('Full name').fill('Bea Rider')
  await page.getByLabel('Email address').fill('bea@example.com')
  await page.getByLabel('Phone').fill('07700 900123')
  await page.getByLabel('Type of bike').selectOption('mtb')
  await page.getByRole('group', { name: /^Times on/ }).getByRole('button').first().click()
  await shot(page, 'p4-checkout')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  await page.getByRole('button', { name: 'Continue to payment' }).click()
  const secret = await page.getByText(/^PAY cs_test/).textContent()
  const session = providers.state.sessions.get(secret.match(/cs_test_\d+/)[0])
  await pay(session.metadata.order_id)
  assert.deepEqual(page.problems, [])

  const job = await bookingOf(session.metadata.order_id)
  const desk = await openPage(browser, { width: 1440, height: 900 }, adminCookie)
  await desk.goto(`${SITE}/admin/services/${job.id}`)
  await desk.getByText('Bought with this booking').waitFor()
  await shot(desk, 'p4-staff-job')
  await desk.goto(`${SITE}/admin/orders`)
  await desk.getByText('with fitting').first().waitFor()
  await desk.getByRole('button', { name: 'Open' }).first().click()
  await desk.getByText('Take off the order').first().waitFor()
  await shot(desk, 'p4-staff-order')
  await desk.goto(`${SITE}/admin/configuration/shipping`)
  await desk.getByText('No price for:').first().waitFor()
  await shot(desk, 'p4-staff-delivery')
  await q(`insert into stripe_terminal_readers (stripe_reader_id, label, status) values ('tmr_1', 'Test Reader', 'online') on conflict do nothing`)
  await desk.goto(`${SITE}/admin/pos`)
  await desk.getByLabel('Find by name, SKU or barcode').fill('tool 05')
  await desk.getByLabel('Item').selectOption({ index: 1 })
  await desk.getByLabel('Qty').fill('2')
  await desk.getByText('£10.00', { exact: true }).waitFor()
  assert.equal(await desk.getByText(/VAT/).count(), 0)
  await desk.getByRole('button', { name: /Send Payment/ }).click()
  await desk.getByText(/sent to the reader/).waitFor()
  await shot(desk, 'till')
  await desk.goto(`${SITE}/admin`)
  await shot(desk, 'admin-home')
  assert.deepEqual(desk.problems, [])
})

test('the stand-in database met no query it could not run', () => assert.deepEqual(supabase.problems, [], log().slice(-2000)))
