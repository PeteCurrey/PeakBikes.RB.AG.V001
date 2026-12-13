"use client"

import React from 'react'

export default function Badge({ children, variant = 'new', className = '' }) {
  const variants = {
    new:     'bg-pb-orange text-av-ivory',
    sale:    'bg-pb-sale text-av-ivory',
    limited: 'bg-purple-600 text-av-ivory',
    hot:     'bg-amber-500 text-av-ivory',
    default: 'bg-pb-black-mid text-pb-silver border border-pb-border',
  }

  return (
    <span className={`pb-tag ${variants[variant] || variants.default} ${className}`}>
      {children}
    </span>
  )
}
