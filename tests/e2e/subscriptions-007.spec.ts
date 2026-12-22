import { test, expect } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import fs from 'node:fs'
import path from 'node:path'

const SCREENSHOT_DIR = path.join(process.cwd(), 'docs', 'screenshots', 'customer-dashboard')
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })

function loadEnv() {
  const envPath = path.join(process.cwd(), '.env.local')
  if (!fs.existsSync(envPath)) return {}
  return Object.fromEntries(
    fs
      .readFileSync(envPath, 'utf8')
      .split('\n')
      .filter((l) => l && !l.startsWith('#') && l.includes('='))
      .map((l) => {
        const i = l.indexOf('=')
        return [l.slice(0, i).trim(), l.slice(i + 1).trim()]
      })
  )
}

test.describe('Creative Directive 007 — Peak Club Plus Subscriptions Acceptance', () => {
  test('Upgrade & manage UI, fail-closed checkout/webhook, unauth rejection & Desktop/Mobile QA', async ({
    browser,
  }) => {
    const env = loadEnv()
    const url = env.NEXT_PUBLIC_SUPABASE_URL
    const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY
    test.skip(!url || !serviceKey, 'Staging Supabase credentials required')

    const svc = createClient(url, serviceKey, { auth: { persistSession: false } })
    const ts = Date.now()
    const emailA = `pw-007-a-${ts}@example.com`
    const pass = 'PeakBikesTest!2026'

    const uA = await svc.auth.admin.createUser({ email: emailA, password: pass, email_confirm: true })
    expect(uA.data.user).toBeTruthy()

    const { data: custA } = await svc
      .from('customers')
      .insert({ auth_user_id: uA.data.user!.id, email: emailA, first_name: 'Alice', last_name: 'Plus' })
      .select()
      .single()

    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()

    try {
      // 1. Unauthenticated checkout & subscription APIs reject with 401
      const unauthCheckout = await page.request.post('/api/account/peak-club/checkout', {
        data: { planSlug: 'peak_club_plus_monthly', acceptedPreContract: true, idempotencyKey: 'unauth-12345' },
      })
      expect(unauthCheckout.status()).toBe(401)

      const unauthWebhook = await page.request.post('/api/webhooks/subscriptions', {
        data: { id: 'evt_fake' },
      })
      expect([401, 500]).toContain(unauthWebhook.status())

      // 2. Sign in as Customer A
      await page.goto('/account/login')
      await page.getByLabel('Email Address').fill(emailA)
      await page.getByLabel('Password').fill(pass)
      await page.getByRole('button', { name: 'Sign In' }).click()
      await page.waitForURL('**/account', { timeout: 15_000 })

      // 3. Visit /account/peak-club/upgrade (Desktop 1440x900)
      await page.goto('/account/peak-club/upgrade')
      await page.waitForLoadState('networkidle')
      await expect(page.getByText('£7.99').first()).toBeVisible()
      await expect(page.getByText('£79.00').first()).toBeVisible()
      await expect(page.getByText(/Pre-Contract Subscription Summary/i)).toBeVisible()
      const overflowUpgrade = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      )
      expect(overflowUpgrade).toBe(false)
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'peak-club-upgrade-desktop.png'), fullPage: true })

      // 4. Checkout without Stripe test-mode keys fails closed (503)
      const checkoutRes = await page.request.post('/api/account/peak-club/checkout', {
        data: {
          planSlug: 'peak_club_plus_annual',
          acceptedPreContract: true,
          idempotencyKey: `qa-007-${ts}`,
        },
      })
      expect(checkoutRes.status()).toBe(503)

      // 5. Visit /account/peak-club/manage (Desktop 1440x900 & Mobile 390x844)
      await page.goto('/account/peak-club/manage')
      await page.waitForLoadState('networkidle')
      await expect(page.getByText(/Current Tier: Peak Club Free/i)).toBeVisible()
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'peak-club-manage-desktop.png'), fullPage: true })

      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto('/account/peak-club/upgrade')
      await page.waitForLoadState('networkidle')
      const overflowMobile = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      )
      expect(overflowMobile).toBe(false)
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'peak-club-upgrade-mobile.png'), fullPage: true })
    } finally {
      await context.close()
      await svc.from('customer_subscriptions').delete().eq('customer_id', custA.id)
      await svc.from('customers').delete().eq('id', custA.id)
      await svc.auth.admin.deleteUser(uA.data.user!.id)
    }
  })
})
