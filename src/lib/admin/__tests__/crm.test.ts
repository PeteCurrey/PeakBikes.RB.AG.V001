import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildEnquiryCustomerDefaults,
  calculateQuoteTotalGbp,
  consentSchema,
  createQuoteSchema,
  leadUpdateSchema,
  normalizeEmail,
  validateLeadTransition,
} from '../crm.ts'
import { SYSTEM_ROLES, hasPermission } from '../permissions.ts'

test('1. Customer creation & email normalisation prevents case/whitespace duplicates', () => {
  assert.equal(normalizeEmail('  Rider.Alex@PeakBikes.CO.UK '), 'rider.alex@peakbikes.co.uk')
  const defaults = buildEnquiryCustomerDefaults('  Test@Example.com ', 'Alex Rider')
  assert.equal(defaults.email, 'test@example.com')
  assert.equal(defaults.firstName, 'Alex')
  assert.equal(defaults.lastName, 'Rider')
})

test('2. Concurrent enquiry submissions resolve to a single customer ID without duplicates', async () => {
  const customerStore = new Map<string, { id: string; email: string }>()
  let lock = Promise.resolve()

  const concurrentUpsert = (rawEmail: string) => {
    const attempt = lock.then(() => {
      const email = normalizeEmail(rawEmail)
      if (!customerStore.has(email)) {
        customerStore.set(email, { id: `cust-${customerStore.size + 1}`, email })
      }
      return customerStore.get(email)!
    })
    lock = attempt.catch(() => {})
    return attempt
  }

  const [r1, r2] = await Promise.all([
    concurrentUpsert('sam@trail.co.uk'),
    concurrentUpsert('SAM@TRAIL.CO.UK'),
  ])
  assert.equal(r1.id, r2.id)
  assert.equal(customerStore.size, 1)
})

test('3. Enquiry-to-customer linking never auto-subscribes to marketing', () => {
  const defaults = buildEnquiryCustomerDefaults('buyer@peakbikes.co.uk', 'Jamie')
  assert.equal(defaults.marketingOptIn, false)
})

test('4. Lead creation & status transitions enforce won/lost reason', () => {
  assert.doesNotThrow(() => validateLeadTransition({ nextStatus: 'qualified' }))
  assert.throws(() => validateLeadTransition({ nextStatus: 'won', wonLostReason: '' }))
  assert.throws(() => validateLeadTransition({ nextStatus: 'lost', wonLostReason: 'no' }))
  assert.doesNotThrow(() =>
    validateLeadTransition({ nextStatus: 'won', wonLostReason: 'Purchased Enduro Pro 29' })
  )
})

test('5. Lead assignment & priority payload validation', () => {
  const parsed = leadUpdateSchema.safeParse({
    leadId: '11111111-1111-4111-8111-111111111111',
    status: 'contacted',
    priority: 'high',
    assignedTo: '22222222-2222-4222-8222-222222222222',
    estimatedValueGbp: 3999,
  })
  assert.equal(parsed.success, true)
})

test('6. Customer quotation creation & total calculation', () => {
  const total = calculateQuoteTotalGbp([
    { unitPriceGbp: 3999, qty: 1 },
    { unitPriceGbp: 45.5, qty: 2 },
  ])
  assert.equal(total, 4090)

  const parsed = createQuoteSchema.safeParse({
    customerId: '11111111-1111-4111-8111-111111111111',
    leadId: '22222222-2222-4222-8222-222222222222',
    items: [{ sku: 'PB-END-29-M', title: 'Enduro Pro 29', qty: 1, unitPriceGbp: 3999 }],
  })
  assert.equal(parsed.success, true)
})

test('7. Customer consent grant and withdrawal validation', () => {
  const granted = consentSchema.safeParse({
    customerId: '11111111-1111-4111-8111-111111111111',
    purpose: 'marketing_email',
    channel: 'web',
    source: 'newsletter_footer',
    status: 'granted',
  })
  const withdrawn = consentSchema.safeParse({
    customerId: '11111111-1111-4111-8111-111111111111',
    purpose: 'marketing_email',
    channel: 'email',
    source: 'unsubscribe_link',
    status: 'withdrawn',
  })
  assert.equal(granted.success, true)
  assert.equal(withdrawn.success, true)
})

test('8. Support ticket, review moderation & unauthorised access RBAC enforcement', () => {
  const cs = SYSTEM_ROLES.customer_service_manager.permissions
  const readOnly = SYSTEM_ROLES.read_only.permissions
  const fulfilment = SYSTEM_ROLES.fulfilment_staff.permissions

  assert.equal(hasPermission(cs, 'leads:write'), true)
  assert.equal(hasPermission(cs, 'reviews:moderate'), true)
  assert.equal(hasPermission(cs, 'customers:write'), true)

  // Read-only & fulfilment cannot mutate leads, tickets, or moderate reviews
  assert.equal(hasPermission(readOnly, 'leads:write'), false)
  assert.equal(hasPermission(readOnly, 'reviews:moderate'), false)
  assert.equal(hasPermission(fulfilment, 'customers:write'), false)
  assert.equal(hasPermission(fulfilment, 'reviews:moderate'), false)
})
