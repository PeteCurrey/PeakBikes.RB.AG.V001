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

test('Product-to-brand discovery links only named components', () => {
  const exact = getBrandDiscoveryLinksForProduct('maxxis-assegai-29-maxx-grip')
  assert.equal(exact[0]?.relationship, 'exact_spec')
  assert.equal(exact[0]?.href, '/brands/alkota/project-01/components')

  // The GRIP2 fork is not the GRIP X2 fork that ALKOTA lists.
  assert.equal(getBrandDiscoveryLinksForProduct('fox-38-factory-grip2')[0]?.relationship, 'related_alternative')

  const alt = getBrandDiscoveryLinksForProduct('rockshox-super-deluxe-ultimate-coil')
  assert.equal(alt[0]?.relationship, 'related_alternative')

  // We have no partner agreements, so a brand alone creates no link.
  assert.deepEqual(getBrandDiscoveryLinksForProduct('fox-proframe-rs-helmet'), [])
})

test('Project 01 facts match the ALKOTA site, and disputed geometry is left out', () => {
  const alkota = getPublishedBrand('alkota')
  assert.ok(alkota)
  const { milestones, specs, standards } = alkota.flagshipProject
  assert.deepEqual(milestones.map((m) => [m.timeline, m.status]), [['2026', 'CURRENT'], ['2027', 'PLANNED'], ['2028', 'PLANNED']])
  assert.deepEqual(specs.slice(0, 3).map((s) => s.value), ['160', '150', '29 / 29'])
  assert.deepEqual(standards.map((s) => s.value), ['BSA 73 mm Threaded', '12 × 148 mm Boost', 'ZS44 / ZS56', 'SRAM UDH'])
  // ALKOTA publishes three different sets of geometry, so we show none.
  assert.doesNotMatch(JSON.stringify(alkota), /485|640\.7|1,278|63\.8|78\.1|verified/i)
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
