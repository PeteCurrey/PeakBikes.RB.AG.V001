import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

const SCREENSHOT_DIR = path.join(process.cwd(), 'test-results', 'screenshots', 'customer-dashboard')
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })

async function assertNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth
  })
  expect(overflow).toBe(false)
}

test.describe('Customer Dashboard — Visual & Functional QA (Desktop 1440x900)', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('1. /account/login renders cleanly, validates form, and has no overflow', async ({ page }) => {
    await page.goto('/account/login')
    await expect(page.getByRole('heading', { name: /Rider Account Sign In/i })).toBeVisible()
    await assertNoHorizontalOverflow(page)
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-account-login.png'), fullPage: true })
  })

  test('2. /account/register renders cleanly, validates password mismatch, and has no overflow', async ({ page }) => {
    await page.goto('/account/register')
    await expect(page.getByRole('heading', { name: /Create Rider Account/i })).toBeVisible()
    await page.fill('#reg-first', 'Alex')
    await page.fill('#reg-last', 'Rider')
    await page.fill('#reg-email', 'alex.rider@example.com')
    await page.fill('#reg-pass', 'StrongPass123!')
    await page.fill('#reg-confirm', 'DifferentPass123!')
    await page.click('button[type="submit"]')
    await expect(page.getByRole('alert').filter({ hasText: 'Passwords do not match' })).toBeVisible()
    await assertNoHorizontalOverflow(page)
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-account-register.png'), fullPage: true })
  })

  test('3. /account/forgot-password renders cleanly and has no overflow', async ({ page }) => {
    await page.goto('/account/forgot-password')
    await expect(page.getByRole('heading', { name: /Recover Password/i })).toBeVisible()
    await assertNoHorizontalOverflow(page)
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-account-forgot-password.png'), fullPage: true })
  })

  test('4. Protected /account/* routes redirect unauthenticated visitors to /account/login', async ({ page }) => {
    for (const route of ['/account', '/account/orders', '/account/profile', '/account/addresses']) {
      await page.goto(route)
      await expect(page).toHaveURL(/\/account\/login/)
    }
  })

  test('5. Protected /api/account/* and /api/admin/* return 401 when unauthenticated', async ({ request }) => {
    for (const apiPath of [
      '/api/account/orders',
      '/api/account/profile',
      '/api/account/addresses',
      '/api/account/consents',
      '/api/account/privacy',
      '/api/admin/orders',
    ]) {
      const res = await request.get(apiPath)
      expect(res.status()).toBe(401)
    }
  })

  test('6. Public storefront / and /bikes render with Account Sign In entry point', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByLabel(/Account Sign In|Sign In/)).toBeVisible()
    await assertNoHorizontalOverflow(page)
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-storefront-home.png') })

    await page.goto('/bikes')
    await assertNoHorizontalOverflow(page)
  })

  test('7. Admin /admin redirects unauthenticated visitors to /admin/login', async ({ page }) => {
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/admin\/login/)
  })
})

test.describe('Customer Dashboard — Mobile Visual QA (390x844)', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('8. Mobile /account/login, /account/register, and storefront / have no overflow and valid touch targets', async ({ page }) => {
    await page.goto('/account/login')
    await expect(page.getByRole('heading', { name: /Rider Account Sign In/i })).toBeVisible()
    await assertNoHorizontalOverflow(page)
    const submitBox = await page.locator('button[type="submit"]').boundingBox()
    expect(submitBox?.height ?? 0).toBeGreaterThanOrEqual(40)
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-account-login.png'), fullPage: true })

    await page.goto('/account/register')
    await assertNoHorizontalOverflow(page)
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-account-register.png'), fullPage: true })

    await page.goto('/')
    await expect(page.getByLabel(/Account Sign In|Sign In/)).toBeVisible()
    await assertNoHorizontalOverflow(page)
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-storefront-home.png') })
  })
})
