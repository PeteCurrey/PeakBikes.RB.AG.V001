import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium } from '@playwright/test'
import { SITE } from '../support/ports.mjs'
import { openPage, startSite } from '../support/site.mjs'

let site, cat, supabase, providers, adminCookie, q, one, api, pay, emails, browser
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')

before(async () => {
  site = await startSite({ workshop: true })
  ;({ cat, supabase, providers, adminCookie, q, one, api, pay, emails } = site)
  browser = await chromium.launch()
})
after(async () => { await browser?.close(); if (process.env.SHOW_LOG) console.log(site?.log()); site?.stop() })

const slots = async (query) => { const r = await api(`/api/services/slots?${query}`, undefined, { method: 'GET' }); assert.equal(r.status, 200, r.error); return r }
const booking = (extra) => ({ channel: 'workshop', services: ['standard-service'], bikeType: 'mtb', customerName: 'Sam Rider', customerEmail: 'sam@example.com', customerPhone: '07000000000', ...extra })
const staff = (action, extra) => api('/api/admin/workshop', { action, ...extra }, { cookie: adminCookie })
const row = async (reference) => (await q('select to_jsonb(b) b from service_bookings b where booking_reference=$1', [reference]))[0].b
const job = (path, body) => api(`/api/services${path.replace('/workshop', '')}`, body, body ? {} : { method: 'GET' })
const shot = (page, name) => process.env.SCREENSHOTS && page.screenshot({ path: `${process.env.SCREENSHOTS}/${name}.png`, fullPage: true })

test('a live slot is confirmed at once, held, and cannot be sold twice', async () => {
  const free = await slots('channel=workshop&service=standard-service')
  assert.equal(free.live, true)
  assert.equal(free.quote.totalGbp, 99)
  const startsAt = free.slots[0]
  const first = await api('/api/services/bookings', booking({ startsAt }))
  assert.equal(first.status, 200, first.error)
  assert.equal(first.booking.confirmed, true)
  const mail = (await emails(`Booking ${first.booking.reference} confirmed`))[0]
  assert.match(mail.text, new RegExp(first.booking.jobPath))
  assert.equal((await emails(`New workshop booking ${first.booking.reference}`)).length, 1)
  const second = await api('/api/services/bookings', booking({ startsAt, customerEmail: 'other@example.com' }))
  assert.deepEqual([second.status, second.code], [409, 'SLOT_TAKEN'])
  assert.ok(!(await slots('channel=workshop&service=standard-service')).slots.includes(startsAt))
  // Moving frees the first time; cancelling frees the second
  const { slots: open } = await job(`${first.booking.jobPath}?slots=1`)
  assert.equal((await job(first.booking.jobPath, { action: 'move', startsAt: open.at(-1) })).status, 200)
  assert.ok((await slots('channel=workshop&service=standard-service')).slots.includes(startsAt))
  assert.equal((await job(first.booking.jobPath, { action: 'cancel' })).job.status, 'cancelled')
  assert.equal(await one('select count(*)::int from workshop_appointments where booking_id=$1', [(await row(first.booking.reference)).id]), 0)
  assert.equal((await emails(`Booking ${first.booking.reference} cancelled`)).length, 1)
})

test('from booking to collection: estimate, approval, stock, payment, history and reminder', async () => {
  const [customer] = await q(`insert into customers (email, first_name) values ('jo@example.com','Jo') returning id`)
  const [bike] = await q(`insert into customer_bikes (customer_id, ownership_reference, manufacturer, model) values ($1,'OWN-1','Test','Bike') returning id`, [customer.id])
  const { slots: open } = await slots('channel=workshop&service=standard-service')
  const made = await api('/api/services/bookings', booking({ startsAt: open[0], customerName: 'Jo Rider', customerEmail: 'jo@example.com', reminderConsent: true }))
  assert.equal(made.status, 200, made.error)
  const { reference: ref, jobPath } = made.booking
  let b = await row(ref)
  await q('update service_bookings set customer_id=$2, bike_id=$3 where id=$1', [b.id, customer.id, bike.id])
  const act = async (action, extra = {}) => { const r = await staff(action, { jobId: b.id, ...extra }); assert.equal(r.status, 200, r.error) }
  const refused = async (action, extra, pattern) => assert.match((await staff(action, { jobId: b.id, ...extra })).error ?? 'accepted', pattern)
  const card = (extra) => act('save_job', { mechanicId: null, checkInCondition: 'Scratch on the top tube', checkInPhotos: [], serviceNotes: 'PRIVATE NOTE', workDone: '', minutesSpent: 45, ...extra })

  assert.equal((await api('/api/admin/workshop', { action: 'stage', jobId: b.id, stage: 'in_progress' })).status, 401)
  await act('stage', { stage: 'checked_in' })
  await card({})
  await act('add_line', { type: 'part', description: 'Test Helmet', qty: 1, priceGbp: 60, serviceId: null, variantId: cat.helmet, photos: [] })
  await act('add_line', { type: 'labour', description: 'Fit it', qty: 1, priceGbp: 12.5, serviceId: null, variantId: null, photos: [] })
  const lines = await q(`select id, description from workshop_job_lines where booking_id=$1 and status='draft' order by created_at`, [b.id])
  const part = lines.find((line) => line.description === 'Test Helmet').id
  await refused('fit_part', { lineId: part }, /not approved/)
  await act('send_estimate')
  const mail = (await emails(`Estimate to approve for ${ref}`))[0]
  assert.match(mail.text, /£72\.50/)
  await refused('stage', { stage: 'ready_to_collect' }, /not answered/)

  const seen = (await job(jobPath)).job
  assert.ok(!JSON.stringify(seen).includes('PRIVATE NOTE'))
  assert.equal(seen.checkIn.condition, 'Scratch on the top tube')
  assert.match((await job(jobPath, { action: 'pay' })).error, /answer the estimate/)
  const answer = { action: 'answer', approved: [part], declined: [lines.find((line) => line.id !== part).id], name: 'Jo Rider' }
  const answered = await job(jobPath, answer)
  assert.equal(answered.status, 200, answered.error)
  assert.equal(answered.job.money.due, 159)
  assert.equal((await job(jobPath, answer)).status, 409)
  assert.deepEqual(await q('select status, decided_by from workshop_job_lines where id=$1', [part]), [{ status: 'approved', decided_by: 'Jo Rider' }])

  const stock = () => one('select on_hand from inventory_levels where variant_id=$1', [cat.helmet])
  const before = await stock()
  await refused('stage', { stage: 'ready_to_collect' }, /fitted first/)
  await act('fit_part', { lineId: part })
  assert.equal(await stock(), before - 1)
  await refused('stage', { stage: 'ready_to_collect' }, /what was done/)
  await card({ workDone: 'Serviced and fitted a helmet.' })
  await act('stage', { stage: 'ready_to_collect' })
  assert.equal((await emails(`ready to collect (${ref})`)).length, 1)
  await refused('stage', { stage: 'collected' }, /still money to pay/)

  // Paying twice carries on with one payment, and the webhook marks each line paid
  const first = await job(jobPath, { action: 'pay' })
  assert.equal(first.status, 200, first.error)
  assert.equal((await job(jobPath, { action: 'pay' })).clientSecret, first.clientSecret)
  const session = [...providers.state.sessions.values()].find((s) => first.clientSecret.startsWith(s.id))
  assert.equal(session.amount_total, 15900)
  await pay(session.metadata.order_id)
  assert.deepEqual((await job(jobPath)).job.money, { total: 159, due: 0, paid: 159 })
  assert.equal(await stock(), before - 1)
  await act('stage', { stage: 'collected' })
  b = await row(ref)
  assert.ok(b.linked_service_record_id && b.reminder_due_on)
  const [record] = await q('select * from bike_service_records where id=$1', [b.linked_service_record_id])
  assert.match(record.parts_replaced, /Test Helmet/)
  assert.equal(await one('select count(*)::int from bike_maintenance_tasks where bike_id=$1', [bike.id]), 1)

  await q('update service_bookings set reminder_due_on = current_date where id=$1', [b.id])
  const cron = () => api('/api/internal/cron/orchestrator', undefined, { headers: { authorization: 'Bearer local-cron' } })
  await cron(); await cron()
  assert.equal((await emails('may be due a service')).length, 1)
})

test('assessed work has no price until staff set one', async () => {
  const slug = await one(`select slug from service_catalog where booking_mode='assessment_first' and is_active order by sort_order limit 1`)
  const free = await slots(`channel=workshop&service=${slug}`)
  const made = await api('/api/services/bookings', booking({ services: [slug], startsAt: free.slots[3], customerEmail: 'assess@example.com' }))
  assert.equal(made.status, 200, made.error)
  assert.equal((await job(made.booking.jobPath)).job.lines[0].amountGbp, null)
  const b = await row(made.booking.reference)
  assert.match((await staff('send_estimate', { jobId: b.id })).error, /price first/)
})

test('a request, a message each way, and staff giving it a time', async () => {
  const made = await api('/api/services/bookings', booking({ services: ['ebike-standard-service'], bikeType: 'emtb', motorSystem: 'Unknown', requestedDate: '2027-02-01', requestedWindow: 'Morning', customerEmail: 'ask@example.com' }))
  assert.equal(made.status, 200, made.error)
  assert.equal(made.booking.confirmed, false)
  assert.match((await emails(`booking request ${made.booking.reference}`))[0].text, /not a confirmed appointment/)
  const b = await row(made.booking.reference)
  await job(made.booking.jobPath, { action: 'message', body: 'Can you collect it?' })
  assert.equal((await staff('message', { jobId: b.id, body: 'Sorry, we cannot.' })).status, 200)
  assert.match((await emails(`Message about your booking ${made.booking.reference}`))[0].text, /Sorry, we cannot/)
  const { slots: open } = await job(`${made.booking.jobPath}?slots=1`)
  assert.equal((await staff('move', { jobId: b.id, startsAt: open[5] })).status, 200)
  assert.equal((await emails(`Booking ${made.booking.reference} confirmed`)).length, 1)
})

test('mobile: fee and minimum are charged, S44 is refused, and a reminder goes the day before', async () => {
  const [{ id: mechanic }] = await q('select id from workshop_mechanics')
  await q(`insert into workshop_shifts (mechanic_id, channel, weekday, starts_at, ends_at) select $1, 'mobile', d, '17:00', '20:00' from generate_series(0, 6) d on conflict do nothing`, [mechanic])
  const [van] = await q(`insert into workshop_mechanics (name) values ('Van') returning id`)
  await q(`insert into workshop_shifts (mechanic_id, channel, weekday, starts_at, ends_at) select $1, 'mobile', d, '09:00', '16:00' from generate_series(0, 6) d`, [van.id])
  await q(`update workshop_settings set notice_hours = 0`)
  assert.equal((await api('/api/services/slots?channel=mobile&service=standard-service&postcode=S44%205AA', undefined, { method: 'GET' })).status, 422)
  const { slots: open, quote } = await slots('channel=mobile&service=standard-service&postcode=S41%207JD')
  assert.equal(quote.totalGbp, 119)
  const london = (date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(date)
  const startsAt = open.find((slot) => london(new Date(slot)) === london(new Date(Date.now() + 864e5)))
  const made = await api('/api/services/bookings', booking({ channel: 'mobile', startsAt, servicePostcode: 'S41 7JD', serviceAddressLine1: '1 Test Lane', serviceCity: 'Chesterfield', customerEmail: 'van@example.com' }))
  assert.equal(made.status, 200, made.error)
  assert.equal((await job(made.booking.jobPath)).job.money.due, 119)
  const cron = () => api('/api/internal/cron/orchestrator', undefined, { headers: { authorization: 'Bearer local-cron' } })
  await cron(); await cron()
  assert.equal((await emails(`tomorrow (${made.booking.reference})`)).length, 1)
})

test('photos: a real one is saved, a disguised file is refused', async () => {
  const send = async (bytes, name) => {
    const body = new FormData()
    body.set('photo', new Blob([bytes], { type: 'image/png' }), name)
    const res = await fetch(`${SITE}/api/services/photos`, { method: 'POST', body, headers: { 'x-forwarded-for': '10.8.8.8' } })
    return { status: res.status, ...(await res.json()) }
  }
  assert.match((await send(PNG, 'a.png')).path, /^[0-9a-f-]{36}\.png$/)
  assert.equal((await send('<script>alert(1)</script>', 'a.png')).status, 400)
})

test('staff set hours, prices and areas, and customers see the change', async () => {
  const [service] = await q(`select * from service_catalog where slug='standard-service'`)
  const change = { id: service.id, name: service.name, summary: service.short_description, price: 105, priceType: 'fixed', minMinutes: 90, maxMinutes: 120, bookingMode: 'instant', included: ['One'], extra: ['Parts'], symptoms: '', mobile: true }
  assert.equal((await staff('service', change)).status, 200)
  assert.equal((await slots('channel=workshop&service=standard-service')).quote.totalGbp, 105)
  assert.equal((await staff('service', { ...change, maxMinutes: null })).status, 400)
  await staff('service', { ...change, price: 99, included: service.inclusions_json, extra: service.exclusions_json })
  assert.equal((await staff('hours', { hours: [{ weekday: 1, opens: '10:00', closes: '09:00' }] })).status, 400)
  const hours = Array.from({ length: 7 }, (_, weekday) => ({ weekday, opens: '09:00', closes: '17:00' }))
  assert.equal((await staff('hours', { hours: hours.slice(0, 6) })).status, 200)
  assert.equal(await one('select count(*)::int from workshop_opening_hours'), 6)
  await staff('hours', { hours })
  assert.equal((await staff('ebike_systems', { names: ['Test Motor'] })).status, 200)
  assert.equal(await one('select count(*)::int from workshop_ebike_systems'), 1)
})

test('in the browser: a phone books by symptom, then approves and staff finish the job', async () => {
  const page = await openPage(browser)
  await page.goto(`${SITE}/services/workshop-booking`)
  await page.getByRole('button', { name: 'Mountain', exact: true }).click()
  await page.getByRole('button', { name: 'Fix one thing' }).click()
  await page.getByRole('button', { name: 'Gears slipping' }).click()
  await shot(page, 'booking-symptom')
  await page.getByRole('button', { name: /^Choose / }).first().click()
  await page.getByRole('group', { name: /^Times on/ }).getByRole('button').first().click()
  await page.getByLabel('Name').fill('Bea Rider')
  await page.getByLabel('Email', { exact: true }).fill('bea@example.com')
  await page.getByLabel('Phone').fill('07000000001')
  await page.locator('input[type=file]').setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: PNG })
  await page.getByAltText('Your photo 1').waitFor()
  await shot(page, 'booking-filled')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page is no wider than the phone')
  await page.getByRole('button', { name: 'Book now' }).click()
  await page.getByRole('heading', { name: 'You are booked in' }).waitFor()
  await page.getByRole('link', { name: 'View your booking' }).click()
  await page.getByRole('heading', { name: 'Booked', level: 1 }).waitFor()
  const jobUrl = page.url()
  const id = await one(`select id from service_bookings where access_token=$1`, [jobUrl.split('/').at(-1)])

  const desk = await openPage(browser, { width: 1440, height: 900 }, adminCookie)
  await desk.goto(`${SITE}/admin/services/${id}`)
  await desk.getByRole('button', { name: 'Checked in' }).click()
  await desk.getByText('Now checked in.').waitFor()
  await desk.getByLabel('Job or part').fill('New cable')
  await desk.getByLabel('Price each (£)').last().fill('12')
  await desk.getByRole('button', { name: 'Add line' }).click()
  await desk.getByRole('button', { name: 'Send estimate to approve' }).click()
  await desk.getByText('Waiting for the customer').waitFor()
  await shot(desk, 'admin-job')

  await page.goto(jobUrl)
  await page.getByRole('button', { name: 'Approve New cable' }).click()
  await page.getByLabel('Your name').fill('Bea Rider')
  await shot(page, 'job-approve')
  await page.getByRole('button', { name: 'Send my answer' }).click()
  await page.getByText('Thank you. We have your answer.').waitFor()
  await page.getByRole('button', { name: 'Pay by card' }).click()
  await page.getByText(/^PAY cs_test/).waitFor()
  await desk.goto(`${SITE}/admin/services`)
  await desk.getByText('Bea Rider').first().waitFor()
  await shot(desk, 'admin-day')
  for (const tab of ['jobs', 'prices', 'hours', 'areas']) {
    await desk.goto(`${SITE}/admin/services?tab=${tab}`)
    assert.equal(await desk.getByText('could not be loaded').count(), 0, tab)
    await shot(desk, `admin-${tab}`)
  }
  assert.deepEqual([...page.problems, ...desk.problems], [])
})

test('the stand-in database met no query it could not run', () => assert.deepEqual(supabase.problems, []))
