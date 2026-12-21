import React from 'react'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import {
  LEGAL_POLICIES,
  getLegalPolicy,
  getPolicyTocItems,
} from '@/lib/legal/legal-content-registry'
import { LegalLayout } from '@/components/legal/LegalLayout'
import { COOKIE_INVENTORY, PUBLIC_SUBPROCESSOR_REGISTER } from '@/config/legal'

interface PageProps {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  return Object.keys(LEGAL_POLICIES).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const policy = getLegalPolicy(slug)
  if (!policy) {
    return { title: 'Policy Not Found | Peak Bikes' }
  }
  return {
    title: `${policy.title} | Peak Bikes Legal Centre`,
    description: policy.metaDescription,
  }
}

export default async function LegalPolicyPage({ params }: PageProps) {
  const { slug } = await params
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
            {section.body}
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
                <th className="px-4 py-3">Subprocessor</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Region</th>
                <th className="px-4 py-3">Purpose</th>
                <th className="px-4 py-3">Safeguard</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-av-mist">
              {PUBLIC_SUBPROCESSOR_REGISTER.map((sub) => (
                <tr key={sub.id}>
                  <td className="px-4 py-3 text-av-ivory">{sub.name}</td>
                  <td className="px-4 py-3 text-av-accent">{sub.category}</td>
                  <td className="px-4 py-3">{sub.region}</td>
                  <td className="px-4 py-3">{sub.purpose}</td>
                  <td className="px-4 py-3">{sub.safeguard}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </LegalLayout>
  )
}
