import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'
import { findMediaAssetUsages, validateMediaUpload } from '@/lib/admin/merchandising'

export async function GET(req: Request) {
  try {
    await requireAdminSession('cms:read')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { searchParams } = new URL(req.url)
    const mediaType = searchParams.get('type')
    const q = searchParams.get('q')?.trim().toLowerCase()

    const [assetsRes, pagesRes, colsRes] = await Promise.all([
      db.from('storefront_media_assets').select('*').order('created_at', { ascending: false }).limit(200),
      db.from('cms_pages').select('slug, title, hero_image_url, mobile_hero_image_url, blocks_json'),
      db.from('storefront_collections').select('slug, public_title, hero_image_url, mobile_hero_image_url'),
    ])

    if (assetsRes.error) {
      return NextResponse.json({ ok: false, error: assetsRes.error.message }, { status: 500 })
    }

    const pages = pagesRes.data ?? []
    const cols = colsRes.data ?? []

    let assets = (assetsRes.data ?? []).map((a: any) => ({
      ...a,
      usages: findMediaAssetUsages(a.public_url, pages, cols),
    }))

    if (mediaType === 'image' || mediaType === 'video') {
      assets = assets.filter((a: any) => a.media_type === mediaType)
    }
    if (q) {
      assets = assets.filter(
        (a: any) =>
          String(a.title || '').toLowerCase().includes(q) ||
          String(a.alt_text || '').toLowerCase().includes(q) ||
          String(a.storage_path || '').toLowerCase().includes(q)
      )
    }

    return NextResponse.json({ ok: true, assets })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load media library.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('media:manage')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const formData = await req.formData()
    const file = formData.get('file')
    const bucket = String(formData.get('bucket') || 'brand-assets')
    const title = String(formData.get('title') || '').trim()
    const altText = String(formData.get('altText') || '').trim()
    const focalPoint = String(formData.get('focalPoint') || '50% 50%').trim()

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ ok: false, error: 'File is required.' }, { status: 400 })
    }

    if (!['product-media', 'brand-assets', 'documents'].includes(bucket)) {
      return NextResponse.json({ ok: false, error: 'Invalid storage bucket.' }, { status: 400 })
    }

    const validation = validateMediaUpload({ mimeType: file.type, sizeBytes: file.size })
    if (validation.ok === false) {
      return NextResponse.json({ ok: false, error: validation.error }, { status: 400 })
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-').toLowerCase()
    const storagePath = `merchandising/${Date.now()}-${safeName}`
    const buffer = Buffer.from(await file.arrayBuffer())

    const { error: uploadError } = await db.storage.from(bucket).upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    })

    if (uploadError) {
      return NextResponse.json({ ok: false, error: uploadError.message }, { status: 500 })
    }

    const { data: pub } = db.storage.from(bucket).getPublicUrl(storagePath)

    const { data: asset, error: dbError } = await db
      .from('storefront_media_assets')
      .insert({
        bucket,
        storage_path: storagePath,
        public_url: pub.publicUrl,
        media_type: validation.mediaType,
        title: title || file.name,
        alt_text: altText,
        focal_point: focalPoint,
        mime_type: file.type,
        file_size_bytes: file.size,
        created_by: profile.id,
      })
      .select('*')
      .single()

    if (dbError) {
      return NextResponse.json({ ok: false, error: dbError.message }, { status: 400 })
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'merchandising.media_uploaded',
      entityType: 'storefront_media_asset',
      entityId: asset.id,
      afterData: { bucket, storagePath, mediaType: validation.mediaType, size: file.size },
    })

    return NextResponse.json({ ok: true, asset: { ...asset, usages: [] } }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Media upload failed.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { profile } = await requireAdminSession('media:manage')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const body = await req.json()
    if (!body?.id) {
      return NextResponse.json({ ok: false, error: 'Asset id is required.' }, { status: 400 })
    }

    const { data: asset, error } = await db
      .from('storefront_media_assets')
      .update({
        ...(body.title !== undefined ? { title: String(body.title).trim() } : {}),
        ...(body.altText !== undefined ? { alt_text: String(body.altText).trim() } : {}),
        ...(body.focalPoint !== undefined ? { focal_point: String(body.focalPoint).trim() } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('id', body.id)
      .select('*')
      .single()

    if (error || !asset) {
      return NextResponse.json({ ok: false, error: error?.message ?? 'Asset update failed.' }, { status: 400 })
    }

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'merchandising.media_updated',
      entityType: 'storefront_media_asset',
      entityId: asset.id,
      afterData: { title: asset.title, altText: asset.alt_text, focalPoint: asset.focal_point },
    })

    return NextResponse.json({ ok: true, asset })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to update media asset.' }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const { profile } = await requireAdminSession('media:manage')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    if (!id) {
      return NextResponse.json({ ok: false, error: 'Asset id is required.' }, { status: 400 })
    }

    const { data: asset } = await db
      .from('storefront_media_assets')
      .select('*')
      .eq('id', id)
      .single()

    if (!asset) {
      return NextResponse.json({ ok: false, error: 'Asset not found.' }, { status: 404 })
    }

    const [pagesRes, colsRes] = await Promise.all([
      db.from('cms_pages').select('slug, title, hero_image_url, mobile_hero_image_url, blocks_json'),
      db.from('storefront_collections').select('slug, public_title, hero_image_url, mobile_hero_image_url'),
    ])

    const usages = findMediaAssetUsages(asset.public_url, pagesRes.data ?? [], colsRes.data ?? [])
    if (usages.length > 0) {
      return NextResponse.json(
        {
          ok: false,
          error: `Asset is currently in use on ${usages.map((u) => u.label).join(', ')}. Replace it before deleting.`,
          usages,
        },
        { status: 409 }
      )
    }

    await db.storage.from(asset.bucket).remove([asset.storage_path])
    await db.from('storefront_media_assets').delete().eq('id', id)

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'merchandising.media_deleted',
      entityType: 'storefront_media_asset',
      entityId: id,
      afterData: { storagePath: asset.storage_path },
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to delete media asset.' }, { status: 500 })
  }
}
