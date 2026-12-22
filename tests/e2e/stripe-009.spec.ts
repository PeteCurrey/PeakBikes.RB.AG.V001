import { test, expect } from '@playwright/test'

test.describe('CD009 Stripe Payments & Subscriptions Security Regression', () => {
  test('payment webhook rejects missing or forged signatures with 401', async ({ request }) => {
    const missingSig = await request.post('/api/webhooks/payments', {
      data: { id: 'evt_fake' },
    })
    expect(missingSig.status()).toBe(401)

    const forgedSig = await request.post('/api/webhooks/payments', {
      headers: { 'stripe-signature': 't=12345,v1=forgedsignature' },
      data: { id: 'evt_fake' },
    })
    expect(forgedSig.status()).toBe(401)
  })

  test('subscription webhook rejects missing or forged signatures with 401', async ({ request }) => {
    const missingSig = await request.post('/api/webhooks/subscriptions', {
      data: { id: 'evt_fake_sub' },
    })
    expect(missingSig.status()).toBe(401)

    const forgedSig = await request.post('/api/webhooks/subscriptions', {
      headers: { 'stripe-signature': 't=12345,v1=forgedsignature' },
      data: { id: 'evt_fake_sub' },
    })
    expect(forgedSig.status()).toBe(401)
  })

  test('unauthenticated Peak Club subscription checkout is rejected with 401', async ({ request }) => {
    const res = await request.post('/api/account/peak-club/checkout', {
      data: {
        planSlug: 'peak_club_plus_monthly',
        acceptedPreContract: true,
        idempotencyKey: 'cd009-unauth-test-12345',
      },
    })
    expect(res.status()).toBe(401)
  })

  test('checkout session lookup requires session_id', async ({ request }) => {
    const res = await request.get('/api/checkout/session')
    expect(res.status()).toBe(400)
  })

  test('checkout page renders cleanly without exposing live Stripe keys', async ({ page }) => {
    const res = await page.goto('/checkout')
    expect(res?.status()).toBe(200)
    await expect(page.locator('body')).toBeVisible()
    const html = await page.content()
    expect(html).not.toContain('Application error')
    expect(html).not.toContain('sk_live_')
    expect(html).not.toContain('rk_live_')
    expect(html).not.toContain('whsec_')
  })
})
