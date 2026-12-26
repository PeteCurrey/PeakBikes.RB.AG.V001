/** What search engines, browsers and an uptime service see: titles, addresses, headers, stored pages, faults and analytics. */
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { chromium } from '@playwright/test'
import { basket, openPage, startSite } from '../support/site.mjs'
import { SITE, SITE_PORT } from '../support/ports.mjs'

let site, browser
// The build fixes the address, whatever port the site then runs on
const BUILT = 'http://127.0.0.1:3199'
const get = (path, headers = {}) => fetch(SITE + path, { redirect: 'manual', headers })
const page = async (path) => {
  const res = await get(path)
  const html = await res.text()
  const pick = (pattern) => html.match(pattern)?.[1]
  return {
    status: res.status, headers: res.headers, html,
    title: pick(/<title>([^<]*)/), description: pick(/<meta name="description" content="([^"]*)/), canonical: pick(/<link rel="canonical" href="([^"]*)/), robots: pick(/<meta name="robots" content="([^"]*)/) ?? '',
    headings: [...html.replace(/<script\b[\s\S]*?<\/script>/g, '').matchAll(/<h1\b/g)].length,
    data: [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])),
  }
}

before(async () => {
  process.env.ERROR_ALERT_EMAIL = 'faults@example.com'
  site = await startSite({ workshop: true })
  await site.q(`insert into products (id, slug, name, product_type, subtype, status, price_gbp, in_stock, tax_class, description) values
    ('10000000-0000-4000-8000-000000000009','test-tyre','Test </script> Tyre','component','tyres','published',40,true,'standard_vat_20','A mountain bike tyre used for testing this website.')`)
  await site.q(`insert into product_variants (id, product_id, sku, title, price_gbp, option_values) values ('20000000-0000-4000-8000-000000000009','10000000-0000-4000-8000-000000000009','TY-1','Default',40,'{}')`)
  browser = await chromium.launch()
})
after(async () => { await browser?.close(); site?.stop() })

test('every page in the sitemap has its own title, description, address and one main heading', async () => {
  const xml = await (await get('/sitemap.xml')).text()
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  for (const path of ['/services/standard-service', '/services/repairs/brakes', '/components', '/components/tyres', '/products/test-jersey']) assert.ok(urls.includes(BUILT + path), path)
  for (const path of ['/bikes/road', '/sale', '/wishlist', '/brands/shimano']) assert.ok(!urls.includes(BUILT + path), `${path} is empty or private`)
  assert.equal(new Set(urls).size, urls.length)

  const problems = [], titles = new Map(), descriptions = new Map()
  const queue = [...urls]
  const visit = async (url) => {
    const path = url.slice(BUILT.length) || '/'
    const found = await page(path)
    const say = (ok, text) => { if (!ok) problems.push(`${path}: ${text}`) }
    say(found.status === 200, `status ${found.status}`)
    say(found.canonical?.replace(/\/$/, '') === url.replace(/\/$/, ''), `canonical ${found.canonical}`)
    say(found.headings === 1, `${found.headings} main headings`)
    say(!found.robots.includes('noindex') && !found.headers.get('x-robots-tag'), 'hidden from search')
    say(found.title && !titles.has(found.title), `title "${found.title}" also on ${titles.get(found.title)}`)
    say(found.description?.length >= 40, `description "${found.description}"`)
    say(!descriptions.has(found.description), `description also on ${descriptions.get(found.description)}`)
    titles.set(found.title, path); descriptions.set(found.description, path)
  }
  while (queue.length) await Promise.all(queue.splice(0, 6).map(visit))
  assert.deepEqual(problems, [])
})

test('unknown pages are real 404s, and empty or filtered lists stay out of search', async () => {
  for (const path of ['/products/nothing', '/bikes/nothing', '/components/nothing', '/info/nothing', '/services/nothing', '/services/repairs/nothing', '/brands/nothing', '/nothing']) {
    assert.equal((await get(path)).status, 404, path)
  }
  for (const path of ['/bikes/road', '/bikes', '/components?q=tyre', '/components/tyres?sort=price-asc']) {
    const found = await page(path)
    assert.equal(found.status, 200, path)
    assert.match(found.robots, /noindex/, path)
  }
  const robots = await (await get('/robots.txt')).text()
  for (const path of ['/admin', '/account', '/checkout', '/api/']) assert.match(robots, new RegExp(`Disallow: ${path}\\n`))
  assert.match(robots, new RegExp(`Sitemap: ${BUILT}/sitemap.xml`))
})

test('a hosting address is never listed', async () => {
  for (const host of ['peak-bikes.vercel.app', 'peak-bikes.example.workers.dev']) {
    const header = await new Promise((resolve, reject) => http.get({ host: '127.0.0.1', port: SITE_PORT, path: '/', headers: { host } }, (res) => { res.resume(); resolve(res.headers['x-robots-tag']) }).on('error', reject))
    assert.equal(header, 'noindex, nofollow')
  }
})

test('structured data matches the page and claims no rating without a review', async () => {
  const product = (await page('/products/test-jersey')).data.find((item) => item['@type'] === 'Product')
  assert.deepEqual([product.offers.lowPrice, product.offers.highPrice, product.offers.availability], ['20.00', '25.00', 'https://schema.org/InStock'])
  assert.equal(product.aggregateRating, undefined)
  assert.equal((await page('/products/test-tyre')).data.find((item) => item['@type'] === 'Product').name, 'Test </script> Tyre')
  const home = (await page('/')).data
  const shop = home.find((item) => item['@type'] === 'BikeStore')
  assert.equal(shop.address.postalCode, 'S41 7JD')
  assert.equal(shop.openingHoursSpecification.length, 7)
  assert.equal(shop.telephone, undefined)
  const service = await page('/services/standard-service')
  assert.equal(service.data.find((item) => item['@type'] === 'Service').offers.price, '99.00')
  assert.match(service.html, /£99/)
  assert.ok(service.data.some((item) => item['@type'] === 'BreadcrumbList'))
})

test('public pages are stored, and a sale shows at once', async () => {
  for (const path of ['/', '/products/test-jersey', '/services', '/services/standard-service']) {
    await get(path)
    const res = await get(path)
    assert.equal(res.headers.get('x-nextjs-cache'), 'HIT', path)
    assert.match(res.headers.get('cache-control'), /s-maxage=60, stale-while-revalidate=540/, path)
  }
  for (const path of ['/checkout', '/login', '/account/login', '/admin/login']) assert.match((await get(path)).headers.get('cache-control'), /no-store/, path)

  const stock = async () => (await page('/products/test-helmet')).data.find((item) => item['@type'] === 'Product').offers.availability
  assert.match(await stock(), /InStock/)
  const res = await site.api('/api/checkout', basket([{ variantId: '20000000-0000-4000-8000-000000000003', qty: 5 }]))
  assert.equal(res.status, 201, JSON.stringify(res))
  assert.match(await stock(), /OutOfStock/)
})

test('only the right key can clear stored pages', async () => {
  assert.equal((await fetch(`${SITE}/api/internal/revalidate`, { method: 'POST' })).status, 401)
})

test('every page sends the security headers, and private pages use a one-time code', async () => {
  for (const path of ['/', '/checkout', '/admin/login', '/api/health', '/nothing']) {
    const { headers } = await get(path)
    assert.equal(headers.get('x-content-type-options'), 'nosniff', path)
    assert.equal(headers.get('x-frame-options'), 'DENY', path)
    assert.ok(headers.get('strict-transport-security') && headers.get('permissions-policy') && headers.get('referrer-policy'), path)
    assert.equal(headers.get('x-powered-by'), null, path)
    assert.match(headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/, path)
  }
  const codes = []
  for (const path of ['/checkout', '/login', '/account/login', '/account/register', '/admin/login', '/admin/login']) {
    const { headers, html } = await page(path)
    const policy = headers.get('content-security-policy')
    const scripts = policy.match(/script-src ([^;]*)/)[1]
    assert.doesNotMatch(scripts, /unsafe-inline/, path)
    const code = scripts.match(/'nonce-([^']+)'/)[1]
    codes.push(code)
    const tags = [...html.matchAll(/<script\b[^>]*>/g)].map((m) => m[0])
    assert.ok(tags.length > 0 && tags.every((tag) => tag.includes(`nonce="${code}"`)), `${path}: ${tags.find((tag) => !tag.includes(code))}`)
  }
  assert.equal(new Set(codes).size, codes.length)
})

test('no page is broken by the security rules', async () => {
  const { cookie } = await site.customer('csp@example.com')
  const blocked = []
  for (const [paths, signedIn] of [[['/', '/products/test-jersey', '/builder', '/services/workshop-booking', '/brands/alkota/project-01', '/checkout', '/login', '/account/register', '/admin/login'], undefined], [['/account', '/account/bikes'], cookie], [['/admin', '/admin/products', '/admin/services'], site.adminCookie]]) {
    const tab = await openPage(browser, undefined, signedIn)
    await tab.addInitScript(() => { window.__blocked = []; document.addEventListener('securitypolicyviolation', (e) => window.__blocked.push(`${e.violatedDirective} ${e.blockedURI}`)) })
    for (const path of paths) {
      await tab.goto(SITE + path, { waitUntil: 'load' })
      await tab.waitForFunction(() => Object.keys(document.querySelector('a, button, input') ?? {}).some((key) => key.startsWith('__react')))
      // Staff forms use a library that tries a faster method first and carries on when it is refused
      blocked.push(...(await tab.evaluate(() => window.__blocked)).filter((text) => !(path.startsWith('/admin') && text === 'script-src eval')).map((text) => `${path}: ${text}`))
    }
    assert.deepEqual(tab.problems, [])
    await tab.context().close()
  }
  assert.deepEqual(blocked, [])
})

test('analytics loads only after a yes, sends no private address, and stops after a no', async () => {
  const tab = await openPage(browser, { width: 1280, height: 900 })
  const google = []
  await tab.route(/googletagmanager\.com/, (route) => { google.push(route.request().url()); return route.fulfill({ contentType: 'text/javascript', body: 'document.cookie="_ga=1; path=/"; document.cookie="_ga_TEST=1; path=/"' }) })
  await tab.goto(`${SITE}/shop?q=private-search`)
  await tab.getByText(/Google Analytics to see which pages/).waitFor()
  assert.deepEqual([google.length, await tab.evaluate(() => typeof window.gtag)], [0, 'undefined'])

  await tab.getByRole('button', { name: 'Accept All' }).click()
  await tab.waitForFunction(() => document.cookie.includes('_ga='))
  assert.equal(google.length, 1)
  const sent = () => tab.evaluate(() => JSON.stringify((window.dataLayer ?? []).map((item) => [...item])))
  assert.match(await sent(), /"page_view",\{"page_location":"[^"]*\/shop"/)
  assert.doesNotMatch(await sent(), /private-search/)

  await tab.getByRole('button', { name: /cookie preferences/i }).click()
  await tab.getByRole('button', { name: 'Reject All' }).click()
  await tab.waitForFunction(() => !document.cookie.includes('_ga'))
  assert.equal(await tab.evaluate(() => Object.entries(window).find(([key]) => key.startsWith('ga-disable-'))?.[1]), true)
  const count = (await sent()).length
  await tab.goto(`${SITE}/services`)
  assert.equal(google.length, 1)
  assert.ok(count > 0)
  await tab.context().close()
})

test('a fault shows a helpful page and sends one alert without personal details', async () => {
  assert.equal((await get('/api/health')).status, 200)
  await site.q('alter table service_catalog rename to service_catalog_gone')
  const broken = await get('/services/standard-service')
  assert.equal(broken.status, 500)
  await get('/services/standard-service')
  const tab = await openPage(browser)
  await tab.goto(`${SITE}/services/standard-service`)
  await tab.getByRole('heading', { name: 'Something went wrong' }).waitFor()
  await tab.context().close()
  const alerts = await site.emails('Site fault: /services/[slug]')
  assert.equal(alerts.length, 1)
  await site.q('alter table service_catalog_gone rename to service_catalog')
  assert.equal((await get('/services/standard-service')).status, 200)

  const fault = { message: 'Failed for ann@example.com at https://x.test/workshop/job/abc', area: 'shop' }
  assert.equal((await site.api('/api/errors', fault)).status, 200)
  await site.api('/api/errors', fault)
  const [mail, ...more] = await site.emails('Site fault: shop')
  assert.equal(more.length, 0)
  assert.match(mail.text, /Failed for \[email\] at \[link\]/)
  assert.equal((await site.api('/api/errors', { area: 'shop' })).status, 400)

  await site.q('alter table products rename to products_gone')
  assert.equal((await get('/api/health')).status, 503)
  await site.q('alter table products_gone rename to products')
})
