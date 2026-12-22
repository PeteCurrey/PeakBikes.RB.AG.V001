import React from 'react'
import Link from 'next/link'
import type { Metadata } from 'next'
import { LEGAL_CATEGORIES, LEGAL_CONFIG } from '@/config/legal'
import { LEGAL_POLICIES } from '@/lib/legal/legal-content-registry'
import {
  Globe,
  ShoppingBag,
  ShieldCheck,
  Cpu,
  Zap,
  Scale,
  ArrowRight,
  FileText,
  Lock,
  Building2,
} from 'lucide-react'

export const metadata: Metadata = {
  title: 'Legal, Ecommerce & Governance Centre | Peak Bikes',
  description:
    'Authoritative UK ecommerce terms, Consumer Rights Act policies, UK GDPR privacy notices, responsible AI transparency, and e-bike safety compliance for Peak Bikes.',
}

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  Globe,
  ShoppingBag,
  ShieldCheck,
  Cpu,
  Zap,
  Scale,
}

export default function LegalHubPage() {
  const totalPolicies = Object.keys(LEGAL_POLICIES).length

  return (
    <div className="min-h-screen bg-av-canvas text-av-ivory pt-24 pb-24">
      {/* Hero */}
      <section className="border-b border-white/10 bg-[#060A14] py-16 sm:py-20 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full opacity-20 blur-[120px]"
          style={{ background: 'radial-gradient(circle, #2DD4BF 0%, transparent 70%)' }}
        />

        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 relative">
          <div className="max-w-3xl space-y-4">
            <span className="inline-block text-[11px] font-light uppercase tracking-[0.18em] text-av-accent border border-av-accent/40 rounded-[2px] px-2.5 py-1">
              Customer Trust, Ecommerce & AI Governance
            </span>
            <h1 className="text-3xl sm:text-5xl font-light tracking-tight text-av-ivory leading-[1.06]">
              Legal, Ecommerce & Governance Centre
            </h1>
            <p className="text-base sm:text-lg font-light text-av-mist leading-relaxed">
              {totalPolicies} policies governing Peak Bikes Ltd ecommerce sales, workshop PDI, 0% APR finance, UK GDPR privacy, responsible AI recommendations, and e-MTB battery safety.
            </p>

            {/* Quick Jump Bar */}
            <div className="flex flex-wrap gap-2 pt-4">
              {LEGAL_CATEGORIES.map((cat) => (
                <a
                  key={cat.id}
                  href={`#${cat.slug}`}
                  className="rounded-[2px] border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-light text-av-mist transition-colors hover:border-av-accent hover:text-av-ivory"
                >
                  {cat.title}
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Statutory Entity Summary Bar */}
      <section className="border-b border-white/10 bg-av-panel py-6">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 text-xs font-light text-av-mist">
          <div className="flex items-start gap-2.5">
            <Building2 className="h-4 w-4 shrink-0 text-av-accent mt-0.5" />
            <div>
              <span className="text-av-ivory block">UK Legal Entity</span>
              <span>{LEGAL_CONFIG.tradingStatement}</span>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Lock className="h-4 w-4 shrink-0 text-av-accent mt-0.5" />
            <div>
              <span className="text-av-ivory block">Business Address</span>
              <span>
                {LEGAL_CONFIG.registeredOffice.addressLines[1]}, {LEGAL_CONFIG.registeredOffice.city}, {LEGAL_CONFIG.registeredOffice.postcode}
              </span>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <FileText className="h-4 w-4 shrink-0 text-av-accent mt-0.5" />
            <div>
              <span className="text-av-ivory block">Data Protection Lead</span>
              <a
                href={`mailto:${LEGAL_CONFIG.dataProtectionOfficer.email}`}
                className="text-av-accent hover:underline"
              >
                {LEGAL_CONFIG.dataProtectionOfficer.email}
              </a>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-av-accent mt-0.5" />
            <div>
              <span className="text-av-ivory block">Payments &amp; Checkout</span>
              <span>Stripe Checkout (Card &amp; Wallet)</span>
            </div>
          </div>
        </div>
      </section>

      {/* Category Sections */}
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 pt-14 space-y-16">
        {LEGAL_CATEGORIES.map((cat) => {
          const Icon = CATEGORY_ICONS[cat.iconName] || FileText
          const policies = cat.policySlugs
            .map((slug) => LEGAL_POLICIES[slug])
            .filter(Boolean)

          return (
            <section key={cat.id} id={cat.slug} className="scroll-mt-28 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-5">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-[2px] border border-av-accent/30 bg-av-panel flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-av-accent" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-light text-av-ivory">{cat.title}</h2>
                    <p className="text-sm font-light text-av-mist mt-1 max-w-2xl">
                      {cat.description}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-light uppercase tracking-[0.14em] text-av-graphite shrink-0">
                  {policies.length} {policies.length === 1 ? 'Policy' : 'Policies'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {policies.map((policy) => (
                  <Link
                    key={policy.slug}
                    href={`/legal/${policy.slug}`}
                    className="group flex flex-col justify-between rounded-[4px] border border-white/10 bg-av-panel p-6 hover:bg-av-raised hover:border-av-accent/40 transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="text-[11px] font-light uppercase tracking-[0.14em] text-av-accent">
                          v{policy.version}
                        </span>
                        <ArrowRight className="w-4 h-4 text-av-graphite group-hover:text-av-accent group-hover:translate-x-0.5 transition-all" />
                      </div>
                      <h3 className="text-base font-light text-av-ivory group-hover:text-av-accent transition-colors mb-2">
                        {policy.title}
                      </h3>
                      <p className="text-xs font-light text-av-mist leading-relaxed">
                        {policy.summary}
                      </p>
                    </div>
                    <p className="mt-5 pt-3 border-t border-white/10 text-[11px] font-light text-av-graphite">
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
