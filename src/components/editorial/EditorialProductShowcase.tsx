'use client'

import React from 'react'
import { Link } from '@/lib/next-link'
import { ArrowRight, Eye, Check } from 'lucide-react'
import { useCart } from '@/context/CartContext.jsx'
import type { StorefrontProduct } from '@/lib/storefront/catalogue'

interface EditorialProductShowcaseProps {
  products: StorefrontProduct[]
  eyebrow?: string
  heading?: string
  subheading?: string
  viewAllHref?: string
  viewAllLabel?: string
}

export function EditorialProductShowcase({
  products,
  eyebrow = 'Curated Builds',
  heading = 'Featured Bikes',
  subheading,
  viewAllHref = '/bikes/all',
  viewAllLabel = 'Shop All Bikes',
}: EditorialProductShowcaseProps) {
  const { openQuickView, addToCart } = useCart()
  const [addedId, setAddedId] = React.useState<string | number | null>(null)

  if (!products || products.length === 0) return null

  const leadProduct = products[0]
  const secondaryProducts = products.slice(1, 5)

  const handleQuickAdd = (product: StorefrontProduct) => {
    if ((product.variants?.length ?? 0) > 1) {
      openQuickView(product)
      return
    }
    if (!addToCart(product, 1)) return
    setAddedId(product.id)
    setTimeout(() => setAddedId(null), 1400)
  }

  return (
    <section className="py-20 sm:py-28 border-t border-white/10">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-[11px] font-light uppercase tracking-[0.2em] text-av-accent mb-3">
              {eyebrow}
            </p>
            <h2 className="pb-section-title text-av-ivory">{heading}</h2>
            {subheading && (
              <p className="mt-3 text-sm sm:text-base font-light text-av-mist leading-relaxed">
                {subheading}
              </p>
            )}
          </div>
          <Link
            href={viewAllHref}
            className="group inline-flex items-center gap-2.5 self-start md:self-auto rounded-[2px] border border-white/20 bg-white/5 px-5 py-3 text-xs font-light uppercase tracking-[0.14em] text-av-ivory transition-colors hover:border-av-accent hover:text-av-accent min-h-[44px]"
          >
            <span>{viewAllLabel}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Lead Editorial Flagship Composition */}
        <article className="group grid grid-cols-1 lg:grid-cols-12 border border-white/10 bg-[#060A14]/70 overflow-hidden rounded-[2px] mb-8">
          <Link
            href={`/products/${leadProduct.slug}`}
            className="lg:col-span-7 relative block aspect-[16/10] lg:aspect-auto lg:min-h-[420px] overflow-hidden bg-[#111A2E]"
          >
            <img
              src={leadProduct.image}
              alt={leadProduct.name}
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#060A14]/80 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-[#060A14]/60" />
            {leadProduct.badge && (
              <span className="absolute top-5 left-5 rounded-[2px] border border-av-accent/60 bg-[#060A14]/85 px-3 py-1 text-[11px] font-light uppercase tracking-[0.16em] text-av-accent">
                {leadProduct.badge}
              </span>
            )}
          </Link>

          <div className="lg:col-span-5 p-7 sm:p-10 lg:p-12 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-light uppercase tracking-[0.16em] text-av-graphite mb-3">
                <span className="text-av-accent">{leadProduct.brand}</span>
                <span>·</span>
                <span>{leadProduct.category}</span>
              </div>

              <Link href={`/products/${leadProduct.slug}`} className="block group/title">
                <h3 className="text-2xl sm:text-3xl font-extralight tracking-tight text-av-ivory group-hover/title:text-av-accent transition-colors">
                  {leadProduct.name}
                </h3>
              </Link>

              <p className="mt-4 text-sm font-light text-av-mist leading-relaxed line-clamp-3">
                {leadProduct.description}
              </p>

              {/* Real Spec Pills */}
              <div className="mt-6 flex flex-wrap gap-2">
                {leadProduct.travel && (
                  <span className="rounded-[2px] border border-white/10 bg-white/[0.03] px-3 py-1 text-xs font-light text-av-mist">
                    {leadProduct.travel} Travel
                  </span>
                )}
                {leadProduct.wheelSize && (
                  <span className="rounded-[2px] border border-white/10 bg-white/[0.03] px-3 py-1 text-xs font-light text-av-mist">
                    {leadProduct.wheelSize}
                  </span>
                )}
                {leadProduct.frameMaterial && (
                  <span className="rounded-[2px] border border-white/10 bg-white/[0.03] px-3 py-1 text-xs font-light text-av-mist">
                    {leadProduct.frameMaterial} Frame
                  </span>
                )}
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-baseline gap-2.5">
                  <span className="text-2xl sm:text-3xl font-extralight text-av-ivory tabular-nums">
                    £{leadProduct.price.toLocaleString()}
                  </span>
                  {leadProduct.rrp && leadProduct.rrp > leadProduct.price && (
                    <span className="text-sm font-light text-av-graphite line-through tabular-nums">
                      £{leadProduct.rrp.toLocaleString()}
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-light text-av-accent mt-1">
                  {leadProduct.inStock ? 'In Stock · Ready for Cytech PDI' : 'Workshop Allocation'}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => openQuickView(leadProduct)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-[2px] border border-white/20 px-4 py-2.5 text-xs font-light uppercase tracking-[0.12em] text-av-mist hover:border-av-accent hover:text-av-ivory transition-colors min-h-[44px]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Quick View</span>
                </button>
                <Link
                  href={`/products/${leadProduct.slug}`}
                  className="inline-flex items-center justify-center gap-2 rounded-[2px] bg-av-accent px-5 py-2.5 text-xs font-normal uppercase tracking-[0.12em] text-[#060A14] hover:bg-[#87A88A] transition-colors min-h-[44px]"
                >
                  <span>Explore Build</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </article>

        {/* Secondary Editorial Spread */}
        {secondaryProducts.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {secondaryProducts.map((product) => {
              const isAdded = addedId === product.id
              return (
                <article
                  key={product.id}
                  className="group flex flex-col border border-white/10 bg-[#111A2E]/60 rounded-[2px] overflow-hidden transition-colors hover:border-av-accent/40"
                >
                  <Link
                    href={`/products/${product.slug}`}
                    className="relative block aspect-[16/10] overflow-hidden bg-[#060A14]"
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#060A14]/75 via-transparent to-transparent" />
                    {product.badge && (
                      <span className="absolute top-4 left-4 rounded-[2px] border border-av-accent/50 bg-[#060A14]/85 px-2.5 py-1 text-[10px] font-light uppercase tracking-[0.14em] text-av-accent">
                        {product.badge}
                      </span>
                    )}
                    <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-[11px] font-light uppercase tracking-[0.14em] text-av-mist">
                      <span>{product.category}</span>
                      <span>
                        {[product.travel, product.wheelSize].filter(Boolean).join(' · ')}
                      </span>
                    </div>
                  </Link>

                  <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] font-light uppercase tracking-[0.16em] text-av-accent mb-1.5">
                        {product.brand}
                      </p>
                      <Link href={`/products/${product.slug}`}>
                        <h3 className="text-xl font-light text-av-ivory group-hover:text-av-accent transition-colors">
                          {product.name}
                        </h3>
                      </Link>
                      <p className="mt-2.5 text-sm font-light text-av-mist line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-baseline gap-2">
                        <span className="text-xl font-light text-av-ivory tabular-nums">
                          £{product.price.toLocaleString()}
                        </span>
                        {product.rrp && product.rrp > product.price && (
                          <span className="text-xs font-light text-av-graphite line-through tabular-nums">
                            £{product.rrp.toLocaleString()}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(product)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-[2px] border border-white/15 px-3.5 py-2 text-xs font-light uppercase tracking-[0.12em] text-av-ivory hover:border-av-accent hover:text-av-accent transition-colors min-h-[40px]"
                        >
                          {isAdded ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-av-accent" />
                              <span>Added</span>
                            </>
                          ) : (
                            <span>Add to Basket</span>
                          )}
                        </button>
                        <Link
                          href={`/products/${product.slug}`}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-light uppercase tracking-[0.12em] text-av-accent hover:underline min-h-[40px]"
                        >
                          <span>Details</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
