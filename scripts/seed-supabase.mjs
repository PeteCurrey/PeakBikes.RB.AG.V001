import fs from 'node:fs'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { products as staticProducts } from '../src/data/products.js'
import { brands as staticBrands } from '../src/data/brands.js'
import { assertNotProduction } from './guard-production.mjs'

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local')
  if (!fs.existsSync(envPath)) {
    throw new Error('.env.local not found.')
  }
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
  for (const line of lines) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '')
    }
  }
}

function slugify(str) {
  return String(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function inferProductType(category) {
  const c = String(category || '').toLowerCase()
  if (c.includes('component')) return 'component'
  if (c.includes('helmet') || c.includes('clothing') || c.includes('accessor')) return 'accessory'
  return 'bicycle'
}

async function main() {
  loadEnvLocal()
  assertNotProduction(process.env, 'seed the database')
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceKey) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local')
  }

  const db = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  // 1. Seed Brands (including Peak Bikes)
  const brandRows = [
    {
      slug: 'peak-bikes',
      name: 'Peak Bikes',
      description: 'Peak Bikes in-house precision mountain and electric bikes.',
      sort_order: 0,
      is_active: true,
    },
    ...staticBrands.map((b, idx) => ({
      slug: b.id || slugify(b.name),
      name: b.name,
      logo_url: b.logo ?? null,
      sort_order: idx + 1,
      is_active: true,
    })),
  ]

  const { error: brandErr } = await db.from('brands').upsert(brandRows, { onConflict: 'slug' })
  if (brandErr) throw new Error(`Brands seed failed: ${brandErr.message}`)

  const { data: dbBrands } = await db.from('brands').select('id, slug, name')
  const brandByName = new Map((dbBrands ?? []).map((b) => [b.name.toLowerCase(), b.id]))

  // 2. Seed Categories
  const categoryMap = new Map()
  for (const p of staticProducts) {
    const catName = p.category || 'Mountain Bikes'
    const catSlug = slugify(catName)
    if (!categoryMap.has(catSlug)) {
      categoryMap.set(catSlug, {
        slug: catSlug,
        name: catName,
        parent_slug: p.subcategory || null,
        is_active: true,
      })
    }
  }

  const { error: catErr } = await db
    .from('categories')
    .upsert(Array.from(categoryMap.values()), { onConflict: 'slug' })
  if (catErr) throw new Error(`Categories seed failed: ${catErr.message}`)

  const { data: dbCategories } = await db.from('categories').select('id, slug, name')
  const catBySlug = new Map((dbCategories ?? []).map((c) => [c.slug, c.id]))

  // 3. Ensure default stock location exists
  const { data: mainLoc } = await db
    .from('stock_locations')
    .select('id')
    .eq('code', 'main-warehouse')
    .single()

  // 4. Seed Products, Variants, Media, and Inventory Levels
  let seededProducts = 0
  for (const p of staticProducts) {
    const brandId = brandByName.get(String(p.brand || 'Peak Bikes').toLowerCase()) ?? null
    const categoryId = catBySlug.get(slugify(p.category || 'Mountain Bikes')) ?? null
    const productType = inferProductType(p.category)

    const { data: upserted, error: prodErr } = await db
      .from('products')
      .upsert(
        {
          slug: p.slug,
          name: p.name,
          brand_id: brandId,
          category_id: categoryId,
          product_type: productType,
          subtype: p.subcategory ?? null,
          status: 'published',
          published_at: new Date().toISOString(),
          price_gbp: Number(p.price ?? 0),
          compare_at_gbp: p.rrp ? Number(p.rrp) : null,
          in_stock: Boolean(p.inStock ?? true),
          is_featured: Boolean((p.tags ?? []).includes('Best Seller') || (p.tags ?? []).includes('Hot')),
          image_url: p.image ?? null,
          gallery: p.image ? [p.image] : [],
          highlights: p.highlights ?? [],
          specs: {
            ...(p.specs ?? {}),
            ...(p.wheelSize && !(p.specs ?? {})['Wheel Size'] ? { 'Wheel Size': p.wheelSize } : {}),
            ...(p.travel && !(p.specs ?? {})['Suspension Travel'] ? { 'Suspension Travel': p.travel } : {}),
            ...(p.frameMaterial && !(p.specs ?? {})['Frame Material'] ? { 'Frame Material': p.frameMaterial } : {}),
          },
          geometry: p.geometry ?? {},
          tags: p.tags ?? [],
          description: p.description ?? null,
          merchandising_flags: {
            featured: Boolean((p.tags ?? []).includes('Best Seller')),
            new_arrival: Boolean((p.tags ?? []).includes('New Season')),
            on_sale: Boolean(p.rrp && p.rrp > p.price),
          },
        },
        { onConflict: 'slug' }
      )
      .select('id, slug')
      .single()

    if (prodErr || !upserted) {
      throw new Error(`Product ${p.slug} seed failed: ${prodErr?.message}`)
    }

    if (categoryId) {
      await db
        .from('product_categories')
        .upsert({ product_id: upserted.id, category_id: categoryId, is_primary: true })
    }

    // Default variant(s)
    const sizes = productType === 'bicycle' ? ['S', 'M', 'L', 'XL'] : ['One Size']
    const stockPerVariant = Math.max(1, Math.floor(Number(p.stockCount ?? 5) / sizes.length))

    for (let idx = 0; idx < sizes.length; idx++) {
      const sz = sizes[idx]
      const sku = `PB-${p.slug.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)}-${sz.replace(/\s+/g, '')}`

      const { data: variant } = await db
        .from('product_variants')
        .upsert(
          {
            product_id: upserted.id,
            sku,
            title: sz,
            option_values: { size: sz },
            price_gbp: Number(p.price ?? 0),
            compare_at_gbp: p.rrp ? Number(p.rrp) : null,
            stock_count: stockPerVariant,
            is_active: true,
            sort_order: idx,
          },
          { onConflict: 'sku' }
        )
        .select('id')
        .single()

      if (variant && mainLoc) {
        const { data: existingInv } = await db
          .from('inventory_levels')
          .select('id')
          .eq('variant_id', variant.id)
          .eq('location_id', mainLoc.id)
          .maybeSingle()

        if (!existingInv) {
          await db.from('inventory_levels').insert({
            variant_id: variant.id,
            location_id: mainLoc.id,
            on_hand: stockPerVariant,
          })
          await db.from('inventory_movements').insert({
            variant_id: variant.id,
            location_id: mainLoc.id,
            movement_type: 'goods_received',
            bucket: 'on_hand',
            qty_before: 0,
            qty_change: stockPerVariant,
            qty_after: stockPerVariant,
            reason: 'Initial catalogue seed stock',
            reference_type: 'manual',
          })
        }
      }
    }

    if (p.image) {
      const { data: existingMedia } = await db
        .from('product_media')
        .select('id')
        .eq('product_id', upserted.id)
        .limit(1)
      if (!existingMedia || existingMedia.length === 0) {
        await db.from('product_media').insert({
          product_id: upserted.id,
          media_type: 'image',
          url: p.image,
          alt_text: p.name,
          is_primary: true,
          sort_order: 0,
        })
      }
    }

    seededProducts++
  }

  console.log(`Seeded ${brandRows.length} brands, ${categoryMap.size} categories, and ${seededProducts} products with variants & inventory.`)
}

main().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
