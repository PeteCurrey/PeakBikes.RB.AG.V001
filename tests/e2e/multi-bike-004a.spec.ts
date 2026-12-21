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

test.describe('Supplementary Directive 004A — Multi-Bike Ownership (3+ Bikes)', () => {
  test('Customer owns 3 independent bikes, compares specs, switches profiles, and isolates from Customer B', async ({
    browser,
  }) => {
    const env = loadEnv()
    const url = env.NEXT_PUBLIC_SUPABASE_URL
    const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY
    test.skip(!url || !serviceKey, 'Staging Supabase credentials required')

    const svc = createClient(url, serviceKey, { auth: { persistSession: false } })
    const ts = Date.now()
    const emailA = `pw-004a-a-${ts}@example.com`
    const emailB = `pw-004a-b-${ts}@example.com`
    const pass = 'PeakBikesTest!2026'

    const uA = await svc.auth.admin.createUser({ email: emailA, password: pass, email_confirm: true })
    const uB = await svc.auth.admin.createUser({ email: emailB, password: pass, email_confirm: true })
    expect(uA.data.user).toBeTruthy()
    expect(uB.data.user).toBeTruthy()

    const { data: custA } = await svc
      .from('customers')
      .insert({ auth_user_id: uA.data.user!.id, email: emailA, first_name: 'Alice', last_name: 'MultiBike' })
      .select()
      .single()
    const { data: custB } = await svc
      .from('customers')
      .insert({ auth_user_id: uB.data.user!.id, email: emailB, first_name: 'Bob', last_name: 'Other' })
      .select()
      .single()

    const { data: bikeB } = await svc
      .from('customer_bikes')
      .insert({
        ownership_reference: `PB-BIKE-004A-B-${ts}`,
        customer_id: custB.id,
        manufacturer: 'Trek',
        model: 'Slash 9.9',
        frame_serial_number: `TREK-B-${ts}`,
        purchase_source: 'external',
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

      // 1. Register 3 distinct bikes (MTB, Road, e-MTB)
      const bikeSpecs = [
        {
          purchase_source: 'external',
          manufacturer: 'Santa Cruz',
          model: 'Hightower CC',
          model_year: 2025,
          bike_category: 'mtb',
          frame_size: 'L',
          colour: 'Matte Moss',
          frame_serial_number: `SC-HT-${ts}`,
          is_primary: true,
        },
        {
          purchase_source: 'external',
          manufacturer: 'Specialized',
          model: 'Tarmac SL8',
          model_year: 2025,
          bike_category: 'road',
          frame_size: '56',
          colour: 'Carbon Red',
          frame_serial_number: `SP-SL8-${ts}`,
          is_primary: false,
        },
        {
          purchase_source: 'external',
          manufacturer: 'Orbea',
          model: 'Wild M-Team',
          model_year: 2026,
          bike_category: 'emtb',
          frame_size: 'M',
          colour: 'Obsidian',
          frame_serial_number: `ORB-W-${ts}`,
          is_primary: false,
        },
      ]

      const createdBikes: any[] = []
      for (const spec of bikeSpecs) {
        const res = await page.request.post('/api/account/bikes', { data: spec })
        expect(res.status()).toBe(201)
        createdBikes.push((await res.json()).bike)
      }
      expect(createdBikes).toHaveLength(3)

      // 2. Add independent components, warranty, service, and maintenance to each bike
      await page.request.post(`/api/account/bikes/${createdBikes[0].id}/components`, {
        data: { category: 'fork', manufacturer: 'Fox', model: '36 Factory' },
      })
      await page.request.post(`/api/account/bikes/${createdBikes[1].id}/components`, {
        data: { category: 'drivetrain', manufacturer: 'Shimano', model: 'Dura-Ace Di2' },
      })
      await page.request.post(`/api/account/bikes/${createdBikes[2].id}/warranties`, {
        data: { warranty_provider: 'Orbea', warranty_type: 'Lifetime Frame Warranty', submit_registration: true },
      })
      await page.request.post(`/api/account/bikes/${createdBikes[1].id}/services`, {
        data: {
          service_date: '2026-12-18',
          service_type: 'Di2 Firmware & Brake Bleed',
          service_provider: 'Peak Bikes Road Lab',
          work_performed: 'Updated firmware and bled calipers.',
        },
      })

      // 3. Verify independence: Bike 0's dossier has Fox 36 and NOT Dura-Ace or Orbea warranty
      const d0 = await (await page.request.get(`/api/account/bikes/${createdBikes[0].id}`)).json()
      const d1 = await (await page.request.get(`/api/account/bikes/${createdBikes[1].id}`)).json()
      const d2 = await (await page.request.get(`/api/account/bikes/${createdBikes[2].id}`)).json()
      expect(d0.components.some((c: any) => c.model === '36 Factory')).toBe(true)
      expect(d0.components.some((c: any) => c.model === 'Dura-Ace Di2')).toBe(false)
      expect(d1.services).toHaveLength(1)
      expect(d0.services).toHaveLength(0)
      expect(d2.warranties).toHaveLength(1)
      expect(d1.warranties).toHaveLength(0)

      // 4. Switch primary bike to Bike 1 without affecting Bike 0's components/services
      const patchRes = await page.request.patch(`/api/account/bikes/${createdBikes[1].id}`, {
        data: { is_primary: true },
      })
      expect(patchRes.status()).toBe(200)

      // 5. Isolation from Customer B
      const idorRes = await page.request.get(`/api/account/bikes/${bikeB.id}`)
      expect(idorRes.status()).toBe(404)

      // 6. Desktop 1440x900: view all 3 bikes, open Compare Bikes table, and switch bikes on dossier
      await page.goto('/account/bikes')
      await page.waitForLoadState('networkidle')
      await expect(page.getByText('Hightower CC')).toBeVisible()
      await expect(page.getByText('Tarmac SL8')).toBeVisible()
      await expect(page.getByText('Wild M-Team')).toBeVisible()
      await page.getByRole('button', { name: 'Compare Bikes' }).click()
      await expect(page.getByText('Compare Garage Specifications')).toBeVisible()
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'multi-bike-compare-desktop.png'), fullPage: true })

      await page.goto(`/account/bikes/${createdBikes[0].id}`)
      await page.waitForLoadState('networkidle')
      const switcher = page.getByLabel('Switch bike')
      await expect(switcher).toBeVisible()

      // 7. Mobile 390x844 zero-overflow check
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto('/account/bikes')
      await page.waitForLoadState('networkidle')
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      )
      expect(overflow, 'No horizontal overflow on multi-bike hub mobile').toBe(false)
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'multi-bike-hub-mobile.png'), fullPage: true })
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
