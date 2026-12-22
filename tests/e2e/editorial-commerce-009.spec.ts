import { test, expect } from '@playwright/test'

const CATEGORY_EXPECTATIONS = [
  { slug: 'mountain', h1: /BUILT FOR THE TRAILS\./i, title: /Mountain Bikes/i },
  { slug: 'road', h1: /ENGINEERED FOR SPEED\./i, title: /Road Bikes/i },
  { slug: 'gravel', h1: /BEYOND THE TARMAC\./i, title: /Gravel Bikes/i },
  { slug: 'electric', h1: /AMPLIFY EVERY CLIMB\./i, title: /Electric Bikes/i },
  { slug: 'kids', h1: /BUILT FOR FUTURE RIDERS\./i, title: /Kids/i },
]

async function assertNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth + 1
  })
  expect(overflow).toBe(false)
}

test.describe('CD009 Editorial Commerce & Category Landing Pages — Desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('1. /bikes renders editorial landing page with all 7 sections and unique SEO', async ({ page }) => {
    await page.goto('/bikes')
    await expect(page.getByRole('heading', { level: 1, name: /FIND YOUR NEXT RIDE\./i })).toBeVisible()
    await expect(page).toHaveTitle(/Shop Bikes \| Mountain, Road, Gravel, Electric & Kids/i)

    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
    expect(canonical).toContain('/bikes')

    // All 5 category links present in Explore by Category section
    for (const cat of CATEGORY_EXPECTATIONS) {
      await expect(page.locator(`#explore-categories a[href="/bikes/${cat.slug}"]`)).toBeVisible()
    }

    // Featured product from real catalogue + Ride Your Way + Brands + Editorial + Final CTA
    await expect(page.getByRole('heading', { name: 'Peak Enduro Carbon Pro 29' })).toBeVisible()
    await expect(page.getByRole('heading', { name: /Discovery by Discipline/i })).toBeVisible()
    await expect(page.getByRole('heading', { name: /Featured Brands/i })).toBeVisible()
    await expect(page.getByRole('heading', { name: /Buying Guidance & Workshop Standards/i })).toBeVisible()
    await expect(page.locator('main a[href="/bikes/all"]').first()).toBeVisible()

    // Breadcrumb structured data
    const jsonLd = await page.locator('script[type="application/ld+json"]').first().textContent()
    expect(jsonLd).toContain('BreadcrumbList')

    await assertNoHorizontalOverflow(page)
  })

  test('2. All 5 category landing pages render unique hero, SEO metadata, and breadcrumbs', async ({ page }) => {
    const seenTitles = new Set<string>()
    for (const cat of CATEGORY_EXPECTATIONS) {
      await page.goto(`/bikes/${cat.slug}`)
      await expect(page.getByRole('heading', { level: 1, name: cat.h1 })).toBeVisible()

      const title = await page.title()
      expect(title).toMatch(cat.title)
      expect(seenTitles.has(title)).toBe(false)
      seenTitles.add(title)

      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
      expect(canonical).toContain(`/bikes/${cat.slug}`)

      await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toBeVisible()
      await assertNoHorizontalOverflow(page)
    }
  })

  test('3. /bikes/all and /bikes/full-suspension preserve full catalogue filtering & basket flow', async ({ page }) => {
    await page.goto('/bikes/all')
    await expect(page.getByRole('heading', { level: 1, name: /All Bikes/i })).toBeVisible()
    await expect(page.getByText(/Showing \d+ of \d+ Products/i).first()).toBeVisible()
    await assertNoHorizontalOverflow(page)

    await page.goto('/bikes/full-suspension')
    await expect(page.getByRole('heading', { level: 1, name: /Full Suspension Mountain Bikes/i })).toBeVisible()
    await assertNoHorizontalOverflow(page)

    // Add to basket from /bikes editorial showcase works cleanly
    await page.goto('/bikes')
    const addBtn = page.getByRole('button', { name: /Add to Basket/i }).first()
    await addBtn.click()
    await expect(page.getByRole('button', { name: /Added/i })).toBeVisible()
    await expect(page.getByText(/Checkout/i).first()).toBeVisible()
  })

  test('4. Header Shop Bikes and Explore mega-menu route to editorial destinations', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' })
    await page.locator('header').getByRole('link', { name: /Shop Bikes/i }).click()
    await expect(page).toHaveURL(/\/bikes$/)

    await page.getByRole('button', { name: /Open full-screen navigation menu/i }).click()
    const menu = page.locator('#peak-mega-menu')
    await expect(menu).toBeVisible()
    await expect(menu.getByRole('link', { name: 'Mountain Bikes' }).first()).toBeVisible()
    await expect(menu.getByRole('link', { name: 'Road Bikes' }).first()).toBeVisible()
    await expect(menu.getByRole('link', { name: 'Gravel Bikes' }).first()).toBeVisible()
    await expect(menu.getByRole('link', { name: 'Electric Bikes' }).first()).toBeVisible()
    await expect(menu.getByRole('link', { name: "Kids' Bikes" }).first()).toBeVisible()
  })
})

test.describe('CD009 Editorial Commerce — Mobile (390x844)', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('5. Mobile /bikes, category pages, and /bikes/all have zero horizontal overflow', async ({ page }) => {
    for (const url of ['/bikes', '/bikes/mountain', '/bikes/electric', '/bikes/kids', '/bikes/all']) {
      await page.goto(url)
      await expect(page.locator('h1').first()).toBeVisible()
      await assertNoHorizontalOverflow(page)
    }
  })
})
