"use client"

import React from 'react'
import { Link } from "@/lib/next-link"
import { motion } from 'framer-motion'
import { Bike, Wrench, Package } from 'lucide-react'

const services = [
  {
    icon: Wrench,
    title: 'Workshop',
    subtitle: 'In Chesterfield',
    description: 'Book a service or a repair online. We ask for your approval before we fit parts or do extra work.',
    cta: { text: 'See Workshop Services', url: '/services' },
  },
  {
    icon: Bike,
    title: 'Bike Builder',
    subtitle: 'Plan a build',
    description: 'Choose a bike and parts, and see which specifications match and which need checking.',
    cta: { text: 'Open the Bike Builder', url: '/builder' },
  },
  {
    icon: Package,
    title: 'Delivery',
    subtitle: 'Free on orders of £50 or more',
    description: 'Below £50, delivery costs £4.99. You see the charge before you pay.',
    cta: { text: 'Delivery', url: '/legal/shipping-delivery' },
  },
]

export default function ServicesBanner() {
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
          <p className="text-xs font-semibold uppercase tracking-widest text-[#4A6B4E] mb-2">
            Our Services
          </p>
          <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-[#17191B]">
            Shop, Build and Service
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
              <div className="w-11 h-11 rounded-[4px] bg-[#739376]/10 border border-[#739376]/25 flex items-center justify-center mb-5">
                <Icon size={20} className="text-[#4A6B4E]" />
              </div>

              <h3 className="text-xl font-light text-[#17191B] leading-tight mb-1">
                {title}
              </h3>
              <p className="text-[#4A6B4E] font-semibold text-xs uppercase tracking-wider mb-3">
                {subtitle}
              </p>
              <p className="text-[#373B3E] text-sm leading-relaxed flex-1">
                {description}
              </p>
              {cta && (
                <Link
                  to={cta.url}
                  className="mt-5 text-sm font-semibold text-[#17191B] hover:text-[#4A6B4E] transition-colors"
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
