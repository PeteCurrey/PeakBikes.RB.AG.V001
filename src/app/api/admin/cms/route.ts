import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { cmsPageSchema, sanitizeHtmlContent } from '@/lib/admin/cms'
import { recordAuditLog } from '@/lib/admin/audit'

export async function GET() {
  try {
    await requireAdminSession('cms:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const { data, error } = await db
      .from('cms_pages')
      .select('*, cms_page_revisions(id, revision_number, title, content_json, created_at)')
      .order('updated_at', { ascending: false })
      .limit(100)

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true, pages: data ?? [] })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load CMS pages.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('cms:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = cmsPageSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid CMS page payload.' }, { status: 400 })
    }

    const input = parsed.data
    const now = new Date().toISOString()

    // Sanitise rich text blocks to prevent stored XSS
    const sanitizedBlocks = input.blocksJson.map((b) => ({
      ...b,
      body: b.body ? sanitizeHtmlContent(b.body) : b.body,
    }))

    const { data: page, error } = await db
      .from('cms_pages')
      .upsert(
        {
          ...(input.id ? { id: input.id } : {}),
          slug: input.slug,
          page_type: input.pageType,
          title: input.title,
          excerpt: input.excerpt ?? null,
          content_json: input.contentJson,
          blocks_json: sanitizedBlocks,
          hero_image_url: input.heroImageUrl ?? null,
          status: input.status,
          published_at: input.status === 'published' ? now : null,
          scheduled_publish_at: input.status === 'scheduled' ? input.scheduledPublishAt ?? null : null,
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
      content_json: { content: page.content_json, blocks: page.blocks_json },
      saved_by: profile.id,
    })

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: input.status === 'published' ? 'cms.page_published' : 'cms.page_saved',
      entityType: 'cms_page',
      entityId: page.id,
      afterData: { slug: page.slug, status: page.status },
    })

    revalidatePath('/sitemap.xml')
    revalidatePath(`/info/${page.slug}`)

    return NextResponse.json({ ok: true, page }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to save CMS page.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { profile } = await requireAdminSession('cms:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const body = await req.json()
    if (body?.action === 'restore_revision' && body.revisionId && body.pageId) {
      const { data: rev } = await db
        .from('cms_page_revisions')
        .select('*')
        .eq('id', body.revisionId)
        .eq('page_id', body.pageId)
        .single()

      if (!rev) return NextResponse.json({ ok: false, error: 'Revision not found.' }, { status: 404 })

      const contentObj = rev.content_json as any
      await db
        .from('cms_pages')
        .update({
          title: rev.title,
          content_json: contentObj?.content ?? contentObj ?? {},
          blocks_json: contentObj?.blocks ?? [],
          updated_at: new Date().toISOString(),
        })
        .eq('id', body.pageId)

      await recordAuditLog({
        actorId: profile.id,
        actorEmail: profile.email,
        action: 'cms.revision_restored',
        entityType: 'cms_page',
        entityId: body.pageId,
        afterData: { revisionNumber: rev.revision_number },
      })

      return NextResponse.json({ ok: true })
    }

    return NextResponse.json({ ok: false, error: 'Unsupported action.' }, { status: 400 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Revision restore failed.' }, { status: 500 })
  }
}
