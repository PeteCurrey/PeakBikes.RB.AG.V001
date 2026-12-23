import type { HeroImage } from '@/components/layout/PageHero'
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
