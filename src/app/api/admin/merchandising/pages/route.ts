import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'
import {
  MANAGED_STOREFRONT_PAGES,
  buildDefaultBlocksForManagedPage,
  merchandisingPageInputSchema,
  stripUnsafeMarkup,
} from '@/lib/admin/merchandising'

function revalidateStorefrontRoute(slug: string, routePath?: string | null) {
  revalidatePath('/sitemap.xml')
  if (routePath) {
    revalidatePath(routePath)
  }
  if (slug === 'home') {
    revalidatePath('/')
  } else if (slug === 'bikes') {
    revalidatePath('/bikes')
  } else if (slug.startsWith('bikes-')) {
    revalidatePath(`/bikes/${slug.replace(/^bikes-/, '')}`)
  } else {
    revalidatePath(`/info/${slug}`)
  }
}

export async function GET() {
  try {
    await requireAdminSession('cms:read')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { data, error } = await db
      .from('cms_pages')
      .select('*, cms_page_revisions(id, revision_number, title, status, change_summary, content_json, created_at)')
      .order('updated_at', { ascending: false })
      .limit(100)

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      ok: true,
      pages: data ?? [],
      managedTargets: MANAGED_STOREFRONT_PAGES,
      defaults: Object.fromEntries(
        MANAGED_STOREFRONT_PAGES.map((t) => [t.slug, buildDefaultBlocksForManagedPage(t.slug)])
      ),
    })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load merchandising pages.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('cms:write')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const parsed = merchandisingPageInputSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Invalid page configuration.', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const input = parsed.data
    if (
      (input.status === 'published' || input.status === 'scheduled') &&
      !hasPermission(profile.permissions, 'cms:publish')
    ) {
      return NextResponse.json(
        { ok: false, error: 'Missing permission: cms:publish required to publish or schedule.' },
        { status: 403 }
      )
    }

    if (input.status === 'scheduled' && !input.scheduledPublishAt) {
      return NextResponse.json(
        { ok: false, error: 'Scheduled publication requires a valid date/time.' },
        { status: 400 }
      )
    }

    const sanitizedBlocks = input.blocksJson.map((b) => ({
      ...b,
      heading: b.heading ? stripUnsafeMarkup(b.heading) : b.heading,
      subheading: b.subheading ? stripUnsafeMarkup(b.subheading) : b.subheading,
      body: b.body ? stripUnsafeMarkup(b.body) : b.body,
    }))

    const now = new Date().toISOString()

    // Check existing page to increment published_version and enforce optimistic concurrency
    const { data: existing } = await db
      .from('cms_pages')
      .select('id, published_version, row_version, status')
      .eq('slug', input.slug)
      .maybeSingle()

    const currentRowVersion = Number((existing as any)?.row_version ?? 0)
    if (
      existing &&
      input.expectedRowVersion !== undefined &&
      input.expectedRowVersion !== currentRowVersion
    ) {
      return NextResponse.json(
        {
          ok: false,
          code: 'VERSION_CONFLICT',
          error: `Version conflict: this page was updated by another administrator (current version v${currentRowVersion}). Refresh before saving.`,
        },
        { status: 409 }
      )
    }

    const nextRowVersion = existing ? currentRowVersion + 1 : 1
    const nextVersion =
      input.status === 'published'
        ? Number((existing as any)?.published_version ?? 0) + 1
        : Number((existing as any)?.published_version ?? 0)

    const { data: page, error } = await db
      .from('cms_pages')
      .upsert(
        {
          ...(input.id ? { id: input.id } : existing?.id ? { id: existing.id } : {}),
          slug: input.slug,
          route_path: input.routePath ?? null,
          page_type: input.pageType,
          title: input.title,
          excerpt: input.excerpt ?? null,
          hero_image_url: input.heroImageUrl ?? null,
          mobile_hero_image_url: input.mobileHeroImageUrl ?? null,
          hero_focal_point: input.heroFocalPoint,
          hero_overlay: input.heroOverlay,
          blocks_json: sanitizedBlocks,
          content_json: input.contentJson,
          status: input.status,
          published_at: input.status === 'published' ? now : null,
          scheduled_publish_at: input.status === 'scheduled' ? input.scheduledPublishAt : null,
          submitted_for_review_at: input.status === 'in_review' ? now : null,
          approved_by: input.status === 'published' ? profile.id : null,
          published_version: nextVersion,
          row_version: nextRowVersion,
          author_id: profile.id,
          updated_at: now,
        },
        { onConflict: 'slug' }
      )
      .select('*')
      .single()

    if (error || !page) {
      return NextResponse.json({ ok: false, error: error?.message ?? 'Failed to save page.' }, { status: 400 })
    }

    const { count } = await db
      .from('cms_page_revisions')
      .select('id', { count: 'exact', head: true })
      .eq('page_id', page.id)

    await db.from('cms_page_revisions').insert({
      page_id: page.id,
      revision_number: (count ?? 0) + 1,
      title: page.title,
      status: page.status,
      change_summary: input.changeSummary ?? `Saved as ${page.status}`,
      content_json: {
        content: page.content_json,
        blocks: page.blocks_json,
        heroImageUrl: page.hero_image_url,
        mobileHeroImageUrl: (page as any).mobile_hero_image_url ?? null,
      },
      saved_by: profile.id,
    })

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: input.status === 'published' ? 'merchandising.page_published' : 'merchandising.page_saved',
      entityType: 'cms_page',
      entityId: page.id,
      afterData: { slug: page.slug, status: page.status, publishedVersion: nextVersion },
    })

    if (input.status === 'published' || existing?.status === 'published') {
      revalidateStorefrontRoute(page.slug, (page as any).route_path)
    }

    return NextResponse.json({ ok: true, page }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to save merchandising page.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { profile } = await requireAdminSession('cms:publish')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const body = await req.json()
    if (body?.action === 'restore_revision' && body.revisionId && body.pageId) {
      const { data: rev } = await db
        .from('cms_page_revisions')
        .select('*')
        .eq('id', body.revisionId)
        .eq('page_id', body.pageId)
        .single()

      if (!rev) {
        return NextResponse.json({ ok: false, error: 'Revision not found.' }, { status: 404 })
      }

      const snapshot = (rev.content_json as any) ?? {}
      const now = new Date().toISOString()

      const { data: updatedPage, error: updateErr } = await db
        .from('cms_pages')
        .update({
          title: rev.title,
          content_json: snapshot.content ?? snapshot ?? {},
          blocks_json: Array.isArray(snapshot.blocks) ? snapshot.blocks : [],
          hero_image_url: snapshot.heroImageUrl ?? null,
          mobile_hero_image_url: snapshot.mobileHeroImageUrl ?? null,
          status: 'draft',
          updated_at: now,
        })
        .eq('id', body.pageId)
        .select('*')
        .single()

      if (updateErr || !updatedPage) {
        return NextResponse.json({ ok: false, error: updateErr?.message ?? 'Restore failed.' }, { status: 400 })
      }

      // Restoring creates a new revision rather than rewriting history
      const { count } = await db
        .from('cms_page_revisions')
        .select('id', { count: 'exact', head: true })
        .eq('page_id', body.pageId)

      await db.from('cms_page_revisions').insert({
        page_id: body.pageId,
        revision_number: (count ?? 0) + 1,
        title: updatedPage.title,
        status: 'draft',
        change_summary: `Restored from revision #${rev.revision_number}`,
        content_json: snapshot,
        saved_by: profile.id,
      })

      await recordAuditLog({
        actorId: profile.id,
        actorEmail: profile.email,
        action: 'merchandising.revision_restored',
        entityType: 'cms_page',
        entityId: body.pageId,
        afterData: { restoredFromRevision: rev.revision_number, newRevision: (count ?? 0) + 1 },
      })

      return NextResponse.json({ ok: true, page: updatedPage })
    }

    return NextResponse.json({ ok: false, error: 'Unsupported action.' }, { status: 400 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Revision restore failed.' }, { status: 500 })
  }
}
