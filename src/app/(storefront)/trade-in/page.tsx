import React from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { TradeInForm } from '@/components/info/TradeInForm'
import { isTradeInOpen } from '@/config/facts'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Trade in your bike | Peak Bikes',
  description: 'Tell us about the bike you want to trade in and we will reply by email.',
  alternates: { canonical: '/trade-in' },
}

export default function TradeInPage() {
  if (!isTradeInOpen()) notFound()
  return (
    <div className="wrap max-w-2xl py-10 lg:py-14">
      <h1 className="title-section">Trade in your bike</h1>
      <p className="mb-8 mt-3 text-lg text-body">Tell us what you have. We’ll reply by email to say whether we can take it and what happens next. Any figure depends on seeing the bike, and sending this commits you to nothing.</p>
      <TradeInForm />
    </div>
  )
}
