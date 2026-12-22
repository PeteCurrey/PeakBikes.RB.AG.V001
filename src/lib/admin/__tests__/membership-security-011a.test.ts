import test from 'node:test'
import assert from 'node:assert/strict'
import { canCustomerAccessMembershipPlan } from '../../customer/entitlement-rules.ts'

test('CD011A: private membership plans cannot be purchased in production or by non-allowlisted customers', () => {
  // Private plan in staging without allowlist -> rejected
  assert.equal(
    canCustomerAccessMembershipPlan({
      isPublic: false,
      isActive: true,
      customerEmail: 'ordinary@example.com',
      vercelEnv: 'preview',
      allowlistEmails: 'qa-tester@peakbikes.test',
    }),
    false
  )

  // Private plan in staging with explicit allowlist -> permitted for staging test account
  assert.equal(
    canCustomerAccessMembershipPlan({
      isPublic: false,
      isActive: true,
      customerEmail: 'qa-tester@peakbikes.test',
      vercelEnv: 'preview',
      allowlistEmails: 'qa-tester@peakbikes.test',
    }),
    true
  )

  // Private plan in production -> always rejected even if allowlist is set
  assert.equal(
    canCustomerAccessMembershipPlan({
      isPublic: false,
      isActive: true,
      customerEmail: 'qa-tester@peakbikes.test',
      vercelEnv: 'production',
      allowlistEmails: 'qa-tester@peakbikes.test',
    }),
    false
  )

  // Inactive plan -> always rejected
  assert.equal(
    canCustomerAccessMembershipPlan({
      isPublic: true,
      isActive: false,
      customerEmail: 'ordinary@example.com',
      vercelEnv: 'production',
    }),
    false
  )

  // Case + whitespace normalisation and malformed allowlist handling -> fail closed on empty email
  assert.equal(
    canCustomerAccessMembershipPlan({
      isPublic: false,
      isActive: true,
      customerEmail: '  QA-Tester@PeakBikes.Test ',
      vercelEnv: 'preview',
      allowlistEmails: ' , , qa-tester@peakbikes.test , other@peakbikes.test ',
    }),
    true
  )
  assert.equal(
    canCustomerAccessMembershipPlan({
      isPublic: false,
      isActive: true,
      customerEmail: '   ',
      vercelEnv: 'preview',
      allowlistEmails: ' , , ',
    }),
    false
  )
})
