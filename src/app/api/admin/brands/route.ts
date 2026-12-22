import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'

const faqSchema = z.object({
  question: z.string().trim().min(3),
  answer: z.string().trim().min(3),
})

const brandSchema = z
  .object({
    id: z.string().uuid().optional(),
    slug: z.string().trim().min(2).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    name: z.string().trim().min(2).max(120),
    brand_kind: z.enum(['manufacturer', 'house', 'flagship']).default('manufacturer'),
    tagline: z.string().trim().nullable().optional(),
    description: z.string().trim().nullable().optional(),
    logo_url: z.string().trim().nullable().optional(),
    hero_image_url: z.string().trim().nullable().optional(),
    hero_alt: z.string().trim().nullable().optional(),
    website_url: z.string().trim().nullable().optional(),
    brand_palette: z.record(z.string(), z.string()).default({}),
    visual_theme: z.enum(['light', 'dark', 'editorial']).default('light'),
    priority_tier: z.enum(['P1', 'P2', 'P3']).default('P3'),
    disciplines: z.array(z.string().trim()).default([]),
    editorial_content: z.record(z.string(), z.any()).default({}),
    faqs: z.array(faqSchema).default([]),
    publication_status: z.enum(['draft', 'published', 'archived']).default('draft'),
    is_indexed: z.boolean().default(false),
    sort_order: z.coerce.number().int().default(0),
    is_active: z.boolean().default(true),
    featured_product_ids: z.array(z.string().uuid()).optional(),
    related_brand_ids: z.array(z.string().uuid()).optional(),
    seo: z
      .object({
        meta_title: z.string().trim().nullable().optional(),
        meta_description: z.string().trim().nullable().optional(),
        canonical_url: z.string().trim().nullable().optional(),
        og_image_url: z.string().trim().nullable().optional(),
      })
      .optional(),
  })
  .refine((val) => !val.is_indexed || val.publication_status === 'published', {
    message: 'A brand cannot be marked indexable unless publication_status is published.',
    path: ['is_indexed'],
  })

export async function GET() {
  try {
    await requireAdminSession('products:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const [brandsRes, productsRes, featuredRes, relationsRes, seoRes] = await Promise.all([
      db.from('brands').select('*').order('sort_order', { ascending: true }).order('name', { ascending: true }),
      db.from('products').select('id, slug, name, brand_id, status').order('name', { ascending: true }),
      db.from('brand_featured_products').select('*').order('sort_order', { ascending: true }),
      db.from('brand_relations').select('*').order('sort_order', { ascending: true }),
      db.from('seo_metadata').select('*').eq('entity_type', 'brand'),
    ])

    if (brandsRes.error) {
      return NextResponse.json({ ok: false, error: brandsRes.error.message }, { status: 500 })
    }

    return NextResponse.json({
      ok: true,
      brands: brandsRes.data ?? [],
      products: productsRes.data ?? [],
      featured_products: featuredRes.data ?? [],
      relations: relationsRes.data ?? [],
      seo_metadata: seoRes.data ?? [],
    })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load brands.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('categories:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = brandSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Invalid brand payload.' },
        { status: 400 }
      )
    }

    const { featured_product_ids, related_brand_ids, seo, id: _ignoredId, ...brandFields } = parsed.data
    const { data, error } = await db.from('brands').insert(brandFields).select('*').single()
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

    if (seo) {
      await db.from('seo_metadata').upsert(
        {
          entity_type: 'brand',
          entity_id: data.id,
          meta_title: seo.meta_title ?? null,
          meta_description: seo.meta_description ?? null,
          canonical_url: seo.canonical_url ?? null,
          og_image_url: seo.og_image_url ?? null,
          robots_index: data.is_indexed,
          robots_follow: true,
          updated_by: profile.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'entity_type,entity_id' }
      )
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'brand.created',
      entityType: 'brand',
      entityId: data.id,
      afterData: data,
    })

    return NextResponse.json({ ok: true, brand: data }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to create brand.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { profile } = await requireAdminSession('categories:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = brandSchema.safeParse(await req.json())
    if (!parsed.success || !parsed.data.id) {
      return NextResponse.json(
        { ok: false, error: parsed.error?.issues[0]?.message || 'Valid brand id and fields required.' },
        { status: 400 }
      )
    }

    const { id, featured_product_ids, related_brand_ids, seo, ...rest } = parsed.data

    const { data: before } = await db.from('brands').select('*').eq('id', id).maybeSingle()

    const { data, error } = await db
      .from('brands')
      .update({ ...rest, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single()

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

    if (Array.isArray(featured_product_ids)) {
      await db.from('brand_featured_products').delete().eq('brand_id', id)
      if (featured_product_ids.length > 0) {
        await db.from('brand_featured_products').insert(
          featured_product_ids.map((pid, idx) => ({
            brand_id: id,
            product_id: pid,
            sort_order: idx,
          }))
        )
      }
    }

    if (Array.isArray(related_brand_ids)) {
      await db.from('brand_relations').delete().eq('brand_id', id).eq('relation_type', 'related')
      const filteredRelated = related_brand_ids.filter((rid) => rid !== id)
      if (filteredRelated.length > 0) {
        await db.from('brand_relations').insert(
          filteredRelated.map((rid, idx) => ({
            brand_id: id,
            related_brand_id: rid,
            relation_type: 'related',
            sort_order: idx,
          }))
        )
      }
    }

    if (seo) {
      await db.from('seo_metadata').upsert(
        {
          entity_type: 'brand',
          entity_id: id,
          meta_title: seo.meta_title ?? null,
          meta_description: seo.meta_description ?? null,
          canonical_url: seo.canonical_url ?? null,
          og_image_url: seo.og_image_url ?? null,
          robots_index: data.is_indexed,
          robots_follow: true,
          updated_by: profile.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'entity_type,entity_id' }
      )
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'brand.updated',
      entityType: 'brand',
      entityId: id,
      beforeData: before ?? undefined,
      afterData: data,
    })

    return NextResponse.json({ ok: true, brand: data })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to update brand.' }, { status: 500 })
  }
}
