import type { Metadata } from 'next'
import { cache } from 'react'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/seo/JsonLd'
import { getDeliveryRules } from '@/lib/checkout/rules'
import { getProductBySlug, getProductReviews, getRelatedProducts } from '@/lib/storefront/catalogue'
import { fittingForProduct } from '@/lib/storefront/product-page'
import { buildProductJsonLd } from '@/lib/storefront/structured-data'
import { createSupabasePublicClient } from '@/lib/supabase/server'
import PdpPage from '@/views/PdpPage.jsx'

type Props = { params: Promise<{ slug: string }> }

/** Built when first asked for, then stored until its price, stock or details change. */
export const generateStaticParams = () => []

const loadProduct = cache(getProductBySlug)

/** Cuts at a word, so search results never end mid-word. */
const shorten = (text: string, max = 155) => (text.length <= max ? text : `${text.slice(0, max).replace(/\s+\S*$/, '')}…`)

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const product = await loadProduct(slug)
  if (!product) return { title: 'Product not found | Peak Bikes', robots: { index: false } }

  const { data: seo } = (await createSupabasePublicClient()
    ?.from('seo_metadata')
    .select('meta_title, meta_description, canonical_url, og_image_url, robots_index, robots_follow')
    .eq('entity_type', 'product')
    .eq('entity_id', product.id)
    .maybeSingle()) ?? { data: null }

  const named = product.brand && !product.name.toLowerCase().includes(product.brand.toLowerCase()) ? `${product.brand} ${product.name}` : product.name
  const title = seo?.meta_title || `${named} | Peak Bikes`
  const description = seo?.meta_description || shorten(product.description) || `${named}: price, stock and delivery from Peak Bikes in Chesterfield.`
  const image = seo?.og_image_url || product.image

  return {
    title,
    description,
    alternates: { canonical: seo?.canonical_url || `/products/${slug}` },
    robots: seo ? { index: seo.robots_index, follow: seo.robots_follow } : undefined,
    openGraph: { title, description, url: `/products/${slug}`, ...(image ? { images: [image] } : {}) },
  }
}

export default async function ProductPage({ params }: Props) {
  const product = await loadProduct((await params).slug)
  if (!product) notFound()
  const [related, reviews, fitting, deliveryRules] = await Promise.all([
    getRelatedProducts(product), getProductReviews(product.id), fittingForProduct(product), getDeliveryRules(),
  ])
  return (
    <>
      <JsonLd data={buildProductJsonLd({ ...product, images: product.gallery.length > 0 ? product.gallery : product.image ? [product.image] : [], reviews })} />
      <PdpPage key={product.slug} product={product} related={related} reviews={reviews} fitting={fitting} deliveryRules={deliveryRules} />
    </>
  )
}
