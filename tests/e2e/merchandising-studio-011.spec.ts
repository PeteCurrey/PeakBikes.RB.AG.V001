import { test, expect } from '@playwright/test'

test.describe('CD011 Merchandising Studio Security & Integration', () => {
  test('1. Unauthenticated requests to all Merchandising Studio APIs return 401', async ({ request }) => {
    const endpoints = [
      ['GET', '/api/admin/merchandising/pages'],
      ['POST', '/api/admin/merchandising/pages'],
      ['PATCH', '/api/admin/merchandising/pages'],
      ['GET', '/api/admin/merchandising/media'],
      ['POST', '/api/admin/merchandising/media'],
      ['PATCH', '/api/admin/merchandising/media'],
      ['DELETE', '/api/admin/merchandising/media?id=test'],
      ['GET', '/api/admin/merchandising/collections'],
      ['POST', '/api/admin/merchandising/collections'],
      ['GET', '/api/admin/merchandising/config'],
      ['PUT', '/api/admin/merchandising/config'],
      ['POST', '/api/internal/cms/publish-scheduled'],
      ['POST', '/api/internal/cron/orchestrator'],
    ] as const

    for (const [method, url] of endpoints) {
      const res = await request.fetch(url, { method })
      expect(res.status(), `${method} ${url} should reject unauthenticated access`).toBe(401)
    }
  })

  test('2. Unauthenticated admin Merchandising Studio routes redirect to /admin/login', async ({ page }) => {
    for (const route of [
      '/admin/merchandising',
      '/admin/merchandising/pages',
      '/admin/merchandising/categories',
      '/admin/merchandising/media',
      '/admin/merchandising/products',
      '/admin/merchandising/collections',
      '/admin/merchandising/publishing',
      '/admin/merchandising/seo',
      '/admin/merchandising/revisions',
      '/admin/merchandising/preview/bikes',
    ]) {
      await page.goto(route)
      await expect(page).toHaveURL(/\/admin\/login/)
    }
  })

  test('3. Storefront /bikes and category pages render cleanly without admin dependencies', async ({ page }) => {
    await page.goto('/bikes', { waitUntil: 'load' })
    await expect(page.getByRole('heading', { level: 1, name: /FIND YOUR NEXT RIDE\./i })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Peak Enduro Carbon Pro 29' })).toBeVisible()

    await page.goto('/bikes/mountain', { waitUntil: 'load' })
    await expect(page.getByRole('heading', { level: 1, name: /BUILT FOR THE TRAILS\./i })).toBeVisible()
  })
})
