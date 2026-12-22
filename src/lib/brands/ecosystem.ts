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
  sourceRef: string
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
  whySelected: string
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
    geometryLargeMaster: {
      disclaimer: string
      values: { label: string; value: string }[]
    }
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
      'An independent British mountain bike engineering project built around one carbon all-mountain platform: Project 01.',
    story: [
      'Most bicycle brands launch with three models and expand to twelve. At ALKOTA, every engineering iteration, finite-element study, and suspension kinematic revision is focused on a single machine.',
      'Project 01 is currently in R00 pre-production engineering development — shaped from ride goals backwards for technical alpine terrain, high-speed descents, and composed climbing.',
    ],
    logoDark: `${ALKOTA_ASSET_BASE}/alkota-logo-dark.png`,
    logoLight: `${ALKOTA_ASSET_BASE}/alkota-logo-light.png`,
    monogram: `${ALKOTA_ASSET_BASE}/alkota-monogram-dark.png`,
    websiteUrl: 'https://alkotabikes-ag-v001.vercel.app',
    heroImage: `${ALKOTA_ASSET_BASE}/project01-glacier-white.jpg`,
    heroAlt: 'ALKOTA Project 01 Glacier White pre-production development presentation',
    accentHex: '#E65B27',
    status: 'published',
    relatedCatalogueBrands: ['Fox Racing', 'Hope Tech', 'DT Swiss', 'Maxxis', 'SRAM', 'Renthal'],
    seo: {
      title: 'ALKOTA Performance Engineering | Brand Hub & Project 01 | Peak Bikes',
      description:
        'Explore ALKOTA Performance Engineering on Peak Bikes: the pre-production Project 01 carbon all-mountain platform, R00 engineering baseline, component architecture, and development journal.',
    },
    flagshipProject: {
      slug: 'project-01',
      name: 'Project 01',
      codeName: 'P01-R00',
      revision: 'R00',
      programmeStatus: 'PRE-PRODUCTION DEVELOPMENT',
      headline: "BUILT AROUND THE RIDE. ENGINEERED FOR WHAT'S NEXT.",
      summary:
        'Project 01 is ALKOTA’s flagship 160 mm / 150 mm full-carbon all-mountain chassis currently in R00 engineering development. Not yet in production or available for retail purchase.',
      intendedUse: 'Aggressive all-mountain / lightweight enduro',
      milestones: [
        { label: 'Engineering Development (R00)', status: 'CURRENT', timeline: '2026' },
        { label: 'Prototype Tooling & Testing', status: 'NEXT', timeline: '2026–2027' },
        { label: 'Race-Development Programme', status: 'PLANNED', timeline: '2027' },
        { label: 'Production Launch', status: 'PLANNED', timeline: '2028' },
      ],
      finishes: [
        {
          id: 'glacier',
          label: 'Glacier White',
          heroImage: `${ALKOTA_ASSET_BASE}/project01-glacier-white-hero.jpg`,
          studioImage: `${ALKOTA_ASSET_BASE}/project01-glacier-white.jpg`,
          standaloneImage: `${ALKOTA_ASSET_BASE}/standalone-white-bike-presentation.jpg`,
          alt: 'ALKOTA Project 01 in Glacier White finish — pre-production development presentation',
        },
        {
          id: 'carbon',
          label: 'Naked Carbon',
          heroImage: `${ALKOTA_ASSET_BASE}/project01-naked-carbon-hero.jpg`,
          studioImage: `${ALKOTA_ASSET_BASE}/project01-naked-carbon-studio.png`,
          standaloneImage: `${ALKOTA_ASSET_BASE}/standalone-black-bike-presentation.jpg`,
          alt: 'ALKOTA Project 01 in Naked Carbon finish — pre-production development presentation',
        },
      ],
      geometryLargeMaster: {
        disclaimer: 'R00 LARGE MASTER DEVELOPMENT GEOMETRY — SUBJECT TO PROTOTYPE VALIDATION (S & M PENDING)',
        values: [
          { label: 'Reach (Size L)', value: '485 mm' },
          { label: 'Stack (Size L)', value: '640.7 mm' },
          { label: 'Head Tube Angle', value: '63.8°' },
          { label: 'Effective Seat Angle', value: '78.1°' },
          { label: 'Rear Centre', value: '444 mm' },
          { label: 'Wheelbase', value: '1,278.4 mm' },
          { label: 'BB Drop', value: '28 mm' },
          { label: 'Seat Tube Length', value: '430 mm' },
        ],
      },
      specs: [
        {
          id: 'APC-001001',
          category: 'Suspension',
          label: 'Front Travel',
          value: '160',
          unit: 'mm',
          status: 'DEVELOPMENT_BASELINE',
          statusLabel: 'Development Target',
          note: 'Targeted balance of support and compliance for technical alpine terrain. Physical prototype data pending.',
          sourceRef: 'claims.ts / APC-001001 (R00)',
        },
        {
          id: 'APC-001002',
          category: 'Suspension',
          label: 'Rear Travel',
          value: '150',
          unit: 'mm',
          status: 'DEVELOPMENT_BASELINE',
          statusLabel: 'Development Target',
          note: 'Calibrated for low-pivot four-bar / Horst-style kinematics family.',
          sourceRef: 'claims.ts / APC-001002 (R00)',
        },
        {
          id: 'APC-001003',
          category: 'Wheels',
          label: 'Primary Wheel Platform',
          value: '29 / 29',
          unit: 'inch',
          status: 'DEVELOPMENT_BASELINE',
          statusLabel: 'Primary Architecture',
          note: 'MX (29F / 27.5R) remains under secondary engineering study.',
          sourceRef: 'claims.ts / APC-001003 (R00)',
        },
        {
          id: 'APC-001004',
          category: 'Materials',
          label: 'Chassis Material Intent',
          value: 'Full Carbon (High-Modulus UD)',
          status: 'PROVISIONAL_ARCHITECTURE',
          statusLabel: 'Provisional Architecture',
          note: 'Custom structural layup architecture under FEA study. Physical coupon & lab fatigue data pending.',
          sourceRef: 'claims.ts / APC-001004 (R00)',
        },
        {
          id: 'APC-001005',
          category: 'Kinematics',
          label: 'Suspension Architecture',
          value: 'Low-pivot four-bar / Horst-style',
          status: 'DEVELOPMENT_BASELINE',
          statusLabel: 'Development Kinematics',
          note: 'Kinematic hard points subject to prototype validation.',
          sourceRef: 'currentBaseline.ts (R00)',
        },
      ],
      standards: [
        { label: 'Bottom Bracket', value: 'BSA 73 mm Threaded', status: 'R00 Engineering Baseline' },
        { label: 'Rear Axle Spacing', value: '12 × 148 mm Boost', status: 'R00 Engineering Baseline' },
        { label: 'Headset Standard', value: 'ZS44 / ZS56', status: 'R00 Engineering Baseline' },
        { label: 'Derailleur Interface', value: 'UDH / Full Mount Hangerless', status: 'R00 Engineering Baseline' },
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
          description: 'Full-carbon all-mountain chassis with low-pivot four-bar rear suspension family.',
          whySelected: 'Designed from ride goals backwards for balanced stiffness, weight, and trail composure.',
          technicalData: [
            { label: 'Front / Rear Travel Target', value: '160 mm / 150 mm' },
            { label: 'Wheel Platform', value: '29 / 29 Primary' },
          ],
          catalogueMatchType: 'not_stocked',
          catalogueMatchNote: 'Pre-production development chassis — not commercially available.',
        },
        {
          id: 'fork-fox38-factory',
          category: 'Fork',
          manufacturer: 'FOX',
          product: '38 Factory',
          variant: '160 mm · GRIP X2 / GRIP2 · Kashima Coat · 44 mm offset',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/component-fox-38-factory.jpg`,
          description: '160 mm travel enduro fork sized to match Project 01 chassis stiffness targets.',
          whySelected: 'Adjustment range covers alpine all-mountain and competition use.',
          technicalData: [
            { label: 'Travel', value: '160 mm' },
            { label: 'Axle', value: '15 × 110 mm Boost' },
          ],
          catalogueMatchType: 'exact',
          peakBikesProductSlug: 'fox-38-factory-grip2',
        },
        {
          id: 'shock-fox-floatx2-factory',
          category: 'Rear Shock',
          manufacturer: 'FOX',
          product: 'FLOAT X2 Factory',
          variant: 'Kashima Coat · High/Low-Speed Compression & Rebound',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/component-fox-float-x2.jpg`,
          description: 'Air-sprung gravity/all-mountain damper with independent 4-way adjustability.',
          whySelected: 'Supports mid-stroke tuning alongside the four-bar leverage curve.',
          technicalData: [{ label: 'System', value: '150 mm Rear Travel Target' }],
          catalogueMatchType: 'alternative',
          peakBikesProductSlug: 'rockshox-super-deluxe-ultimate-coil',
          catalogueMatchNote: 'Related stocked enduro rear shock alternative (RockShox Super Deluxe Ultimate Coil RC2T) — not fitted to Project 01.',
        },
        {
          id: 'brake-front-hope-evov6ti',
          category: 'Brakes',
          manufacturer: 'Hope Technology',
          product: 'EVO V6Ti',
          variant: 'CNC-Machined Hydraulic Disc Brake',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/component-hope-evo-v6ti.jpg`,
          description: 'UK-machined hydraulic disc brake specified for high-heat alpine descents.',
          whySelected: 'Consistent lever feel and serviceable UK-manufactured hardware.',
          technicalData: [{ label: 'Origin', value: 'Barnoldswick, UK' }],
          catalogueMatchType: 'alternative',
          peakBikesProductSlug: 'shimano-xt-m8120-4-piston-brakes',
          catalogueMatchNote: 'Related stocked 4-piston hydraulic disc brakeset alternative (Shimano Deore XT M8120) — not fitted to Project 01.',
        },
        {
          id: 'brake-rear-hope-tr4',
          category: 'Brakes',
          manufacturer: 'Hope Technology',
          product: 'TR4',
          variant: '4-Piston Rear Hydraulic Caliper',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/component-hope-tr4.jpg`,
          description: '4-piston trail/enduro rear brake caliper paired for balanced front-to-rear modulation.',
          whySelected: 'Controlled rear traction modulation on steep, loose terrain.',
          technicalData: [{ label: 'Pistons', value: '4-Piston' }],
          catalogueMatchType: 'alternative',
          peakBikesProductSlug: 'shimano-xt-m8120-4-piston-brakes',
          catalogueMatchNote: 'Related stocked 4-piston hydraulic disc brakeset alternative (Shimano Deore XT M8120) — not fitted to Project 01.',
        },
        {
          id: 'wheels-dt-swiss-exc1200',
          category: 'Wheels',
          manufacturer: 'DT Swiss',
          product: 'EXC 1200 Spline',
          variant: '29" Carbon Enduro Wheelset',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/component-dt-swiss-exc-1200.jpg`,
          description: 'Lightweight carbon enduro wheelset engineered for impact resistance and tracking precision.',
          whySelected: 'Matches the 29/29 primary wheel architecture.',
          technicalData: [{ label: 'Size', value: '29"' }],
          catalogueMatchType: 'alternative',
          peakBikesProductSlug: 'dt-swiss-ex-1700-spline-wheelset',
          catalogueMatchNote: 'Related stocked DT Swiss enduro wheelset alternative (EX 1700 Spline 30 alloy) — not fitted to Project 01.',
        },
        {
          id: 'tyre-front-maxxis-assegai',
          category: 'Tyres',
          manufacturer: 'Maxxis',
          product: 'Assegai',
          variant: '29 × 2.50" WT · 3C MaxxGrip',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/component-maxxis-assegai.jpg`,
          description: 'High-grip front trail/enduro tyre with predictable cornering transition.',
          whySelected: 'Benchmark wet-root and loose-rock front traction.',
          technicalData: [{ label: 'Compound', value: '3C MaxxGrip' }],
          catalogueMatchType: 'exact',
          peakBikesProductSlug: 'maxxis-assegai-29-maxx-grip',
        },
        {
          id: 'tyre-rear-maxxis-minionDHR',
          category: 'Tyres',
          manufacturer: 'Maxxis',
          product: 'Minion DHR II',
          variant: '29" Rear Trail / Enduro Tyre',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/component-maxxis-minion-dhr.jpg`,
          description: 'Rear-specific braking and climbing traction tread pattern.',
          whySelected: 'Complements the front Assegai for balanced braking stability.',
          technicalData: [{ label: 'Position', value: 'Rear' }],
          catalogueMatchType: 'not_stocked',
          catalogueMatchNote: 'Not currently stocked in the Peak Bikes catalogue.',
        },
        {
          id: 'drivetrain-sram-xx-eagle-axs',
          category: 'Drivetrain',
          manufacturer: 'SRAM',
          product: 'XX Eagle AXS Transmission',
          variant: '12-Speed Wireless T-Type Full Mount',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/component-sram-xx-eagle-axs.jpg`,
          description: 'Hangerless direct-mount wireless 12-speed drivetrain.',
          whySelected: 'Project 01 R00 chassis integrates the UDH / Full Mount interface.',
          technicalData: [{ label: 'Interface', value: 'Full Mount / T-Type' }],
          catalogueMatchType: 'exact',
          peakBikesProductSlug: 'sram-xx-eagle-axs-transmission',
        },
        {
          id: 'cockpit-renthal-fatbar-carbon',
          category: 'Cockpit',
          manufacturer: 'Renthal',
          product: 'Fatbar Carbon',
          variant: '35 mm Clamp · Trail / Enduro Handlebar',
          status: 'BASELINE',
          image: `${ALKOTA_ASSET_BASE}/component-renthal-fatbar.jpg`,
          description: 'Unidirectional carbon handlebar tuned for front-end damping and steering precision.',
          whySelected: 'Proven stiffness-to-compliance balance.',
          technicalData: [{ label: 'Clamp', value: '35 mm' }],
          catalogueMatchType: 'exact',
          peakBikesProductSlug: 'renthal-fatbar-carbon-35-handlebar',
        },
        {
          id: 'grips-ergon-ge1-evo',
          category: 'Contact Points',
          manufacturer: 'Ergon',
          product: 'GE1 Evo',
          variant: 'Ergonomic Enduro Lock-On Grips',
          status: 'PLANNED',
          image: `${ALKOTA_ASSET_BASE}/component-ergon-ge1-evo.jpg`,
          description: 'Driver-oriented ergonomic grip supporting natural elbow-out riding posture.',
          whySelected: 'Reduces arm fatigue on long alpine descents.',
          technicalData: [{ label: 'Status', value: 'Planned Specification' }],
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
        heroAlt: 'Pete Currey reviewing Project 01 chassis geometry in the workshop',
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
        heroAlt: 'Rider descending technical alpine singletrack',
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
        subtitle: 'Why layup durability and predictable compliance come ahead of headline gram-counting.',
        date: 'MAY 2026',
        category: 'CARBON',
        author: 'Pete Currey',
        status: 'published',
        heroImage: `${ALKOTA_ASSET_BASE}/carbon-fiber-layup-development.jpg`,
        heroAlt: 'Carbon fibre layup development for Project 01',
        summary:
          'Custom structural carbon layups engineered around impact durability and controlled lateral compliance prior to prototype tooling.',
        body: [
          'Headline frame weight numbers are easy to chase and expensive to regret on rocky trails. Project 01 prioritises structural integrity, bearing alignment tolerances, and predictable compliance.',
          'All layup schedules remain in R00 engineering development ahead of physical prototype coupon and fatigue bench validation.',
        ],
      },
      {
        id: 'P01-JNL-004',
        slug: '004-r00-baseline',
        sequence: '010',
        title: 'R00 ENGINEERING BASELINE',
        subtitle: 'Locking the initial R00 baseline for prototype tooling and FEA.',
        date: 'JUNE 2026',
        category: 'PROTOTYPE',
        author: 'Pete Currey',
        status: 'published',
        heroImage: `${ALKOTA_ASSET_BASE}/technical-cad-engineering-material.jpg`,
        heroAlt: 'Project 01 R00 CAD engineering documentation',
        summary:
          'Documenting the R00 Large Master baseline: 160 mm front / 150 mm rear travel targets, 29/29 wheel platform, and Full Mount interface.',
        body: [
          'Revision R00 establishes our single source of truth for finite-element analysis and physical prototype tooling: 160 mm front travel target, 150 mm rear travel target, 29/29 primary wheel platform, and a 485 mm reach Large Master geometry.',
          'Prototype testing is scheduled ahead of the planned 2027 race-development programme and planned 2028 production launch.',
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
  relationship: 'exact_spec' | 'related_alternative' | 'partner_brand'
}

export function getBrandDiscoveryLinksForProduct(
  productSlug: string,
  productBrand?: string
): ProductBrandDiscoveryLink[] {
  const links: ProductBrandDiscoveryLink[] = []
  const normalizedBrand = (productBrand || '').toLowerCase()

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

    if (
      normalizedBrand &&
      brand.relatedCatalogueBrands.some((b) => normalizedBrand.includes(b.toLowerCase()))
    ) {
      links.push({
        brandSlug: brand.slug,
        brandName: brand.name,
        label: `Featured partner brand in ${brand.name} ${brand.flagshipProject.name}`,
        href: `/brands/${brand.slug}`,
        relationship: 'partner_brand',
      })
    }
  }

  return links
}
