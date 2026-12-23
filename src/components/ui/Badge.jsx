"use client"

import React from 'react'

export default function Badge({ children, variant = 'new', className = '' }) {
  const variants = {
    new:     'bg-night text-white',
    sale:    'bg-brand text-white',
    limited: 'bg-night-raised text-white',
    hot:     'bg-brand text-white',
    default: 'bg-page text-body border border-line',
  }

  return (
    <span className={`inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-[2px] ${variants[variant] || variants.default} ${className}`}>
      {children}
    </span>
  )
}
