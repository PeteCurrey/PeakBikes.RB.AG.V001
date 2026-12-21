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

test.describe('Bike Ownership & Lifecycle (004) — Live Staging Acceptance', () => {
  test('Authenticated bike registration, components, warranty, service, maintenance, IDOR & Desktop/Mobile QA', async ({
    browser,
  }) => {
    const env = loadEnv()
    const url = env.NEXT_PUBLIC_SUPABASE_URL
    const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY
    test.skip(!url || !serviceKey, 'Staging Supabase credentials required')

    const svc = createClient(url, serviceKey, { auth: { persistSession: false } })
    const ts = Date.now()
    const emailA = `pw-004-a-${ts}@example.com`
    const emailB = `pw-004-b-${ts}@example.com`
    const pass = 'PeakBikesTest!2026'

    const uA = await svc.auth.admin.createUser({ email: emailA, password: pass, email_confirm: true })
    const uB = await svc.auth.admin.createUser({ email: emailB, password: pass, email_confirm: true })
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

    const { data: bikeB } = await svc
      .from('customer_bikes')
      .insert({
        ownership_reference: `PB-BIKE-B-${ts}`,
        customer_id: custB.id,
        manufacturer: 'Yeti',
        model: 'SB140',
        frame_serial_number: `YETI-B-${ts}`,
        purchase_source: 'external',
        verification_status: 'pending',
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

      // 1. Register an external bike as Customer A
      const serialA = `SC-QA-${ts}`
      const regRes = await page.request.post('/api/account/bikes', {
        data: {
          purchase_source: 'external',
          manufacturer: 'Santa Cruz',
          model: 'Bronson CC',
          model_year: 2025,
          bike_category: 'mtb',
          frame_size: 'L',
          colour: 'Nocturne Blue',
          frame_serial_number: serialA,
          is_primary: true,
        },
      })
      expect(regRes.status()).toBe(201)
      const regData = await regRes.json()
      const bikeAId = regData.bike.id
      expect(regData.bike.verification_status).toBe('pending')

      // 2. Duplicate serial number rejected (409)
      const dupRes = await page.request.post('/api/account/bikes', {
        data: {
          purchase_source: 'external',
          manufacturer: 'Santa Cruz',
          model: 'Bronson CC',
          frame_serial_number: serialA,
        },
      })
      expect(dupRes.status()).toBe(409)

      // 3. IDOR checks against Customer B's bike
      const idorGet = await page.request.get(`/api/account/bikes/${bikeB.id}`)
      expect(idorGet.status()).toBe(404)
      const idorComp = await page.request.post(`/api/account/bikes/${bikeB.id}/components`, {
        data: { category: 'fork', manufacturer: 'Fox', model: '36 Factory' },
      })
      expect(idorComp.status()).toBe(404)

      // 4. Add component + replace it, warranty, and service record on Customer A's bike
      const compRes = await page.request.post(`/api/account/bikes/${bikeAId}/components`, {
        data: { category: 'fork', manufacturer: 'Fox', model: '36 Performance' },
      })
      expect(compRes.status()).toBe(201)
      const comp1 = (await compRes.json()).component

      const replaceRes = await page.request.post(`/api/account/bikes/${bikeAId}/components`, {
        data: {
          category: 'fork',
          manufacturer: 'Fox',
          model: '36 Factory Grip2',
          replaces_component_id: comp1.id,
        },
      })
      expect(replaceRes.status()).toBe(201)

      const warRes = await page.request.post(`/api/account/bikes/${bikeAId}/warranties`, {
        data: {
          warranty_provider: 'Santa Cruz Bicycles',
          warranty_type: 'Lifetime Frame Warranty',
          submit_registration: true,
        },
      })
      expect(warRes.status()).toBe(201)

      const svcRes = await page.request.post(`/api/account/bikes/${bikeAId}/services`, {
        data: {
          service_date: '2026-12-20',
          service_type: 'Lower Leg Service',
          service_provider: 'Peak Bikes Workshop',
          work_performed: 'Replaced seals and bath oil.',
        },
      })
      expect(svcRes.status()).toBe(201)

      // 5. Desktop 1440x900 & Mobile 390x844 visual QA
      for (const [route, shot] of [
        ['/account/bikes', 'bikes-hub-desktop.png'],
        [`/account/bikes/${bikeAId}`, 'bike-dossier-desktop.png'],
      ] as const) {
        await page.goto(route)
        await page.waitForLoadState('networkidle')
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1
        )
        expect(overflow, `No horizontal overflow on ${route} desktop`).toBe(false)
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, shot), fullPage: true })
      }

      await page.setViewportSize({ width: 390, height: 844 })
      for (const [route, shot] of [
        ['/account/bikes', 'bikes-hub-mobile.png'],
        [`/account/bikes/${bikeAId}`, 'bike-dossier-mobile.png'],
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
      await svc.from('customer_bikes').delete().in('customer_id', [custA.id, custB.id])
      await svc.from('customer_notifications').delete().in('customer_id', [custA.id, custB.id])
      await svc.from('customers').delete().in('id', [custA.id, custB.id])
      await svc.auth.admin.deleteUser(uA.data.user!.id)
      await svc.auth.admin.deleteUser(uB.data.user!.id)
    }
  })
})
