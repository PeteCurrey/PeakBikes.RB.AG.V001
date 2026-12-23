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
    alt: 'Mountain biker descending a rocky trail',
    width: 1448,
    height: 1086,
    category: 'riding-lifestyle',
    objectPosition: 'center center',
    source: 'Peak Bikes Editorial',
  },
  heroTrailLine: {
    id: 'heroTrailLine',
    src: '/images/editorial/hero-trail-line.jpg',
    alt: 'Rider carving a banked woodland trail line on a full-suspension mountain bike',
    width: 1344,
    height: 756,
    category: 'riding-lifestyle',
    objectPosition: 'center center',
    source: 'Peak Bikes Editorial',
  },
  ridingExperience: {
    id: 'ridingExperience',
    src: '/images/editorial/riding-experience.jpg',
    alt: 'Mountain biker riding rooty forest singletrack in technical trail apparel',
    width: 1344,
    height: 756,
    category: 'riding-lifestyle',
    objectPosition: 'center center',
    source: 'Peak Bikes Editorial',
  },
  riderTrail: {
    id: 'riderTrail',
    src: '/images/login/rider-trail.jpg',
    alt: 'Mountain biker on a rocky trail',
    width: 832,
    height: 1248,
    category: 'riding-lifestyle',
    objectPosition: 'center center',
    source: 'Peak Bikes Editorial',
  },

  // B. Technical
  componentsDetail: {
    id: 'componentsDetail',
    src: '/images/editorial/components-detail.jpg',
    alt: 'Close-up of mountain bike suspension fork, hydraulic disc brake rotor, and CNC crankset',
    width: 1344,
    height: 756,
    category: 'technical',
    objectPosition: 'center center',
    source: 'Peak Bikes Editorial',
  },

  // C. Workshop & Mobile Servicing
  workshopHero: {
    id: 'workshopHero',
    src: '/images/services/peak-bikes-workshop-hero.jpg',
    alt: 'Mountain bike in a work stand in a workshop',
    width: 1344,
    height: 756,
    category: 'workshop',
    objectPosition: 'center center',
    source: 'Peak Bikes Editorial',
    isConceptVisualisation: true,
  },
  supplierWorkshop: {
    id: 'supplierWorkshop',
    src: '/images/login/supplier-workshop.jpg',
    alt: 'Racks of bicycle parts in a dark store room',
    width: 864,
    height: 1152,
    category: 'workshop',
    objectPosition: 'center center',
    source: 'Peak Bikes Editorial',
    isConceptVisualisation: true,
  },
  staffOperations: {
    id: 'staffOperations',
    src: '/images/login/staff-operations.jpg',
    alt: 'Mechanic adjusting a mountain bike in a work stand',
    width: 864,
    height: 1152,
    category: 'workshop',
    objectPosition: 'center center',
    source: 'Peak Bikes Editorial',
    isConceptVisualisation: true,
  },
  mobileVanProfile: {
    id: 'mobileVanProfile',
    src: '/images/mobile-workshop/webp/01-van-side-profile.webp',
    alt: 'Peak Bikes Mobile workshop van concept visualisation in side profile',
    width: 1600,
    height: 900,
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
    height: 900,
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
    height: 900,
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
    height: 900,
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
    height: 900,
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
    height: 900,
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
    width: 355,
    height: 128,
    category: 'brand-editorial',
    source: 'Peak Bikes Brand Identity',
  },
  alkotaHero: {
    id: 'alkotaHero',
    src: '/alkota-hero.png',
    alt: 'Concept image: ALKOTA Project 01',
    width: 1448,
    height: 1086,
    category: 'brand-editorial',
    objectPosition: 'center center',
    source: 'Peak Bikes Brand Identity',
    isConceptVisualisation: true,
  },
}

export function getMediaAsset(key: keyof typeof MEDIA_REGISTRY): MediaAsset {
  return MEDIA_REGISTRY[key]
}
