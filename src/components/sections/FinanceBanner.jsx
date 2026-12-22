"use client"

import React from 'react'
import { Link } from "@/lib/next-link"
import { motion } from 'framer-motion'
import { Bike, Wrench, Package } from 'lucide-react'

const services = [
  {
    icon: Bike,
    title: 'Workshop & Mobile Servicing',
    subtitle: 'Chesterfield & Surrounding Areas',
    description: 'Book your bike into our Chesterfield workshop or schedule Peak Bikes Mobile to visit your home or workplace.',
    cta: { text: 'Explore Servicing', url: '/services' },
  },
  {
    icon: Wrench,
    title: 'Pre-Delivery Inspection',
    subtitle: 'Every bike built & checked',
    description: 'Every complete bike is assembled, torque-checked, and safety-inspected by our workshop team before dispatch.',
    cta: { text: 'Build Your Bike', url: '/builder' },
  },
  {
    icon: Package,
    title: 'Free UK Delivery',
    subtitle: 'On orders over £50',
    description: 'Fast, tracked UK delivery on orders over £50. Complete bikes are dispatched in protective bike-specific packaging.',
    cta: { text: 'Delivery & Returns', url: '/legal/shipping-delivery' },
  },
]

export default function FinanceBanner() {
  return (
    <section className="py-16 sm:py-20 bg-white border-b border-[#E5E5E2]">
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          className="text-center mb-12"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-[#E65B27] mb-2">
            Our Services
          </p>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#17191B]">
            Why Shop with Peak Bikes?
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {services.map(({ icon: Icon, title, subtitle, description, cta }, i) => (
            <motion.div
              key={title}
              className="group relative flex flex-col items-start p-7 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] hover:border-[#17191B]/30 transition-colors duration-300"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ delay: i * 0.1, duration: 0.45, ease: [0.25, 1, 0.5, 1] }}
            >
              {/* Icon */}
              <div className="w-11 h-11 rounded-[4px] bg-[#E65B27]/10 border border-[#E65B27]/20 flex items-center justify-center mb-5">
                <Icon size={20} className="text-[#E65B27]" />
              </div>

              <h3 className="text-xl font-semibold text-[#17191B] leading-tight mb-1">
                {title}
              </h3>
              <p className="text-[#E65B27] font-semibold text-xs uppercase tracking-wider mb-3">
                {subtitle}
              </p>
              <p className="text-[#373B3E] text-sm leading-relaxed flex-1">
                {description}
              </p>
              {cta && (
                <Link
                  to={cta.url}
                  className="mt-5 text-sm font-semibold text-[#17191B] hover:text-[#E65B27] transition-colors"
                >
                  {cta.text} →
                </Link>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
