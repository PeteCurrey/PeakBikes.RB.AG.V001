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

test.describe('Customer Services Expansion (003) — Live Staging Acceptance', () => {
  test('Authenticated Returns, Support, Documents, IDOR isolation & Desktop/Mobile QA', async ({
    browser,
  }) => {
    const env = loadEnv()
    const url = env.NEXT_PUBLIC_SUPABASE_URL
    const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY
    test.skip(!url || !serviceKey, 'Staging Supabase credentials required')

    const svc = createClient(url, serviceKey, { auth: { persistSession: false } })
    const ts = Date.now()
    const emailA = `pw-003-a-${ts}@example.com`
    const emailB = `pw-003-b-${ts}@example.com`
    const pass = 'PeakBikesTest!2026'

    const uA = await svc.auth.admin.createUser({
      email: emailA,
      password: pass,
      email_confirm: true,
    })
    const uB = await svc.auth.admin.createUser({
      email: emailB,
      password: pass,
      email_confirm: true,
    })
    expect(uA.data.user).toBeTruthy()
    expect(uB.data.user).toBeTruthy()

    const { data: custA } = await svc
      .from('customers')
      .insert({ auth_user_id: uA.data.user!.id, email: emailA, first_name: 'Alice', last_name: 'Rider' })
      .select()
      .single()
    const { data: custB } = await svc
      .from('customers')
      .insert({ auth_user_id: uB.data.user!.id, email: emailB, first_name: 'Bob', last_name: 'Cyclist' })
      .select()
      .single()

    const { data: ordB } = await svc
      .from('orders')
      .insert({
        order_number: `PB-003-B-${ts}`,
        customer_id: custB.id,
        customer_email: emailB,
        customer_name: 'Bob Cyclist',
        status: 'fulfilled',
        payment_status: 'paid',
        subtotal_gbp: 200,
        total_gbp: 200,
        shipping_address: { line1: '20 Valley Rd', city: 'Leeds', postcode: 'LS1 1AA', country: 'GB' },
      })
      .select()
      .single()

    const { data: retB } = await svc
      .from('order_returns')
      .insert({
        return_number: `RET-003-B-${ts}`,
        order_id: ordB.id,
        customer_id: custB.id,
        status: 'submitted',
        reason: 'Wrong size',
        initiated_by_type: 'customer',
      })
      .select()
      .single()

    const { data: tktB } = await svc
      .from('support_tickets')
      .insert({
        ticket_number: `TKT-003-B-${ts}`,
        customer_id: custB.id,
        subject: 'Bob private ticket',
        category: 'general',
        status: 'open',
        priority: 'normal',
      })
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

      // 1. Create support ticket via authenticated API
      const createTicketRes = await page.request.post('/api/account/support', {
        data: {
          subject: 'Brake pad compatibility check',
          category: 'bike_components',
          priority: 'normal',
          description: 'Checking pad fitment for Peak Trail 29.',
        },
      })
      expect(createTicketRes.status()).toBe(201)
      const createdTicket = await createTicketRes.json()
      expect(createdTicket.ticket?.id).toBeTruthy()

      // 2. IDOR checks against Customer B's ticket and return
      const idorTicketRes = await page.request.get(`/api/account/support/${tktB.id}`)
      expect(idorTicketRes.status()).toBe(404)

      const idorReturnRes = await page.request.get(`/api/account/returns/${retB.id}`)
      expect(idorReturnRes.status()).toBe(404)

      // 3. Visit CD003 pages on Desktop 1440x900
      for (const [route, shot] of [
        ['/account/returns', 'returns-desktop.png'],
        ['/account/support', 'support-desktop.png'],
        [`/account/support/${createdTicket.ticket.id}`, 'support-detail-desktop.png'],
        ['/account/documents', 'documents-desktop.png'],
      ] as const) {
        await page.goto(route)
        await page.waitForLoadState('networkidle')
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1
        )
        expect(overflow, `No horizontal overflow on ${route} desktop`).toBe(false)
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, shot), fullPage: true })
      }

      // 4. Mobile 390x844 checks
      await page.setViewportSize({ width: 390, height: 844 })
      for (const [route, shot] of [
        ['/account/returns', 'returns-mobile.png'],
        ['/account/support', 'support-mobile.png'],
        ['/account/documents', 'documents-mobile.png'],
      ] as const) {
        await page.goto(route)
        await page.waitForLoadState('networkidle')
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1
        )
        expect(overflow, `No horizontal overflow on ${route} mobile`).toBe(false)
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, shot), fullPage: true })
      }
    } finally {
      await context.close()
      await svc.from('support_tickets').delete().eq('customer_id', custA.id)
      await svc.from('customer_notifications').delete().eq('customer_id', custA.id)
      await svc.from('order_returns').delete().eq('id', retB.id)
      await svc.from('orders').delete().eq('id', ordB.id)
      await svc.from('support_tickets').delete().eq('id', tktB.id)
      await svc.from('customers').delete().in('id', [custA.id, custB.id])
      await svc.auth.admin.deleteUser(uA.data.user!.id)
      await svc.auth.admin.deleteUser(uB.data.user!.id)
    }
  })
})
