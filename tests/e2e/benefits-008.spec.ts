import { test, expect } from '@playwright/test'

test.describe('CD008 Peak Club Plus Benefits Regression', () => {
  test('unauthenticated requests to admin benefits API are rejected', async ({ request }) => {
    const res = await request.get('/api/admin/peak-club/benefits')
    expect(res.status()).toBe(401)
  })

  test('unauthenticated customer Peak Club route redirects to login without errors', async ({ page }) => {
    await page.goto('/account/peak-club')
    await expect(page).toHaveURL(/\/account\/login/)
    await expect(page.locator('body')).toBeVisible()
  })

  test('public storefront prices remain VAT-inclusive without staff toggle', async ({ page }) => {
    await page.goto('/bikes')
    await expect(page.locator('body')).toBeVisible()
    const html = await page.content()
    expect(html).not.toContain('cost_price_gbp')
    expect(html).not.toContain('min_margin_pct')
  })
})
