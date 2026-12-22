"use client"

import React from 'react'

export default function Badge({ children, variant = 'new', className = '' }) {
  const variants = {
    new:     'bg-[#17191B] text-white',
    sale:    'bg-[#739376] text-[#0A1020]',
    limited: 'bg-[#373B3E] text-white',
    hot:     'bg-[#739376] text-[#0A1020]',
    default: 'bg-[#F7F7F5] text-[#373B3E] border border-[#E5E5E2]',
  }

  return (
    <span className={`inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-[2px] ${variants[variant] || variants.default} ${className}`}>
      {children}
    </span>
  )
}
