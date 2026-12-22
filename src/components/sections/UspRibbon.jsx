"use client"

import React from 'react'
import { motion } from 'framer-motion'
import { Truck, Wrench, PhoneCall, RotateCcw, ShieldCheck } from 'lucide-react'

const usps = [
  { icon: Truck,       text: 'Free UK Delivery over £50' },
  { icon: Wrench,      text: 'Chesterfield Workshop & Mobile Servicing' },
  { icon: PhoneCall,   text: 'Specialist Rider Advice' },
  { icon: RotateCcw,   text: '30-Day Returns Policy' },
  { icon: ShieldCheck, text: 'Workshop-Checked Builds' },
  { icon: Truck,       text: 'Free UK Delivery over £50' },
  { icon: Wrench,      text: 'Chesterfield Workshop & Mobile Servicing' },
  { icon: PhoneCall,   text: 'Specialist Rider Advice' },
  { icon: RotateCcw,   text: '30-Day Returns Policy' },
  { icon: ShieldCheck, text: 'Workshop-Checked Builds' },
]

export default function UspRibbon() {
  return (
    <section className="bg-[#D9E2D4]/45 border-y border-[#E5E5E2] overflow-hidden py-4">
      <motion.div
        className="flex items-center gap-0 whitespace-nowrap"
        animate={{ x: ['0%', '-50%'] }}
        transition={{
          duration: 24,
          ease: 'linear',
          repeat: Infinity,
          repeatType: 'loop',
        }}
      >
        {usps.map(({ icon: Icon, text }, i) => (
          <div
            key={i}
            className="flex items-center gap-2 px-8 border-r border-[#17191B]/10 flex-shrink-0"
          >
            <Icon size={14} className="text-[#E65B27] flex-shrink-0" />
            <span className="text-xs font-semibold uppercase tracking-widest text-[#17191B]">
              {text}
            </span>
          </div>
        ))}
      </motion.div>
    </section>
  )
}
