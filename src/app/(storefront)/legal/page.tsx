import React from 'react'
import Link from 'next/link'
import type { Metadata } from 'next'
import { LEGAL_CATEGORIES } from '@/config/legal'
import {
  COMPANY_NUMBER,
  LEGAL_ENTITY_NAME,
  REGISTERED_OFFICE,
  TRADING_NAME,
  VAT_NUMBER,
  WORKSHOP_ADDRESS_LINE,
} from '@/config/facts'
import { LEGAL_POLICIES } from '@/lib/legal/legal-content-registry'
import {
  Globe,
  ShoppingBag,
  ShieldCheck,
  Zap,
  Scale,
  ArrowRight,
  FileText,
} from 'lucide-react'
import { PageHero } from '@/components/layout/PageHero'

export const metadata: Metadata = {
  title: 'Terms and Policies | Peak Bikes',
  description:
    'Peak Bikes terms of sale, delivery, returns, privacy, cookies and e-bike battery safety.',
  alternates: { canonical: '/legal' },
}

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  Globe,
  ShoppingBag,
  ShieldCheck,
  Zap,
  Scale,
}

export default function LegalHubPage() {
  const details = [
    { label: 'Business', value: TRADING_NAME },
    { label: 'Address', value: WORKSHOP_ADDRESS_LINE },
    { label: 'Legal name', value: LEGAL_ENTITY_NAME },
    { label: 'Company number', value: COMPANY_NUMBER },
    { label: 'Registered office', value: REGISTERED_OFFICE },
    { label: 'VAT number', value: VAT_NUMBER },
  ].filter((item) => item.value)

  return (
    <div className="min-h-screen bg-page pb-20">
      <PageHero
        title="Terms and policies"
        intro="Your rights when you buy from us, book the workshop or share your details."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Terms and policies' }]}
      />

      {/* Who runs the shop: details appear once they are confirmed */}
      <section className="border-b border-line bg-surface py-6">
        <dl className="wrap grid gap-5 sm:grid-cols-2 lg:grid-cols-4 text-sm font-normal text-body">
          {details.map((item) => (
            <div key={item.label} >
              <dt className="font-medium text-ink">{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>
        <div className="wrap pt-4">
            <Link href="/info/contact" className="text-brand underline underline-offset-4">
              Contact us
            </Link>
        </div>
      </section>

      {/* Category Sections */}
      <div className="wrap pt-14 space-y-16">
        {LEGAL_CATEGORIES.map((cat) => {
          const Icon = CATEGORY_ICONS[cat.iconName] || FileText
          const policies = cat.policySlugs
            .map((slug) => LEGAL_POLICIES[slug])
            .filter(Boolean)

          return (
            <section key={cat.id} id={cat.slug} className="scroll-mt-28 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-line pb-5">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-[2px] border border-brand/30 bg-surface flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-brand" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-normal text-ink">{cat.title}</h2>
                    <p className="text-sm font-normal text-body mt-1 max-w-2xl">
                      {cat.description}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-normal text-muted shrink-0">
                  {policies.length} {policies.length === 1 ? 'Policy' : 'Policies'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {policies.map((policy) => (
                  <Link
                    key={policy.slug}
                    href={`/legal/${policy.slug}`}
                    className="group flex flex-col justify-between rounded-[4px] border border-line bg-surface p-6 hover:bg-sunken hover:border-brand/40 transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="text-sm font-normal text-brand">
                          v{policy.version}
                        </span>
                        <ArrowRight className="w-4 h-4 text-muted group-hover:text-brand group-hover:translate-x-0.5 transition-all" />
                      </div>
                      <h3 className="text-base font-normal text-ink group-hover:text-brand transition-colors mb-2">
                        {policy.title}
                      </h3>
                      <p className="text-sm font-normal text-body leading-relaxed">
                        {policy.summary}
                      </p>
                    </div>
                    <p className="mt-5 pt-3 border-t border-line text-sm font-normal text-muted">
                      Effective {policy.effectiveDate}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
