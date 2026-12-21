import React from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'CMS Preview | Peak Bikes',
  robots: { index: false, follow: false },
}

export default async function AdminCmsPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const ctx = await getAdminSessionContext()

  if (
    ctx.status !== 'authenticated' &&
    ctx.status !== 'unconfigured'
  ) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        401 / 403 — Authenticated admin session required to preview draft content.
      </div>
    )
  }

  if (ctx.status === 'authenticated' && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'cms:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>cms:read</code>
      </div>
    )
  }

  const db = createSupabaseServiceClient()
  if (!db) {
    return <div className="p-6 text-xs text-av-mist">Supabase not configured.</div>
  }

  const { data: page } = await db.from('cms_pages').select('*').eq('id', id).single()
  if (!page) notFound()

  const blocks = Array.isArray(page.blocks_json) ? page.blocks_json : []

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="px-4 py-2 rounded bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
        Authenticated Preview (noindex) · Status: <strong className="uppercase">{page.status}</strong> · /{page.slug}
      </div>

      <article className="p-8 rounded-lg bg-av-panel border border-pb-border space-y-6">
        <h1 className="text-3xl text-av-ivory font-light">{page.title}</h1>
        {page.excerpt && <p className="text-sm text-av-mist">{page.excerpt}</p>}
        <div className="space-y-4">
          {blocks.map((b: any) => (
            <section key={b.id} className="p-4 rounded bg-av-canvas border border-pb-border space-y-2">
              {b.heading && <h2 className="text-lg text-av-ivory">{b.heading}</h2>}
              {b.body && <p className="text-sm text-av-mist whitespace-pre-line">{b.body}</p>}
            </section>
          ))}
        </div>
      </article>
    </div>
  )
}
