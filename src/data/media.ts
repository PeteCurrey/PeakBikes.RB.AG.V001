export type MediaCategory = 'riding-lifestyle' | 'technical' | 'workshop' | 'brand-editorial'

export interface MediaAsset {
  id: string
  src: string
  alt: string
  width: number
  height: number
  category: MediaCategory
  objectPosition?: string
  source: 'Peak Bikes Editorial' | 'Peak Bikes Mobile Workshop' | 'Peak Bikes Brand Identity'
  isConceptVisualisation?: boolean
}

/**
 * Centralised Peak Bikes Media Registry (Directive 022).
 * All storefront editorial imagery is sourced from verified local assets in /public.
 * No external Unsplash or unverified third-party stock URLs are permitted.
 */
export const MEDIA_REGISTRY: Record<string, MediaAsset> = {
  // A. Riding & Lifestyle
  heroMain: {
    id: 'heroMain',
    src: '/peak-bikes-hero.png',
    alt: 'Mountain biker descending alpine singletrack at dusk',
    width: 1920,
    height: 1080,
    category: 'riding-lifestyle',
    objectPosition: 'center center',
    source: 'Peak Bikes Editorial',
  },
  heroTrailLine: {
    id: 'heroTrailLine',
    src: '/images/editorial/hero-trail-line.jpg',
    alt: 'Rider carving a banked woodland trail line on a full-suspension mountain bike',
    width: 1600,
    height: 1067,
    category: 'riding-lifestyle',
    objectPosition: 'center center',
    source: 'Peak Bikes Editorial',
  },
  ridingExperience: {
    id: 'ridingExperience',
    src: '/images/editorial/riding-experience.jpg',
    alt: 'Mountain biker riding rooty forest singletrack in technical trail apparel',
    width: 1600,
    height: 1067,
    category: 'riding-lifestyle',
    objectPosition: 'center center',
    source: 'Peak Bikes Editorial',
  },
  riderTrail: {
    id: 'riderTrail',
    src: '/images/login/rider-trail.jpg',
    alt: 'Enduro rider navigating rocky Peak District trail terrain',
    width: 1600,
    height: 1067,
    category: 'riding-lifestyle',
    objectPosition: 'center center',
    source: 'Peak Bikes Editorial',
  },
  lifestyleEnvironment: {
    id: 'lifestyleEnvironment',
    src: '/images/mobile-workshop/webp/08-lifestyle-cycling-environment.webp',
    alt: 'Cyclist preparing for a ride in a British countryside setting',
    width: 1600,
    height: 1067,
    category: 'riding-lifestyle',
    objectPosition: 'center center',
    source: 'Peak Bikes Mobile Workshop',
    isConceptVisualisation: true,
  },

  // B. Technical
  componentsDetail: {
    id: 'componentsDetail',
    src: '/images/editorial/components-detail.jpg',
    alt: 'Close-up of mountain bike suspension fork, hydraulic disc brake rotor, and CNC crankset',
    width: 1600,
    height: 1067,
    category: 'technical',
    objectPosition: 'center center',
    source: 'Peak Bikes Editorial',
  },
  platformEnduro: {
    id: 'platformEnduro',
    src: '/images/brands/alkota/project-01/project01-glacier-white-hero.jpg',
    alt: 'Full-suspension trail and enduro mountain bike in alpine studio presentation',
    width: 1600,
    height: 1067,
    category: 'brand-editorial',
    objectPosition: 'center center',
    source: 'Peak Bikes Editorial',
  },
  platformGravity: {
    id: 'platformGravity',
    src: '/images/brands/alkota/project-01/alkota-racing-hero-action.jpg',
    alt: 'Mountain biker descending steep alpine singletrack in gravity terrain',
    width: 1600,
    height: 1067,
    category: 'riding-lifestyle',
    objectPosition: 'center center',
    source: 'Peak Bikes Editorial',
  },
  platformFoxGravity: {
    id: 'platformFoxGravity',
    src: '/images/brands/fox/hero.jpg',
    alt: 'Rider equipped with full-face protection and trail apparel',
    width: 1200,
    height: 1200,
    category: 'riding-lifestyle',
    objectPosition: 'center center',
    source: 'Peak Bikes Brand Identity',
  },
  platformSantaCruz: {
    id: 'platformSantaCruz',
    src: '/images/brands/santa-cruz/hero.png',
    alt: 'Drop-bar gravel and all-road bicycle platform',
    width: 1200,
    height: 1200,
    category: 'brand-editorial',
    objectPosition: 'center center',
    source: 'Peak Bikes Brand Identity',
  },

  // C. Workshop & Mobile Servicing
  workshopHero: {
    id: 'workshopHero',
    src: '/images/services/peak-bikes-workshop-hero.jpg',
    alt: 'Bicycle mechanic stand and precision tools inside a specialist workshop',
    width: 1600,
    height: 1067,
    category: 'workshop',
    objectPosition: 'center center',
    source: 'Peak Bikes Editorial',
  },
  supplierWorkshop: {
    id: 'supplierWorkshop',
    src: '/images/login/supplier-workshop.jpg',
    alt: 'Precision bicycle assembly and frame preparation bench',
    width: 1600,
    height: 1067,
    category: 'workshop',
    objectPosition: 'center center',
    source: 'Peak Bikes Editorial',
  },
  staffOperations: {
    id: 'staffOperations',
    src: '/images/login/staff-operations.jpg',
    alt: 'Workshop diagnostic and wheel-truing station',
    width: 1600,
    height: 1067,
    category: 'workshop',
    objectPosition: 'center center',
    source: 'Peak Bikes Editorial',
  },
  mobileVanProfile: {
    id: 'mobileVanProfile',
    src: '/images/mobile-workshop/webp/01-van-side-profile.webp',
    alt: 'Peak Bikes Mobile workshop van concept visualisation in side profile',
    width: 1600,
    height: 1067,
    category: 'workshop',
    objectPosition: 'center center',
    source: 'Peak Bikes Mobile Workshop',
    isConceptVisualisation: true,
  },
  mobileRearDoors: {
    id: 'mobileRearDoors',
    src: '/images/mobile-workshop/webp/03-rear-doors-open-workshop.webp',
    alt: 'Peak Bikes Mobile rear doors open showing integrated workshop fit-out concept',
    width: 1600,
    height: 1067,
    category: 'workshop',
    objectPosition: 'center center',
    source: 'Peak Bikes Mobile Workshop',
    isConceptVisualisation: true,
  },
  mobileInteriorTools: {
    id: 'mobileInteriorTools',
    src: '/images/mobile-workshop/webp/04-interior-tools-storage.webp',
    alt: 'Organised mobile workshop tool storage and diagnostic equipment concept',
    width: 1600,
    height: 1067,
    category: 'workshop',
    objectPosition: 'center center',
    source: 'Peak Bikes Mobile Workshop',
    isConceptVisualisation: true,
  },
  mobileTechnicianServicing: {
    id: 'mobileTechnicianServicing',
    src: '/images/mobile-workshop/webp/05-technician-servicing-mtb.webp',
    alt: 'Technician servicing a full-suspension mountain bike on a portable stand',
    width: 1600,
    height: 1067,
    category: 'workshop',
    objectPosition: 'center center',
    source: 'Peak Bikes Mobile Workshop',
    isConceptVisualisation: true,
  },
  mobileTechnicianHome: {
    id: 'mobileTechnicianHome',
    src: '/images/mobile-workshop/webp/06-technician-at-customer-home.webp',
    alt: 'Mobile bicycle servicing at a residential driveway',
    width: 1600,
    height: 1067,
    category: 'workshop',
    objectPosition: 'center center',
    source: 'Peak Bikes Mobile Workshop',
    isConceptVisualisation: true,
  },
  mobileWorkplace: {
    id: 'mobileWorkplace',
    src: '/images/mobile-workshop/webp/07-mobile-workshop-at-workplace.webp',
    alt: 'Mobile bike workshop supporting commuter and workplace riders',
    width: 1600,
    height: 1067,
    category: 'workshop',
    objectPosition: 'center center',
    source: 'Peak Bikes Mobile Workshop',
    isConceptVisualisation: true,
  },

  // D. Brand & Editorial
  peakLogo: {
    id: 'peakLogo',
    src: '/peak-bikes-logo.png',
    alt: 'Peak Bikes',
    width: 320,
    height: 80,
    category: 'brand-editorial',
    source: 'Peak Bikes Brand Identity',
  },
  alkotaHero: {
    id: 'alkotaHero',
    src: '/alkota-hero.png',
    alt: 'ALKOTA Project 01 pre-production R00 carbon chassis concept',
    width: 1920,
    height: 1080,
    category: 'brand-editorial',
    objectPosition: 'center center',
    source: 'Peak Bikes Brand Identity',
    isConceptVisualisation: true,
  },
}

export function getMediaAsset(key: keyof typeof MEDIA_REGISTRY): MediaAsset {
  return MEDIA_REGISTRY[key]
}
