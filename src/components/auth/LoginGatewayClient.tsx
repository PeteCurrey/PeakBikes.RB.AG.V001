'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight } from 'lucide-react'
import { LoginAuthModal, type LoginGroup } from '@/components/auth/LoginAuthModal'
import type { BrowserSupabaseConfig } from '@/lib/supabase/browser'

interface LoginGatewayClientProps {
  errorCode: string | null
  redirectParam: string | null
  supabaseConfig?: BrowserSupabaseConfig | null
}

const CARDS: {
  group: LoginGroup
  label: string
  eyebrow: string
  description: string
  cta: string
  imageSrc: string
  imageAlt: string
  objectPosition: string
  accentText: string
  accentBorder: string
}[] = [
  {
    group: 'RIDER',
    label: 'Rider',
    eyebrow: 'RIDER ACCOUNT',
    description: 'Track your bike orders, saved builds, service history and delivery updates.',
    cta: 'Continue as Rider',
    imageSrc: '/images/login/rider-trail.jpg',
    imageAlt: 'Mountain biker descending an alpine forest trail at dusk',
    objectPosition: 'center center',
    accentText: 'text-[#739376]',
    accentBorder: 'border-[#739376]/45 group-hover:border-[#739376]',
  },
  {
    group: 'SUPPLIER',
    label: 'Trade & Supplier',
    eyebrow: 'SUPPLIER PORTAL',
    description: 'Manage purchase orders, stock allocations, lead times and product feeds.',
    cta: 'Continue as Supplier',
    imageSrc: '/images/login/supplier-workshop.jpg',
    imageAlt: 'Precision mountain bike suspension forks and carbon components',
    objectPosition: 'center 35%',
    accentText: 'text-[#A9B2C3]',
    accentBorder: 'border-white/30 group-hover:border-[#739376]',
  },
  {
    group: 'STAFF',
    label: 'Staff & Admin',
    eyebrow: 'STORE & OPERATIONS',
    description: 'Access catalogue merchandising, inventory ledger, fulfilment, CRM and BI.',
    cta: 'Continue as Staff',
    imageSrc: '/images/login/staff-operations.jpg',
    imageAlt: 'Peak Bikes workshop mechanic inspecting a carbon mountain bike',
    objectPosition: 'center 35%',
    accentText: 'text-[#739376]',
    accentBorder: 'border-[#739376]/45 group-hover:border-[#739376]',
  },
]

export function LoginGatewayClient({
  errorCode,
  redirectParam,
  supabaseConfig,
}: LoginGatewayClientProps) {
  const [activeGroup, setActiveGroup] = useState<LoginGroup | null>(
    errorCode === 'inactive'
      ? 'STAFF'
      : errorCode
        ? 'RIDER'
        : null
  )
  const [hoveredGroup, setHoveredGroup] = useState<LoginGroup | null>(null)

  return (
    <div className="relative min-h-screen bg-[#060A14]">
      {/* Minimal transparent header — images bleed behind it */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-[68px] items-center justify-between px-6 sm:px-10">
        <Link href="/" aria-label="Peak Bikes home" className="inline-flex items-center">
          <Image
            src="/peak-bikes-logo.png"
            alt="Peak Bikes"
            width={130}
            height={34}
            className="h-8 w-auto object-contain"
            priority
          />
        </Link>
        <Link
          href="/"
          className="rounded-[2px] border border-white/15 bg-[#060A14]/50 px-3.5 py-1.5 text-xs tracking-[0.06em] text-[#A9B2C3] backdrop-blur-sm transition-colors hover:border-[#739376] hover:text-[#F2EEE6]"
        >
          ← Back to Storefront
        </Link>
      </header>

      {/* Three-panel gateway */}
      <main className="flex min-h-screen flex-col lg:flex-row">
        {CARDS.map((card) => {
          const isHovered = hoveredGroup === card.group

          return (
            <button
              key={card.group}
              type="button"
              onClick={() => setActiveGroup(card.group)}
              onMouseEnter={() => setHoveredGroup(card.group)}
              onMouseLeave={() => setHoveredGroup(null)}
              aria-label={`Sign in as ${card.label}`}
              className="group relative flex flex-1 flex-col justify-end overflow-hidden text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#739376]"
              style={{ minHeight: '33.333vh' }}
            >
              <Image
                src={card.imageSrc}
                alt={card.imageAlt}
                fill
                priority
                sizes="(max-width: 1023px) 100vw, 33vw"
                className={`object-cover transition-transform duration-700 ease-out ${
                  isHovered ? 'scale-105' : 'scale-100'
                }`}
                style={{ objectPosition: card.objectPosition }}
              />

              {/* Scrim for contrast */}
              <div
                className="absolute inset-0 transition-opacity duration-500"
                style={{
                  background: isHovered
                    ? 'linear-gradient(to top, rgba(6,10,20,0.94) 0%, rgba(6,10,20,0.62) 52%, rgba(6,10,20,0.28) 100%)'
                    : 'linear-gradient(to top, rgba(6,10,20,0.90) 0%, rgba(6,10,20,0.52) 52%, rgba(6,10,20,0.22) 100%)',
                }}
              />

              {/* Vertical separator on desktop */}
              <div className="absolute inset-y-0 right-0 hidden w-px bg-white/10 lg:block" />

              {/* Content */}
              <div className="relative px-8 pb-14 pt-20 sm:px-10 sm:pb-16 lg:px-8 xl:px-12">
                <span
                  className={`mb-4 block text-[10px] uppercase tracking-[0.22em] transition-colors duration-300 ${card.accentText}`}
                >
                  {card.eyebrow}
                </span>

                <h2
                  className={`mb-3 text-4xl font-extralight leading-none tracking-tight text-[#F2EEE6] transition-transform duration-500 sm:text-5xl ${
                    isHovered ? '-translate-y-0.5' : ''
                  }`}
                >
                  {card.label}
                </h2>

                <p className="mb-6 max-w-xs text-sm leading-relaxed text-[#A9B2C3]/90">
                  {card.description}
                </p>

                <div
                  className={`inline-flex items-center gap-2 border-b pb-0.5 text-sm transition-all duration-300 ${card.accentText} ${card.accentBorder}`}
                >
                  <span>{card.cta}</span>
                  <ArrowRight
                    className={`h-4 w-4 transition-transform duration-300 ${
                      isHovered ? 'translate-x-1' : ''
                    }`}
                  />
                </div>
              </div>
            </button>
          )
        })}
      </main>

      {/* Footer */}
      <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-[#060A14]/75 px-6 py-2.5 text-center backdrop-blur-sm">
        <p className="text-[11px] tracking-[0.04em] text-[#7C869A]">
          Peak Bikes Unified Access · Protected by RBAC &amp; TOTP MFA (aal2) · All operational access is audited
        </p>
      </footer>

      <LoginAuthModal
        group={activeGroup}
        onClose={() => setActiveGroup(null)}
        initialError={errorCode}
        redirectParam={redirectParam ?? undefined}
        supabaseConfig={supabaseConfig}
      />
    </div>
  )
}
