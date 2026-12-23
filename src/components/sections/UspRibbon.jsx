"use client"

import React from 'react'
import { motion } from 'framer-motion'
import { MessageCircle, RotateCcw, Truck, Wrench } from 'lucide-react'

const claims = [
  { icon: Truck, text: 'Free delivery on orders of £50 or more' },
  { icon: Wrench, text: 'Workshop in Chesterfield' },
  { icon: RotateCcw, text: '14 days to change your mind' },
  { icon: MessageCircle, text: 'Extra work only with your approval' },
]

const usps = [...claims, ...claims, ...claims, ...claims]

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
            <Icon size={14} className="text-[#4A6B4E] flex-shrink-0" />
            <span className="text-xs font-semibold uppercase tracking-widest text-[#17191B]">
              {text}
            </span>
          </div>
        ))}
      </motion.div>
    </section>
  )
}
