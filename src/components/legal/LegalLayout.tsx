import React from 'react'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, FileText } from 'lucide-react'
import { PageHero } from '@/components/layout/PageHero'

interface TocItem {
  id: string
  heading: string
}

interface RelatedPolicy {
  title: string
  href: string
  description: string
}

interface LegalLayoutProps {
  title: string
  categorySlug: string
  categoryTitle: string
  summary: string
  effectiveDate: string
  version: string
  tocItems: TocItem[]
  relatedPolicies: RelatedPolicy[]
  keyTakeaways: string[]
  children: React.ReactNode
}

export function LegalLayout({
  title,
  categorySlug,
  categoryTitle,
  summary,
  effectiveDate,
  version,
  tocItems,
  relatedPolicies,
  keyTakeaways,
  children,
}: LegalLayoutProps) {
  return (
    <div className="min-h-screen bg-page pb-20">
      <PageHero
        title={title}
        intro={summary}
        crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Terms and policies', href: '/legal' },
          { label: categoryTitle, href: `/legal#${categorySlug}` },
          { label: title },
        ]}
      >
        <p className="text-sm text-muted">Effective {effectiveDate} · Version {version} · Applies in the UK</p>
      </PageHero>

      {/* Main Content + Sticky TOC */}
      <div className="wrap pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Sticky TOC */}
          <aside className="lg:col-span-3">
            <div className="lg:sticky lg:top-36 rounded-[4px] border border-line bg-surface p-5">
              <p className="text-sm font-normal text-muted mb-3">
                On This Page
              </p>
              <nav aria-label="Policy sections" className="space-y-1.5">
                {tocItems.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className="block py-1 text-sm font-normal text-body hover:text-brand transition-colors"
                  >
                    {item.heading}
                  </a>
                ))}
              </nav>
            </div>
          </aside>

          {/* Policy Body */}
          <article className="lg:col-span-9 space-y-10 max-w-4xl">
            {/* Key Takeaways */}
            {keyTakeaways.length > 0 && (
              <div className="rounded-[4px] border border-brand/30 bg-surface p-6 sm:p-7">
                <p className="text-sm font-normal text-brand mb-4">
                  Key Takeaways
                </p>
                <ul className="space-y-2.5">
                  {keyTakeaways.map((point, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm font-normal text-ink">
                      <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-10">{children}</div>

            {/* Related Policies */}
            {relatedPolicies.length > 0 && (
              <div className="pt-10 border-t border-line">
                <p className="text-sm font-normal text-muted mb-4">
                  Related Policies
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {relatedPolicies.map((rel) => (
                    <Link
                      key={rel.href}
                      href={rel.href}
                      className="group rounded-[4px] border border-line bg-surface p-5 hover:bg-sunken hover:border-brand/40 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <FileText className="w-4 h-4 text-brand" />
                        <ArrowRight className="w-3.5 h-3.5 text-muted group-hover:text-brand group-hover:translate-x-0.5 transition-all" />
                      </div>
                      <h3 className="text-sm font-normal text-ink group-hover:text-brand transition-colors mb-1">
                        {rel.title}
                      </h3>
                      <p className="text-sm font-light text-muted line-clamp-2">
                        {rel.description}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </article>
        </div>
      </div>
    </div>
  )
}
