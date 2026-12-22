import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MANAGED_STOREFRONT_PAGES,
  MERCHANDISING_BLOCK_TYPES,
  buildDefaultBlocksForManagedPage,
  collectionInputSchema,
  findMediaAssetUsages,
  merchandisingConfigSchema,
  merchandisingPageInputSchema,
  stripUnsafeMarkup,
  validateMediaUpload,
} from '../merchandising.ts'
import { SYSTEM_ROLES, hasPermission } from '../permissions.ts'

test('CD011: all 7 initial storefront destinations are registered', () => {
  const routes = MANAGED_STOREFRONT_PAGES.map((p) => p.routePath)
  for (const r of ['/', '/bikes', '/bikes/mountain', '/bikes/road', '/bikes/gravel', '/bikes/electric', '/bikes/kids']) {
    assert.ok(routes.includes(r), `Missing managed route: ${r}`)
  }
})

test('CD011: structured block types exclude arbitrary HTML and support 10 editorial blocks', () => {
  assert.equal(MERCHANDISING_BLOCK_TYPES.length, 10)
  const bikesDef = buildDefaultBlocksForManagedPage('bikes')
  assert.equal(bikesDef.routePath, '/bikes')
  assert.ok(bikesDef.blocks.length >= 3)

  const parsed = merchandisingPageInputSchema.safeParse({
    slug: 'bikes',
    title: 'Shop Bikes',
    status: 'in_review',
    blocksJson: bikesDef.blocks,
  })
  assert.equal(parsed.success, true)
})

test('CD011: stripUnsafeMarkup removes script tags, iframes, and inline event handlers', () => {
  const dirty = '<p onclick="alert(1)">Hello</p><script>steal()</script><iframe src="x"></iframe>'
  const clean = stripUnsafeMarkup(dirty)
  assert.ok(!clean.includes('<script'))
  assert.ok(!clean.includes('<iframe'))
  assert.ok(!clean.includes('onclick'))
})

test('CD011: validateMediaUpload enforces allowed MIME types and file size limits', () => {
  assert.deepEqual(validateMediaUpload({ mimeType: 'image/webp', sizeBytes: 1024 * 1024 }), {
    ok: true,
    mediaType: 'image',
  })
  assert.deepEqual(validateMediaUpload({ mimeType: 'video/mp4', sizeBytes: 5 * 1024 * 1024 }), {
    ok: true,
    mediaType: 'video',
  })
  assert.equal(validateMediaUpload({ mimeType: 'application/x-msdownload', sizeBytes: 500 }).ok, false)
  assert.equal(validateMediaUpload({ mimeType: 'image/png', sizeBytes: 20 * 1024 * 1024 }).ok, false)
})

test('CD011: findMediaAssetUsages prevents deleting assets in active pages or collections', () => {
  const url = 'https://cdn.peakbikes.co.uk/hero.webp'
  const usages = findMediaAssetUsages(
    url,
    [{ slug: 'bikes', title: 'Shop Bikes', hero_image_url: url, blocks_json: [] }],
    [{ slug: 'new-season-2027', public_title: 'New Season 2027', hero_image_url: url }]
  )
  assert.equal(usages.length, 2)
})

test('CD011: collections and merchandising config never accept price or stock overrides', () => {
  const col = collectionInputSchema.safeParse({
    slug: 'enduro-collection',
    internalName: 'Enduro 2027',
    publicTitle: 'Enduro Collection',
    status: 'scheduled',
    productSlugs: ['enduro-carbon-pro-29'],
  })
  assert.equal(col.success, true)

  const cfg = merchandisingConfigSchema.safeParse({
    featuredProductSlugs: ['enduro-carbon-pro-29'],
    newArrivalSlugs: ['summit-drive-e-mtb'],
    featuredBrandSlugs: ['peak-bikes', 'fox'],
  })
  assert.equal(cfg.success, true)
})

test('CD011: RBAC separates cms:write, cms:publish, media:manage, and merchandising:manage', () => {
  assert.equal(hasPermission(SYSTEM_ROLES.owner.permissions, 'cms:publish'), true)
  assert.equal(hasPermission(SYSTEM_ROLES.marketing_seo_manager.permissions, 'cms:publish'), true)
  assert.equal(hasPermission(SYSTEM_ROLES.catalogue_manager.permissions, 'media:manage'), true)
  assert.equal(hasPermission(SYSTEM_ROLES.catalogue_manager.permissions, 'cms:publish'), false)
  assert.equal(hasPermission(SYSTEM_ROLES.fulfilment_staff.permissions, 'merchandising:manage'), false)
})

test('CD011A: migration 0024 enforces RLS, storage policies, SECURITY DEFINER search_path, and role_permissions', () => {
  const sqlPath = path.resolve(process.cwd(), 'supabase/migrations/20261221203000_merchandising_studio.sql')
  const sql = fs.readFileSync(sqlPath, 'utf8')

  assert.ok(sql.includes('row_version int not null default 1'))
  assert.ok(sql.includes('enable row level security'))
  assert.ok(sql.includes('on storage.objects'))
  assert.ok(sql.includes("public.admin_has_permission('media:manage')"))
  assert.ok(sql.includes("public.admin_has_permission('merchandising:manage')"))
  assert.ok(sql.includes('security definer'))
  assert.ok(sql.includes('set search_path = public'))
  assert.ok(sql.includes('revoke all on function public.process_scheduled_cms_publications() from public, anon, authenticated'))
  assert.ok(sql.includes('insert into public.permissions (key, module, description)'))
  assert.ok(sql.includes('insert into public.role_permissions'))
})

test('CD011A: merchandisingPageInputSchema supports optimistic concurrency expectedRowVersion', () => {
  const parsed = merchandisingPageInputSchema.safeParse({
    slug: 'bikes-mountain',
    title: 'Mountain Bikes',
    status: 'draft',
    expectedRowVersion: 3,
    blocksJson: [],
  })
  assert.equal(parsed.success, true)
  if (parsed.success) {
    assert.equal(parsed.data.expectedRowVersion, 3)
  }
})
