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

test.describe('Customer Dashboard — Live Staging Authenticated Acceptance & IDOR', () => {
  test('Authenticated Customer A lifecycle, IDOR protection, and Desktop/Mobile screenshots', async ({
    browser,
  }) => {
    const env = loadEnv()
    const url = env.NEXT_PUBLIC_SUPABASE_URL
    const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY
    test.skip(!url || !serviceKey, 'Staging Supabase credentials required')

    const svc = createClient(url, serviceKey, { auth: { persistSession: false } })
    const ts = Date.now()
    const emailA = `pw-cust-a-${ts}@example.com`
    const emailB = `pw-cust-b-${ts}@example.com`
    const pass = 'PeakBikesTest!2026'

    const uA = await svc.auth.admin.createUser({
      email: emailA,
      password: pass,
      email_confirm: true,
      user_metadata: { first_name: 'Alice', last_name: 'Rider' },
    })
    const uB = await svc.auth.admin.createUser({
      email: emailB,
      password: pass,
      email_confirm: true,
      user_metadata: { first_name: 'Bob', last_name: 'Cyclist' },
    })
    expect(uA.data.user).toBeTruthy()
    expect(uB.data.user).toBeTruthy()

    // Seed Customer A as an existing unlinked CRM customer to verify live verified-email linking!
    const { data: custA } = await svc
      .from('customers')
      .insert({
        email: emailA,
        first_name: 'Alice',
        last_name: 'Rider',
        phone: '+44 7700 900111',
      })
      .select()
      .single()
    const { data: custB } = await svc
      .from('customers')
      .insert({
        auth_user_id: uB.data.user!.id,
        email: emailB,
        first_name: 'Bob',
        last_name: 'Cyclist',
      })
      .select()
      .single()

    const { data: addrB } = await svc
      .from('customer_addresses')
      .insert({
        customer_id: custB.id,
        recipient_name: 'Bob Cyclist',
        line1: '20 Valley Rd',
        city: 'Leeds',
        postcode: 'LS1 1AA',
        is_default_shipping: true,
      })
      .select()
      .single()

    const { data: ordA } = await svc
      .from('orders')
      .insert({
        order_number: `PB-PW-A-${ts}`,
        customer_id: custA.id,
        customer_email: emailA,
        customer_name: 'Alice Rider',
        status: 'fulfilled',
        payment_status: 'paid',
        subtotal_gbp: 2499,
        vat_total_gbp: 416.5,
        total_gbp: 2499,
        shipping_address: { line1: '10 Peak Rd', city: 'Sheffield', postcode: 'S10 2AA', country: 'GB' },
      })
      .select()
      .single()

    const { data: ordB } = await svc
      .from('orders')
      .insert({
        order_number: `PB-PW-B-${ts}`,
        customer_id: custB.id,
        customer_email: emailB,
        customer_name: 'Bob Cyclist',
        status: 'confirmed',
        payment_status: 'paid',
        subtotal_gbp: 999,
        total_gbp: 999,
        shipping_address: { line1: '20 Valley Rd', city: 'Leeds', postcode: 'LS1 1AA', country: 'GB' },
      })
      .select()
      .single()

    await svc.from('order_items').insert([
      {
        order_id: ordA.id,
        product_name: 'Peak Trail Carbon 29',
        variant_title: 'Medium / Nocturne Blue',
        sku: `PTC-M-${ts}`,
        unit_price_gbp: 2499,
        unit_cost_gbp: 1450,
        line_total_gbp: 2499,
        qty_ordered: 1,
        qty_fulfilled: 1,
      },
      {
        order_id: ordB.id,
        product_name: 'Private Bob Helmet',
        variant_title: 'Large / Black',
        sku: `PBH-L-${ts}`,
        unit_price_gbp: 999,
        unit_cost_gbp: 400,
        line_total_gbp: 999,
        qty_ordered: 1,
      },
    ])

    await svc.from('order_fulfilments').insert({
      order_id: ordA.id,
      carrier: 'DPD UK',
      tracking_number: `DPD-${ts}`,
      tracking_url: `https://track.dpd.co.uk/DPD-${ts}`,
    })

    const pdfBytes = Buffer.from('%PDF-1.4 Test Invoice')
    const pathB = `orders/${ordB.id}/invoice/${ts}-bob.pdf`
    await svc.storage.from('customer-documents').upload(pathB, pdfBytes, { contentType: 'application/pdf' })
    const { data: docB } = await svc
      .from('order_documents')
      .insert({
        order_id: ordB.id,
        customer_id: custB.id,
        doc_type: 'invoice',
        storage_bucket: 'customer-documents',
        storage_path: pathB,
        file_name: 'bob-invoice.pdf',
        mime_type: 'application/pdf',
        file_size_bytes: pdfBytes.length,
      })
      .select()
      .single()

    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })

    try {
      // 1. Live Sign In as Customer A
      await page.goto('/account/login')
      await page.fill('#login-email', emailA)
      await page.fill('#login-password', pass)
      await page.click('button[type="submit"]')
      await expect(page).toHaveURL(/\/account$/)
      await expect(page.getByRole('heading', { name: /Welcome back, Alice/i })).toBeVisible()
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-auth-overview.png'), fullPage: true })

      // 2. My Orders & Order Detail
      await page.goto('/account/orders')
      await expect(page.getByText(ordA.order_number)).toBeVisible()
      await expect(page.getByText(ordB.order_number)).toHaveCount(0)
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-auth-orders.png'), fullPage: true })

      await page.goto(`/account/orders/${ordA.id}`)
      await expect(page.getByText(`DPD-${ts}`)).toBeVisible()
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-auth-order-detail.png'), fullPage: true })

      // 3. Address Book Create & Persist
      await page.goto('/account/addresses')
      await page.getByRole('button', { name: /Add Address/i }).click()
      await page.locator('input[placeholder="Home / Work"]').fill('Home')
      const inputs = page.locator('form input[required]')
      await inputs.nth(0).fill('Alice Rider')
      await inputs.nth(1).fill('10 Trailhead Way')
      await inputs.nth(2).fill('Sheffield')
      await inputs.nth(3).fill('s10 2aa')
      await page.getByRole('button', { name: /Save Address/i }).click()
      await expect(page.getByText('S10 2AA')).toBeVisible()
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-auth-addresses.png'), fullPage: true })

      // 4. Profile & Privacy
      await page.goto('/account/profile')
      await expect(page.getByRole('main').getByText(emailA)).toBeVisible()
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-auth-profile.png'), fullPage: true })

      // 5. IDOR & Admin Isolation Checks via authenticated Customer A session
      const idorOrder = await page.request.get(`/api/account/orders/${ordB.id}`)
      expect(idorOrder.status()).toBe(404)

      const idorDoc = await page.request.get(`/api/account/documents/${docB.id}`)
      expect(idorDoc.status()).toBe(403)

      const idorAddr = await page.request.delete(`/api/account/addresses?id=${addrB.id}`)
      expect(idorAddr.status()).toBe(404)

      const adminApi = await page.request.get('/api/admin/orders')
      expect([401, 403]).toContain(adminApi.status())

      // Verify order API response never contains unit_cost_gbp
      const ownOrderRes = await page.request.get(`/api/account/orders/${ordA.id}`)
      expect(ownOrderRes.status()).toBe(200)
      const ownOrderJson = await ownOrderRes.text()
      expect(ownOrderJson).not.toContain('unit_cost_gbp')
      expect(ownOrderJson).not.toContain('1450')

      // 6. Mobile 390x844 authenticated screenshots
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto('/account')
      await expect(page.getByRole('heading', { name: /Welcome back, Alice/i })).toBeVisible()
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-auth-overview.png'), fullPage: true })

      await page.goto('/account/orders')
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-auth-orders.png'), fullPage: true })

      expect(consoleErrors).toEqual([])
    } finally {
      await context.close()
      await svc.storage.from('customer-documents').remove([pathB])
      await svc.from('orders').delete().in('id', [ordA.id, ordB.id])
      await svc.from('customers').delete().in('id', [custA.id, custB.id])
      await svc.auth.admin.deleteUser(uA.data.user!.id)
      await svc.auth.admin.deleteUser(uB.data.user!.id)
    }
  })
})
