"use client"

import React, { useEffect, useState } from 'react'
import { track } from '@/lib/analytics'
import { WriteReview } from '@/components/shop/WriteReview'
import { Link } from '@/lib/next-link'
import { Heart, Ruler, X } from 'lucide-react'
import { useViewedProduct } from '../context/StorefrontCatalogueContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { findSelectedVariant, getOptionGroups } from '../lib/storefront/variant-options'
import VariantPicker from '../components/ui/VariantPicker.jsx'
import { Modal } from '../components/ui/Modal'
import { Breadcrumbs } from '../components/layout/PageHero'
import { Gallery } from '../components/shop/Gallery'
import { DeliveryInfo, FitOption, StockAlert } from '../components/shop/ProductExtras'
import { sectionsForProduct } from '../config/shop'
import { availability, supplyForQuantity, TONES } from '../lib/storefront/availability'
import ProductCard from '../components/ui/ProductCard.jsx'
import { getBrandDiscoveryLinksForProduct } from '../lib/brands/ecosystem'

/** The figures people compare first. The full list is further down the page. */
const KEY_SPECS = ['Wheel Size', 'Suspension Travel', 'Frame Material', 'Weight', 'Motor Manufacturer', 'Battery Capacity (Wh)', 'Gear Count', 'Brake Type', 'Axle Spacing / Standard', 'Steerer / Clamp Diameter', 'Drivetrain Speed Compatibility', 'Material', 'Safety Certification']

const sizeGuideData = [
  { size: 'S', heightImperial: "5'2\" - 5'6\"", heightMetric: '157 - 168 cm', insideLeg: '27" - 30"' },
  { size: 'M', heightImperial: "5'6\" - 5'10\"", heightMetric: '168 - 178 cm', insideLeg: '30" - 32"' },
  { size: 'L', heightImperial: "5'10\" - 6'2\"", heightMetric: '178 - 188 cm', insideLeg: '32" - 34"' },
  { size: 'XL', heightImperial: "6'2\" - 6'6\"", heightMetric: '188 - 198 cm', insideLeg: '34" - 36"' },
]

export default function PdpPage({ product, related = [], reviews = [], fitting = null, deliveryRules = null }) {
  const { addToCart, toggleWishlist, isWishlisted } = useCart()
  const [quantity, setQuantity] = useState(1)
  const [selection, setSelection] = useState({})
  const [showSizeModal, setShowSizeModal] = useState(false)
  const [addedToCart, setAddedToCart] = useState(false)
  const [fit, setFit] = useState(false)

  useEffect(() => {
    track('view_item', { value: product.price, items: [{ item_id: product.slug, item_name: product.name, item_brand: product.brand, price: product.price }] })
  }, [product.slug, product.name, product.brand, product.price])
  useViewedProduct(product)

  const wish = isWishlisted(product.id)
  const variant = findSelectedVariant(product, selection)
  const price = variant?.price ?? product.price
  const rrp = variant ? variant.compareAt : product.rrp
  const hasSale = rrp && rrp > price
  const saveAmount = hasSale ? Math.round((rrp - price) * 100) / 100 : null
  const stock = variant?.stockCount ?? 0
  const soldOut = !product.inStock || (variant && stock < 1)
  const qty = Math.min(quantity, Math.max(1, stock))
  const isBike = product.productType === 'bicycle'
  const pricesVary = !variant && new Set((product.variants ?? []).map((v) => v.price)).size > 1
  const hasFrameSizes = getOptionGroups(product).some((g) => g.values.some((v) => sizeGuideData.some((r) => r.size === v.toUpperCase())))

  const status = availability(variant ? supplyForQuantity(variant, qty) : product)
  const missing = (product.variants ?? []).filter((v) => v.stockCount < 1)

  const handleAddToCart = () => {
    if (!variant || !addToCart(product, qty, null, variant, fitting && { offer: fitting.offer, fit })) return
    setAddedToCart(true)
    setTimeout(() => setAddedToCart(false), 2000)
  }

  const trail = sectionsForProduct(product.productType, product.subcategory).map((section) => ({ label: section.title, href: section.path }))
  const specs = Object.entries(product.specs || {}).filter(([, value]) => String(value ?? '').trim())
  const geometry = Object.entries(product.geometry || {}).filter(([, value]) => String(value ?? '').trim())
  const keySpecs = KEY_SPECS.map((key) => specs.find(([name]) => name === key)).filter(Boolean).slice(0, 6)
  const average = reviews.length > 0 ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0
  const brandLink = getBrandDiscoveryLinksForProduct(product.slug)[0]

  return (
    <div className="min-h-screen bg-page pt-[var(--nav-height)]">
      <div className="wrap pb-12 pt-5 lg:pb-20 lg:pt-7">
        <Breadcrumbs items={[{ label: 'Home', href: '/' }, ...trail, { label: product.name }]} />

        <div className="mt-5 grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <Gallery images={product.gallery.length > 0 ? product.gallery : product.image ? [product.image] : []} name={product.name} />
          </div>

          <div className="lg:col-span-5">
            <p className="text-base text-muted">{product.brand}</p>
            <h1 className="mt-1 text-3xl font-medium leading-tight tracking-tight lg:text-4xl">{product.name}</h1>
            {brandLink && (
              <Link to={brandLink.href} className="mt-3 inline-block text-base font-medium text-alkota-dark underline underline-offset-4">
                {brandLink.brandName}: {brandLink.label}
              </Link>
            )}
            {reviews.length > 0 && (
              <a href="#reviews" className="mt-2 inline-block text-base text-body underline underline-offset-4">
                Rated {average.toFixed(1)} out of 5 from {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
              </a>
            )}

            <p className="mt-5 flex flex-wrap items-baseline gap-x-3 tabular-nums">
              <span className="text-3xl font-semibold lg:text-4xl">
                {pricesVary && <span className="text-lg font-normal">From </span>}
                £{(pricesVary ? Math.min(...product.variants.map((v) => v.price)) : price).toLocaleString()}
              </span>
              {hasSale && (
                <>
                  <span className="text-lg text-muted line-through">£{rrp.toLocaleString()}</span>
                  <span className="text-lg font-medium text-brand">Save £{saveAmount.toLocaleString()}</span>
                </>
              )}
            </p>
            <p role="status" className={`mt-2 text-base font-medium ${TONES[status.tone]}`}>{status.label}</p>

            {keySpecs.length > 0 && (
              <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-5 text-base">
                {keySpecs.map(([key, value]) => (
                  <div key={key}><dt className="text-sm text-muted">{key}</dt><dd className="text-ink">{value}</dd></div>
                ))}
              </dl>
            )}

            <div className="mt-6 space-y-3 border-t border-line pt-6">
              <VariantPicker product={product} selection={selection} onChange={setSelection} />
              {isBike && hasFrameSizes && (
                <button type="button" onClick={() => setShowSizeModal(true)} className="inline-flex min-h-11 items-center gap-2 text-base font-medium text-brand underline-offset-4 hover:underline">
                  <Ruler size={17} /> Which size am I?
                </button>
              )}
              {!isBike && getOptionGroups(product).length > 0 && (
                <p className="text-base text-body">Not sure which one you need? <Link to="/info/contact" className="font-medium text-brand underline underline-offset-4">Ask us before you order</Link></p>
              )}
            </div>

            {fitting && product.inStock && (
              <div className="mt-6"><FitOption offer={fitting.offer} nextSlot={fitting.nextSlot} checked={fit} onChange={setFit} /></div>
            )}

            <div className="mt-6 flex gap-3">
              <div className="flex shrink-0 items-center rounded border border-line-strong bg-surface">
                <button type="button" onClick={() => setQuantity(Math.max(1, qty - 1))} aria-label="Decrease quantity" className="h-[50px] w-11 text-lg hover:bg-sunken">−</button>
                <span className="w-8 text-center text-base tabular-nums" aria-live="polite">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQuantity(qty + 1)}
                  disabled={!variant || qty >= stock}
                  aria-label="Increase quantity"
                  className="h-[50px] w-11 text-lg hover:bg-sunken disabled:cursor-not-allowed disabled:opacity-40"
                >
                  +
                </button>
              </div>
              <button type="button" onClick={handleAddToCart} disabled={soldOut || !variant} className="btn btn-primary min-h-[52px] flex-1 text-base">
                {soldOut ? 'Unavailable' : !variant ? 'Choose an option' : addedToCart ? 'Added to basket' : fit ? 'Add with fitting' : 'Add to basket'}
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-pressed={wish}
                aria-label={wish ? 'Remove from wishlist' : 'Save to wishlist'}
                className="btn btn-secondary min-h-[52px] w-[52px] shrink-0 px-0"
              >
                <Heart size={20} className={wish ? 'fill-brand text-brand' : ''} />
              </button>
            </div>

            <div className="mt-6 space-y-5">
              <StockAlert variants={missing.map((v) => ({ id: v.id, title: product.variants.length > 1 ? v.title : '' }))} />
              <DeliveryInfo
                rules={deliveryRules}
                canBuy={!soldOut}
                isBike={isBike}
                line={{
                  shippingClass: (variant ?? product.variants[0])?.shippingClass ?? 'standard', qty, lineTotalGbp: price * qty,
                  leadTimeDays: variant && variant.ownStock < qty ? variant.leadTimeDays : 0,
                }}
              />
              <ul className="space-y-1 border-t border-line pt-5 text-base text-body">
                <li>14 days to change your mind after delivery. <Link to="/legal/returns-refunds" className="font-medium text-brand underline underline-offset-4">Returns</Link></li>
                {variant?.sku && <li className="text-sm text-muted">Product code {variant.sku}</li>}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {(product.description || product.highlights?.length > 0 || specs.length > 0 || geometry.length > 0) && (
        <div className="border-t border-line bg-surface">
          <div className="wrap grid gap-10 py-12 lg:grid-cols-12 lg:gap-12 lg:py-20">
            {(product.description || product.highlights?.length > 0) && <section aria-label="About this product" className="lg:col-span-5">
              <h2 className="text-2xl font-medium">About this product</h2>
              {product.description && <p className="mt-4 text-base leading-relaxed text-body">{product.description}</p>}
              {product.highlights?.length > 0 && (
                <ul className="mt-5 list-disc space-y-2 pl-5 text-base text-body">
                  {product.highlights.map((item) => <li key={item}>{item}</li>)}
                </ul>
              )}
            </section>}
            <div className="space-y-10 lg:col-span-7">
              <DataTable title="Specification" rows={specs} />
              <DataTable title="Geometry" rows={geometry} />
            </div>
          </div>
        </div>
      )}

      <section id="reviews" aria-label="Reviews" className="scroll-mt-[var(--nav-height)] border-t border-line">
          <div className="wrap py-12 lg:py-20">
            <h2 className="title-section">Reviews</h2>
            <p className="mt-2 text-base text-body">From customers who bought this from us.</p>
            {reviews.length > 0 ? (
              <ul className="mt-7 grid gap-5 lg:grid-cols-2">
              {reviews.map((review) => (
                <li key={review.id} className="rounded border border-line bg-surface p-5">
                  <p className="text-base font-medium">{review.rating} out of 5{review.title ? `: ${review.title}` : ''}</p>
                  <p className="mt-2 text-base text-body">{review.body}</p>
                  <p className="mt-3 text-sm text-muted">{review.author}, {new Date(review.date).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'Europe/London' })}</p>
                </li>
              ))}
            </ul>
            ) : <p className="mt-4 text-base text-body">No reviews yet.</p>}
            <div className="mt-7"><WriteReview key={product.id} productId={product.id} /></div>
          </div>
        </section>

      {related.length > 0 && (
        <section aria-label="Similar products" className="border-t border-line">
          <div className="wrap py-12 lg:py-20">
            <h2 className="title-section mb-7">Similar products</h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
              {related.map((rel) => <ProductCard key={rel.id} product={rel} />)}
            </div>
          </div>
        </section>
      )}

      {showSizeModal && (
        <Modal label="Bike size guide" onClose={() => setShowSizeModal(false)} className="max-w-xl">
          <div className="p-5 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-2xl font-medium">Which size am I?</h2>
              <button type="button" onClick={() => setShowSizeModal(false)} aria-label="Close" className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded hover:bg-sunken">
                <X size={20} />
              </button>
            </div>
            <p className="mt-2 text-base text-body">
              This is general guidance, so check the maker’s own chart too. Between sizes, the smaller frame is easier to move around and the larger one is steadier at speed.
            </p>
            <div className="mt-5 overflow-x-auto" tabIndex={0} role="region" aria-label="Size chart">
              <table className="w-full min-w-[420px] text-left text-base">
                <thead className="border-b border-line-strong text-sm">
                  <tr>
                    <th scope="col" className="py-2 pr-3 font-semibold">Frame</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">Your height</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">In cm</th>
                    <th scope="col" className="py-2 font-semibold">Inside leg</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {sizeGuideData.map((row) => (
                    <tr key={row.size} className={Object.values(selection).some((v) => v.toUpperCase() === row.size) ? 'bg-sage' : ''}>
                      <th scope="row" className="py-3 pr-3 font-semibold">{row.size}</th>
                      <td className="py-3 pr-3">{row.heightImperial}</td>
                      <td className="py-3 pr-3">{row.heightMetric}</td>
                      <td className="py-3">{row.insideLeg}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

function DataTable({ title, rows }) {
  if (rows.length === 0) return null
  return (
    <section aria-label={title}>
      <h2 className="text-2xl font-medium">{title}</h2>
      <dl className="mt-4 divide-y divide-line border-y border-line">
        {rows.map(([key, value]) => (
          <div key={key} className="grid gap-1 py-3 text-base sm:grid-cols-3 sm:gap-4">
            <dt className="text-muted">{key}</dt>
            <dd className="text-ink sm:col-span-2">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
