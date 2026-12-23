import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createTestDatabase, seedCatalogue } from '../support/database.mjs'

let db, services
const q = async (sql, args) => (await db.query(sql, args)).rows
const one = async (sql, args) => (await q(sql, args))[0]
/** The next given weekday at least a week away, as YYYY-MM-DD. */
const nextDay = async (weekday) => (await one(`select to_char(d, 'YYYY-MM-DD') d from generate_series(current_date + 7, current_date + 13, interval '1 day') d where extract(dow from d) = $1`, [weekday])).d
const slots = async (day, minutes, free = false, channel = 'workshop') =>
  (await q(`select to_char(starts_at at time zone 'Europe/London', 'HH24:MI') t from workshop_slots($1, $2, $3, 1, $4)`, [channel, minutes, day, free])).map((r) => r.t)
let n = 0
const book = (slug, day, time, extra = {}) => one(
  `select * from create_workshop_booking($1, $2, ($3 || ' ' || $4)::timestamp at time zone 'Europe/London')`,
  [{ booking_reference: `T-${++n}`, channel: 'workshop', status: 'confirmed', customer_name: 'A', customer_email: 'a@example.com',
    bike_type: 'mtb', selected_service_title: slug, work_minutes: services[slug].max_minutes, ...extra },
  JSON.stringify([{ line_type: 'labour', service_id: services[slug].id, description: slug, unit_price_gbp: services[slug].workshop_price_gbp }]), day, time])

before(async () => {
  db = await createTestDatabase()
  const seed = fs.readFileSync('supabase/seed/workshop_price_list.sql', 'utf8')
  await db.exec(seed)
  await db.query(`update service_catalog set workshop_price_gbp = 101 where slug = 'standard-service'`)
  await db.exec(seed)
  services = Object.fromEntries((await q('select * from service_catalog where is_active')).map((s) => [s.slug, s]))
})

test('the price list loads whole, and loading it again keeps changes made in admin', async () => {
  assert.equal(Object.keys(services).length, 129)
  assert.equal(Number(services['standard-service'].workshop_price_gbp), 101)
  assert.equal(Number(services['performance-service'].workshop_price_gbp), 149)
  const modes = Object.groupBy(Object.values(services), (s) => s.booking_mode)
  assert.deepEqual(Object.fromEntries(Object.entries(modes).map(([k, v]) => [k, v.length])),
    { instant: 97, assessment_first: 11, hidden_duplicate: 11, hidden_until_capability_confirmed: 9, staff_only: 1 })
  assert.equal(services['tyre-replacement-single'].pair_slug, 'tyre-replacement-pair')
  assert.equal(services['tubeless-setup-single-wheel'].pair_slug, 'tubeless-setup-pair')
  assert.equal((await q('select 1 from service_plans where is_active')).length, 0)
})

test('no opening hours means no slots', async () => {
  assert.deepEqual(await slots(await nextDay(2), 60), [])
})

test('slots follow hours, shifts, job length, handover and closures', async () => {
  const day = await nextDay(2)
  await db.exec(`insert into workshop_opening_hours values (2, '09:00', '13:00'), (3, '09:00', '17:00');
    insert into workshop_mechanics (id, name) values ('30000000-0000-4000-8000-000000000001', 'One');
    insert into workshop_shifts (mechanic_id, weekday, starts_at, ends_at) values
      ('30000000-0000-4000-8000-000000000001', 2, '08:00', '17:00'), ('30000000-0000-4000-8000-000000000001', 3, '09:00', '17:00')`)
  assert.deepEqual(await slots(day, 120), ['09:00', '09:30', '10:00', '10:30'])
  assert.deepEqual(await slots(day, 300), [])
  await db.query('insert into workshop_closures (starts_on, ends_on) values ($1, $1)', [day])
  assert.deepEqual(await slots(day, 120), [])
  await db.exec('delete from workshop_closures')
})

test('one mechanic never gets two jobs at once, and cancelling gives the slot back', async () => {
  const day = await nextDay(2)
  const booking = await book('standard-service', day, '09:00')
  assert.equal(booking.booking_kind, 'confirmed_appointment')
  assert.equal(booking.requested_window, '09:00')
  assert.deepEqual(await slots(day, 60), ['11:30'])
  await assert.rejects(book('essential-service', day, '10:00'), /slot_taken/)
  assert.equal((await q(`select 1 from service_bookings where selected_service_title = 'essential-service'`)).length, 0, 'nothing half-saved')
  await assert.rejects(db.query(`insert into workshop_appointments (mechanic_id, channel, during) select mechanic_id, channel, during from workshop_appointments limit 1`), /workshop_no_double_booking/)
  await db.query(`select take_workshop_slot($1, ($2 || ' 10:30')::timestamp at time zone 'Europe/London')`, [booking.id, day])
  assert.deepEqual(await slots(day, 60), ['09:00'])
  await db.query(`update service_bookings set status = 'cancelled' where id = $1`, [booking.id])
  assert.equal((await slots(day, 60)).length, 6)
})

test('a second mechanic adds capacity, and a slot goes only when both are busy', async () => {
  const day = await nextDay(3)
  await db.exec(`insert into workshop_mechanics (id, name) values ('30000000-0000-4000-8000-000000000002', 'Two');
    insert into workshop_shifts (mechanic_id, weekday, starts_at, ends_at) values ('30000000-0000-4000-8000-000000000002', 3, '09:00', '17:00')`)
  const a = await book('standard-service', day, '09:00')
  assert.ok((await slots(day, 120)).includes('09:00'))
  const b = await book('standard-service', day, '09:00')
  assert.notEqual(a.mechanic_id, b.mechanic_id)
  assert.ok(!(await slots(day, 120)).includes('09:00'))
})

test('free checks stop at the daily limit without blocking paid work', async () => {
  const day = await nextDay(3)
  for (const time of ['12:00', '13:00', '14:00']) await book('bike-health-check', day, time)
  assert.deepEqual(await slots(day, 30, true), [])
  assert.ok((await slots(day, 60)).length > 0)
})

test('parts come out of shop stock once, and only after approval', async () => {
  const cat = await seedCatalogue(db)
  const booking = await one(`select * from service_bookings limit 1`)
  const line = await one(`insert into workshop_job_lines (booking_id, line_type, variant_id, description, qty, unit_price_gbp, status)
    values ($1, 'part', $2, 'Part', 2, 20, 'proposed') returning id`, [booking.id, cat.small])
  await assert.rejects(db.query('select take_job_part_stock($1)', [line.id]), /part_not_approved/)
  await db.query(`update service_bookings set status = 'awaiting_approval' where id = $1`, [booking.id])
  assert.equal((await one('select answer_job_lines($1, $2, $3, $4) c', [booking.id, [line.id], [], 'Ann'])).c, 1)
  assert.equal((await one('select answer_job_lines($1, $2, $3, $4) c', [booking.id, [], [line.id], 'Bob'])).c, 0, 'answered once')
  assert.equal((await one('select status from service_bookings where id = $1', [booking.id])).status, 'in_progress')
  await db.query('select take_job_part_stock($1)', [line.id])
  await db.query('select take_job_part_stock($1)', [line.id])
  assert.equal((await one('select on_hand from inventory_levels where variant_id = $1', [cat.small])).on_hand, 1)
})
