import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { getAllPublishedEcosystemBrands, getPublishedBrand } from '../../src/lib/brands/ecosystem.ts'
import { evaluateBrandIndexingEligibility } from '../../src/lib/brands/catalogue-brands.ts'
import { getBrandProfileFallback } from '../../src/lib/brands/brand-profiles.ts'
import { navigation } from '../../src/data/navigation.js'
import { PEAK_MEGA_MENU } from '../../src/data/mega-menu.ts'

const MIGRATION_PATH = path.resolve(
  process.cwd(),
  'supabase/migrations/202612220002_brand_architecture_expansion.sql'
)
const sql = fs.readFileSync(MIGRATION_PATH, 'utf8')

function evaluateBrandSeoState({ publicationStatus, isIndexed, productCount, hasEditorialGate }) {
  if (publicationStatus !== 'published') {
    return {
      state: 'DRAFT',
      publiclyAccessible: false,
      robots: 'noindex, nofollow',
      inSitemap: false,
    }
  }
  const eligibleForIndex =
    Boolean(isIndexed) && (productCount >= 2 || (productCount === 1 && Boolean(hasEditorialGate)))
  if (!eligibleForIndex) {
    return {
      state: 'PUBLISHED_NOINDEX',
      publiclyAccessible: true,
      robots: 'noindex, follow',
      inSitemap: false,
    }
  }
  return {
    state: 'PUBLISHED_INDEXABLE',
    publiclyAccessible: true,
    robots: 'index, follow',
    inSitemap: true,
  }
}

test('1. Migration SQL is non-destructive and contains all required brand columns', () => {
  const withoutComments = sql
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')

  assert.equal(/\btruncate\b/i.test(withoutComments), false)
  assert.equal(/\bdelete\s+from\b/i.test(withoutComments), false)
  assert.equal(/\bdrop\s+table\b/i.test(withoutComments), false)

  const requiredColumns = [
    'brand_kind',
    'tagline',
    'hero_image_url',
    'hero_alt',
    'brand_palette',
    'visual_theme',
    'priority_tier',
    'disciplines',
    'editorial_content',
    'faqs',
    'publication_status',
    'is_indexed',
  ]
  for (const col of requiredColumns) {
    assert.equal(withoutComments.includes(col), true, `Missing column ${col}`)
  }
  // Must not duplicate existing logo_url column
  assert.equal(/add column if not exists logo_url\b/i.test(withoutComments), false)
})

test('2. Migration SQL enforces publication/indexing check constraint and safe defaults', () => {
  assert.equal(sql.includes("publication_status text not null default 'draft'"), true)
  assert.equal(sql.includes('is_indexed boolean not null default false'), true)
  assert.equal(sql.includes('chk_brands_index_requires_published'), true)
  assert.equal(sql.includes("check (not is_indexed or publication_status = 'published')"), true)
})

test('3. Migration SQL creates relational tables, FK cascades, self-check, and all 5 relationship indexes', () => {
  assert.equal(sql.includes('create table if not exists public.brand_featured_products'), true)
  assert.equal(sql.includes('create table if not exists public.brand_relations'), true)
  assert.equal(sql.includes('constraint chk_brand_relations_no_self check (brand_id <> related_brand_id)'), true)
  assert.equal(sql.includes('add column if not exists brand_id uuid references public.brands(id) on delete set null'), true)

  const requiredIndexes = [
    'idx_brand_featured_products_sort',
    'idx_brand_featured_products_product_id',
    'idx_brand_relations_sort',
    'idx_brand_relations_related_brand_id',
    'idx_collections_brand_id',
  ]
  for (const idx of requiredIndexes) {
    assert.equal(sql.includes(idx), true, `Missing index ${idx}`)
  }
})

test('4. Migration SQL scopes admin_has_permission policies to authenticated role and preserves existing policies', () => {
  assert.equal(sql.includes('to authenticated'), true)
  assert.equal(sql.includes('to anon, authenticated'), true)
  assert.equal(/drop policy.*on public\.brands/i.test(sql), false)
  assert.equal(/drop policy.*on public\.collections/i.test(sql), false)
  assert.equal(/drop policy.*on public\.seo_metadata/i.test(sql), false)
  assert.equal(sql.includes('ROLLBACK STRATEGY'), true)
})

test('5. Three-state SEO indexing governance blocks 0-SKU and unverified 1-SKU brands from indexing', () => {
  assert.equal(
    evaluateBrandSeoState({ publicationStatus: 'draft', isIndexed: false, productCount: 5, hasEditorialGate: true }).state,
    'DRAFT'
  )
  // Zero-SKU brand remains noindex even if isIndexed were true
  const zeroSku = evaluateBrandSeoState({
    publicationStatus: 'published',
    isIndexed: true,
    productCount: 0,
    hasEditorialGate: true,
  })
  assert.equal(zeroSku.state, 'PUBLISHED_NOINDEX')
  assert.equal(zeroSku.inSitemap, false)

  // 1-SKU brand without editorial gate remains noindex
  const oneSkuUnverified = evaluateBrandSeoState({
    publicationStatus: 'published',
    isIndexed: true,
    productCount: 1,
    hasEditorialGate: false,
  })
  assert.equal(oneSkuUnverified.state, 'PUBLISHED_NOINDEX')

  // 1-SKU brand with editorial gate becomes indexable
  const oneSkuVerified = evaluateBrandSeoState({
    publicationStatus: 'published',
    isIndexed: true,
    productCount: 1,
    hasEditorialGate: true,
  })
  assert.equal(oneSkuVerified.state, 'PUBLISHED_INDEXABLE')
  assert.equal(oneSkuVerified.inSitemap, true)
})

test('6. ALKOTA flagship ecosystem remains intact and published', () => {
  const alkota = getPublishedBrand('alkota')
  assert.ok(alkota)
  assert.equal(alkota.slug, 'alkota')
  assert.equal(getAllPublishedEcosystemBrands().length, 1)
})

test('7. Navigation and mega-menu brand destinations are inventoried for remediation', () => {
  const navBrands = navigation.main.find((m) => m.id === 'brands')
  assert.ok(navBrands)
  const navBrandLinks = navBrands.children.filter((c) => c.url.startsWith('/brands/'))
  assert.equal(navBrandLinks.length, 10)

  const megaBrands = PEAK_MEGA_MENU.find((m) => m.id === 'brands')
  assert.ok(megaBrands)
  const megaLinks = megaBrands.columns.flatMap((c) => c.links).filter((l) => l.href.startsWith('/brands/'))
  assert.equal(megaLinks.length, 10)
  assert.equal(megaLinks.some((l) => l.href === '/brands/renthal'), true)
  assert.equal(megaLinks.some((l) => l.href === '/brands/peatys'), true)
})

test('8. Live evaluateBrandIndexingEligibility enforces Fox Racing hold, 0-SKU hold, and 1-SKU editorial gate', () => {
  // Fox Racing must stay PUBLISHED_NOINDEX until Fox 38 fork classification is resolved
  const fox = evaluateBrandIndexingEligibility({
    slug: 'fox',
    publicationStatus: 'published',
    isIndexed: true,
    productCount: 7,
    editorialQualityApproved: true,
    seoTitle: 'Fox Racing',
    seoDescription: 'Fox Racing MTB helmets and protection',
  })
  assert.equal(fox.state, 'PUBLISHED_NOINDEX')
  assert.equal(fox.sitemapEligible, false)

  // Santa Cruz (0 SKUs) must remain noindex
  const santaCruz = evaluateBrandIndexingEligibility({
    slug: 'santa-cruz',
    publicationStatus: 'published',
    isIndexed: true,
    productCount: 0,
    editorialQualityApproved: true,
    seoTitle: 'Santa Cruz',
    seoDescription: 'Santa Cruz MTB',
  })
  assert.equal(santaCruz.state, 'PUBLISHED_NOINDEX')
  assert.equal(santaCruz.sitemapEligible, false)

  // Shimano (1 SKU) with editorial gate + metadata + isIndexed=true is indexable
  const shimanoProfile = getBrandProfileFallback('shimano')
  const shimano = evaluateBrandIndexingEligibility({
    slug: 'shimano',
    publicationStatus: 'published',
    isIndexed: true,
    productCount: 1,
    editorialQualityApproved: Boolean(shimanoProfile?.editorialQualityApproved),
    seoTitle: shimanoProfile?.seoTitle,
    seoDescription: shimanoProfile?.seoDescription,
  })
  assert.equal(shimano.state, 'PUBLISHED_INDEXABLE')
  assert.equal(shimano.sitemapEligible, true)
})
