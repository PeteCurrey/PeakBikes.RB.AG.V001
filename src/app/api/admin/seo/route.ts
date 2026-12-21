import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import {
  detectRedirectLoop,
  evaluateSeoHealth,
  redirectSchema,
  seoMetadataSchema,
} from '@/lib/admin/cms'
import { invalidateRedirectsCache } from '@/lib/storefront/redirects'
import { recordAuditLog } from '@/lib/admin/audit'

export async function GET() {
  try {
    await requireAdminSession('seo:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const [seoRes, redRes] = await Promise.all([
      db.from('seo_metadata').select('*').order('updated_at', { ascending: false }).limit(200),
      db.from('url_redirects').select('*').order('created_at', { ascending: false }).limit(200),
    ])

    return NextResponse.json({
      ok: true,
      metadata: seoRes.data ?? [],
      redirects: redRes.data ?? [],
    })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load SEO data.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('seo:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const body = await req.json()

    if (body?.action === 'create_redirect') {
      const parsed = redirectSchema.safeParse(body)
      if (!parsed.success) return NextResponse.json({ ok: false, error: 'Invalid redirect.' }, { status: 400 })

      const { data: existingRules } = await db
        .from('url_redirects')
        .select('source_path, target_path')
        .eq('is_active', true)

      if (
        detectRedirectLoop(
          { sourcePath: parsed.data.sourcePath, targetPath: parsed.data.targetPath },
          (existingRules ?? []).map((r: any) => ({
            sourcePath: r.source_path,
            targetPath: r.target_path,
          }))
        )
      ) {
        return NextResponse.json(
          { ok: false, error: 'Redirect loop or self-redirect detected. Rule rejected.' },
          { status: 400 }
        )
      }

      const { data, error } = await db
        .from('url_redirects')
        .upsert(
          {
            source_path: parsed.data.sourcePath,
            target_path: parsed.data.targetPath,
            status_code: parsed.data.statusCode,
            is_active: true,
            created_by: profile.id,
          },
          { onConflict: 'source_path' }
        )
        .select('*')
        .single()

      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })
      invalidateRedirectsCache()

      await recordAuditLog({
        actorId: profile.id,
        actorEmail: profile.email,
        action: 'seo.redirect_saved',
        entityType: 'url_redirect',
        entityId: data.id,
        afterData: parsed.data,
      })

      return NextResponse.json({ ok: true, redirect: data }, { status: 201 })
    }

    const parsed = seoMetadataSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ ok: false, error: 'Invalid SEO metadata.' }, { status: 400 })

    const { data, error } = await db
      .from('seo_metadata')
      .upsert(
        {
          entity_type: parsed.data.entityType,
          entity_id: parsed.data.entityId,
          meta_title: parsed.data.metaTitle ?? null,
          meta_description: parsed.data.metaDescription ?? null,
          canonical_url: parsed.data.canonicalUrl ?? null,
          og_image_url: parsed.data.ogImageUrl ?? null,
          robots_index: parsed.data.robotsIndex,
          robots_follow: parsed.data.robotsFollow,
          schema_json: parsed.data.schemaJson,
          updated_by: profile.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'entity_type,entity_id' }
      )
      .select('*')
      .single()

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'seo.metadata_updated',
      entityType: 'seo_metadata',
      entityId: data.id,
      afterData: { entityType: parsed.data.entityType, entityId: parsed.data.entityId },
    })

    return NextResponse.json({ ok: true, metadata: data }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'SEO update failed.' }, { status: 500 })
  }
}
