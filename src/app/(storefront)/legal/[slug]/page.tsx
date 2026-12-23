import React from 'react'
import { notFound, permanentRedirect } from 'next/navigation'
import type { Metadata } from 'next'
import {
  LEGAL_POLICIES,
  RENAMED_POLICIES,
  getLegalPolicy,
  getPolicyTocItems,
} from '@/lib/legal/legal-content-registry'
import { Link } from '@/lib/next-link'
import { LegalLayout } from '@/components/legal/LegalLayout'
import { COOKIE_INVENTORY, PUBLIC_SUBPROCESSOR_REGISTER } from '@/config/legal'

interface PageProps {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  return Object.keys(LEGAL_POLICIES).map((slug) => ({ slug }))
}

/** Turns "our contact page (/info/contact)" into a link on the words before the address. */
function WithLinks({ text }: { text: string }) {
  return text.split(/((?:our )?[\w’' ]+? \(\/[\w/-]+\))/g).map((part, i) => {
    const match = part.match(/^(.*?)((?:contact|service providers) page|Your Data Rights) \((\/[\w/-]+)\)$/)
    if (!match) return part
    return (
      <React.Fragment key={i}>
        {match[1]}
        <Link href={match[3]} className="underline underline-offset-2 hover:text-av-accent">
          {match[2]}
        </Link>
      </React.Fragment>
    )
  })
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const policy = getLegalPolicy(slug)
  if (!policy) {
    return { title: 'Page Not Found | Peak Bikes', robots: { index: false } }
  }
  return {
    title: `${policy.title} | Peak Bikes`,
    description: policy.metaDescription,
  }
}

export default async function LegalPolicyPage({ params }: PageProps) {
  const { slug } = await params
  if (Object.hasOwn(RENAMED_POLICIES, slug)) permanentRedirect(`/legal/${RENAMED_POLICIES[slug]}`)
  const policy = getLegalPolicy(slug)

  if (!policy) {
    notFound()
  }

  const tocItems = getPolicyTocItems(policy)
  const relatedPolicies = policy.relatedSlugs
    .map((rSlug) => LEGAL_POLICIES[rSlug])
    .filter(Boolean)
    .map((p) => ({
      title: p.title,
      href: `/legal/${p.slug}`,
      description: p.summary,
    }))

  return (
    <LegalLayout
      title={policy.title}
      eyebrow={policy.eyebrow}
      categorySlug={policy.categorySlug}
      categoryTitle={policy.categoryTitle}
      summary={policy.summary}
      effectiveDate={policy.effectiveDate}
      version={policy.version}
      tocItems={tocItems}
      relatedPolicies={relatedPolicies}
      keyTakeaways={policy.keyTakeaways}
    >
      {policy.sections.map((section) => (
        <section key={section.id} id={section.id} className="scroll-mt-28 space-y-4">
          <h2 className="text-xl sm:text-2xl font-light text-av-ivory border-b border-white/10 pb-2">
            {section.heading}
          </h2>

          <p className="text-sm sm:text-base font-light text-av-mist leading-relaxed">
            <WithLinks text={section.body} />
          </p>

          {section.bullets && section.bullets.length > 0 && (
            <ul className="list-disc pl-5 space-y-2 text-sm font-light text-av-mist">
              {section.bullets.map((bullet, idx) => (
                <li key={idx}>{bullet}</li>
              ))}
            </ul>
          )}

          {section.callout && (
            <div className="rounded-[4px] border border-av-accent/35 bg-av-raised p-5">
              <p className="text-xs font-light uppercase tracking-[0.14em] text-av-accent mb-1.5">
                {section.callout.title}
              </p>
              <p className="text-sm font-light text-av-ivory leading-relaxed">
                {section.callout.body}
              </p>
            </div>
          )}
        </section>
      ))}

      {/* Render live Cookie Inventory table on /legal/cookies */}
      {slug === 'cookies' && (
        <div className="overflow-x-auto rounded-[4px] border border-white/10 bg-av-panel">
          <table className="w-full text-left text-xs font-light">
            <thead className="border-b border-white/10 bg-[#060A14] text-av-graphite uppercase tracking-[0.12em]">
              <tr>
                <th className="px-4 py-3">Key / Cookie</th>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-av-mist">
              {COOKIE_INVENTORY.map((item) => (
                <tr key={item.name}>
                  <td className="px-4 py-3 text-av-ivory font-mono">{item.name}</td>
                  <td className="px-4 py-3">{item.provider}</td>
                  <td className="px-4 py-3 text-av-accent">{item.category}</td>
                  <td className="px-4 py-3">{item.duration}</td>
                  <td className="px-4 py-3">{item.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Render live Subprocessors Register table on /legal/subprocessors */}
      {slug === 'subprocessors' && (
        <div className="overflow-x-auto rounded-[4px] border border-white/10 bg-av-panel">
          <table className="w-full text-left text-xs font-light">
            <thead className="border-b border-white/10 bg-[#060A14] text-av-graphite uppercase tracking-[0.12em]">
              <tr>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">What for</th>
                <th className="px-4 py-3">What it does</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-av-mist">
              {PUBLIC_SUBPROCESSOR_REGISTER.map((sub) => (
                <tr key={sub.id}>
                  <td className="px-4 py-3 text-av-ivory">{sub.name}</td>
                  <td className="px-4 py-3 text-av-accent">{sub.category}</td>
                  <td className="px-4 py-3">{sub.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </LegalLayout>
  )
}
