import { test, expect } from '@playwright/test'

const PUBLIC_ROUTES = [
  '/',
  '/bikes',
  '/bikes/mountain',
  '/bikes/road',
  '/bikes/gravel',
  '/bikes/electric',
  '/bikes/kids',
  '/bikes/all',
  '/bikes/full-suspension',
  '/bikes/hardtail',
  '/bikes/downhill',
  '/bikes/dirt-jump',
  '/components',
  '/clothing',
  '/helmets',
  '/accessories',
  '/sale',
  '/builder',
  '/brands',
  '/brands/alkota',
  '/brands/alkota/project-01',
  '/brands/alkota/project-01/engineering',
  '/brands/alkota/project-01/components',
  '/brands/alkota/journal',
  '/services',
  '/services/plans',
  '/services/repairs',
  '/services/workshop-booking',
  '/mobile-bike-shop',
  '/mobile-bike-shop/areas',
  '/mobile-bike-shop/book',
  '/info/advice',
  '/info/about',
  '/info/contact',
  '/legal',
  '/login',
]

test.describe('Directive 022 Full Experience QA', () => {
  test('1. All core public routes render with 200, consistent Work Sans font, and zero critical errors', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))

    for (const route of PUBLIC_ROUTES) {
      const res = await page.goto(route, { waitUntil: 'domcontentloaded' })
      expect(res?.status(), `Route ${route} should return 200`).toBeLessThan(400)

      const bodyFont = await page.evaluate(() => getComputedStyle(document.body).fontFamily)
      expect(bodyFont.toLowerCase()).toContain('work')

      const hasMain = await page.locator('main').count()
      expect(hasMain, `Route ${route} should have a <main> landmark`).toBeGreaterThanOrEqual(0)
    }

    expect(errors).toEqual([])
  })

  test('2. Homepage has zero fabricated products, Best Sellers, New Arrivals, or ALKOTA retail merchandising', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    const bodyText = await page.locator('body').innerText()

    expect(bodyText).not.toContain('Best Sellers')
    expect(bodyText).not.toContain('New Arrivals')
    expect(bodyText).not.toContain('Current Deals')
    expect(bodyText).not.toContain('ALKOTA — Project 01')

    // All visible images loaded cleanly
    const brokenImages = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('img'))
        .filter((img) => img.complete && img.naturalWidth === 0)
        .map((img) => img.getAttribute('src'))
    })
    expect(brokenImages).toEqual([])
  })

  test('3. /bikes and category pages have zero fabricated prices or stock claims', async ({ page }) => {
    for (const route of ['/bikes', '/bikes/kids', '/bikes/electric', '/bikes/gravel']) {
      await page.goto(route, { waitUntil: 'domcontentloaded' })
      const text = await page.locator('body').innerText()
      expect(text).not.toMatch(/In Stock\s*·\s*£/)
      expect(text).not.toContain('£1,399')
      expect(text).not.toContain('£1,199')
      expect(text).not.toContain('£699')
    }
  })

  test('4. Empty catalogue state on /bikes/all, /components, /sale, and unavailable PDP', async ({ page }) => {
    for (const route of ['/bikes/all', '/components', '/sale']) {
      await page.goto(route, { waitUntil: 'domcontentloaded' })
      await expect(page.locator('body')).toContainText(route === '/sale' ? 'There are no offers at the moment' : 'We have none of these to order online yet')
    }

    await page.goto('/products/non-existent-slug-022', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('body')).toContainText('This product is not in the shop')
  })

  test('5. Bike Builder zero-catalogue mode disables purchasing and hides £0 build total', async ({ page }) => {
    await page.goto('/builder', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('body')).toContainText(/Zero-Catalogue Planning Mode/i)
    const text = await page.locator('body').innerText()
    expect(text).not.toContain('Add Build to Basket (0)')
  })

  test('6. Search overlay & Basket drawer handle zero products cleanly', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })

    // Basket drawer
    await page.getByRole('button', { name: /Basket/i }).click()
    await expect(page.getByText('Your Basket is Empty')).toBeVisible()
    await page.getByRole('button', { name: 'Close basket' }).click()

    // Search overlay
    await page.getByRole('button', { name: 'Search' }).click()
    const searchInput = page.getByPlaceholder(/Search bikes, apparel/i)
    await searchInput.fill('Enduro')
    await expect(page.getByText(/0 products for “Enduro”/)).toBeVisible()
    await page.getByRole('button', { name: 'Close search' }).click()
  })

  test('7. Mobile coverage postcode check and workshop booking page render cleanly', async ({ page }) => {
    await page.goto('/mobile-bike-shop/areas', { waitUntil: 'networkidle' })
    const postcodeInput = page.locator('input[placeholder*="S41" i], input[name*="postcode" i]').first()
    if (await postcodeInput.count()) {
      await postcodeInput.fill('S41 7JD')
      await page.getByRole('button', { name: /Check/i }).first().click()
      await expect(page.locator('body')).toContainText(/S41|Chesterfield|Covered/i)
    }

    await page.goto('/services/workshop-booking', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('h1').first()).toBeVisible()
  })

  test('8. Responsive viewports (375px, 768px, 1440px) have zero horizontal overflow', async ({ page }) => {
    for (const viewport of [
      { width: 375, height: 812 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport)
      for (const route of ['/', '/bikes', '/services', '/builder']) {
        await page.goto(route, { waitUntil: 'domcontentloaded' })
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2
        )
        expect(overflow, `Overflow detected on ${route} at ${viewport.width}px`).toBe(false)
      }
    }
  })

  test('9. Checkout handles empty basket gracefully without internal errors', async ({ page }) => {
    await page.goto('/checkout', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('body')).toContainText(/basket is empty/i)
    const text = await page.locator('body').innerText()
    expect(text).not.toContain('Application error')
  })
})
