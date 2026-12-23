import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createTestDatabase, seedCatalogue } from '../support/database.mjs'

let db, cat, sp, day, fit
const q = async (sql, args) => (await db.query(sql, args)).rows
const one = async (sql, args) => (await q(sql, args))[0]
let n = 0
const line = (extra) => ({ product_name: 'Item', variant_title: 'One', sku: 'X', unit_price_gbp: 20, tax_rate: 0.2, vat_amount_gbp: 0, discount_amount_gbp: 0, line_total_gbp: 20, qty_ordered: 1, ...extra })
const supplierLine = (qty = 1) => line({ variant_id: cat.small, supply: 'supplier', supplier_product_id: sp, qty_ordered: qty, lead_time_days: 5 })
const order = async (lines, booking = null, time = null) => one(
  `select * from create_checkout_order($1, $2, null, $3, $4, ($5 || ' ' || $6)::timestamp at time zone 'Europe/London')`,
  [{ idempotency_key: `k${++n}`, customer_email: 'a@example.com', customer_name: 'A', shipping_address: {}, subtotal_gbp: 20, discount_total_gbp: 0, shipping_total_gbp: 0, vat_total_gbp: 0, total_gbp: 20, reservation_expires_at: new Date(Date.now() + 6e5).toISOString() },
    JSON.stringify(lines), booking, booking ? JSON.stringify([{ line_type: 'labour', service_id: fit.id, description: fit.name, unit_price_gbp: 25 }]) : null, time ? day : null, time])
const booking = () => ({ booking_reference: `B-${n}`, channel: 'workshop', customer_name: 'A', customer_email: 'a@example.com', bike_type: 'mtb', selected_service_title: fit.name, work_minutes: fit.max_minutes })
const pay = async (id) => (await one(`select confirm_order_payment($1, 'stripe', $2, $3, 20) o`, [id, `e${n}`, `p${id}`])).o
const level = () => one('select on_hand, reserved, available_to_sell from inventory_levels where variant_id = $1', [cat.small])
const supply = () => one('select * from variant_supply(array[$1]::uuid[])', [cat.small])

before(async () => {
  db = await createTestDatabase()
  cat = await seedCatalogue(db)
  await db.exec(fs.readFileSync('supabase/seed/workshop_price_list.sql', 'utf8'))
  fit = await one(`select * from service_catalog where slug = 'chain-replacement'`)
  day = (await one(`select to_char(current_date + 8, 'YYYY-MM-DD') d`)).d
  await db.exec(`insert into workshop_opening_hours select g, '09:00', '17:00' from generate_series(0, 6) g;
    insert into workshop_mechanics (id, name) values ('30000000-0000-4000-8000-000000000001', 'One');
    insert into workshop_shifts (mechanic_id, weekday, starts_at, ends_at) select '30000000-0000-4000-8000-000000000001', g, '09:00', '17:00' from generate_series(0, 6) g;
    update inventory_levels set on_hand = 0 where variant_id = '${cat.small}'`)
  const s = await one(`insert into suppliers (name, lead_time_days) values ('Test Supplier', 7) returning id`)
  sp = (await one(`insert into supplier_products (supplier_id, variant_id, last_cost_gbp, stock_level, stock_checked_at, lead_time_days) values ($1, $2, 9, 3, now(), 5) returning id`, [s.id, cat.small])).id
})

test('supplier stock shows only when we may sell it online, and goes unconfirmed when old', async () => {
  assert.equal((await supply()).supply, 'none')
  await db.exec('update suppliers set sells_online = true')
  assert.deepEqual(await supply(), { variant_id: cat.small, own_stock: 0, supply: 'supplier', orderable: 3, lead_time_days: 5 })
  await db.exec(`update supplier_products set stock_checked_at = now() - interval '25 hours'`)
  assert.equal((await supply()).supply, 'unconfirmed')
  await assert.rejects(order([supplierLine()]), /Insufficient available stock/)
  await db.exec('update supplier_products set stock_checked_at = now()')
})

test('a supplier order never touches our stock, and payment drafts one purchase order', async () => {
  const a = await order([supplierLine(2)])
  assert.equal((await supply()).orderable, 1)
  await assert.rejects(order([supplierLine(2)]), /Insufficient available stock/)
  assert.deepEqual(await level(), { on_hand: 0, reserved: 0, available_to_sell: 0 })
  assert.equal((await q('select 1 from purchase_orders')).length, 0)
  assert.equal(await pay(a.id), 'confirmed')
  assert.equal(await pay(a.id), 'already_recorded')
  const b = await order([supplierLine(1)])
  await pay(b.id)
  const pos = await q('select p.status, i.qty_ordered, i.unit_cost_gbp::float cost from purchase_orders p join purchase_order_items i on i.purchase_order_id = p.id')
  assert.deepEqual(pos, [{ status: 'draft', qty_ordered: 3, cost: 9 }])
})

test('a delivery goes to waiting customers first', async () => {
  const loc = (await one('select id from stock_locations where is_default')).id
  await db.query(`select adjust_inventory_stock($1, $2, 'goods_received', 4, 'delivery', null, 'purchase_order', 'x')`, [cat.small, loc])
  assert.deepEqual(await level(), { on_hand: 4, reserved: 3, available_to_sell: 1 })
  assert.equal((await q(`select 1 from order_items where supply = 'supplier'`)).length, 0)
})

test('part and fitting are held together, released together and paid together', async () => {
  const loc = (await one('select id from stock_locations where is_default')).id
  const part = () => line({ variant_id: cat.small, location_id: loc })
  const fitting = () => line({ line_kind: 'fitting', service_id: fit.id, product_name: fit.name })
  const free = async () => (await q(`select 1 from workshop_slots('workshop', 60, $1, 1) where to_char(starts_at at time zone 'Europe/London', 'HH24:MI') = '09:00'`, [day])).length

  const a = await order([part(), fitting()], booking(), '09:00')
  assert.equal((await level()).available_to_sell, 0)
  assert.equal(await free(), 0)
  await db.query(`select cancel_unpaid_order($1, 'reservation_expired')`, [a.id])
  assert.equal((await level()).available_to_sell, 1)
  assert.equal(await free(), 1)

  // Late payment with everything still free: both come back
  assert.equal(await pay(a.id), 'reconciled')
  assert.equal((await one('select status from service_bookings where order_id = $1', [a.id])).status, 'confirmed')
  assert.equal(await free(), 0)
  assert.equal((await one('select paid_order_id from workshop_job_lines where booking_id = (select id from service_bookings where order_id = $1)', [a.id])).paid_order_id, a.id)
})

test('no stock means no booking, and no slot means no stock held', async () => {
  const loc = (await one('select id from stock_locations where is_default')).id
  const before = (await q('select 1 from service_bookings')).length
  await assert.rejects(order([line({ variant_id: cat.small, location_id: loc })], booking(), '11:00'), /Insufficient available stock/)
  await db.query(`select adjust_inventory_stock($1, $2, 'stock_correction', 5, 'count', null)`, [cat.small, loc])
  await assert.rejects(order([line({ variant_id: cat.small, location_id: loc })], booking(), '09:00'), /slot_taken/)
  assert.equal((await q('select 1 from service_bookings')).length, before)
  assert.equal((await level()).available_to_sell, 5)
})

test('late payment when the slot has gone asks a person, and holds nothing', async () => {
  const loc = (await one('select id from stock_locations where is_default')).id
  const a = await order([line({ variant_id: cat.small, location_id: loc })], booking(), '12:00')
  await db.query(`select cancel_unpaid_order($1, 'reservation_expired')`, [a.id])
  await order([line({ variant_id: cat.small, location_id: loc })], booking(), '12:00')
  assert.equal((await level()).available_to_sell, 4)
  assert.equal(await pay(a.id), 'needs_review')
  assert.equal((await level()).available_to_sell, 4)
})

const cancel = async (id, items) => (await one('select cancel_order_items($1, $2::uuid[], null) r', [id, items])).r
const itemsOf = (id) => q('select id, line_kind from order_items where order_id = $1 order by line_kind desc', [id])

test('cancelling the fitting keeps the part; cancelling the part cancels its fitting', async () => {
  const loc = (await one('select id from stock_locations where is_default')).id
  await db.query('update inventory_levels set on_hand = 10, reserved = 0 where variant_id = $1', [cat.small])
  const part = () => line({ variant_id: cat.small, location_id: loc, service_id: fit.id })
  const fitting = () => line({ line_kind: 'fitting', service_id: fit.id, product_name: fit.name, unit_price_gbp: 25, line_total_gbp: 25 })
  const slot = async (id) => (await q('select 1 from workshop_appointments a join service_bookings b on b.id = a.booking_id where b.order_id = $1', [id])).length

  const a = await order([part(), fitting()], booking(), '11:00')
  await assert.rejects(cancel(a.id, [(await itemsOf(a.id))[0].id]), /order_not_open/)
  await pay(a.id)
  const [aPart, aFit] = await itemsOf(a.id)
  const kept = await cancel(a.id, [aFit.id])
  assert.deepEqual([kept.refund_gbp, kept.booking_cancelled, kept.status], [25, true, 'confirmed'])
  assert.equal((await level()).reserved, 1)
  assert.equal(await slot(a.id), 0)
  await assert.rejects(cancel(a.id, [aFit.id]), /nothing_to_cancel/)
  assert.equal((await cancel(a.id, [aPart.id])).status, 'cancelled')
  assert.equal((await level()).reserved, 0)

  const b = await order([part(), fitting()], booking(), '11:00')
  await pay(b.id)
  const gone = await cancel(b.id, [(await itemsOf(b.id))[0].id])
  assert.deepEqual([gone.refund_gbp, gone.booking_cancelled, gone.status], [45, true, 'cancelled'])
  assert.equal((await level()).reserved, 0)
  assert.equal(await slot(b.id), 0)
})

test('work that has started cannot be cancelled from the order', async () => {
  const loc = (await one('select id from stock_locations where is_default')).id
  const c = await order([line({ variant_id: cat.small, location_id: loc, service_id: fit.id }), line({ line_kind: 'fitting', service_id: fit.id })], booking(), '13:00')
  await pay(c.id)
  await db.query(`update service_bookings set status = 'in_progress' where order_id = $1`, [c.id])
  await assert.rejects(cancel(c.id, (await itemsOf(c.id)).map((i) => i.id)), /work_started/)
  assert.equal((await level()).reserved, 1)
})

test('a cancelled supplier part shrinks a draft order, and is reported once the order is placed', async () => {
  await db.exec(`update supplier_products set stock_level = 9, stock_checked_at = now(); update purchase_orders set status = 'cancelled'`)
  const a = await order([supplierLine(2)])
  await pay(a.id)
  const b = await order([supplierLine(1)])
  await pay(b.id)
  const drafted = async () => (await q(`select i.qty_ordered from purchase_order_items i join purchase_orders p on p.id = i.purchase_order_id where p.status = 'draft'`)).map((r) => r.qty_ordered)
  assert.deepEqual(await drafted(), [3])
  assert.equal((await supply()).orderable, 6)
  assert.deepEqual((await cancel(a.id, (await itemsOf(a.id)).map((i) => i.id))).already_ordered, [])
  assert.deepEqual(await drafted(), [1])
  assert.equal((await supply()).orderable, 8)
  await db.exec(`update purchase_orders set status = 'submitted' where status = 'draft'`)
  assert.deepEqual((await cancel(b.id, (await itemsOf(b.id)).map((i) => i.id))).already_ordered, ['Item'])
})

test('an order that runs out of time frees its slot as well as its stock', async () => {
  const loc = (await one('select id from stock_locations where is_default')).id
  const before = (await level()).reserved
  const a = await order([line({ variant_id: cat.small, location_id: loc, service_id: fit.id }), line({ line_kind: 'fitting', service_id: fit.id })], booking(), '15:00')
  await db.query(`update orders set reservation_expires_at = now() - interval '1 minute' where id = $1`, [a.id])
  assert.equal((await one('select release_expired_order_reservations(100) n')).n, 1)
  assert.equal((await level()).reserved, before)
  assert.equal((await one('select status from service_bookings where order_id = $1', [a.id])).status, 'cancelled')
  assert.equal((await q('select 1 from workshop_appointments a join service_bookings b on b.id = a.booking_id where b.order_id = $1', [a.id])).length, 0)
})
