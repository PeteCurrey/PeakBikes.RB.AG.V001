import type { Metadata } from 'next'
import PdpPage from '@/views/PdpPage.jsx'
import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase/server'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  if (!isSupabaseConfigured()) {
    return { title: `${slug.replace(/-/g, ' ')} | Peak Bikes` }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) {
    return { title: `${slug.replace(/-/g, ' ')} | Peak Bikes` }
  }

  const { data: product } = await supabase
    .from('products')
    .select('id, name, short_description, description, image_url')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle()

  if (!product) {
    return { title: 'Product | Peak Bikes' }
  }

  const { data: seo } = await supabase
    .from('seo_metadata')
    .select('meta_title, meta_description, canonical_url, og_image_url, robots_index, robots_follow')
    .eq('entity_type', 'product')
    .eq('entity_id', product.id)
    .maybeSingle()

  const title = seo?.meta_title || `${product.name} | Peak Bikes`
  const description =
    seo?.meta_description ||
    product.short_description ||
    product.description?.slice(0, 155) ||
    'Specialist mountain bikes, components and gear from Peak Bikes.'

  return {
    title,
    description,
    alternates: seo?.canonical_url ? { canonical: seo.canonical_url } : undefined,
    robots: seo
      ? { index: seo.robots_index, follow: seo.robots_follow }
      : undefined,
    openGraph: {
      title,
      description,
      images: seo?.og_image_url || product.image_url ? [seo?.og_image_url || product.image_url] : undefined,
    },
  }
}

export default function ProductPage() {
  return <PdpPage />
}
