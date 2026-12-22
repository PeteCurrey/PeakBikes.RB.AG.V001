import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'

/**
 * Recurring CMS scheduled publisher + retry logger.
 * Callable via CRON_SECRET or verified admin (cms:write).
 */
export async function POST(req: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim()
  const authHeader = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim()

  const authorizedByCron = Boolean(cronSecret && authHeader && cronSecret === authHeader)
  if (!authorizedByCron) {
    try {
      await requireAdminSession('cms:write')
    } catch (err) {
      if (err instanceof AdminAuthorizationError) {
        return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
      }
      return NextResponse.json({ ok: false, error: 'Unauthorized.' }, { status: 401 })
    }
  }

  const db = createSupabaseServiceClient()
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
  }

  const body = (await req.json().catch(() => ({}))) as { retriedFromId?: string }
  const { data: publishedCount, error } = await db.rpc('process_scheduled_cms_publications')

  if (error) {
    await db.from('cms_scheduled_jobs').insert({
      published_count: 0,
      status: 'failed',
      error_message: error.message,
      retried_from_id: body.retriedFromId ?? null,
    })
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  }

  const count = Number(publishedCount ?? 0)
  await db.from('cms_scheduled_jobs').insert({
    published_count: count,
    status: 'succeeded',
    retried_from_id: body.retriedFromId ?? null,
  })

  if (count > 0) {
    revalidatePath('/')
    revalidatePath('/bikes')
    revalidatePath('/bikes/[subcat]', 'page')
    revalidatePath('/sitemap.xml')
    revalidatePath('/info/[slug]', 'page')
  }

  return NextResponse.json({ ok: true, publishedCount: count })
}
