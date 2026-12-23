/** Opens every kind of storefront page at phone, tablet and desktop size and checks it against WCAG 2.2 AA. */
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { chromium } from '@playwright/test'
import { SITE, SITE_PORT } from '../support/ports.mjs'
import { createTestDatabase, seedCatalogue } from '../support/database.mjs'
import { startFakeSupabase } from '../support/fake-supabase.mjs'
import { openWorkshop } from '../support/site.mjs'

const SHOTS = process.env.SCREENSHOT_DIR
const AXE = fs.readFileSync('node_modules/axe-core/axe.min.js', 'utf8')
const SIZES = { phone: [390, 844], tablet: [768, 1024], desktop: [1440, 900] }
const PAGES = {
  home: '/', bikes: '/bikes', category: '/bikes/mountain', road: '/bikes/road', shop: '/shop', list: '/components', product: '/products/test-jersey', missing: '/products/nothing', tyre: '/products/test-tyre', forks: '/components/forks',
  wishlist: '/wishlist', services: '/services', plans: '/services/plans', repairs: '/services/repairs', booking: '/services/workshop-booking',
  mobile: '/mobile-bike-shop', 'mobile-book': '/mobile-bike-shop/book', 'mobile-plans': '/mobile-bike-shop/service-plans',
  'mobile-services': '/mobile-bike-shop/services', 'mobile-areas': '/mobile-bike-shop/areas', 'mobile-how': '/mobile-bike-shop/how-it-works', 'mobile-faq': '/mobile-bike-shop/faq',
  brands: '/brands', brand: '/brands/shimano', alkota: '/brands/alkota', project: '/brands/alkota/project-01',
  'project-engineering': '/brands/alkota/project-01/engineering', 'project-components': '/brands/alkota/project-01/components', journal: '/brands/alkota/journal',
  builder: '/builder', contact: '/info/contact', advice: '/info/advice', help: '/info/help', legal: '/legal', policy: '/legal/returns-refunds', cookies: '/legal/cookies',
  checkout: '/checkout', return: '/checkout/return', login: '/login', 'account-login': '/account/login', register: '/account/register', notfound: '/nothing-here',
}
let supabase, server, browser

before(async () => {
  const db = await createTestDatabase()
  const { location } = await seedCatalogue(db)
  await openWorkshop(db)
  // A part the workshop fits
  await db.exec(`insert into products (id, slug, name, product_type, subtype, status, price_gbp, in_stock, tax_class, specs, description) values
      ('10000000-0000-4000-8000-000000000009','test-tyre','Test Tyre','component','tyres','published',40,true,'standard_vat_20','{"Wheel Size":"29\\""}','A tyre for testing.');
    insert into product_variants (id, product_id, sku, title, price_gbp, option_values) values
      ('20000000-0000-4000-8000-000000000009','10000000-0000-4000-8000-000000000009','TY-1','Default',40,'{}');
    insert into inventory_levels (variant_id, location_id, on_hand) values ('20000000-0000-4000-8000-000000000009','${location}',4)
      on conflict (variant_id, location_id) do update set on_hand = 4`)
  await db.query(`insert into brands (slug, name, is_active, publication_status) values ('shimano','Shimano',true,'published')
    on conflict (slug) do update set is_active=true, publication_status='published'`)
  supabase = await startFakeSupabase(db, new Map())
  server = spawn(process.execPath, ['--import', './tests/support/redirect-providers.mjs', 'node_modules/next/dist/bin/next', 'start', '-p', String(SITE_PORT), '-H', '127.0.0.1'],
    { env: { ...process.env, MOBILE_SERVICE_LIVE: 'true' }, stdio: 'ignore' })
  for (let i = 0; i < 80 && !(await fetch(SITE + '/robots.txt').then((r) => r.ok, () => false)); i++) await new Promise((r) => setTimeout(r, 250))
  browser = await chromium.launch()
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
})
after(async () => {
  await browser?.close()
  server?.kill()
  supabase?.server.closeAllConnections?.()
  supabase?.server.close()
})

async function openContext(size) {
  const context = await browser.newContext({ viewport: { width: SIZES[size][0], height: SIZES[size][1] }, reducedMotion: 'reduce' })
  await context.addInitScript(() => localStorage.setItem('pb_cookie_consent_v1', JSON.stringify({ status: 'rejected_non_essential', essential: true, functional: false, analytics: false, aiPersonalisation: false })))
  return context
}

async function inspect(page, name, size, problems) {
  if (!await page.evaluate(() => 'axe' in window)) await page.addScriptTag({ content: AXE })
  const found = await page.evaluate(async () => {
    const { violations } = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'], rules: { region: { enabled: false } } })
    const small = [...document.querySelectorAll('body *')].filter((el) => el.checkVisibility() && [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(el).fontSize) < 12)
    return {
      violations: violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} ${n.any[0]?.data?.contrastRatio ? `(${n.any[0].data.fgColor} on ${n.any[0].data.bgColor}, ${n.any[0].data.contrastRatio})` : ''}`)),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      small: small.map((el) => el.textContent.trim().slice(0, 40)),
      h1: document.querySelectorAll('h1').length,
      font: getComputedStyle(document.body).fontFamily,
    }
  })
  for (const v of found.violations) problems.push(`${name} ${size} ${v}`)
  if (found.overflow > 0) problems.push(`${name} ${size} scrolls sideways by ${found.overflow}px`)
  for (const text of found.small) problems.push(`${name} ${size} text under 12px: ${text}`)
  if (!/work/i.test(found.font)) problems.push(`${name} ${size} is not in Work Sans: ${found.font}`)
  if (found.h1 !== 1) problems.push(`${name} ${size} has ${found.h1} main headings`)
}

/** Loads each page once and measures it at every size. Two halves, so they can run side by side. */
for (const half of [1, 2]) test(`every kind of page is readable and usable at every size, half ${half}`, async () => {
  const context = await openContext('desktop')
  const queue = Object.entries(PAGES).filter((_, n) => n % 2 === half - 1)
  const problems = []
  await Promise.all([1, 2, 3].map(async () => {
    const page = await context.newPage()
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [name, url] = next
      page.removeAllListeners('pageerror')
      page.on('pageerror', (error) => problems.push(`${name} script error: ${error.message.slice(0, 160)}`))
      await page.goto(SITE + url, { waitUntil: 'load' })
      await page.waitForTimeout(250)
      for (const [size, [width, height]] of Object.entries(SIZES)) {
        await page.setViewportSize({ width, height })
        await page.waitForTimeout(100)
        await inspect(page, name, size, problems)
        if (SHOTS) {
          await page.evaluate(async () => {
            for (const img of document.images) img.loading = 'eager'
            await Promise.all([...document.images].map((img) => img.decode().catch(() => {})))
          })
          await page.screenshot({ path: `${SHOTS}/${name}-${width}.png`, fullPage: true })
        }
      }
    }
  }))
  await context.close()
  assert.equal(problems.join('\n'), '')
})

test('the header offers the shop, the workshop and a booking on every page', async () => {
  for (const size of ['phone', 'desktop']) {
    const context = await openContext(size)
    const page = await context.newPage()
    for (const url of ['/', '/components', '/services', '/legal', '/brands/alkota/project-01']) {
      await page.goto(SITE + url)
      const header = page.locator('header').first()
      for (const name of ['Workshop', 'Book a service']) {
        assert.ok(await header.getByRole('link', { name, exact: true }).first().isVisible(), `${name} on ${url} (${size})`)
      }
      if (size === 'desktop') {
        for (const name of ['Bikes', 'Components']) assert.ok(await header.getByRole('link', { name, exact: true }).first().isVisible(), `${name} on ${url}`)
        assert.ok(await header.getByRole('searchbox').isVisible(), `search on ${url}`)
      }
    }
    await context.close()
  }
})

test('phone menu, search, wishlist and basket work by keyboard and touch', async () => {
  const context = await openContext('phone')
  context.setDefaultTimeout(8000)
  const page = await context.newPage()
  const problems = []
  await page.goto(SITE + '/components')
  await page.getByRole('button', { name: 'Open menu' }).click()
  assert.ok(await page.getByRole('dialog').isVisible())
  await inspect(page, 'menu', 'phone', problems)
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/menu-390.png` })
  await page.keyboard.press('Escape')
  assert.equal(await page.getByRole('dialog').count(), 0)

  await page.goto(SITE + '/shop')
  await page.getByRole('button', { name: /^Save Test Jersey to wishlist$/ }).first().click()
  await page.goto(SITE + '/wishlist')
  await page.getByRole('button', { name: /^Remove .* from wishlist$/ }).waitFor()
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/wishlist-saved-390.png`, fullPage: true })

  await page.getByRole('button', { name: /^Choose options:/ }).click()
  await inspect(page, 'quick view', 'phone', problems)
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/quickview-390.png` })
  const dialog = page.getByRole('dialog')
  await dialog.locator('fieldset button:enabled').first().click()
  await dialog.getByRole('button', { name: 'Add to basket' }).click()
  await page.getByRole('dialog', { name: 'Your basket' }).waitFor()
  await inspect(page, 'basket', 'phone', problems)
  for (const [size, [width, height]] of Object.entries(SIZES)) {
    await page.setViewportSize({ width, height })
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/basket-${width}.png` })
    assert.ok(await page.getByRole('link', { name: 'Checkout' }).isVisible(), size)
  }
  await page.getByRole('link', { name: 'Checkout' }).click()
  await page.getByRole('heading', { name: 'Order summary' }).waitFor()
  await page.waitForTimeout(300)
  for (const [size, [width, height]] of Object.entries(SIZES)) {
    await page.setViewportSize({ width, height })
    await inspect(page, 'checkout with items', size, problems)
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/checkout-${width}.png`, fullPage: true })
  }

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(SITE + '/')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await page.getByPlaceholder(/Search bikes, apparel/).fill('jersey')
  await page.getByRole('heading', { name: 'Test Jersey' }).waitFor()
  await inspect(page, 'search', 'phone', problems)
  await page.getByRole('button', { name: 'Close search' }).click()
  await context.close()
  assert.deepEqual(problems, [])
})

test('the filled-in booking and fitting checkout meet the same standard', async () => {
  const context = await openContext('phone')
  context.setDefaultTimeout(8000)
  const page = await context.newPage()
  const problems = []
  const everySize = async (name) => {
    for (const [size, [width, height]] of Object.entries(SIZES)) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(100)
      await inspect(page, name, size, problems)
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name.replaceAll(' ', '-')}-${width}.png`, fullPage: true })
    }
  }
  await page.goto(`${SITE}/services/workshop-booking?service=chain-replacement`)
  await page.getByRole('button', { name: 'Mountain', exact: true }).click()
  await page.getByRole('group', { name: /^Times on/ }).getByRole('button').first().click()
  await everySize('booking filled in')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`${SITE}/services/workshop-booking?service=performance-service`)
  await page.getByRole('button', { name: 'Mountain', exact: true }).click()
  await page.getByRole('button', { name: /^Chosen Performance/ }).waitFor()
  await everySize('booking with a package')

  await page.goto(`${SITE}/products/test-tyre`)
  await page.getByLabel(/Fit it for me/).check()
  await page.getByRole('button', { name: 'Add with fitting' }).click()
  await page.getByRole('link', { name: 'Checkout' }).click()
  await page.getByRole('group', { name: /^Times on/ }).getByRole('button').first().click()
  await everySize('checkout with fitting')
  await context.close()
  assert.equal(problems.join('\n'), '')
})

test('product and checkout pages do not move', async () => {
  const context = await browser.newContext({ reducedMotion: 'no-preference' })
  const page = await context.newPage()
  for (const url of ['/products/test-jersey', '/checkout']) {
    await page.goto(SITE + url, { waitUntil: 'load' })
    assert.equal(await page.evaluate(() => document.getAnimations().filter((a) => !(a instanceof CSSTransition)).length), 0, url)
  }
  await context.close()
})
