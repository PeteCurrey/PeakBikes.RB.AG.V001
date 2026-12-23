import type { HeroImage } from '@/components/layout/PageHero'
import type { StorefrontProduct } from '@/lib/storefront/catalogue'
import type { PublishedStorefrontPageOverride } from '@/lib/storefront/merchandising'

interface HeroContent {
  title: string
  intro: string
  image: HeroImage | null
}

function visibleBlock(cms: PublishedStorefrontPageOverride | null, type: string) {
  return cms?.blocks?.find((block) => block.type === type && block.visible !== false)
}

/** Page wording and pictures set in admin win over the defaults in the code. */
export function heroFromCms(cms: PublishedStorefrontPageOverride | null, defaults: HeroContent): HeroContent {
  const block = visibleBlock(cms, 'cinematic_hero')
  const src = block?.desktopImageUrl || cms?.heroImageUrl
  return {
    title: block?.heading || defaults.title,
    intro: block?.subheading || defaults.intro,
    image: src
      ? {
          src,
          mobileSrc: block?.mobileImageUrl || cms?.mobileHeroImageUrl,
          alt: '',
          position: block?.focalPoint || cms?.heroFocalPoint,
        }
      : defaults.image,
  }
}

/** Products chosen in admin, or the first ones in the catalogue when none are chosen. */
export function pickFeatured(products: StorefrontProduct[], cms: PublishedStorefrontPageOverride | null) {
  const chosen = visibleBlock(cms, 'featured_product_showcase')?.productSlugs ?? []
  const picked = chosen.map((slug) => products.find((p) => p.slug === slug)).filter((p): p is StorefrontProduct => Boolean(p))
  return picked.length > 0 ? picked : products
}
