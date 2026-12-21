import React from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronRight, FileText } from 'lucide-react'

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
  eyebrow: string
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
  eyebrow,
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
    <div className="min-h-screen bg-av-canvas text-av-ivory pt-24 pb-24">
      {/* Breadcrumbs */}
      <div className="border-b border-white/10 bg-[#060A14]/60">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-3.5 flex flex-wrap items-center gap-2 text-xs font-light text-av-graphite">
          <Link href="/" className="hover:text-av-ivory transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link href="/legal" className="hover:text-av-ivory transition-colors">
            Legal & Governance Centre
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link href={`/legal#${categorySlug}`} className="hover:text-av-ivory transition-colors">
            {categoryTitle}
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-av-ivory">{title}</span>
        </div>
      </div>

      {/* Header */}
      <section className="border-b border-white/10 bg-[#060A14] py-12 sm:py-16">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <Link
            href="/legal"
            className="inline-flex items-center gap-2 text-xs font-light uppercase tracking-[0.16em] text-av-accent hover:underline mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Legal & Ecommerce Policies
          </Link>

          <div className="max-w-3xl space-y-4">
            <span className="inline-block text-[11px] font-light uppercase tracking-[0.18em] text-av-accent border border-av-accent/40 rounded-[2px] px-2.5 py-1">
              {eyebrow}
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-light tracking-tight text-av-ivory leading-[1.08]">
              {title}
            </h1>
            <p className="text-base sm:text-lg font-light text-av-mist leading-relaxed">
              {summary}
            </p>
            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs font-light text-av-graphite">
              <span>Effective: {effectiveDate}</span>
              <span>Version {version}</span>
              <span>Jurisdiction: England & Wales</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content + Sticky TOC */}
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Sticky TOC */}
          <aside className="lg:col-span-3">
            <div className="lg:sticky lg:top-28 rounded-[4px] border border-white/10 bg-av-panel p-5">
              <p className="text-[11px] font-light uppercase tracking-[0.16em] text-av-graphite mb-3">
                On This Page
              </p>
              <nav aria-label="Policy sections" className="space-y-1.5">
                {tocItems.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className="block py-1 text-sm font-light text-av-mist hover:text-av-accent transition-colors"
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
              <div className="rounded-[4px] border border-av-accent/30 bg-av-panel p-6 sm:p-7">
                <p className="text-[11px] font-light uppercase tracking-[0.16em] text-av-accent mb-4">
                  Key Takeaways
                </p>
                <ul className="space-y-2.5">
                  {keyTakeaways.map((point, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm font-light text-av-ivory">
                      <CheckCircle2 className="w-4 h-4 text-av-accent shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-10">{children}</div>

            {/* Related Policies */}
            {relatedPolicies.length > 0 && (
              <div className="pt-10 border-t border-white/10">
                <p className="text-[11px] font-light uppercase tracking-[0.16em] text-av-graphite mb-4">
                  Related Policies
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {relatedPolicies.map((rel) => (
                    <Link
                      key={rel.href}
                      href={rel.href}
                      className="group rounded-[4px] border border-white/10 bg-av-panel p-5 hover:bg-av-raised hover:border-av-accent/40 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <FileText className="w-4 h-4 text-av-accent" />
                        <ArrowRight className="w-3.5 h-3.5 text-av-graphite group-hover:text-av-accent group-hover:translate-x-0.5 transition-all" />
                      </div>
                      <h3 className="text-sm font-light text-av-ivory group-hover:text-av-accent transition-colors mb-1">
                        {rel.title}
                      </h3>
                      <p className="text-xs font-light text-av-graphite line-clamp-2">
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
