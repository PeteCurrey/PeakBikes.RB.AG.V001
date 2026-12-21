import test from 'node:test'
import assert from 'node:assert/strict'
import {
  customerAddressSchema,
  customerConsentUpdateSchema,
  customerPrivacyRequestCreateSchema,
  customerProfileSchema,
  normalizeUkPostcode,
  resolveVerifiedCustomerLinkAction,
} from '../../customer/validation.ts'
import { assertCustomerOwnsDocument } from '../../storage/customer-documents.ts'

test('1. Customer identity linking rejects unverified email addresses', () => {
  const res = resolveVerifiedCustomerLinkAction({
    authUserId: 'auth-1',
    emailConfirmedAt: null,
    matchingCustomers: [{ id: 'cust-1', email: 'rider@example.com', auth_user_id: null }],
  })
  assert.equal(res.action, 'reject_unverified')
})

test('2. Customer identity linking safely links unlinked CRM customer on verified email', () => {
  const res = resolveVerifiedCustomerLinkAction({
    authUserId: 'auth-1',
    emailConfirmedAt: '2026-12-21T10:00:00Z',
    matchingCustomers: [{ id: 'cust-1', email: 'rider@example.com', auth_user_id: null }],
  })
  assert.equal(res.action, 'link_existing')
  if (res.action === 'link_existing') {
    assert.equal(res.customer.id, 'cust-1')
  }
})

test('3. Customer identity linking prevents claiming a record owned by another user (IDOR / takeover)', () => {
  const res = resolveVerifiedCustomerLinkAction({
    authUserId: 'auth-attacker',
    emailConfirmedAt: '2026-12-21T10:00:00Z',
    matchingCustomers: [{ id: 'cust-1', email: 'victim@example.com', auth_user_id: 'auth-victim' }],
  })
  assert.equal(res.action, 'conflict_claimed')
})

test('4. Customer identity linking blocks ambiguous duplicate customer rows', () => {
  const res = resolveVerifiedCustomerLinkAction({
    authUserId: 'auth-1',
    emailConfirmedAt: '2026-12-21T10:00:00Z',
    matchingCustomers: [
      { id: 'cust-1', email: 'dup@example.com', auth_user_id: null },
      { id: 'cust-2', email: 'dup@example.com', auth_user_id: null },
    ],
  })
  assert.equal(res.action, 'ambiguous_duplicate')
})

test('5. Customer identity linking creates new customer when no CRM match exists', () => {
  const res = resolveVerifiedCustomerLinkAction({
    authUserId: 'auth-new',
    emailConfirmedAt: '2026-12-21T10:00:00Z',
    matchingCustomers: [],
  })
  assert.equal(res.action, 'create_new')
})

test('6. UK postcode validation and normalisation enforces valid UK formats', () => {
  assert.equal(normalizeUkPostcode('sw1a1aa'), 'SW1A 1AA')
  const valid = customerAddressSchema.safeParse({
    recipientName: 'Alex Rider',
    line1: '10 Trailhead Lane',
    city: 'Sheffield',
    postcode: 's10 2aa',
    isDefaultShipping: true,
  })
  assert.equal(valid.success, true)
  if (valid.success) {
    assert.equal(valid.data.postcode, 'S10 2AA')
  }

  const invalid = customerAddressSchema.safeParse({
    recipientName: 'Alex Rider',
    line1: '10 Trailhead Lane',
    city: 'Sheffield',
    postcode: '12345',
  })
  assert.equal(invalid.success, false)
})

test('7. Customer profile, consent, and GDPR privacy schemas validate cleanly', () => {
  assert.equal(
    customerProfileSchema.safeParse({
      firstName: 'Alex',
      lastName: 'Rider',
      phone: '+44 7700 900123',
      preferredUnits: 'metric',
    }).success,
    true
  )
  assert.equal(
    customerConsentUpdateSchema.safeParse({
      purpose: 'marketing_email',
      status: 'granted',
    }).success,
    true
  )
  assert.equal(
    customerPrivacyRequestCreateSchema.safeParse({
      requestType: 'access_export',
    }).success,
    true
  )
})

test('8. Cross-customer document ownership blocks Customer B from Customer A document', () => {
  assert.throws(() =>
    assertCustomerOwnsDocument({
      documentCustomerId: 'customer-a-uuid',
      authenticatedCustomerId: 'customer-b-uuid',
    })
  )
})
