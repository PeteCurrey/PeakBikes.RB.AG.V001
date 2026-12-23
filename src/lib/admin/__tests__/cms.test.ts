import test from 'node:test'
import assert from 'node:assert/strict'
import {
  cmsPageSchema,
  detectDuplicateMetadata,
  detectRedirectLoop,
  evaluateSeoHealth,
  redirectSchema,
  sanitizeHtmlContent,
  seoMetadataSchema,
} from '../cms.ts'
import { buildProductJsonLd } from '../../storefront/structured-data.ts'
import { SYSTEM_ROLES, hasPermission } from '../permissions.ts'

test('1. CMS draft, scheduled, and publication transitions validate cleanly', () => {
  const draft = cmsPageSchema.safeParse({
    slug: 'trail-sizing-guide',
    pageType: 'blog',
    title: 'MTB Sizing Guide',
    status: 'draft',
  })
  const scheduled = cmsPageSchema.safeParse({
    slug: 'autumn-sale-2026',
    pageType: 'landing',
    title: 'Autumn Trail Sale',
    status: 'scheduled',
    scheduledPublishAt: '2026-10-01T09:00:00.000Z',
  })
  const invalid = cmsPageSchema.safeParse({
    slug: 'Invalid Slug!',
    title: 'Bad',
  })
  assert.equal(draft.success, true)
  assert.equal(scheduled.success, true)
  assert.equal(invalid.success, false)
})

test('2. XSS sanitisation strips script/iframe tags and inline event handlers', () => {
  const dirty = '<p onclick="alert(1)">Hello</p><script>steal()</script><a href="javascript:void(0)">Link</a>'
  const clean = sanitizeHtmlContent(dirty)
  assert.equal(clean.includes('<script>'), false)
  assert.equal(clean.includes('onclick='), false)
  assert.equal(clean.includes('javascript:'), false)
})

test('3. Redirect validation & loop prevention detects self and multi-hop cycles', () => {
  assert.equal(
    redirectSchema.safeParse({ sourcePath: '/old', targetPath: '/new', statusCode: 301 }).success,
    true
  )
  assert.equal(detectRedirectLoop({ sourcePath: '/a', targetPath: '/a' }, []), true)
  assert.equal(
    detectRedirectLoop(
      { sourcePath: '/b', targetPath: '/a' },
      [{ sourcePath: '/a', targetPath: '/b' }]
    ),
    true
  )
  assert.equal(
    detectRedirectLoop(
      { sourcePath: '/c', targetPath: '/d' },
      [{ sourcePath: '/a', targetPath: '/b' }]
    ),
    false
  )
})

test('4. SEO health, duplicate metadata detection, and JSON-LD structured data', () => {
  const perfect = evaluateSeoHealth({
    metaTitle: 'Peak Enduro Carbon Pro 29 | Peak Bikes',
    metaDescription:
      'Shop the Peak Enduro Carbon Pro 29 with Fox 38 Factory suspension, Shimano XT 12-speed drivetrain, and free UK delivery.',
    canonicalUrl: 'https://peakbikes.co.uk/products/enduro-carbon-pro-29',
  })
  assert.equal(perfect.score, 100)

  const dupes = detectDuplicateMetadata([
    { entityType: 'product', entityId: '1', metaTitle: 'Same Title', metaDescription: 'Desc A' },
    { entityType: 'product', entityId: '2', metaTitle: 'Same Title', metaDescription: 'Desc B' },
  ])
  assert.deepEqual(dupes.duplicateTitles, ['same title'])

  const variant = { sku: 'A', price: 3999, supply: 'stock' as const }
  const product = { name: 'Peak Enduro Pro', slug: 'peak-enduro-pro', brand: 'Peak Bikes', price: 3999, supply: 'stock' as const, variants: [variant] }
  const ld = buildProductJsonLd(product) as any
  assert.equal(ld['@type'], 'Product')
  assert.equal(ld.offers.price, '3999.00')
  assert.equal(ld.offers.availability, 'https://schema.org/InStock')
  assert.equal(ld.aggregateRating, undefined, 'no rating without a real review')

  const range = buildProductJsonLd({ ...product, supply: 'unconfirmed', variants: [variant, { ...variant, price: 4199 }], reviews: [{ author: 'Ann', rating: 4, body: 'Good', date: '2026-12-01' }] }) as any
  assert.deepEqual([range.offers.lowPrice, range.offers.highPrice], ['3999.00', '4199.00'])
  assert.equal(range.offers.availability, undefined, 'unconfirmed stock makes no promise')
  assert.equal(range.aggregateRating.reviewCount, 1)
})

test('5. Unauthorised roles cannot modify CMS or SEO content', () => {
  const marketing = SYSTEM_ROLES.marketing_seo_manager.permissions
  const fulfilment = SYSTEM_ROLES.fulfilment_staff.permissions
  const readOnly = SYSTEM_ROLES.read_only.permissions

  assert.equal(hasPermission(marketing, 'cms:write'), true)
  assert.equal(hasPermission(marketing, 'seo:write'), true)
  assert.equal(hasPermission(fulfilment, 'cms:write'), false)
  assert.equal(hasPermission(readOnly, 'seo:write'), false)
  assert.equal(seoMetadataSchema.safeParse({ entityType: 'product', entityId: '1' }).success, true)
})
