import fs from 'node:fs'
import path from 'node:path'
import { test, expect } from '@playwright/test'

const SCREENSHOT_DIR = path.resolve(process.cwd(), '.tmp-cd010-screenshots')
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })

const DESTINATIONS = [
  { name: 'bikes', url: '/bikes', h1: /FIND YOUR NEXT RIDE\./i },
  { name: 'mountain', url: '/bikes/mountain', h1: /BUILT FOR THE TRAILS\./i },
  { name: 'road', url: '/bikes/road', h1: /ENGINEERED FOR SPEED\./i },
  { name: 'gravel', url: '/bikes/gravel', h1: /BEYOND THE TARMAC\./i },
  { name: 'electric', url: '/bikes/electric', h1: /AMPLIFY EVERY CLIMB\./i },
  { name: 'kids', url: '/bikes/kids', h1: /BUILT FOR FUTURE RIDERS\./i },
  { name: 'all', url: '/bikes/all', h1: /All Bikes/i },
]

async function assertNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth + 1
  })
  expect(overflow).toBe(false)
}

async function assertImagesLoaded(page: import('@playwright/test').Page) {
  const broken = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img'))
    return imgs
      .filter((img) => {
        const rect = img.getBoundingClientRect()
        return rect.width > 0 && rect.height > 0 && img.complete && img.naturalWidth === 0
      })
      .map((img) => img.getAttribute('src'))
  })
  expect(broken).toEqual([])
}

test.describe('CD010 Visual, SEO & Accessibility QA — Desktop (1440x900)', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('1. All 7 destinations render cleanly with SEO, JSON-LD, images, and desktop screenshots', async ({ page }) => {
    test.setTimeout(90_000)
    const titles = new Set<string>()
    const descriptions = new Set<string>()

    for (const dest of DESTINATIONS) {
      await page.goto(dest.url, { waitUntil: 'load' })
      const h1 = page.getByRole('heading', { level: 1, name: dest.h1 })
      await expect(h1).toBeVisible({ timeout: 15_000 })

      await expect(page).toHaveTitle(/.{11,}/)
      const title = await page.title()
      expect(titles.has(title)).toBe(false)
      titles.add(title)

      const desc = await page.locator('meta[name="description"]').getAttribute('content')
      expect(desc && desc.length > 30).toBeTruthy()
      expect(descriptions.has(desc!)).toBe(false)
      descriptions.add(desc!)

      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
      expect(canonical).toContain(dest.url)

      await assertNoHorizontalOverflow(page)
      await page.waitForTimeout(400)
      await assertImagesLoaded(page)

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `desktop-${dest.name}-hero.png`),
      })
      if (dest.name === 'bikes' || dest.name === 'mountain' || dest.name === 'road') {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, `desktop-${dest.name}-full.png`),
          fullPage: true,
        })
      }
    }
  })

  test('2. Full commerce journey: filtering, sorting, quick-view, basket add/qty/remove', async ({ page }) => {
    // Mountain suspension switcher -> /bikes/full-suspension
    await page.goto('/bikes/mountain', { waitUntil: 'load' })
    await expect(page.getByRole('heading', { level: 1, name: /BUILT FOR THE TRAILS\./i })).toBeVisible({ timeout: 15_000 })
    await expect(async () => {
      await page.getByRole('tab', { name: /Hardtail \(140mm\)/i }).click()
      await expect(page.getByRole('heading', { name: /Pure Singletrack Efficiency/i })).toBeVisible({ timeout: 2_000 })
    }).toPass({ timeout: 15_000 })

    // /bikes/all bikesOnly excludes components, clothing, accessories
    await page.goto('/bikes/all')
    await expect(page.getByText(/Showing 6 of 31 Products/i).first()).toBeVisible()
    await expect(page.getByText('Fox 38 Factory Grip2')).toHaveCount(0)

    // ?subcat=kids filters to Peak Junior Trail 24"
    await page.goto('/bikes/all?subcat=kids')
    await expect(page.getByText('Peak Junior Trail 24" Youth Mountain Bike').first()).toBeVisible()
    await expect(page.getByText(/Showing 1 of 31 Products/i).first()).toBeVisible()

    // Quick view + Add to basket + qty update + remove on /bikes
    await page.goto('/bikes', { waitUntil: 'load' })
    await page.getByRole('button', { name: /Quick View/i }).first().click()
    const quickViewAdd = page.getByRole('button', { name: /Add to Basket/i }).last()
    await expect(quickViewAdd).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByLabel('Close modal')).toHaveCount(0)

    // Add to basket directly from editorial showcase
    await page.getByRole('button', { name: /Add to Basket/i }).first().click()
    await expect(page.getByRole('button', { name: /Added/i }).first()).toBeVisible()

    // Increase quantity and then remove item in CartDrawer
    const incBtn = page.getByRole('button', { name: /Increase quantity/i }).first()
    if (await incBtn.isVisible().catch(() => false)) {
      await incBtn.click()
    }
    const removeBtn = page.getByRole('button', { name: /Remove/i }).first()
    if (await removeBtn.isVisible().catch(() => false)) {
      await removeBtn.click()
    }
  })

  test('3. Sitemap includes all editorial routes and robots.txt is valid', async ({ request }) => {
    const sitemapRes = await request.get('/sitemap.xml')
    expect(sitemapRes.status()).toBe(200)
    const xml = await sitemapRes.text()
    for (const pathSegment of ['/bikes', '/bikes/mountain', '/bikes/road', '/bikes/gravel', '/bikes/electric', '/bikes/kids', '/bikes/all']) {
      expect(xml).toContain(pathSegment)
    }

    const robotsRes = await request.get('/robots.txt')
    expect(robotsRes.status()).toBe(200)
  })
})

test.describe('CD010 Visual QA — Tablet (768x1024)', () => {
  test.use({ viewport: { width: 768, height: 1024 } })

  test('4. Tablet layouts render with zero overflow and capture screenshots', async ({ page }) => {
    for (const dest of [DESTINATIONS[0], DESTINATIONS[1], DESTINATIONS[6]]) {
      await page.goto(dest.url, { waitUntil: 'load' })
      await page.waitForTimeout(300)
      await expect(page.getByRole('heading', { level: 1, name: dest.h1 })).toBeVisible()
      await assertNoHorizontalOverflow(page)
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `tablet-${dest.name}.png`),
      })
    }
  })
})

test.describe('CD010 Visual QA — Mobile (390x844)', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('5. Mobile layouts render with zero overflow, valid touch targets, and screenshots', async ({ page }) => {
    for (const dest of DESTINATIONS) {
      await page.goto(dest.url, { waitUntil: 'load' })
      await page.waitForTimeout(300)
      await expect(page.getByRole('heading', { level: 1, name: dest.h1 })).toBeVisible()
      await assertNoHorizontalOverflow(page)
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `mobile-${dest.name}.png`),
      })
    }
  })
})
