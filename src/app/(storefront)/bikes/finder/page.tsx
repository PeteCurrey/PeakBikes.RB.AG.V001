import React from 'react'
import type { Metadata } from 'next'
import { AskSam } from '@/components/chat/AskSam'
import ProductCard from '@/components/ui/ProductCard.jsx'
import { shopSection } from '@/config/shop'
import { searchCatalogue } from '@/lib/storefront/catalogue'
import { frameSizeFor } from '@/lib/storefront/sizing'
import { Link } from '@/lib/next-link'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Bike finder | Peak Bikes',
  description: 'Four questions, then up to three bikes from our shop with the frame size to start from.',
  alternates: { canonical: '/bikes/finder' },
}

const RIDING = [
  ['mountain', 'Trails and off-road'], ['road', 'Road'], ['gravel', 'Gravel and tracks'],
  ['hybrid', 'Town and commuting'], ['kids', 'For a child'],
] as const
const BUDGETS = [['', 'Any'], ['750', 'Up to £750'], ['1500', 'Up to £1,500'], ['3000', 'Up to £3,000'], ['5000', 'Up to £5,000']] as const

type Params = { riding?: string; power?: string; budget?: string; height?: string }

async function matches({ riding, power, budget, height }: Params) {
  const section = shopSection(power === 'electric' ? '/bikes/electric' : `/bikes/${riding}`)
  if (!section) return null
  // Downhill and dirt jump bikes are specialist tools, so trail riding does not suggest them
  const kinds = power !== 'electric' && riding === 'mountain' ? ['mountain', 'full-suspension', 'hardtail'] : section.kinds
  const found = await searchCatalogue({ types: section.types, kinds, max: Number(budget) || undefined, limit: 48 })
  if (!found.available) return { available: false as const, bikes: [], size: null }
  // The chart is for adults
  const size = riding === 'kids' ? null : frameSizeFor(Number(height))
  const sizes = (p: (typeof found.products)[number]) => p.variants.flatMap((v) => Object.values(v.optionValues).map((value) => value.toUpperCase()))
  const fits = (p: (typeof found.products)[number]) => !size || !sizes(p).some((s) => /^(XS|S|M|L|XL|XXL)$/.test(s))
    || p.variants.some((v) => v.stockCount > 0 && Object.values(v.optionValues).some((value) => value.toUpperCase() === size.size))
  const rank = (p: (typeof found.products)[number]) => (p.supply === 'stock' ? 0 : p.supply === 'supplier' ? 1 : 2)
  // In stock first, then the most bike for the money within the budget
  const bikes = found.products.filter((p) => p.inStock && fits(p)).sort((a, b) => rank(a) - rank(b) || b.price - a.price).slice(0, 3)
  return { available: true as const, bikes, size }
}

function Question({ legend, name, options, value }: { legend: string; name: string; options: readonly (readonly [string, string])[]; value: string }) {
  return (
    <fieldset>
      <legend className="mb-3 text-lg font-medium text-ink">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([option, label]) => (
          <label key={option} className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line-strong bg-surface px-4 text-base text-ink has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-2">
            <input type="radio" name={name} value={option} defaultChecked={value === option} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export default async function BikeFinderPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams
  const result = params.riding ? await matches(params) : null
  const riding = RIDING.find(([value]) => value === params.riding)?.[1]

  return (
    <div className="wrap py-10 lg:py-14">
      <h1 className="title-section">Find your bike</h1>
      <p className="mt-3 max-w-xl text-lg text-body">Four questions. We show bikes we can actually get you, with the frame size to start from.</p>

      <form action="/bikes/finder" className="mt-8 max-w-3xl space-y-7">
        <Question legend="Where will you ride?" name="riding" options={RIDING} value={params.riding ?? 'mountain'} />
        <Question legend="Motor?" name="power" options={[['pedal', 'Pedal power'], ['electric', 'Electric']]} value={params.power ?? 'pedal'} />
        <Question legend="Budget" name="budget" options={BUDGETS} value={params.budget ?? ''} />
        <label className="block">
          <span className="mb-2 block text-lg font-medium text-ink">Your height in cm</span>
          <input type="number" name="height" min={90} max={220} defaultValue={params.height} className="min-h-12 w-40 rounded border border-line-strong bg-surface px-3 text-base text-ink" />
        </label>
        <button type="submit" className="btn btn-primary min-h-[52px] px-7 text-base">Show my bikes</button>
      </form>

      {result && (
        <section aria-label="Your matches" className="mt-12 border-t border-line pt-8">
          <h2 className="text-2xl font-medium text-ink">
            {!result.available ? 'We can’t read the shop just now' : result.bikes.length ? 'Start with these' : 'Nothing matches that yet'}
          </h2>
          {result.size && <p className="mt-2 text-base text-body">At {params.height} cm, start with a size <strong>{result.size.size}</strong> frame ({result.size.imperial}). This is general guidance, so check the maker’s chart.</p>}
          {result.bikes.length > 0 && (
            <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-5">
              {result.bikes.map((bike) => <ProductCard key={bike.id} product={bike} />)}
            </div>
          )}
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <AskSam prompt={`Help me choose a bike: ${riding}, ${params.power === 'electric' ? 'electric' : 'pedal'}, ${params.budget ? `up to £${params.budget}` : 'any budget'}${params.height ? `, I am ${params.height} cm` : ''}.`} />
            <Link href="/bikes/all" className="text-base font-medium text-brand underline underline-offset-4">See all bikes</Link>
          </div>
        </section>
      )}
    </div>
  )
}
