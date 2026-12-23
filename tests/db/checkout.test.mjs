import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { createTestDatabase, seedCatalogue } from '../support/database.mjs'

let db, cat
let n = 0
const q = async (sql, args) => (await db.query(sql, args)).rows
const one = async (sql, args) => Object.values((await q(sql, args))[0])[0]
const held = (variant) => one('select reserved from inventory_levels where variant_id=$1', [variant])

async function order({ variant = cat.large, qty = 1, discountId = null, discount = 0, expires = '1 hour' } = {}) {
  n += 1
  const o = {
    idempotency_key: `key-${n}`, customer_email: 'rider@example.com', customer_name: 'Test Rider',
    shipping_address: { line1: '1 Test Lane' }, subtotal_gbp: 25, discount_total_gbp: discount,
    shipping_total_gbp: 0, vat_total_gbp: 0, total_gbp: 25 - discount,
    reservation_expires_at: new Date(Date.now() + 3600e3).toISOString(),
  }
  const lines = [{
    variant_id: variant, location_id: cat.location, product_name: 'Test', variant_title: 'L', sku: 'X',
    unit_price_gbp: 25, tax_rate: 0.2, vat_amount_gbp: 0, discount_amount_gbp: 0, line_total_gbp: 25, qty_ordered: qty,
  }]
  const [row] = await q('select * from create_checkout_order($1,$2,$3)', [o, JSON.stringify(lines), discountId])
  if (expires !== '1 hour') await q(`update orders set reservation_expires_at = now() - interval '1 minute' where id=$1`, [row.id])
  return row
}
const pay = (id, event, pi, amount = 25) =>
  one('select confirm_order_payment($1,$2,$3,$4,$5)', [id, 'stripe', event, pi, amount])

before(async () => {
  db = await createTestDatabase()
  cat = await seedCatalogue(db)
})

test('a failed order leaves nothing behind', async () => {
  await order()
  const before = await one('select count(*)::int from orders')
  await assert.rejects(order(), /Insufficient available stock/)
  assert.equal(await one('select count(*)::int from orders'), before)
  assert.equal(await held(cat.large), 1)
  await one(`select cancel_unpaid_order((select id from orders order by created_at desc limit 1), 'test')`)
  assert.equal(await held(cat.large), 0)
})

test('order numbers are sequential and unique', async () => {
  const a = await order({ variant: cat.helmet })
  const b = await order({ variant: cat.helmet })
  assert.match(a.order_number, /^PB-\d{7}$/)
  assert.ok(Number(b.order_number.slice(3)) > Number(a.order_number.slice(3)))
})

test('two Stripe success events for one payment record it once', async () => {
  const o = await order()
  assert.equal(await pay(o.id, 'evt_a1', 'pi_a'), 'confirmed')
  assert.equal(await pay(o.id, 'evt_a2', 'pi_a'), 'already_recorded')
  assert.equal(await one('select count(*)::int from order_payments where order_id=$1', [o.id]), 1)
  assert.equal(await one(`select cancel_unpaid_order($1,'late')`, [o.id]), false)
  assert.equal(await held(cat.large), 1)
  await q('update inventory_levels set reserved=0 where variant_id=$1', [cat.large])
})

test('late payment takes stock again, and never sells one unit twice', async () => {
  const late = await order({ expires: 'past' })
  await one('select release_expired_order_reservations(100)')
  assert.equal(await held(cat.large), 0)
  const second = await order()
  assert.equal(await pay(late.id, 'evt_b1', 'pi_b'), 'needs_review')
  assert.equal(await held(cat.large), 1)
  await one(`select cancel_unpaid_order($1,'reservation_expired')`, [second.id])
  assert.equal(await pay(second.id, 'evt_c1', 'pi_c'), 'reconciled')
  assert.equal(await held(cat.large), 1)
  assert.equal(await one('select status from orders where id=$1', [second.id]), 'confirmed')
  await q('update inventory_levels set reserved=0 where variant_id=$1', [cat.large])
})

test('an order cancelled by staff is not revived by a payment', async () => {
  const o = await order()
  await one(`select cancel_unpaid_order($1,'x')`, [o.id])
  await q('update orders set cancellation_reason=null where id=$1', [o.id])
  assert.equal(await pay(o.id, 'evt_d', 'pi_d'), 'needs_review')
  assert.equal(await held(cat.large), 0)
})

test('discount use is held, released, and restored on late payment', async () => {
  const id = await one(`insert into discounts (code,title,discount_type,value,max_uses) values ('TEST5','Test','fixed_gbp',5,1) returning id`)
  const uses = () => one('select uses_count from discounts where id=$1', [id])
  const o = await order({ discountId: id, discount: 5 })
  assert.equal(await uses(), 1)
  await assert.rejects(order({ variant: cat.helmet, discountId: id, discount: 5 }), /usage limit/)
  await one(`select cancel_unpaid_order($1,'reservation_expired')`, [o.id])
  assert.equal(await uses(), 0)
  assert.equal(await pay(o.id, 'evt_e', 'pi_e', 20), 'reconciled')
  assert.equal(await uses(), 1)
  assert.equal(await one('select status from discount_redemptions where order_id=$1', [o.id]), 'redeemed')
})

test('rate limit blocks past the maximum', async () => {
  const hit = () => one(`select check_rate_limit('k', 2, 86400)`)
  assert.deepEqual([await hit(), await hit(), await hit()], [true, true, false])
})

test('an email event is stored once, claimed once, and dropped when old', async () => {
  const add = (key) => q(`insert into email_outbox (dedupe_key,template,to_email,subject,html) values ($1,'t','a@example.com','s','h') on conflict do nothing returning id`, [key])
  assert.equal((await add('order:1')).length, 1)
  assert.equal((await add('order:1')).length, 0)
  assert.equal((await q('select * from claim_due_emails(10)')).length, 1)
  assert.equal((await q('select * from claim_due_emails(10)')).length, 0)
  await add('old:1')
  await q(`update email_outbox set expires_at = now() - interval '1 minute' where dedupe_key='old:1'`)
  assert.equal((await q('select * from claim_due_emails(10)')).length, 0)
  assert.equal(await one(`select status from email_outbox where dedupe_key='old:1'`), 'expired')
})

test('customers and visitors cannot call the server-only functions', async () => {
  for (const fn of ['create_checkout_order', 'cancel_unpaid_order', 'confirm_order_payment', 'claim_due_emails', 'check_rate_limit', 'next_order_number']) {
    for (const role of ['anon', 'authenticated']) {
      assert.equal(await one(`select has_function_privilege($1, oid, 'execute') from pg_proc where proname=$2`, [role, fn]), false, `${role} ${fn}`)
    }
  }
})
