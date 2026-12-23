"use client"

import React, { useState } from 'react'
import { useParams } from 'next/navigation'
import { Link } from '@/lib/next-link'
import { Heart, Ruler, X } from 'lucide-react'
import { useStorefrontCatalogue } from '../context/StorefrontCatalogueContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { findSelectedVariant, getOptionGroups } from '../lib/storefront/variant-options'
import VariantPicker from '../components/ui/VariantPicker.jsx'
import { Modal } from '../components/ui/Modal'
import { Breadcrumbs } from '../components/layout/PageHero'
import { FREE_DELIVERY_THRESHOLD_GBP, STANDARD_DELIVERY_GBP } from '../config/facts'
import ProductCard from '../components/ui/ProductCard.jsx'
import { getBrandDiscoveryLinksForProduct } from '../lib/brands/ecosystem'

const PRODUCT_SECTIONS = {
  Components: { label: 'Components', href: '/components' },
  Clothing: { label: 'Clothing', href: '/clothing' },
  Helmets: { label: 'Helmets', href: '/helmets' },
  Accessories: { label: 'Accessories', href: '/accessories' },
}

const sizeGuideData = [
  { size: 'S', heightImperial: "5'2\" - 5'6\"", heightMetric: '157 - 168 cm', insideLeg: '27" - 30"' },
  { size: 'M', heightImperial: "5'6\" - 5'10\"", heightMetric: '168 - 178 cm', insideLeg: '30" - 32"' },
  { size: 'L', heightImperial: "5'10\" - 6'2\"", heightMetric: '178 - 188 cm', insideLeg: '32" - 34"' },
  { size: 'XL', heightImperial: "6'2\" - 6'6\"", heightMetric: '188 - 198 cm', insideLeg: '34" - 36"' },
]

export default function PdpPage() {
  const { slug } = useParams()
  return <ProductPage key={slug} slug={slug} />
}

function ProductPage({ slug }) {
  const { products } = useStorefrontCatalogue()
  const { addToCart, toggleWishlist, isWishlisted } = useCart()

  // Strict slug lookup: never fall back to products[0]
  const product = products.find(p => p.slug === slug) || null
  const [selectedImage, setSelectedImage] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [selection, setSelection] = useState({})
  const [showSizeModal, setShowSizeModal] = useState(false)
  const [addedToCart, setAddedToCart] = useState(false)

  if (!product) {
    return (
      <div className="min-h-[70vh] bg-page pt-[var(--nav-height)]">
        <div className="wrap py-16 lg:py-24">
          <h1 className="title-section">This product is not in the shop</h1>
          <p className="mt-3 text-lg text-body">It may have sold out for good, or the link may be wrong.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/shop" className="btn btn-primary">See everything we sell</Link>
            <Link to="/services" className="btn btn-secondary">Go to the workshop</Link>
          </div>
        </div>
      </div>
    )
  }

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

  // Authoritative product gallery from Supabase (zero hardcoded stock URLs)
  const images =
    Array.isArray(product.gallery) && product.gallery.length > 0
      ? product.gallery
      : product.image
        ? [product.image]
        : []

  const relatedProducts = products.filter(p => p.id !== product.id).slice(0, 4)

  const handleAddToCart = () => {
    if (!variant || !addToCart(product, qty, null, variant)) return
    setAddedToCart(true)
    setTimeout(() => setAddedToCart(false), 2000)
  }

  const section = PRODUCT_SECTIONS[product.category] || { label: 'Bikes', href: '/bikes' }
  const specs = Object.entries(product.specs || {})
  const geometry = Object.entries(product.geometry || {})
  const hasReviews = product.reviewsCount > 0 && product.rating
  const brandLink = getBrandDiscoveryLinksForProduct(product.slug)[0]

  return (
    <div className="min-h-screen bg-page pt-[var(--nav-height)]">
      <div className="wrap pb-12 pt-5 lg:pb-20 lg:pt-7">
        <Breadcrumbs items={[{ label: 'Home', href: '/' }, section, { label: product.name }]} />

        <div className="mt-5 grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <div className="aspect-[4/3] overflow-hidden rounded border border-line bg-surface">
              {images[selectedImage] ? (
                <img src={images[selectedImage]} alt={product.name} fetchPriority="high" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-base text-muted">We have no photo of this yet</div>
              )}
            </div>
            {images.length > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-5">
                {images.map((img, idx) => (
                  <button
                    key={img}
                    type="button"
                    onClick={() => setSelectedImage(idx)}
                    aria-label={`Show photo ${idx + 1}`}
                    aria-pressed={selectedImage === idx}
                    className={`aspect-[4/3] overflow-hidden rounded border-2 bg-surface ${selectedImage === idx ? 'border-brand' : 'border-line hover:border-ink'}`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <p className="text-base text-muted">{product.brand}</p>
            <h1 className="mt-1 text-3xl font-medium leading-tight tracking-tight lg:text-4xl">{product.name}</h1>
            {brandLink && (
              <Link to={brandLink.href} className="mt-3 inline-block text-base font-medium text-alkota-dark underline underline-offset-4">
                {brandLink.brandName}: {brandLink.label}
              </Link>
            )}
            {hasReviews && (
              <p className="mt-2 text-base text-body">
                Rated {Number(product.rating).toFixed(1)} out of 5 from {product.reviewsCount} {product.reviewsCount === 1 ? 'review' : 'reviews'}
              </p>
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
            <p className={`mt-2 text-base font-medium ${soldOut ? 'text-red-700' : 'text-success'}`}>
              {soldOut ? 'Out of stock' : variant && stock <= 3 ? `In stock: ${stock} left` : 'In stock'}
            </p>

            <div className="mt-6 space-y-3 border-t border-line pt-6">
              <VariantPicker product={product} selection={selection} onChange={setSelection} />
              {isBike && hasFrameSizes && (
                <button type="button" onClick={() => setShowSizeModal(true)} className="inline-flex min-h-11 items-center gap-2 text-base font-medium text-brand underline-offset-4 hover:underline">
                  <Ruler size={17} /> Which size am I?
                </button>
              )}
            </div>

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
                {soldOut ? 'Out of stock' : !variant ? 'Choose an option' : addedToCart ? 'Added to basket' : 'Add to basket'}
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

            <ul className="mt-6 space-y-2 border-t border-line pt-5 text-base text-body">
              <li>
                {price >= FREE_DELIVERY_THRESHOLD_GBP ? 'Free UK delivery on this order.' : `UK delivery £${STANDARD_DELIVERY_GBP}, or free from £${FREE_DELIVERY_THRESHOLD_GBP}.`}{' '}
                <Link to="/legal/shipping-delivery" className="font-medium text-brand underline underline-offset-4">Delivery details</Link>
              </li>
              <li>14 days to change your mind after delivery.</li>
              {variant?.sku && <li className="text-sm text-muted">Product code {variant.sku}</li>}
            </ul>
          </div>
        </div>
      </div>

      {(product.description || product.highlights?.length > 0 || specs.length > 0 || geometry.length > 0) && (
        <div className="border-t border-line bg-surface">
          <div className="wrap grid gap-10 py-12 lg:grid-cols-12 lg:gap-12 lg:py-20">
            <section aria-label="About this product" className="lg:col-span-5">
              <h2 className="text-2xl font-medium">About this product</h2>
              {product.description && <p className="mt-4 text-base leading-relaxed text-body">{product.description}</p>}
              {product.highlights?.length > 0 && (
                <ul className="mt-5 list-disc space-y-2 pl-5 text-base text-body">
                  {product.highlights.map((item) => <li key={item}>{item}</li>)}
                </ul>
              )}
            </section>
            <div className="space-y-10 lg:col-span-7">
              <DataTable title="Specification" rows={specs} />
              <DataTable title="Geometry" rows={geometry} />
            </div>
          </div>
        </div>
      )}

      {relatedProducts.length > 0 && (
        <section aria-label="More from the shop" className="border-t border-line">
          <div className="wrap py-12 lg:py-20">
            <h2 className="title-section mb-7">More from the shop</h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
              {relatedProducts.map((rel) => <ProductCard key={rel.id} product={rel} />)}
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
