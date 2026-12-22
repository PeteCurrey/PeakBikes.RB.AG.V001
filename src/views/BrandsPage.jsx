"use client"

import React from 'react'
import { Link } from "@/lib/next-link"
import { ChevronRight, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react'
import { useStorefrontCatalogue } from '../context/StorefrontCatalogueContext.jsx'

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
  return (
    <div className="pt-[var(--pb-nav-height,112px)] min-h-screen bg-[#F7F7F5] text-[#17191B]">
      {/* Header Banner */}
      <div className="bg-white border-b border-[#E5E5E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <nav className="flex items-center gap-2 text-xs text-[#74787B] mb-4">
            <Link to="/" className="hover:text-[#E65B27] transition-colors">Home</Link>
            <ChevronRight size={12} />
            <span className="text-[#17191B] font-medium">Brands</span>
          </nav>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[3px] bg-[#E65B27]/10 border border-[#E65B27]/25 text-xs font-semibold text-[#E65B27] uppercase tracking-wider mb-3">
            <ShieldCheck size={14} /> Specialist Brand Stockist
          </div>
          <h1 className="text-3xl sm:text-5xl font-semibold text-[#17191B] tracking-tight">
            World Class MTB Brands
          </h1>
          <p className="text-[#373B3E] max-w-2xl text-base mt-2">
            We partner with the cycling industry&apos;s leading frame, suspension, drivetrain, and protection manufacturers, backed by our Chesterfield workshop.
          </p>
        </div>
      </div>

      {/* Brand Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {brands.map((b) => {
            const productCount = products.filter(p => p.brand.toLowerCase() === b.name.toLowerCase() || p.brand.toLowerCase().includes(b.name.toLowerCase().split(' ')[0])).length

            return (
              <Link
                key={b.id}
                to={b.url}
                className="group p-6 bg-white border border-[#E5E5E2] rounded-[4px] hover:border-[#E65B27] transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span
                      className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-widest rounded-[3px] bg-[#17191B] text-white"
                    >
                      {b.initial}
                    </span>
                    <span className="text-[11px] font-semibold text-[#74787B] uppercase tracking-wider">
                      {productCount > 0 ? `${productCount} Products` : 'Stockist'}
                    </span>
                  </div>

                  <h2 className="font-semibold text-xl text-[#17191B] group-hover:text-[#E65B27] transition-colors">
                    {b.name}
                  </h2>
                  <p className="text-xs text-[#373B3E] mt-2 leading-relaxed">
                    {brandDescriptions[b.id] || 'High performance mountain bike components, bikes, and rider protection.'}
                  </p>
                </div>

                <div className="pt-6 mt-6 border-t border-[#E5E5E2] flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#E65B27] group-hover:translate-x-1 transition-transform">
                  <span>Shop {b.name}</span>
                  <ArrowRight size={14} />
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
