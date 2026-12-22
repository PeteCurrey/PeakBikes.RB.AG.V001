"use client"

import React from 'react'
import { Link } from "@/lib/next-link"
import { ChevronRight, ArrowRight, ShieldCheck, Compass } from 'lucide-react'
import { useStorefrontCatalogue } from '../context/StorefrontCatalogueContext.jsx'
import { getAllPublishedEcosystemBrands } from '../lib/brands/ecosystem'

const brandDescriptions = {
  'fox': 'Industry standard suspension forks, rear shocks, full-face helmets and technical trail apparel.',
  'rockshox': 'World Cup winning ZEB forks, Super Deluxe coil shocks and wireless Reverb AXS droppers.',
  'shimano': 'Legendary Japanese precision engineering, Deore XT 12-speed and 4-piston hydraulic brakes.',
  'sram': 'Transmission wireless AXS drivetrains and Maven extreme-power downhill braking systems.',
  'maxxis': 'The undisputed tyre benchmark in World Cup downhill and enduro racing worldwide.',
  'santa-cruz': 'Iconic California mountain bike heritage featuring legendary VPP virtual pivot suspension.',
  'hope': 'Precision CNC machined brakes, floating rotors, stems, and flat pedals made in Barnoldswick, UK.',
  'renthal': 'Aerospace aluminium and unidirectional carbon handlebars and apex stems.',
  'endura': 'Engineered in Scotland, bombproof waterproof MT500 jackets, baggy shorts, and Merino layers.',
  'five-ten': 'The original Stealth S1 rubber flat pedal shoe choice for riders who demand ultimate grip.',
  'dt-swiss': 'Swiss precision engineered 350/240 Ratchet System hubs and indestructible EX 1700 wheelsets.',
  'peatys': 'Created by downhill legend Steve Peat, biofibre sealant, tubeless valves and eco bike cleaners.'
}

export default function BrandsPage() {
  const { brands, products } = useStorefrontCatalogue()
  const ecosystemBrands = getAllPublishedEcosystemBrands()
  return (
    <div className="pt-[var(--pb-nav-height,112px)] min-h-screen bg-[#F7F7F5] text-[#17191B]">
      {/* Header Banner */}
      <div className="bg-white border-b border-[#E5E5E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <nav className="flex items-center gap-2 text-xs text-[#74787B] mb-4">
            <Link to="/" className="hover:text-[#14B8A6] transition-colors">Home</Link>
            <ChevronRight size={12} />
            <span className="text-[#17191B] font-medium">Brands</span>
          </nav>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[3px] bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 text-xs font-semibold text-[#14B8A6] uppercase tracking-wider mb-3">
            <ShieldCheck size={14} /> Specialist Brand Stockist
          </div>
          <h1 className="text-3xl sm:text-5xl font-light text-[#17191B] tracking-tight">
            World Class MTB Brands
          </h1>
          <p className="text-[#373B3E] max-w-2xl text-base mt-2">
            We partner with the cycling industry&apos;s leading frame, suspension, drivetrain, and protection manufacturers, backed by our Chesterfield workshop.
          </p>
        </div>
      </div>

      {/* Brand Ecosystem Flagship Hubs */}
      {ecosystemBrands.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12">
          <div className="mb-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E65B27] mb-1">
              Featured Brand Worlds
            </p>
            <h2 className="text-2xl font-semibold text-[#17191B]">
              Engineering &amp; Flagship Stories
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-6">
            {ecosystemBrands.map((eb) => (
              <Link
                key={eb.slug}
                to={`/brands/${eb.slug}`}
                className="group rounded-[4px] bg-white border border-[#E5E5E2] overflow-hidden grid grid-cols-1 lg:grid-cols-12 hover:border-[#E65B27] transition-colors"
              >
                <div className="lg:col-span-6 relative aspect-[16/9] lg:aspect-auto bg-[#17191B] overflow-hidden">
                  <img
                    src={eb.heroImage}
                    alt={eb.heroAlt}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="lg:col-span-6 p-7 sm:p-9 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <img
                        src={eb.logoDark}
                        alt={eb.name}
                        className="h-7 w-auto object-contain"
                      />
                      <span className="px-2.5 py-0.5 rounded-[3px] bg-[#F7F7F5] border border-[#E5E5E2] text-[10px] font-semibold uppercase tracking-wider text-[#E65B27]">
                        {eb.flagshipProject.programmeStatus}
                      </span>
                    </div>
                    <h3 className="text-2xl font-semibold text-[#17191B] group-hover:text-[#E65B27] transition-colors">
                      {eb.name} — {eb.flagshipProject.name}
                    </h3>
                    <p className="text-sm text-[#373B3E] leading-relaxed">{eb.intro}</p>
                  </div>
                  <div className="flex items-center justify-between pt-4 border-t border-[#E5E5E2] text-xs font-semibold uppercase tracking-wider text-[#E65B27]">
                    <span className="inline-flex items-center gap-1.5">
                      <Compass size={14} /> Explore {eb.name} Brand Hub
                    </span>
                    <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Brand Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        {brands.length === 0 ? (
          <div className="p-8 bg-white border border-[#E5E5E2] rounded-[4px] text-sm text-[#373B3E]">
            Manufacturer brand hubs are currently in editorial review. Explore our featured flagship brand above or browse{' '}
            <Link to="/components" className="text-[#14B8A6] font-semibold hover:underline">
              MTB Components
            </Link>{' '}
            and{' '}
            <Link to="/bikes" className="text-[#14B8A6] font-semibold hover:underline">
              Complete Bikes
            </Link>.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {brands.map((b) => {
              const productCount = products.filter(
                (p) => p.brand.toLowerCase() === b.name.toLowerCase()
              ).length

              return (
                <Link
                  key={b.id}
                  to={b.url}
                  className="group p-6 bg-white border border-[#E5E5E2] rounded-[4px] hover:border-[#14B8A6] transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      {b.logo ? (
                        <img src={b.logo} alt={`${b.name} logo`} className="h-6 w-auto object-contain" />
                      ) : (
                        <span
                          style={{ backgroundColor: b.color || '#17191B' }}
                          className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-widest rounded-[3px] text-white"
                        >
                          {b.initial}
                        </span>
                      )}
                      <span className="text-[11px] font-semibold text-[#74787B] uppercase tracking-wider">
                        {b.brandKind === 'house'
                          ? `House Brand · ${productCount} Products`
                          : productCount > 0
                            ? `${productCount} ${productCount === 1 ? 'Product' : 'Products'}`
                            : 'Directory'}
                      </span>
                    </div>

                    <h2 className="font-light text-xl text-[#17191B] group-hover:text-[#14B8A6] transition-colors">
                      {b.name}
                    </h2>
                    <p className="text-xs text-[#373B3E] mt-2 leading-relaxed">
                      {b.tagline || b.description || brandDescriptions[b.id] || 'High performance mountain bike components, bikes, and rider protection.'}
                    </p>
                  </div>

                  <div className="pt-6 mt-6 border-t border-[#E5E5E2] flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#14B8A6] group-hover:translate-x-1 transition-transform">
                    <span>Explore {b.name}</span>
                    <ArrowRight size={14} />
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
