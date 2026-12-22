import test from 'node:test'
import assert from 'node:assert/strict'
import {
  getPublishedBrand,
  getAllPublishedEcosystemBrands,
  getBrandDiscoveryLinksForProduct,
} from '../src/lib/brands/ecosystem.ts'
import { MANAGED_STOREFRONT_PAGES } from '../src/lib/admin/merchandising.ts'

test('Brand ecosystem exposes ALKOTA published hub and 3-state component mappings', () => {
  const brands = getAllPublishedEcosystemBrands()
  assert.ok(brands.length >= 1)

  const alkota = getPublishedBrand('alkota')
  assert.ok(alkota)
  assert.equal(alkota.slug, 'alkota')
  assert.equal(alkota.flagshipProject.slug, 'project-01')
  assert.match(alkota.flagshipProject.programmeStatus, /Pre-Production/i)

  const matchTypes = new Set(alkota.flagshipProject.components.map((c) => c.catalogueMatchType))
  assert.ok(matchTypes.has('exact'))
  assert.ok(matchTypes.has('alternative'))
  assert.ok(matchTypes.has('not_stocked'))
})

test('Product-to-brand discovery resolves exact, alternative, and partner brand links', () => {
  const exact = getBrandDiscoveryLinksForProduct('fox-38-factory-grip2', 'Fox Racing')
  assert.equal(exact[0]?.relationship, 'exact_spec')
  assert.equal(exact[0]?.href, '/brands/alkota/project-01/components')

  const alt = getBrandDiscoveryLinksForProduct('rockshox-super-deluxe-ultimate-coil', 'RockShox')
  assert.equal(alt[0]?.relationship, 'related_alternative')

  const partner = getBrandDiscoveryLinksForProduct('fox-proframe-rs-helmet', 'Fox Racing')
  assert.equal(partner[0]?.relationship, 'partner_brand')
  assert.equal(partner[0]?.href, '/brands/alkota')
})

test('Merchandising Studio manages all ALKOTA brand ecosystem routes', () => {
  const slugs = new Set<string>(MANAGED_STOREFRONT_PAGES.map((p) => p.slug))
  for (const required of [
    'brands-alkota',
    'brands-alkota-project-01',
    'brands-alkota-project-01-engineering',
    'brands-alkota-project-01-components',
    'brands-alkota-journal',
  ]) {
    assert.ok(slugs.has(required), `Missing managed target: ${required}`)
  }
})
