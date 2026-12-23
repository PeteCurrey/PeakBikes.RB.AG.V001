export interface MobileWorkshopAsset {
  id: string
  title: string
  src: string
  mobileSrc: string
  masterSrc: string
  alt: string
  caption: string
  width: number
  height: number
  isConceptual: boolean
}

/**
 * Centralised Peak Bikes Mobile vehicle & workshop media manifest.
 * Swap these paths when real-world fleet photography becomes available
 * without modifying any page layouts.
 */
export const MOBILE_WORKSHOP_MEDIA = {
  lifestyleHero: {
    id: 'lifestyle-cycling-environment',
    title: 'Peak Bikes Mobile in the Peak District',
    src: '/images/mobile-workshop/webp/08-lifestyle-cycling-environment.webp',
    mobileSrc: '/images/mobile-workshop/webp/08-lifestyle-cycling-environment-800w.webp',
    masterSrc: '/images/mobile-workshop/master/08-lifestyle-cycling-environment.jpg',
    alt: 'Concept image: Peak Bikes Mobile branded white long-wheelbase Mercedes Sprinter van parked at a Peak District trailhead beside a full-suspension mountain bike at golden hour',
    caption: 'Conceptual vehicle visualisation — Peak Bikes Mobile Workshop.',
    width: 1600,
    height: 900,
    isConceptual: true,
  },
  sideProfile: {
    id: 'van-side-profile',
    title: 'Vehicle Side Profile & Livery',
    src: '/images/mobile-workshop/webp/01-van-side-profile.webp',
    mobileSrc: '/images/mobile-workshop/webp/01-van-side-profile-800w.webp',
    masterSrc: '/images/mobile-workshop/master/01-van-side-profile.jpg',
    alt: 'Concept image: Full side profile of the white Peak Bikes Mobile Mercedes Sprinter van showing deep-navy and turquoise livery, PEAK BIKES wordmark, and peakbikes.co.uk branding',
    caption: 'Conceptual vehicle livery — white LWB Sprinter with deep-navy and turquoise wrap.',
    width: 1600,
    height: 900,
    isConceptual: true,
  },
  rearDoorsOpen: {
    id: 'rear-doors-open-workshop',
    title: 'Open Mobile Workshop',
    src: '/images/mobile-workshop/webp/03-rear-doors-open-workshop.webp',
    mobileSrc: '/images/mobile-workshop/webp/03-rear-doors-open-workshop-800w.webp',
    masterSrc: '/images/mobile-workshop/master/03-rear-doors-open-workshop.jpg',
    alt: 'Concept image: Rear doors open on the Peak Bikes Mobile Sprinter van revealing modular tool drawers, mounted bike repair stand, racked wheelsets, and LED workshop lighting',
    caption: 'Conceptual workshop layout — modular storage, workstand, and wheel racking.',
    width: 1600,
    height: 900,
    isConceptual: true,
  },
  interiorTools: {
    id: 'interior-tools-storage',
    title: 'Precision Tooling & Workbench',
    src: '/images/mobile-workshop/webp/04-interior-tools-storage.webp',
    mobileSrc: '/images/mobile-workshop/webp/04-interior-tools-storage-800w.webp',
    masterSrc: '/images/mobile-workshop/master/04-interior-tools-storage.jpg',
    alt: 'Concept image: Close-up inside the Peak Bikes Mobile workshop showing foam-inlay torque wrench drawers, hydraulic brake bleed kits, and brushed stainless workbench',
    caption: 'Conceptual interior fit-out — tool storage and workbench.',
    width: 1600,
    height: 900,
    isConceptual: true,
  },
  technicianMtb: {
    id: 'technician-servicing-mtb',
    title: 'Trailside & Mountain Bike Servicing',
    src: '/images/mobile-workshop/webp/05-technician-servicing-mtb.webp',
    mobileSrc: '/images/mobile-workshop/webp/05-technician-servicing-mtb-800w.webp',
    masterSrc: '/images/mobile-workshop/master/05-technician-servicing-mtb.jpg',
    alt: 'Concept image: Peak Bikes technician calibrating a carbon full-suspension mountain bike on a portable workstand beside the open mobile workshop van',
    caption: 'Conceptual service visualisation — on-site torque and cockpit setup.',
    width: 1600,
    height: 900,
    isConceptual: true,
  },
  customerHome: {
    id: 'technician-at-customer-home',
    title: 'Home Driveway Servicing',
    src: '/images/mobile-workshop/webp/06-technician-at-customer-home.webp',
    mobileSrc: '/images/mobile-workshop/webp/06-technician-at-customer-home-800w.webp',
    masterSrc: '/images/mobile-workshop/master/06-technician-at-customer-home.jpg',
    alt: 'Concept image: Peak Bikes Mobile Sprinter van parked on a Derbyshire residential driveway with a technician servicing a gravel bike on a workstand',
    caption: 'Concept image of a home visit.',
    width: 1600,
    height: 900,
    isConceptual: true,
  },
  workplaceService: {
    id: 'mobile-workshop-at-workplace',
    title: 'Workplace & Commuter Servicing',
    src: '/images/mobile-workshop/webp/07-mobile-workshop-at-workplace.webp',
    mobileSrc: '/images/mobile-workshop/webp/07-mobile-workshop-at-workplace-800w.webp',
    masterSrc: '/images/mobile-workshop/master/07-mobile-workshop-at-workplace.jpg',
    alt: 'Concept image: Peak Bikes Mobile Sprinter van operating in a modern UK office car park bay with commuter bikes queued beside the open rear workshop',
    caption: 'Concept image of a workplace visit.',
    width: 1600,
    height: 900,
    isConceptual: true,
  },
} as const satisfies Record<string, MobileWorkshopAsset>

export const MOBILE_WORKSHOP_GALLERY: MobileWorkshopAsset[] = [
  MOBILE_WORKSHOP_MEDIA.sideProfile,
  MOBILE_WORKSHOP_MEDIA.rearDoorsOpen,
  MOBILE_WORKSHOP_MEDIA.interiorTools,
  MOBILE_WORKSHOP_MEDIA.technicianMtb,
  MOBILE_WORKSHOP_MEDIA.customerHome,
  MOBILE_WORKSHOP_MEDIA.workplaceService,
  MOBILE_WORKSHOP_MEDIA.lifestyleHero,
]
