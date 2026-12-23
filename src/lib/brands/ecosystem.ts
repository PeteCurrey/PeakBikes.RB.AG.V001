export type BrandPublicationStatus = 'published' | 'draft'

export type EngineeringControlStatus =
  | 'DEVELOPMENT_BASELINE'
  | 'UNDER_REVIEW'
  | 'PROVISIONAL_ARCHITECTURE'
  | 'PLANNED'

export interface BrandTechnicalSpec {
  id: string
  category: string
  label: string
  value: string
  unit?: string
  status: EngineeringControlStatus
  statusLabel: string
  note: string
}

export type CatalogueMatchType = 'exact' | 'alternative' | 'not_stocked'

export interface BrandProjectComponent {
  id: string
  category: string
  manufacturer: string
  product: string
  variant: string
  status: 'BASELINE' | 'UNDER_REVIEW' | 'PLANNED'
  image: string | null
  description: string
  technicalData: { label: string; value: string }[]
  catalogueMatchType: CatalogueMatchType
  peakBikesProductSlug?: string
  catalogueMatchNote?: string
}

export interface BrandJournalArticle {
  id: string
  slug: string
  sequence: string
  title: string
  subtitle: string
  date: string
  category: string
  author: string
  status: 'published' | 'draft'
  heroImage: string
  heroAlt: string
  summary: string
  body: string[]
}

export interface BrandEcosystemEntry {
  slug: string
  name: string
  tagline: string
  headline: string
  intro: string
  story: string[]
  logoDark: string
  logoLight: string
  monogram: string
  websiteUrl?: string
  heroImage: string
  heroAlt: string
  accentHex: string
  status: BrandPublicationStatus
  relatedCatalogueBrands: string[]
  seo: {
    title: string
    description: string
  }
  flagshipProject: {
    slug: string
    name: string
    codeName: string
    revision: string
    programmeStatus: string
    headline: string
    summary: string
    intendedUse: string
    milestones: { label: string; status: string; timeline: string }[]
    finishes: {
      id: 'glacier' | 'carbon'
      label: string
      heroImage: string
      studioImage: string
      standaloneImage: string
      alt: string
    }[]
    specs: BrandTechnicalSpec[]
    components: BrandProjectComponent[]
    standards: { label: string; value: string; status: string }[]
  }
  journal: BrandJournalArticle[]
}

const ALKOTA_ASSET_BASE = '/images/brands/alkota/project-01'

export const BRAND_ECOSYSTEM: Record<string, BrandEcosystemEntry> = {
  alkota: {
    slug: 'alkota',
    name: 'ALKOTA',
    tagline: 'ALKOTA Performance Engineering',
    headline: 'ENGINEERED TO GO FURTHER.',
    intro:
      'A mountain bike engineering project founded by Pete Currey. It is developing one carbon all-mountain bike: Project 01.',
    story: [
      'ALKOTA is working on one bike instead of a full range, so every design change goes into the same machine.',
      'Project 01 is still being engineered. The first complete design, called R00, is set. Physical prototypes come next, and the specification may change after testing.',
    ],
    logoDark: `${ALKOTA_ASSET_BASE}/alkota-logo-dark.png`,
    logoLight: `${ALKOTA_ASSET_BASE}/alkota-logo-light.png`,
    monogram: `${ALKOTA_ASSET_BASE}/alkota-monogram-dark.png`,
    websiteUrl: 'https://alkotabikes-ag-v001-five.vercel.app/uk',
    heroImage: `${ALKOTA_ASSET_BASE}/project01-glacier-white.jpg`,
    heroAlt: 'Concept image: ALKOTA Project 01 in Glacier White',
    accentHex: '#E65B27',
    status: 'published',
    relatedCatalogueBrands: ['DT Swiss', 'Renthal'],
    seo: {
      title: 'ALKOTA Performance Engineering | Brand Hub & Project 01 | Peak Bikes',
      description:
        'Explore ALKOTA Performance Engineering on Peak Bikes: the pre-production Project 01 carbon all-mountain bike, its R00 design baseline, planned components and development journal.',
    },
    flagshipProject: {
      slug: 'project-01',
      name: 'Project 01',
      codeName: 'P01-R00',
      revision: 'R00',
      programmeStatus: 'PRE-PRODUCTION DEVELOPMENT',
      headline: "BUILT AROUND THE RIDE. ENGINEERED FOR WHAT'S NEXT.",
      summary:
        'Project 01 is ALKOTA’s flagship 160 mm / 150 mm full-carbon all-mountain bike. It is still in development, at the R00 design stage. You cannot buy one yet.',
      intendedUse: 'Aggressive all-mountain / lightweight enduro',
      milestones: [
        { label: 'Engineering and Prototype Development', status: 'CURRENT', timeline: '2026' },
        { label: 'Race Development Programme', status: 'PLANNED', timeline: '2027' },
        { label: 'Production Launch', status: 'PLANNED', timeline: '2028' },
      ],
      finishes: [
        {
          id: 'glacier',
          label: 'Glacier White',
          heroImage: `${ALKOTA_ASSET_BASE}/project01-glacier-white-hero.jpg`,
          studioImage: `${ALKOTA_ASSET_BASE}/project01-glacier-white.jpg`,
          standaloneImage: `${ALKOTA_ASSET_BASE}/standalone-white-bike-presentation.jpg`,
          alt: 'Concept image: ALKOTA Project 01 in Glacier White',
        },
        {
          id: 'carbon',
          label: 'Naked Carbon',
          heroImage: `${ALKOTA_ASSET_BASE}/project01-naked-carbon-hero.jpg`,
          studioImage: `${ALKOTA_ASSET_BASE}/project01-naked-carbon-hero.jpg`,
          standaloneImage: `${ALKOTA_ASSET_BASE}/standalone-black-bike-presentation.jpg`,
          alt: 'Concept image: ALKOTA Project 01 in Naked Carbon',
        },
      ],
      specs: [
        {
          id: 'APC-001001',
          category: 'Suspension',
          label: 'Front Travel',
          value: '160',
          unit: 'mm',
          status: 'DEVELOPMENT_BASELINE',
          statusLabel: 'Development Target',
          note: 'A target, not a tested figure.',
        },
        {
          id: 'APC-001002',
          category: 'Suspension',
          label: 'Rear Travel',
          value: '150',
          unit: 'mm',
          status: 'DEVELOPMENT_BASELINE',
          statusLabel: 'Development Target',
          note: 'A target, not a tested figure.',
        },
        {
          id: 'APC-001003',
          category: 'Wheels',
          label: 'Primary Wheel Platform',
          value: '29 / 29',
          unit: 'inch',
          status: 'DEVELOPMENT_BASELINE',
          statusLabel: 'Primary Architecture',
          note: 'A 29-inch front and 27.5-inch rear option is also being studied.',
        },
        {
          id: 'APC-001004',
          category: 'Materials',
          label: 'Chassis Material Intent',
          value: 'Full Carbon (High-Modulus UD)',
          status: 'PROVISIONAL_ARCHITECTURE',
          statusLabel: 'Provisional Architecture',
          note: 'The carbon layup is being studied by computer simulation. No lab results are published.',
        },
        {
          id: 'APC-001005',
          category: 'Kinematics',
          label: 'Suspension Architecture',
          value: 'Low-pivot four-bar / Horst-style',
          status: 'DEVELOPMENT_BASELINE',
          statusLabel: 'Development Kinematics',
          note: 'Pivot positions may change after prototype testing.',
        },
      ],
      standards: [
        { label: 'Bottom Bracket', value: 'BSA 73 mm Threaded', status: 'R00 Engineering Baseline' },
        { label: 'Rear Axle Spacing', value: '12 × 148 mm Boost', status: 'R00 Engineering Baseline' },
        { label: 'Headset Standard', value: 'ZS44 / ZS56', status: 'R00 Engineering Baseline' },
        { label: 'Derailleur Interface', value: 'SRAM UDH', status: 'R00 Engineering Baseline' },
      ],
      components: [
        {
          id: 'chassis-p01-carbon',
          category: 'Chassis',
          manufacturer: 'ALKOTA Performance Engineering',
          product: 'Project 01',
          variant: 'Full Carbon Development Chassis (R00)',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/workshop-chassis-assembly.jpg`,
          description: 'Full-carbon frame with a low-pivot four-bar rear suspension layout.',
          technicalData: [
            { label: 'Front / Rear Travel Target', value: '160 mm / 150 mm' },
            { label: 'Wheel Platform', value: '29 / 29 Primary' },
          ],
          catalogueMatchType: 'not_stocked',
          catalogueMatchNote: 'In development. Not for sale.',
        },
        {
          id: 'fork-fox38-factory',
          category: 'Fork',
          manufacturer: 'FOX',
          product: '38 Factory',
          variant: 'GRIP X2 · Kashima',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/component-fox-38-factory.jpg`,
          description: 'Air-sprung fork with 38 mm legs.',
          technicalData: [
            { label: 'Travel', value: '160 mm' },
          ],
          catalogueMatchType: 'alternative',
          peakBikesProductSlug: 'fox-38-factory-grip2',
          catalogueMatchNote: 'The same fork with the GRIP2 damper. Project 01 is planned with GRIP X2.',
        },
        {
          id: 'shock-fox-floatx2-factory',
          category: 'Rear Shock',
          manufacturer: 'FOX',
          product: 'FLOAT X2 Factory',
          variant: 'Trunnion · 205 × 65 mm',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/component-fox-float-x2.jpg`,
          description: 'Air-sprung rear shock.',
          technicalData: [{ label: 'System', value: '150 mm Rear Travel Target' }],
          catalogueMatchType: 'alternative',
          peakBikesProductSlug: 'rockshox-super-deluxe-ultimate-coil',
          catalogueMatchNote: 'A different part: RockShox Super Deluxe Ultimate Coil RC2T. Not planned for Project 01.',
        },
        {
          id: 'brake-front-hope-evov6ti',
          category: 'Brakes',
          manufacturer: 'Hope Technology',
          product: 'EVO V6Ti',
          variant: '6-piston front brake',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/component-hope-evo-v6ti.jpg`,
          description: 'Hydraulic front disc brake with titanium pistons.',
          technicalData: [{ label: 'Pistons', value: '6-piston' }],
          catalogueMatchType: 'alternative',
          peakBikesProductSlug: 'shimano-xt-m8120-4-piston-brakes',
          catalogueMatchNote: 'A different part: Shimano Deore XT M8120. Not planned for Project 01.',
        },
        {
          id: 'brake-rear-hope-tr4',
          category: 'Brakes',
          manufacturer: 'Hope Technology',
          product: 'EVO TR4',
          variant: '4-piston rear brake',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/component-hope-tr4.jpg`,
          description: 'Hydraulic rear disc brake, with fewer pistons than the front.',
          technicalData: [{ label: 'Pistons', value: '4-Piston' }],
          catalogueMatchType: 'alternative',
          peakBikesProductSlug: 'shimano-xt-m8120-4-piston-brakes',
          catalogueMatchNote: 'A different part: Shimano Deore XT M8120. Not planned for Project 01.',
        },
        {
          id: 'wheels-dt-swiss-exc1200',
          category: 'Wheels',
          manufacturer: 'DT Swiss',
          product: 'EXC 1200 Classic',
          variant: 'Carbon · 30 mm rim · 29"',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/component-dt-swiss-exc-1200.jpg`,
          description: 'Carbon wheelset.',
          technicalData: [{ label: 'Size', value: '29"' }],
          catalogueMatchType: 'alternative',
          peakBikesProductSlug: 'dt-swiss-ex-1700-spline-wheelset',
          catalogueMatchNote: 'A different part: EX 1700 Spline 30 alloy. Not planned for Project 01.',
        },
        {
          id: 'tyre-front-maxxis-assegai',
          category: 'Tyres',
          manufacturer: 'Maxxis',
          product: 'Assegai',
          variant: '29 × 2.50" WT · 3C MaxxGrip · EXO+',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/component-maxxis-assegai.jpg`,
          description: 'Front tyre.',
          technicalData: [{ label: 'Compound', value: '3C MaxxGrip' }],
          catalogueMatchType: 'exact',
          peakBikesProductSlug: 'maxxis-assegai-29-maxx-grip',
        },
        {
          id: 'tyre-rear-maxxis-minionDHR',
          category: 'Tyres',
          manufacturer: 'Maxxis',
          product: 'Minion DHR II',
          variant: '29 × 2.40" WT · 3C MaxxTerra · EXO+',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/component-maxxis-minion-dhr.jpg`,
          description: 'Rear tyre.',
          technicalData: [{ label: 'Position', value: 'Rear' }],
          catalogueMatchType: 'not_stocked',
          catalogueMatchNote: 'Not currently stocked in the Peak Bikes catalogue.',
        },
        {
          id: 'drivetrain-sram-xx-eagle-axs',
          category: 'Drivetrain',
          manufacturer: 'SRAM',
          product: 'XX Eagle AXS Transmission',
          variant: 'Wireless T-Type · Full Mount',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/component-sram-xx-eagle-axs.jpg`,
          description: 'Wireless gears that mount straight to the frame.',
          technicalData: [{ label: 'Interface', value: 'Full Mount / T-Type' }],
          catalogueMatchType: 'exact',
          peakBikesProductSlug: 'sram-xx-eagle-axs-transmission',
        },
        {
          id: 'cockpit-renthal-fatbar-carbon',
          category: 'Cockpit',
          manufacturer: 'Renthal',
          product: 'Fatbar Carbon',
          variant: '35 mm clamp',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/component-renthal-fatbar.jpg`,
          description: 'Carbon handlebar.',
          technicalData: [{ label: 'Clamp', value: '35 mm' }],
          catalogueMatchType: 'exact',
          peakBikesProductSlug: 'renthal-fatbar-carbon-35-handlebar',
        },
        {
          id: 'grips-ergon-ge1-evo',
          category: 'Contact Points',
          manufacturer: 'Ergon',
          product: 'GE1 Evo Factory',
          variant: 'Slim',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/component-ergon-ge1-evo.jpg`,
          description: 'Grips.',
          technicalData: [{ label: 'Size', value: 'Slim' }],
          catalogueMatchType: 'not_stocked',
          catalogueMatchNote: 'Not currently stocked in the Peak Bikes catalogue.',
        },
      ],
    },
    journal: [
      {
        id: 'P01-JNL-001',
        slug: '001-why-one-bike',
        sequence: '001',
        title: 'WHY ONE BIKE?',
        subtitle: 'The decision to build a single, uncompromising platform.',
        date: 'JANUARY 2026',
        category: 'ORIGIN',
        author: 'Pete Currey',
        status: 'published',
        heroImage: `${ALKOTA_ASSET_BASE}/pete-currey-workshop-laboratory.jpg`,
        heroAlt: 'Concept image: three people talking beside a mountain bike',
        summary:
          'Why ALKOTA chose to focus 100% of its engineering bandwidth on one carbon all-mountain chassis rather than a multi-model catalogue.',
        body: [
          'Most bicycle companies launch with three models and expand to twelve within three years. Each frame requires separate tooling, separate kinematics, separate testing, and separate inventory.',
          'At ALKOTA, we took the opposite decision. We decided to focus all of our engineering bandwidth on one machine: a single carbon chassis designed to handle technical alpine terrain, high-speed descents, and long climbing days with equal composure.',
          'This is Project 01. It is not a placeholder for a future range. It is the destination.',
        ],
      },
      {
        id: 'P01-JNL-002',
        slug: '002-defining-the-ride',
        sequence: '002',
        title: 'DEFINING THE RIDE',
        subtitle: 'Establishing core dynamic requirements before drawing a line.',
        date: 'FEBRUARY 2026',
        category: 'RIDE REQUIREMENTS',
        author: 'Pete Currey',
        status: 'published',
        heroImage: `${ALKOTA_ASSET_BASE}/alkota-racing-hero-action.jpg`,
        heroAlt: 'Concept image: rider descending a rocky alpine trail',
        summary:
          'Establishing three non-negotiable ride traits: stability at speed, intuitive cornering balance, and mid-stroke suspension support.',
        body: [
          'Before starting CAD modeling, we established three non-negotiable ride traits: stability at speed, intuitive cornering balance, and mid-stroke suspension support.',
          'Many modern long-travel bikes feel plush over small bumps but collapse under heavy cornering loads or G-outs. We wanted a chassis that stays up in its travel, giving the rider a stable platform to push against.',
          'The result is a ride character target that rewards active riding without requiring superhuman strength to manoeuvre.',
        ],
      },
      {
        id: 'P01-JNL-003',
        slug: '003-carbon-structure-before-weight',
        sequence: '008',
        title: 'CARBON: STRUCTURE BEFORE WEIGHT',
        subtitle: 'Prioritising impact resistance and stiffness over racing weight.',
        date: 'MAY 2026',
        category: 'CARBON',
        author: 'Pete Currey',
        status: 'published',
        heroImage: `${ALKOTA_ASSET_BASE}/carbon-fiber-layup-development.jpg`,
        heroAlt: 'Concept image: Project 01 beside a workshop bench',
        summary:
          'Why impact resistance and stiffness come before low weight.',
        body: [
          'Chasing the lowest weight on an all-mountain bike leads to thin tube walls that flying rocks can damage. Project 01 puts strength first, with extra carbon along the down tube, bottom bracket and chainstays.',
          'ALKOTA has not published any lab results for the layup yet.',
        ],
      },
      {
        id: 'P01-JNL-004',
        slug: '004-r00-baseline',
        sequence: '010',
        title: 'R00 ENGINEERING BASELINE',
        subtitle: 'Locking the first complete design before prototype tools are made.',
        date: 'JUNE 2026',
        category: 'PROTOTYPE',
        author: 'Pete Currey',
        status: 'published',
        heroImage: `${ALKOTA_ASSET_BASE}/technical-cad-engineering-material.jpg`,
        heroAlt: 'Concept image: Project 01 at an outdoor event',
        summary:
          'The first complete design: 160 mm front and 150 mm rear travel targets, and 29-inch wheels.',
        body: [
          'R00 is the first complete design for Project 01. The pivot positions, tube shapes and carbon layup for the first prototypes are set.',
          'The next step is to build prototypes and test them in the lab, ahead of the race programme planned for 2027 and the production launch planned for 2028.',
        ],
      },
    ],
  },
}

export function getPublishedBrand(slug: string): BrandEcosystemEntry | null {
  const entry = BRAND_ECOSYSTEM[slug.toLowerCase()]
  if (!entry || entry.status !== 'published') return null
  return entry
}

export function getAllPublishedEcosystemBrands(): BrandEcosystemEntry[] {
  return Object.values(BRAND_ECOSYSTEM).filter((b) => b.status === 'published')
}

export interface ProductBrandDiscoveryLink {
  brandSlug: string
  brandName: string
  label: string
  href: string
  relationship: 'exact_spec' | 'related_alternative'
}

export function getBrandDiscoveryLinksForProduct(
  productSlug: string
): ProductBrandDiscoveryLink[] {
  const links: ProductBrandDiscoveryLink[] = []

  for (const brand of getAllPublishedEcosystemBrands()) {
    const exactMatch = brand.flagshipProject.components.find(
      (c) => c.catalogueMatchType === 'exact' && c.peakBikesProductSlug === productSlug
    )
    if (exactMatch) {
      links.push({
        brandSlug: brand.slug,
        brandName: brand.name,
        label: `Specified on ${brand.name} ${brand.flagshipProject.name} (${exactMatch.category})`,
        href: `/brands/${brand.slug}/${brand.flagshipProject.slug}/components`,
        relationship: 'exact_spec',
      })
      continue
    }

    const altMatch = brand.flagshipProject.components.find(
      (c) => c.catalogueMatchType === 'alternative' && c.peakBikesProductSlug === productSlug
    )
    if (altMatch) {
      links.push({
        brandSlug: brand.slug,
        brandName: brand.name,
        label: `Related component in ${brand.name} ${brand.flagshipProject.name} architecture`,
        href: `/brands/${brand.slug}/${brand.flagshipProject.slug}/components`,
        relationship: 'related_alternative',
      })
      continue
    }

  }

  return links
}
