import { test } from 'node:test'
import assert from 'node:assert/strict'
import { claudeReply, redact } from '../../src/lib/chatbot/claude.ts'
import { workshopAnswer } from '../../src/lib/chatbot/workshop.ts'
import { DEFAULT_CHATBOT_SETTINGS } from '../../src/lib/chatbot/defaults.ts'

const job = (slug, name, extra = {}) => ({
  id: slug, slug, name, category: 'packages', summary: '', symptoms: [], included: [], extra: [], bikeTypes: ['mtb'], mobile: false,
  priceGbp: 49, mobilePriceGbp: null, priceType: 'fixed', minMinutes: 45, maxMinutes: 60, bookingMode: 'instant', fits: null,
  freeFittingWith: [], packagePrices: {}, pairSlug: null, alsoKnownAs: [], ...extra,
})
const SERVICES = [
  job('essential', 'Essential Service', { symptoms: ['Gears slipping'] }),
  job('e-bike', 'E-bike Standard Service', { symptoms: ['Gears slipping'] }),
  job('gear-adjust', 'Gear Adjustment', { category: 'drivetrain', priceGbp: 20, symptoms: ['Gears slipping', 'Poor shifting'] }),
]
const shop = (over = {}) => ({
  searchProducts: async () => [],
  product: async () => null,
  services: async () => SERVICES,
  bookingOpen: () => true,
  openingHours: async () => [{ weekday: 6, opens: '09:00', closes: '16:00' }],
  freeSlots: async () => ['2027-01-09T10:00:00.000Z'],
  account: async () => null,
  ...over,
})

test('the workshop questions Sam used to fail are answered without an AI model', async () => {
  const ask = (message) => workshopAnswer(message, shop(), true)
  assert.match((await ask('My gears keep slipping, what do I need?')).reply, /Gear Adjustment.*£20/s)
  assert.match((await ask('What times are free for Gear Adjustment?')).reply, /next free times for Gear Adjustment/)
  assert.match((await ask('How much is a service?')).reply, /Essential Service.*£49/s)
  assert.equal((await ask('Can I book in on Saturday?')).links[0].href, '/services/workshop-booking')
  assert.equal((await ask('Where is my order?')).links[0].href, '/account/login')
  assert.match((await ask('What time do you open?')).reply, /Saturday: 09:00 to 16:00/)
})

test('the single job comes first, and an e-bike service only for an e-bike', async () => {
  const reply = (await workshopAnswer('My gears are slipping', shop(), true)).reply
  assert.ok(reply.indexOf('Gear Adjustment') < reply.indexOf('Essential Service'))
  assert.doesNotMatch(reply, /E-bike/)
})

test('nothing is offered to book while booking is closed, and no hours are invented', async () => {
  const closed = shop({ bookingOpen: () => false, openingHours: async () => [] })
  const booking = await workshopAnswer('Can I book a service?', closed, true)
  assert.equal(booking.intent, 'booking_closed')
  assert.equal(booking.links[0].href, '/services')
  assert.match((await workshopAnswer('What are your opening hours?', closed, true)).reply, /haven’t published/)
})

test('a shop question is left to the shop assistant', async () => {
  assert.equal(await workshopAnswer('How much is delivery?', shop(), false), null)
})

test('email addresses and phone numbers never leave the site', () => {
  assert.equal(redact('me@example.com or 07700 900123'), '[email removed] or [number removed]')
})

/** A stand-in for the API: each call returns the next scripted reply. */
function scripted(replies, seen) {
  return { beta: { messages: { stream: (params) => {
    seen.push(structuredClone(params))
    const reply = replies.shift()
    return { on() {}, finalMessage: async () => ({ usage: { input_tokens: 100, output_tokens: 10 }, ...reply }) }
  } } } }
}
const turn = (data) => ({
  messages: [{ role: 'user', content: 'Where is my bike? Email me at me@example.com' }], specialist: 'pit_crew',
  delivery: null, settings: DEFAULT_CHATBOT_SETTINGS, data,
})

test('Claude runs a tool, and a job link reaches the customer but not the model', async () => {
  const account = async () => ({ firstName: 'Sam', orders: [], bikes: [], jobs: [{ reference: 'PB1', title: 'Service', status: 'in_progress', startsAt: null, link: '/workshop/job/secret-token' }] })
  const seen = []
  const reply = await claudeReply(turn(shop({ account })), scripted([
    { stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name: 'my_account', input: {} }] },
    { stop_reason: 'end_turn', content: [{ type: 'text', text: 'It’s being worked on.' }] },
  ], seen))
  assert.equal(reply.reply, 'It’s being worked on.')
  assert.ok(reply.links.some((l) => l.href === '/workshop/job/secret-token'))
  assert.doesNotMatch(JSON.stringify(seen), /secret-token|me@example\.com/)
})

test('a bad tool call is reported back to the model, not run', async () => {
  const seen = []
  await claudeReply(turn(shop({ product: async () => assert.fail('must not run') })), scripted([
    { stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name: 'product_details', input: { slug: 7 } }] },
    { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Sorry.' }] },
  ], seen))
  assert.equal(seen[1].messages.at(-1).content[0].is_error, true)
})

test('a cut-off reply is thrown away so the set rules can answer', async () => {
  await assert.rejects(claudeReply(turn(shop()), scripted([{ stop_reason: 'max_tokens', content: [] }], [])))
})

test('a misspelt search is corrected from catalogue words only', async () => {
  const { correctQuery, vocabulary } = await import('../../src/lib/storefront/spelling.ts')
  const words = vocabulary(['Shimano Brake Pads', 'Maxxis Minion Tyre'])
  assert.equal(correctQuery('shimnao brake', words), 'shimano brake')
  assert.equal(correctQuery('shimano', words), null)
  assert.equal(correctQuery('helmet 29', words), null)
})

test('an unsubscribe link cannot be altered to remove someone else', async () => {
  const { unsubscribeCode, readUnsubscribeCode } = await import('../../src/lib/newsletter.ts')
  const code = unsubscribeCode('abc', 'secret')
  assert.equal(readUnsubscribeCode(code, 'secret'), 'abc')
  assert.equal(readUnsubscribeCode(code.replace('abc', 'abd'), 'secret'), null)
})

test('video is recognised for staff uploads, and an iPhone photo is not mistaken for it', async () => {
  const { videoKind } = await import('../../src/lib/services/photos.ts')
  const file = (brand) => new TextEncoder().encode(`\0\0\0\x18ftyp${brand}\0\0\0\0`)
  assert.equal(videoKind(file('isom')).ext, 'mp4')
  assert.equal(videoKind(file('qt  ')).ext, 'mov')
  assert.equal(videoKind(file('heic')), null)
})
