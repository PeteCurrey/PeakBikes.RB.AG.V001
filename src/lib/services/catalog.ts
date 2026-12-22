import { createSupabaseServiceClient } from '@/lib/supabase/server'

export type OperationMode = 'workshop_only' | 'mobile_only' | 'both'
export type ServiceChannel = 'workshop' | 'mobile'
export type PlanTierCode = 'essential' | 'performance' | 'complete' | 'premium_overhaul'

export interface ServiceCategory {
  id: string
  slug: string
  name: string
  description: string | null
  sortOrder: number
  isActive: boolean
}

export interface ServiceCatalogItem {
  id: string
  categoryId: string | null
  categorySlug: string | null
  slug: string
  name: string
  shortDescription: string
  symptomsOrReasons: string
  workInvolves: string
  supportedBikeTypes: string[]
  operationMode: OperationMode
  workshopCapabilityVerified: boolean
  mobileCapabilityVerified: boolean
  partsIncluded: boolean
  partsNote: string
  workshopPriceGbp: number | null
  mobilePriceGbp: number | null
  isPriceConfirmed: boolean
  estimatedDurationMinutes: number | null
  isDurationConfirmed: boolean
  limitations: string | null
  sortOrder: number
  isActive: boolean
}

export interface ServicePlan {
  id: string
  slug: string
  tierCode: PlanTierCode
  channel: ServiceChannel
  name: string
  tagline: string
  intendedCustomer: string
  recommendedFrequency: string
  priceGbp: number | null
  isPriceConfirmed: boolean
  estimatedDurationMinutes: number | null
  isDurationConfirmed: boolean
  workshopCapabilityVerified: boolean
  inclusions: string[]
  exclusions: string[]
  labourNote: string
  sortOrder: number
  isActive: boolean
}

export const SERVICE_BIKE_TYPES = [
  { value: 'mtb', label: 'Mountain Bike (MTB)' },
  { value: 'emtb', label: 'Electric MTB (e-MTB)' },
  { value: 'road', label: 'Road Bike' },
  { value: 'gravel', label: 'Gravel & Adventure' },
  { value: 'hybrid', label: 'Hybrid & Commuter' },
  { value: 'ebike', label: 'Electric Commuter / Hybrid' },
  { value: 'kids', label: "Kids' Bike" },
  { value: 'other', label: 'Other' },
] as const

export const BASELINE_SERVICE_CATEGORIES: ServiceCategory[] = [
  {
    id: 'cat-brakes',
    slug: 'brakes',
    name: 'Brake Servicing & Hydraulics',
    description: 'Pad replacement, rotor alignment, cable replacement, and hydraulic brake bleeding.',
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 'cat-drivetrain',
    slug: 'drivetrain',
    name: 'Drivetrain & Shifting',
    description: 'Gear indexing, hanger alignment, chain, cassette, and chainring replacement.',
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 'cat-tyres-wheels',
    slug: 'tyres-wheels',
    name: 'Tyres, Tubeless & Wheels',
    description: 'Puncture repairs, tubeless setup, spoke replacement, and wheel truing.',
    sortOrder: 3,
    isActive: true,
  },
  {
    id: 'cat-bearings-chassis',
    slug: 'bearings-chassis',
    name: 'Bearings, Headset & Bottom Bracket',
    description: 'Headset, bottom bracket, and frame bearing assessment and replacement.',
    sortOrder: 4,
    isActive: true,
  },
  {
    id: 'cat-suspension',
    slug: 'suspension',
    name: 'Suspension & Dropper Posts',
    description: 'Suspension setup, lower-leg servicing, and diagnostics subject to confirmed workshop tooling.',
    sortOrder: 5,
    isActive: true,
  },
  {
    id: 'cat-ebike-assembly',
    slug: 'ebike-assembly',
    name: 'E-Bike Mechanicals & Assembly',
    description: 'E-bike mechanical maintenance, new bike assembly, component installation, and safety checks.',
    sortOrder: 6,
    isActive: true,
  },
]

export const BASELINE_SERVICE_PLANS: ServicePlan[] = [
  {
    id: 'plan-ws-essential',
    slug: 'workshop-essential',
    tierCode: 'essential',
    channel: 'workshop',
    name: 'Essential',
    tagline: 'Routine inspection and adjustment.',
    intendedCustomer: 'Regular commuters, leisure riders, and pre-ride seasonal safety checks.',
    recommendedFrequency: 'Every 3 to 6 months or after wet-weather mileage.',
    priceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    workshopCapabilityVerified: true,
    inclusions: [
      'Full M-check safety inspection',
      'Brake inspection, pad wear check, and caliper/cable adjustment',
      'Gear indexing and derailleur hanger visual check',
      'Drivetrain wear measurement (chain gauge) and external lubrication',
      'Tyre pressure, tread, and sidewall inspection',
      'Wheel spoke tension check and basic lateral true assessment',
      'Headset and bottom bracket play check',
      'Critical fastener torque check to manufacturer specification',
    ],
    exclusions: [
      'Replacement parts, cables, pads, chains, or cassettes',
      'Hydraulic brake bleeding',
      'Hub, headset, or bottom bracket bearing replacement',
      'Suspension fork or rear shock strip-down',
    ],
    labourNote: 'Includes workshop labour only. Replacement parts and consumables are quoted separately with customer approval.',
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 'plan-ws-performance',
    slug: 'workshop-performance',
    tierCode: 'performance',
    channel: 'workshop',
    name: 'Performance',
    tagline: 'More comprehensive servicing for regular riders.',
    intendedCustomer: 'Keen trail, road, and gravel riders putting in consistent weekly mileage.',
    recommendedFrequency: 'Every 6 months or 1,000 miles.',
    priceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    workshopCapabilityVerified: true,
    inclusions: [
      'Everything in Essential',
      'Drivetrain removal and deep clean',
      'Trueing of both wheels in a workshop truing stand',
      'Hub bearing assessment and preload adjustment',
      'Headset and bottom bracket strip, clean, and re-grease (where serviceable)',
      'Torque check across cockpit, stem, seatpost, cranks, and axles',
      'Detailed written workshop inspection report',
    ],
    exclusions: [
      'Replacement bearings, cables, brake pads, chains, or cassettes',
      'Hydraulic brake fluid flush/bleed (quoted as add-on)',
      'Suspension internal servicing',
      'Frame pivot bearing replacement',
    ],
    labourNote: 'Includes workshop labour only. Replacement parts and consumables are quoted separately with customer approval.',
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 'plan-ws-complete',
    slug: 'workshop-complete',
    tierCode: 'complete',
    channel: 'workshop',
    name: 'Complete',
    tagline: 'Comprehensive maintenance and component assessment.',
    intendedCustomer: 'Enduro, gravel, and high-mileage riders preparing for events or post-winter reset.',
    recommendedFrequency: 'Annually or after heavy winter/alpine riding.',
    priceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    workshopCapabilityVerified: true,
    inclusions: [
      'Everything in Performance',
      'Full strip-down to bare frame inspection',
      'Gear cable and outer housing replacement labour (parts charged separately)',
      'Hydraulic brake bleed assessment and caliper piston clean/alignment',
      'Full bearing assessment (headset, bottom bracket, hubs, and linkage pivots)',
      'Tubeless sealant refresh labour (sealant charged separately)',
      'Comprehensive post-service test ride and safety sign-off',
    ],
    exclusions: [
      'Replacement bearings, rotors, pads, tyres, and drivetrain components',
      'Full suspension damper rebuilds (subject to specialist tooling confirmation)',
      'E-bike proprietary motor firmware updates unless authorised',
    ],
    labourNote: 'Includes workshop labour only. Replacement parts and consumables are quoted separately with customer approval.',
    sortOrder: 3,
    isActive: true,
  },
  {
    id: 'plan-ws-premium',
    slug: 'workshop-premium-overhaul',
    tierCode: 'premium_overhaul',
    channel: 'workshop',
    name: 'Premium Overhaul',
    tagline: 'Extensive servicing and overhaul, subject to actual workshop capabilities.',
    intendedCustomer: 'Full-suspension mountain bikes, race machines, and custom builds needing a ground-up rebuild.',
    recommendedFrequency: 'Annually for aggressive trail, enduro, and race bikes.',
    priceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    workshopCapabilityVerified: false,
    inclusions: [
      'Full frame-up strip, clean, and structural inspection',
      'Complete drivetrain, brake, and cockpit rebuild labour',
      'Full bearing inspection and replacement labour (bearings charged separately)',
      'Precision wheel truing and tension balancing',
      'Dropper post and suspension inspection (specialist damper rebuilds subject to confirmed workshop capability)',
      'Recorded service dossier entry in your Peak Bikes Garage',
    ],
    exclusions: [
      'All replacement parts, bearings, seals, fluids, and consumables',
      'Specialist suspension damper rebuilds where factory service centre tooling is required',
    ],
    labourNote: 'Subject to workshop capability confirmation upon inspection. Replacement parts and specialist third-party suspension work are quoted separately.',
    sortOrder: 4,
    isActive: true,
  },
  {
    id: 'plan-mob-essential',
    slug: 'mobile-essential',
    tierCode: 'essential',
    channel: 'mobile',
    name: 'Mobile Essential',
    tagline: 'Doorstep safety inspection and tuning at your home or workplace.',
    intendedCustomer: 'Riders who want a thorough safety and tuning check without transporting their bike.',
    recommendedFrequency: 'Every 3 to 6 months.',
    priceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    workshopCapabilityVerified: true,
    inclusions: [
      'Full M-check safety inspection at your home or workplace',
      'Brake inspection and cable/caliper adjustment',
      'Gear indexing and limit screw adjustment',
      'Chain wear check and drivetrain lubrication',
      'Tyre pressure and sidewall inspection',
      'Headset and bottom bracket play check',
      'Torque check on stem, bars, seatpost, and wheels',
    ],
    exclusions: [
      'Workshop-only frame-up strip-downs and suspension damper rebuilds',
      'Replacement parts and consumables',
      'Hydraulic brake bleeding where specialist bench tooling is required',
    ],
    labourNote: 'Includes mobile call-out labour within confirmed coverage zones. Replacement parts and any approved travel surcharge are confirmed before dispatch.',
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 'plan-mob-performance',
    slug: 'mobile-performance',
    tierCode: 'performance',
    channel: 'mobile',
    name: 'Mobile Performance',
    tagline: 'Comprehensive mobile drivetrain, brake, and wheel servicing.',
    intendedCustomer: 'Regular riders wanting full mechanical tuning delivered to their driveway or office.',
    recommendedFrequency: 'Every 6 months.',
    priceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    workshopCapabilityVerified: true,
    inclusions: [
      'Everything in Mobile Essential',
      'On-site drivetrain deep clean and degrease',
      'Lateral wheel truing and spoke tension check',
      'Brake caliper alignment and pad replacement labour',
      'Gear cable replacement labour (parts charged separately)',
      'Bearing assessment across headset, bottom bracket, and hubs',
      'Digital service report saved to your Peak Bikes account',
    ],
    exclusions: [
      'Full frame-up strip-down or pivot bearing press work',
      'Suspension fork/shock internal overhauls',
      'E-bike proprietary motor diagnostics',
    ],
    labourNote: 'Includes mobile labour only. Parts are quoted separately prior to fitting.',
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 'plan-mob-complete',
    slug: 'mobile-complete',
    tierCode: 'complete',
    channel: 'mobile',
    name: 'Mobile Complete',
    tagline: 'Full-service mobile overhaul for well-ridden bikes.',
    intendedCustomer: 'Riders seeking maximum mechanical refresh without visiting the Chesterfield workshop.',
    recommendedFrequency: 'Annually.',
    priceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    workshopCapabilityVerified: true,
    inclusions: [
      'Everything in Mobile Performance',
      'Comprehensive component wear audit',
      'Brake fluid bleed labour (supported Shimano/SRAM systems)',
      'Tubeless sealant top-up and valve check labour',
      'Headset and bottom bracket service labour (where accessible on-site)',
      'Full safety sign-off and maintenance schedule update',
    ],
    exclusions: [
      'Replacement parts, fluids, and consumables',
      'Complex frame pivot bearing extraction or facing/chasing',
      'Specialist suspension rebuilds',
    ],
    labourNote: 'Includes mobile labour only. If workshop-only frame or suspension work is identified, we will advise transparently before proceeding.',
    sortOrder: 3,
    isActive: true,
  },
]

export const BASELINE_SERVICE_CATALOG: ServiceCatalogItem[] = [
  {
    id: 'svc-puncture-tyre',
    categoryId: 'cat-tyres-wheels',
    categorySlug: 'tyres-wheels',
    slug: 'puncture-and-tyre-replacement',
    name: 'Punctures & Tyre Replacement',
    shortDescription: 'Inner tube replacement, tyre fitting, rim tape check, and carcass inspection.',
    symptomsOrReasons: 'Flat tyre, slow leak, perished sidewalls, or upgrading to seasonal trail/road tyres.',
    workInvolves: 'Wheel removal, tyre/tube inspection for embedded debris, rim tape check, new tube or tyre installation, and pressure setting.',
    supportedBikeTypes: ['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike', 'kids'],
    operationMode: 'both',
    workshopCapabilityVerified: true,
    mobileCapabilityVerified: true,
    partsIncluded: false,
    partsNote: 'Tubes, tyres, and rim tape are charged separately if required.',
    workshopPriceGbp: null,
    mobilePriceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    limitations: null,
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 'svc-brake-servicing',
    categoryId: 'cat-brakes',
    categorySlug: 'brakes',
    slug: 'brake-servicing-and-pad-replacement',
    name: 'Brake Servicing & Pad Replacement',
    shortDescription: 'Pad wear inspection, pad replacement, caliper centring, and rotor trueing check.',
    symptomsOrReasons: 'Squealing brakes, reduced stopping power, rubbing rotors, or worn pads.',
    workInvolves: 'Caliper cleaning, piston reset, pad fitting (parts extra), rotor truing check, and lever/cable adjustment.',
    supportedBikeTypes: ['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike', 'kids'],
    operationMode: 'both',
    workshopCapabilityVerified: true,
    mobileCapabilityVerified: true,
    partsIncluded: false,
    partsNote: 'Brake pads, rotors, and cables are charged separately.',
    workshopPriceGbp: null,
    mobilePriceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    limitations: null,
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 'svc-hydraulic-bleed',
    categoryId: 'cat-brakes',
    categorySlug: 'brakes',
    slug: 'hydraulic-brake-bleeding',
    name: 'Hydraulic Brake Bleeding',
    shortDescription: 'Fluid flush and air bleed for supported mineral oil and DOT hydraulic systems.',
    symptomsOrReasons: 'Spongy brake lever, lever pulling to the bar, or inconsistent bite point.',
    workInvolves: 'System-specific bleed using manufacturer-compatible mineral oil or DOT fluid, pad contamination check, and lever feel verification.',
    supportedBikeTypes: ['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike'],
    operationMode: 'both',
    workshopCapabilityVerified: true,
    mobileCapabilityVerified: true,
    partsIncluded: false,
    partsNote: 'Supported for Shimano, SRAM, and Magura systems. Specialist bleed kits or contaminated pads charged separately.',
    workshopPriceGbp: null,
    mobilePriceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    limitations: 'Obsolete or proprietary brake systems requiring workshop-only parts remain workshop-only.',
    sortOrder: 3,
    isActive: true,
  },
  {
    id: 'svc-gear-indexing',
    categoryId: 'cat-drivetrain',
    categorySlug: 'drivetrain',
    slug: 'gear-indexing-and-drivetrain-repairs',
    name: 'Gear Indexing & Drivetrain Repairs',
    shortDescription: 'Front and rear derailleur tuning, hanger alignment check, and cable adjustment.',
    symptomsOrReasons: 'Skipping gears, chain dropping, sluggish shifting, or noisy drivetrain.',
    workInvolves: 'Derailleur hanger alignment check, limit screw and B-tension setup, cable tension/indexing calibration, and electronic micro-adjust where applicable.',
    supportedBikeTypes: ['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike', 'kids'],
    operationMode: 'both',
    workshopCapabilityVerified: true,
    mobileCapabilityVerified: true,
    partsIncluded: false,
    partsNote: 'Replacement hangers, cables, or housings are quoted separately.',
    workshopPriceGbp: null,
    mobilePriceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    limitations: null,
    sortOrder: 4,
    isActive: true,
  },
  {
    id: 'svc-chain-cassette',
    categoryId: 'cat-drivetrain',
    categorySlug: 'drivetrain',
    slug: 'chain-cassette-and-chainring-replacement',
    name: 'Chain, Cassette & Chainring Replacement',
    shortDescription: 'Drivetrain wear measurement and replacement of worn chains, cassettes, and chainrings.',
    symptomsOrReasons: 'Chain jumping under load, visible shark-fin cassette teeth, or chain wear exceeding 0.5% / 0.75%.',
    workInvolves: 'Wear gauge inspection, removal of worn drivetrain parts, fitting and sizing new chain/cassette/chainring, and full gear re-index.',
    supportedBikeTypes: ['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike'],
    operationMode: 'both',
    workshopCapabilityVerified: true,
    mobileCapabilityVerified: true,
    partsIncluded: false,
    partsNote: 'Chains, cassettes, chainrings, and quick-links are charged separately.',
    workshopPriceGbp: null,
    mobilePriceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    limitations: null,
    sortOrder: 5,
    isActive: true,
  },
  {
    id: 'svc-wheel-truing',
    categoryId: 'cat-tyres-wheels',
    categorySlug: 'tyres-wheels',
    slug: 'wheel-repairs-and-truing',
    name: 'Wheel Repairs & Truing',
    shortDescription: 'Lateral/radial truing, spoke replacement, and spoke tension balancing.',
    symptomsOrReasons: 'Wobbly wheel, broken spoke, uneven brake rub, or loose spokes after a heavy impact.',
    workInvolves: 'Wheel truing in precision stand, spoke tension assessment, and individual spoke replacement where rim integrity is sound.',
    supportedBikeTypes: ['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike', 'kids'],
    operationMode: 'both',
    workshopCapabilityVerified: true,
    mobileCapabilityVerified: true,
    partsIncluded: false,
    partsNote: 'Replacement spokes, nipples, and rim tape are charged separately.',
    workshopPriceGbp: null,
    mobilePriceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    limitations: 'Full custom wheel builds and badly buckled rim replacements are workshop-only.',
    sortOrder: 6,
    isActive: true,
  },
  {
    id: 'svc-bearing-headset',
    categoryId: 'cat-bearings-chassis',
    categorySlug: 'bearings-chassis',
    slug: 'bearing-and-headset-maintenance',
    name: 'Bearing & Headset Maintenance',
    shortDescription: 'Headset strip, clean, re-grease, and bearing replacement.',
    symptomsOrReasons: 'Knocking or play in the steering, stiff/notchy bars, or creaking from the head tube.',
    workInvolves: 'Stem and fork drop, bearing inspection, cup cleaning, fresh waterproof grease, or new cartridge bearing fitting.',
    supportedBikeTypes: ['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike'],
    operationMode: 'both',
    workshopCapabilityVerified: true,
    mobileCapabilityVerified: true,
    partsIncluded: false,
    partsNote: 'Replacement headset bearings or crown races are charged separately.',
    workshopPriceGbp: null,
    mobilePriceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    limitations: 'Internal cable-routed integrated cockpit headset replacements are workshop-only.',
    sortOrder: 7,
    isActive: true,
  },
  {
    id: 'svc-bottom-bracket',
    categoryId: 'cat-bearings-chassis',
    categorySlug: 'bearings-chassis',
    slug: 'bottom-bracket-servicing',
    name: 'Bottom Bracket Servicing & Replacement',
    shortDescription: 'Crankset removal, bottom bracket inspection, cleaning, or replacement.',
    symptomsOrReasons: 'Creaking under pedalling load, rough crank rotation, or lateral crank play.',
    workInvolves: 'Crank removal, BB shell cleaning and inspection, thread/press-fit assessment, and installation of replacement BB if required.',
    supportedBikeTypes: ['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike'],
    operationMode: 'workshop_only',
    workshopCapabilityVerified: true,
    mobileCapabilityVerified: false,
    partsIncluded: false,
    partsNote: 'Replacement bottom brackets are charged separately.',
    workshopPriceGbp: null,
    mobilePriceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    limitations: 'Press-fit extraction, BB shell facing/chasing, and seized BB removal require our Chesterfield workshop.',
    sortOrder: 8,
    isActive: true,
  },
  {
    id: 'svc-tubeless-setup',
    categoryId: 'cat-tyres-wheels',
    categorySlug: 'tyres-wheels',
    slug: 'tubeless-setup-and-sealant-refresh',
    name: 'Tubeless Setup & Sealant Refresh',
    shortDescription: 'Tubeless rim taping, valve installation, tyre seating, and sealant top-up.',
    symptomsOrReasons: 'Converting to tubeless, dried-out sealant, leaking valve core, or seating a stubborn tyre.',
    workInvolves: 'Rim bed cleaning, tubeless tape application, valve fitting, compressor seating, and sealant injection.',
    supportedBikeTypes: ['mtb', 'emtb', 'road', 'gravel'],
    operationMode: 'both',
    workshopCapabilityVerified: true,
    mobileCapabilityVerified: true,
    partsIncluded: false,
    partsNote: 'Tubeless tape, valves, inserts, and sealant are charged separately.',
    workshopPriceGbp: null,
    mobilePriceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    limitations: null,
    sortOrder: 9,
    isActive: true,
  },
  {
    id: 'svc-suspension',
    categoryId: 'cat-suspension',
    categorySlug: 'suspension',
    slug: 'suspension-servicing-and-setup',
    name: 'Suspension Servicing (Subject to Workshop Capability)',
    shortDescription: 'Fork lower-leg service, air-can service, and sag/rebound setup where tooling is confirmed.',
    symptomsOrReasons: 'Stiction, dry seals, oil weeping on stanchions, or harsh bottom-out.',
    workInvolves: 'Initial inspection of stanchions and seals, lower-leg or air-can service where supported in-house, or referral to authorised suspension centre for full damper rebuilds.',
    supportedBikeTypes: ['mtb', 'emtb', 'gravel'],
    operationMode: 'workshop_only',
    workshopCapabilityVerified: false,
    mobileCapabilityVerified: false,
    partsIncluded: false,
    partsNote: 'Seal kits, wiper seals, and suspension oils are quoted separately.',
    workshopPriceGbp: null,
    mobilePriceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    limitations: 'Workshop-only. Specialist damper rebuilds and nitrogen-charged shocks are confirmed upon model inspection.',
    sortOrder: 10,
    isActive: true,
  },
  {
    id: 'svc-ebike-mechanical',
    categoryId: 'cat-ebike-assembly',
    categorySlug: 'ebike-assembly',
    slug: 'ebike-mechanical-maintenance',
    name: 'E-Bike Mechanical Maintenance',
    shortDescription: 'Drivetrain, brake, wheel, and chassis servicing tailored for heavier electric bikes.',
    symptomsOrReasons: 'Accelerated chain/pad wear from motor torque, brake rub, or wheel spoke tension loss.',
    workInvolves: 'E-bike rated mechanical inspection, brake/drivetrain/wheel servicing, and torque checks. Does not cover unauthorised motor tampering or unsupported proprietary firmware.',
    supportedBikeTypes: ['emtb', 'ebike'],
    operationMode: 'both',
    workshopCapabilityVerified: true,
    mobileCapabilityVerified: true,
    partsIncluded: false,
    partsNote: 'E-bike rated chains, pads, and rotors are charged separately.',
    workshopPriceGbp: null,
    mobilePriceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    limitations: 'Electrical diagnostics and firmware updates are only offered for verified supported drive systems.',
    sortOrder: 11,
    isActive: true,
  },
  {
    id: 'svc-component-install',
    categoryId: 'cat-ebike-assembly',
    categorySlug: 'ebike-assembly',
    slug: 'component-installation',
    name: 'Component Installation',
    shortDescription: 'Professional fitting of customer-supplied or Peak Bikes components.',
    symptomsOrReasons: 'Upgrading handlebars, stems, dropper posts, saddles, pedals, brakes, or drivetrain parts.',
    workInvolves: 'Compatibility check, removal of existing component, installation to manufacturer torque spec, and functional testing.',
    supportedBikeTypes: ['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike', 'kids'],
    operationMode: 'both',
    workshopCapabilityVerified: true,
    mobileCapabilityVerified: true,
    partsIncluded: false,
    partsNote: 'Components and any required adapters/cables are charged separately.',
    workshopPriceGbp: null,
    mobilePriceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    limitations: 'Full internal-routed frame builds or steerer cutting with press-fit work may require the workshop.',
    sortOrder: 12,
    isActive: true,
  },
  {
    id: 'svc-new-bike-assembly',
    categoryId: 'cat-ebike-assembly',
    categorySlug: 'ebike-assembly',
    slug: 'new-bicycle-assembly',
    name: 'New Bicycle Assembly (PDI)',
    shortDescription: 'Full assembly and safety pre-delivery inspection for boxed or direct-to-rider bikes.',
    symptomsOrReasons: 'Bought a bike online or boxed and want it safely assembled, indexed, and torqued.',
    workInvolves: 'Unboxing, frame inspection, cockpit/wheel/drivetrain assembly, brake alignment, gear indexing, torque verification, and safety sign-off.',
    supportedBikeTypes: ['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike', 'kids'],
    operationMode: 'both',
    workshopCapabilityVerified: true,
    mobileCapabilityVerified: true,
    partsIncluded: false,
    partsNote: 'Packaging disposal and any missing manufacturer hardware noted on inspection.',
    workshopPriceGbp: null,
    mobilePriceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    limitations: null,
    sortOrder: 13,
    isActive: true,
  },
  {
    id: 'svc-safety-inspection',
    categoryId: 'cat-ebike-assembly',
    categorySlug: 'ebike-assembly',
    slug: 'bicycle-safety-inspections',
    name: 'Bicycle Safety Inspections (M-Check)',
    shortDescription: 'Comprehensive mechanical safety check for peace of mind before riding or buying.',
    symptomsOrReasons: 'Bike has been stored for a long time, after a crash, or before a sportive/trail trip.',
    workInvolves: 'Full M-check across frame, fork, wheels, tyres, brakes, drivetrain, and critical fastener torque.',
    supportedBikeTypes: ['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike', 'kids'],
    operationMode: 'both',
    workshopCapabilityVerified: true,
    mobileCapabilityVerified: true,
    partsIncluded: false,
    partsNote: 'Inspection labour only; remedial work is quoted separately.',
    workshopPriceGbp: null,
    mobilePriceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    limitations: null,
    sortOrder: 14,
    isActive: true,
  },
  {
    id: 'svc-diagnostics',
    categoryId: 'cat-bearings-chassis',
    categorySlug: 'bearings-chassis',
    slug: 'general-mechanical-diagnostics',
    name: 'General Mechanical Diagnostics',
    shortDescription: 'Structured troubleshooting for persistent creaks, clicks, handling issues, or wear.',
    symptomsOrReasons: 'Mystery creak under load, intermittent shifting fault, or vibration under braking.',
    workInvolves: 'Systematic isolation of drivetrain, cockpit, bottom bracket, wheel, and suspension interfaces with written findings.',
    supportedBikeTypes: ['mtb', 'emtb', 'road', 'gravel', 'hybrid', 'ebike'],
    operationMode: 'both',
    workshopCapabilityVerified: true,
    mobileCapabilityVerified: true,
    partsIncluded: false,
    partsNote: 'Diagnostic assessment only; repair work is quoted once root cause is identified.',
    workshopPriceGbp: null,
    mobilePriceGbp: null,
    isPriceConfirmed: false,
    estimatedDurationMinutes: null,
    isDurationConfirmed: false,
    limitations: null,
    sortOrder: 15,
    isActive: true,
  },
]

function mapPlanRow(row: any): ServicePlan {
  return {
    id: String(row.id),
    slug: String(row.slug),
    tierCode: row.tier_code as PlanTierCode,
    channel: row.channel as ServiceChannel,
    name: String(row.name),
    tagline: String(row.tagline),
    intendedCustomer: String(row.intended_customer),
    recommendedFrequency: String(row.recommended_frequency),
    priceGbp: row.price_gbp !== null && row.price_gbp !== undefined ? Number(row.price_gbp) : null,
    isPriceConfirmed: Boolean(row.is_price_confirmed),
    estimatedDurationMinutes:
      row.estimated_duration_minutes !== null && row.estimated_duration_minutes !== undefined
        ? Number(row.estimated_duration_minutes)
        : null,
    isDurationConfirmed: Boolean(row.is_duration_confirmed),
    workshopCapabilityVerified: Boolean(row.workshop_capability_verified),
    inclusions: Array.isArray(row.inclusions_json) ? row.inclusions_json.map(String) : [],
    exclusions: Array.isArray(row.exclusions_json) ? row.exclusions_json.map(String) : [],
    labourNote: String(row.labour_note ?? ''),
    sortOrder: Number(row.sort_order ?? 0),
    isActive: Boolean(row.is_active),
  }
}

function mapCatalogRow(row: any): ServiceCatalogItem {
  const cat = Array.isArray(row.service_categories) ? row.service_categories[0] : row.service_categories
  return {
    id: String(row.id),
    categoryId: row.category_id ? String(row.category_id) : null,
    categorySlug: cat?.slug ? String(cat.slug) : null,
    slug: String(row.slug),
    name: String(row.name),
    shortDescription: String(row.short_description),
    symptomsOrReasons: String(row.symptoms_or_reasons ?? ''),
    workInvolves: String(row.work_involved),
    supportedBikeTypes: Array.isArray(row.supported_bike_types) ? row.supported_bike_types.map(String) : [],
    operationMode: row.operation_mode as OperationMode,
    workshopCapabilityVerified: Boolean(row.workshop_capability_verified),
    mobileCapabilityVerified: Boolean(row.mobile_capability_verified),
    partsIncluded: Boolean(row.parts_included),
    partsNote: String(row.parts_note ?? ''),
    workshopPriceGbp:
      row.workshop_price_gbp !== null && row.workshop_price_gbp !== undefined
        ? Number(row.workshop_price_gbp)
        : null,
    mobilePriceGbp:
      row.mobile_price_gbp !== null && row.mobile_price_gbp !== undefined
        ? Number(row.mobile_price_gbp)
        : null,
    isPriceConfirmed: Boolean(row.is_price_confirmed),
    estimatedDurationMinutes:
      row.estimated_duration_minutes !== null && row.estimated_duration_minutes !== undefined
        ? Number(row.estimated_duration_minutes)
        : null,
    isDurationConfirmed: Boolean(row.is_duration_confirmed),
    limitations: row.limitations ? String(row.limitations) : null,
    sortOrder: Number(row.sort_order ?? 0),
    isActive: Boolean(row.is_active),
  }
}

export async function getServiceCategories(): Promise<ServiceCategory[]> {
  const db = createSupabaseServiceClient()
  if (!db) return BASELINE_SERVICE_CATEGORIES

  const { data, error } = await db
    .from('service_categories')
    .select('id, slug, name, description, sort_order, is_active')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })

  if (error || !data || data.length === 0) {
    return BASELINE_SERVICE_CATEGORIES
  }

  return data.map((r: any) => ({
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    description: r.description ? String(r.description) : null,
    sortOrder: Number(r.sort_order ?? 0),
    isActive: Boolean(r.is_active),
  }))
}

export async function getServicePlans(channel?: ServiceChannel): Promise<ServicePlan[]> {
  const db = createSupabaseServiceClient()
  if (!db) {
    return channel
      ? BASELINE_SERVICE_PLANS.filter((p) => p.channel === channel)
      : BASELINE_SERVICE_PLANS
  }

  let query = db
    .from('service_plans')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })

  if (channel) {
    query = query.eq('channel', channel)
  }

  const { data, error } = await query
  if (error || !data || data.length === 0) {
    return channel
      ? BASELINE_SERVICE_PLANS.filter((p) => p.channel === channel)
      : BASELINE_SERVICE_PLANS
  }

  return data.map(mapPlanRow)
}

export async function getServiceCatalog(options?: {
  operationMode?: OperationMode | 'mobile_capable'
}): Promise<ServiceCatalogItem[]> {
  const db = createSupabaseServiceClient()
  let items: ServiceCatalogItem[] = BASELINE_SERVICE_CATALOG

  if (db) {
    const { data, error } = await db
      .from('service_catalog')
      .select('*, service_categories ( slug, name )')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })

    if (!error && data && data.length > 0) {
      items = data.map(mapCatalogRow)
    }
  }

  if (options?.operationMode === 'mobile_capable') {
    return items.filter(
      (i) => (i.operationMode === 'mobile_only' || i.operationMode === 'both') && i.mobileCapabilityVerified
    )
  }
  if (options?.operationMode) {
    return items.filter((i) => i.operationMode === options.operationMode)
  }
  return items
}

export function formatServicePrice(priceGbp: number | null, isPriceConfirmed: boolean): string {
  if (!isPriceConfirmed || priceGbp === null || Number.isNaN(priceGbp)) {
    return 'Quote on confirmation'
  }
  return `£${priceGbp.toFixed(2)}`
}

export function formatServiceDuration(minutes: number | null, isDurationConfirmed: boolean): string {
  if (!isDurationConfirmed || minutes === null || minutes <= 0) {
    return 'Confirmed upon booking review'
  }
  if (minutes < 60) return `${minutes} mins`
  const hrs = Math.floor(minutes / 60)
  const rem = minutes % 60
  return rem === 0 ? `${hrs} hr${hrs > 1 ? 's' : ''}` : `${hrs} hr${hrs > 1 ? 's' : ''} ${rem} mins`
}
