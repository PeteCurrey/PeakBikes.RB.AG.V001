import React from 'react'
import Link from 'next/link'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { buildDefaultBlocksForManagedPage } from '@/lib/admin/merchandising'
import { ArrowLeft } from 'lucide-react'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function MerchandisingDraftPreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'cms:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700">
        403 Forbidden — Missing permission: <code>cms:read</code>
      </div>
    )
  }

  let pageData: any = null
  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data } = await db.from('cms_pages').select('*').eq('slug', slug).maybeSingle()
      pageData = data
    }
  }

  const fallback = buildDefaultBlocksForManagedPage(slug)
  const title = pageData?.title ?? fallback.title
  const heroImage = pageData?.hero_image_url ?? fallback.heroImageUrl
  const mobileHeroImage = pageData?.mobile_hero_image_url ?? heroImage
  const focalPoint = pageData?.hero_focal_point ?? 'center center'
  const blocks = Array.isArray(pageData?.blocks_json) ? pageData.blocks_json : fallback.blocks

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between p-4 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800">
        <div>
          <span className="uppercase tracking-wider font-medium">Admin Draft Preview</span>
          <span className="ml-2 text-ink">
            {title} ({pageData?.status ?? 'default'}) — Not visible to public shoppers until published.
          </span>
        </div>
        <Link
          href="/admin/merchandising/pages"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface border border-line text-ink"
        >
          <ArrowLeft size={13} /> Back to Editor
        </Link>
      </div>

      <div className="rounded-lg border border-line bg-page overflow-hidden">
        <div className="relative min-h-[340px] flex items-end p-8">
          <picture className="absolute inset-0">
            {mobileHeroImage && <source media="(max-width: 767px)" srcSet={mobileHeroImage} />}
            <img
              src={heroImage}
              alt={title}
              className="w-full h-full object-cover"
              style={{ objectPosition: focalPoint }}
            />
          </picture>
          <div className="absolute inset-0 bg-gradient-to-t from-night via-night/60 to-transparent" />
          <div className="relative z-10">
            <p className="text-xs uppercase tracking-[0.2em] text-brand mb-2">Preview Hero</p>
            <h2 className="text-3xl font-light text-ink">{title}</h2>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {blocks
            .filter((b: any) => b.visible !== false)
            .map((b: any) => (
              <div key={b.id} className="p-5 rounded border border-line bg-surface">
                <p className="text-xs uppercase tracking-[0.18em] text-brand">{b.type}</p>
                {b.heading && <h3 className="text-xl font-normal text-ink mt-1">{b.heading}</h3>}
                {b.subheading && <p className="text-sm text-body mt-1.5">{b.subheading}</p>}
                {b.body && <p className="text-xs text-muted mt-2">{b.body}</p>}
                {Array.isArray(b.productSlugs) && b.productSlugs.length > 0 && (
                  <p className="text-xs text-brand mt-2">
                    Featured SKUs: {b.productSlugs.join(', ')}
                  </p>
                )}
              </div>
            ))}
        </div>
      </div>
    </div>
  )
}
