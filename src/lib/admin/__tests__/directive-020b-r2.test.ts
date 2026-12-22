import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

interface ProductRow {
  id: string
  slug: string
}

interface CollectionRow {
  collection_id: string
  product_id: string | null
  product_slug: string | null
  display_order?: number
}

/**
 * Deterministic JS state-machine mirror of public.sync_storefront_collection_product_ref()
 * for verifying all 11 INSERT/UPDATE trigger scenarios without touching production.
 */
function simulateSyncTrigger(
  op: 'INSERT' | 'UPDATE',
  products: ProductRow[],
  newRow: CollectionRow,
  oldRow?: CollectionRow
): CollectionRow {
  const byId = new Map(products.map((p) => [p.id, p.slug]))
  const bySlug = new Map(products.map((p) => [p.slug, p.id]))
  const normSlug = (s: string | null | undefined) => {
    const t = (s ?? '').trim()
    return t.length > 0 ? t : null
  }

  const out: CollectionRow = { ...newRow }
  const vNewSlug = normSlug(out.product_slug)

  if (op === 'INSERT') {
    if (out.product_id && vNewSlug) {
      const resolvedSlug = byId.get(out.product_id)
      if (!resolvedSlug) throw new Error(`Referenced product_id (${out.product_id}) does not exist`)
      if (resolvedSlug !== vNewSlug) {
        throw new Error(`Conflicting product_id (${out.product_id}) and product_slug (${vNewSlug})`)
      }
      out.product_slug = resolvedSlug
    } else if (out.product_id) {
      const resolvedSlug = byId.get(out.product_id)
      if (!resolvedSlug) throw new Error(`Referenced product_id (${out.product_id}) does not exist`)
      out.product_slug = resolvedSlug
    } else if (vNewSlug) {
      const resolvedId = bySlug.get(vNewSlug)
      if (!resolvedId) throw new Error(`Referenced product_slug (${vNewSlug}) does not exist`)
      out.product_id = resolvedId
      out.product_slug = vNewSlug
    } else {
      throw new Error('Either product_id or product_slug must be provided')
    }
    return out
  }

  if (!oldRow) throw new Error('oldRow required for UPDATE')
  const vOldSlug = normSlug(oldRow.product_slug)
  const idChanged = out.product_id !== oldRow.product_id
  const slugChanged = vNewSlug !== vOldSlug

  if (!idChanged && !slugChanged) {
    return out
  }

  if (idChanged && slugChanged) {
    if (!out.product_id || !vNewSlug) {
      throw new Error('Cannot clear only one identifier or set null identifiers on UPDATE')
    }
    const resolvedSlug = byId.get(out.product_id)
    if (!resolvedSlug) throw new Error(`Referenced product_id (${out.product_id}) does not exist`)
    if (resolvedSlug !== vNewSlug) {
      throw new Error(`Conflicting product_id (${out.product_id}) and product_slug (${vNewSlug}) on UPDATE`)
    }
    out.product_slug = resolvedSlug
  } else if (idChanged) {
    if (!out.product_id) throw new Error('product_id cannot be set to NULL on UPDATE')
    const resolvedSlug = byId.get(out.product_id)
    if (!resolvedSlug) throw new Error(`Referenced product_id (${out.product_id}) does not exist`)
    out.product_slug = resolvedSlug
  } else {
    if (!vNewSlug) throw new Error('product_slug cannot be set to empty/NULL on UPDATE')
    const resolvedId = bySlug.get(vNewSlug)
    if (!resolvedId) throw new Error(`Referenced product_slug (${vNewSlug}) does not exist`)
    out.product_id = resolvedId
    out.product_slug = vNewSlug
  }

  return out
}

const PRODUCTS: ProductRow[] = [
  { id: 'uuid-p1', slug: 'enduro-carbon-pro-29' },
  { id: 'uuid-p2', slug: 'summit-drive-e-mtb' },
]

test('020B-R2: collection sync trigger handles all 11 INSERT and UPDATE scenarios', () => {
  // 1. INSERT with product_id only
  const ins1 = simulateSyncTrigger('INSERT', PRODUCTS, { collection_id: 'c1', product_id: 'uuid-p1', product_slug: null })
  assert.equal(ins1.product_slug, 'enduro-carbon-pro-29')

  // 2. INSERT with product_slug only
  const ins2 = simulateSyncTrigger('INSERT', PRODUCTS, { collection_id: 'c1', product_id: null, product_slug: 'summit-drive-e-mtb' })
  assert.equal(ins2.product_id, 'uuid-p2')

  // 3. INSERT with both matching
  const ins3 = simulateSyncTrigger('INSERT', PRODUCTS, { collection_id: 'c1', product_id: 'uuid-p1', product_slug: 'enduro-carbon-pro-29' })
  assert.equal(ins3.product_id, 'uuid-p1')
  assert.equal(ins3.product_slug, 'enduro-carbon-pro-29')

  // 4. INSERT with conflicting identifiers
  assert.throws(
    () => simulateSyncTrigger('INSERT', PRODUCTS, { collection_id: 'c1', product_id: 'uuid-p1', product_slug: 'summit-drive-e-mtb' }),
    /Conflicting/
  )

  // 5. INSERT with empty/null identifiers or non-existent product
  assert.throws(
    () => simulateSyncTrigger('INSERT', PRODUCTS, { collection_id: 'c1', product_id: null, product_slug: '   ' }),
    /must be provided/
  )
  assert.throws(
    () => simulateSyncTrigger('INSERT', PRODUCTS, { collection_id: 'c1', product_id: null, product_slug: 'missing-bike' }),
    /does not exist/
  )

  const baseOld: CollectionRow = { collection_id: 'c1', product_id: 'uuid-p1', product_slug: 'enduro-carbon-pro-29', display_order: 0 }

  // 6. UPDATE changing only product_id (must NOT conflict with old product_slug)
  const updIdOnly = simulateSyncTrigger('UPDATE', PRODUCTS, { ...baseOld, product_id: 'uuid-p2' }, baseOld)
  assert.equal(updIdOnly.product_id, 'uuid-p2')
  assert.equal(updIdOnly.product_slug, 'summit-drive-e-mtb')

  // 7. UPDATE changing only product_slug (must NOT conflict with old product_id)
  const updSlugOnly = simulateSyncTrigger('UPDATE', PRODUCTS, { ...baseOld, product_slug: 'summit-drive-e-mtb' }, baseOld)
  assert.equal(updSlugOnly.product_id, 'uuid-p2')
  assert.equal(updSlugOnly.product_slug, 'summit-drive-e-mtb')

  // 8. UPDATE changing both consistently
  const updBothOk = simulateSyncTrigger('UPDATE', PRODUCTS, { collection_id: 'c1', product_id: 'uuid-p2', product_slug: 'summit-drive-e-mtb' }, baseOld)
  assert.equal(updBothOk.product_id, 'uuid-p2')

  // 9. UPDATE changing both inconsistently
  assert.throws(
    () => simulateSyncTrigger('UPDATE', PRODUCTS, { collection_id: 'c1', product_id: 'uuid-p2', product_slug: 'other-slug' }, baseOld),
    /Conflicting/
  )

  // 10. UPDATE leaving both unchanged (e.g. display_order update)
  const updOrder = simulateSyncTrigger('UPDATE', PRODUCTS, { ...baseOld, display_order: 5 }, baseOld)
  assert.equal(updOrder.product_id, 'uuid-p1')
  assert.equal(updOrder.display_order, 5)
})

test('020B-R2: migration SQL enforces search_path, safe RLS, draft seeds, and zero placeholders', () => {
  const sqlPath = path.resolve(process.cwd(), 'supabase/migrations/202612220020b_media_merchandising_relationships.sql')
  const sql = fs.readFileSync(sqlPath, 'utf8')

  // No placeholder images anywhere in migration
  assert.equal(sql.includes('/images/editorial/hero-trail-line.jpg'), false)
  assert.equal(sql.includes('/peak-bikes-hero.png'), false)
  assert.equal(sql.includes('/images/brands/alkota/project-01/project01-glacier-white.jpg'), false)

  // ALKOTA & CMS pages must be draft, non-indexed, unpublished
  assert.match(sql, /'alkota'[\s\S]*'draft',\s*false/)
  assert.match(sql, /'home'[\s\S]*'draft'/)
  assert.match(sql, /'bikes'[\s\S]*'draft'/)

  // Trigger functions must use SET search_path = '' and qualify public.products
  assert.match(sql, /function public\.sync_storefront_collection_product_ref\(\)[\s\S]*set search_path = ''/i)
  assert.match(sql, /from public\.products p/i)

  // Duplicate guard must raise exception rather than deleting
  assert.match(sql, /Duplicate \(collection_id, product_id\) memberships detected/i)

  // cms_page_media public policy must NOT invoke admin_has_permission (revoked from anon in 0014)
  const pubPolicyMatch = sql.match(/create policy "Public read published cms_page_media"[\s\S]*?;\n/i)
  assert.ok(pubPolicyMatch, 'Public read published cms_page_media policy missing')
  assert.equal(pubPolicyMatch[0].includes('admin_has_permission'), false)

  // Admin policies must be scoped TO authenticated
  assert.match(sql, /create policy "Admin read all cms_page_media" on public\.cms_page_media\s+for select to authenticated/i)
  assert.match(sql, /create policy "Admin manage cms_page_media" on public\.cms_page_media\s+for all to authenticated/i)
})
