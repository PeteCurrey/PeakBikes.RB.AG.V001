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

test.describe('Creative Directive 006 — Peak Club Free Acceptance', () => {
  test('Peak Club Free hub, overview strip, retention events, informational Plus preview & Desktop/Mobile QA', async ({
    browser,
  }) => {
    const env = loadEnv()
    const url = env.NEXT_PUBLIC_SUPABASE_URL
    const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY
    test.skip(!url || !serviceKey, 'Staging Supabase credentials required')

    const svc = createClient(url, serviceKey, { auth: { persistSession: false } })
    const ts = Date.now()
    const emailA = `pw-006-a-${ts}@example.com`
    const pass = 'PeakBikesTest!2026'

    const uA = await svc.auth.admin.createUser({ email: emailA, password: pass, email_confirm: true })
    expect(uA.data.user).toBeTruthy()

    const { data: custA } = await svc
      .from('customers')
      .insert({ auth_user_id: uA.data.user!.id, email: emailA, first_name: 'Alice', last_name: 'Club' })
      .select()
      .single()

    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()

    try {
      await page.goto('/account/login')
      await page.getByLabel('Email Address').fill(emailA)
      await page.getByLabel('Password').fill(pass)
      await page.getByRole('button', { name: 'Sign In' }).click()
      await page.waitForURL('**/account', { timeout: 15_000 })

      // 1. Overview shows integrated Peak Club Free strip
      await expect(page.getByText(/Peak Club Free · Active/i)).toBeVisible()

      // 2. Navigate to /account/peak-club
      await page.goto('/account/peak-club')
      await page.waitForLoadState('networkidle')
      await expect(page.getByRole('heading', { name: /Peak Club Membership/i })).toBeVisible()
      await expect(page.getByText(/Included in Peak Club Free/i)).toBeVisible()
      await expect(page.getByText(/Peak Club Plus — Future Preview/i)).toBeVisible()
      await expect(page.getByText(/Planned · Not Yet Active/i)).toBeVisible()

      const overflowDesktop = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      )
      expect(overflowDesktop, 'No horizontal overflow on /account/peak-club desktop').toBe(false)
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'peak-club-desktop.png'), fullPage: true })

      // 3. Register a bike and verify retention event was recorded server-side
      const bikeRes = await page.request.post('/api/account/bikes', {
        data: {
          purchase_source: 'external',
          manufacturer: 'Santa Cruz',
          model: '5010 CC',
          bike_category: 'mtb',
          frame_serial_number: `SC-006-${ts}`,
        },
      })
      expect(bikeRes.status()).toBe(201)

      const { data: retEvents } = await svc
        .from('audit_logs')
        .select('action')
        .eq('actor_email', emailA)
        .like('action', 'retention.%')
      const actions = (retEvents ?? []).map((r: any) => r.action)
      expect(actions).toContain('retention.peak_club_free_activated')
      expect(actions).toContain('retention.first_bike_registered')

      // 4. Mobile 390x844 check
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto('/account/peak-club')
      await page.waitForLoadState('networkidle')
      const overflowMobile = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      )
      expect(overflowMobile, 'No horizontal overflow on /account/peak-club mobile').toBe(false)
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'peak-club-mobile.png'), fullPage: true })
    } finally {
      await context.close()
      await svc.from('customer_bikes').delete().eq('customer_id', custA.id)
      await svc.from('customer_notifications').delete().eq('customer_id', custA.id)
      await svc.from('customers').delete().eq('id', custA.id)
      await svc.auth.admin.deleteUser(uA.data.user!.id)
    }
  })
})
