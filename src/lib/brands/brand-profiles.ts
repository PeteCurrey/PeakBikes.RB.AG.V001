export type BrandKind = 'manufacturer' | 'house' | 'flagship'
export type BrandVisualTheme = 'light' | 'dark' | 'editorial'
export type BrandPriorityTier = 'P1' | 'P2' | 'P3'

export interface BrandPalette {
  primary: string
  accent: string
  surface: string
  text: string
}

export interface BrandFaqItem {
  question: string
  answer: string
}

export interface BrandEditorialContent {
  summary: string
  knownFor: string
  buyingGuidance: string
  compatibilityNotes: string[]
  keyFamilies: string[]
  workshopNote: string
}

export interface BrandProfileFallback {
  slug: string
  brandKind: BrandKind
  priorityTier: BrandPriorityTier
  visualTheme: BrandVisualTheme
  palette: BrandPalette
  tagline: string
  websiteUrl: string
  disciplines: string[]
  editorial: BrandEditorialContent
  faqs: BrandFaqItem[]
  seoTitle: string
  seoDescription: string
  editorialQualityApproved: boolean
}

export const BRAND_PROFILES: Record<string, BrandProfileFallback> = {
  fox: {
    slug: 'fox',
    brandKind: 'manufacturer',
    priorityTier: 'P1',
    visualTheme: 'dark',
    palette: { primary: '#17191B', accent: '#FF5000', surface: '#1F2225', text: '#FFFFFF' },
    tagline: 'Race-proven MTB helmets, D3O protection & trail apparel',
    websiteUrl: 'https://www.foxracing.com',
    disciplines: ['Enduro', 'Downhill', 'Trail'],
    editorial: {
      summary:
        'Fox Racing equips mountain bikers with gravity-focused helmets, D3O impact armour, and abrasion-resistant trail apparel tested across World Cup downhill and enduro stages.',
      knownFor:
        'Proframe RS and Speedframe Pro MIPS helmets, Defend Kevlar trail trousers, Ranger Drirelease jerseys, and Launch Pro D3O knee protection.',
      buyingGuidance:
        'Choose Proframe RS MIPS for breathable full-face enduro coverage or Speedframe Pro MIPS for open-face trail riding. Pair Defend trousers with Launch Pro D3O pads for wet Peak District gritstone.',
      compatibilityNotes: [
        'Proframe RS and Speedframe Pro helmets integrate with 100% and Fox MTB goggles.',
        'D3O inserts in Launch Pro guards and Defend gloves are removable for washing.',
      ],
      keyFamilies: ['Proframe RS', 'Speedframe Pro', 'Defend', 'Ranger', 'Launch Pro D3O', 'Titan Sport'],
      workshopNote:
        'Helmet crash-replacement guidance and pad sizing advice available in our Chesterfield showroom.',
    },
    faqs: [
      {
        question: 'What is the difference between Fox Proframe RS and Speedframe Pro?',
        answer:
          'The Proframe RS is a downhill-certified full-face enduro helmet with a BOA fit system and MIPS Integra Split, whereas the Speedframe Pro is an open-face trail helmet with MIPS and a Fidlock buckle.',
      },
      {
        question: 'Can I wear Fox Launch Pro D3O knee pads under Defend pants?',
        answer:
          'Yes. Fox Defend trail pants are tailored with articulated knees designed to accommodate low-profile D3O trail knee guards.',
      },
    ],
    seoTitle: 'Fox Racing MTB Helmets, Protection & Trail Kit | Peak Bikes',
    seoDescription:
      'Shop Fox Racing mountain bike helmets, D3O knee guards, Defend pants, and Ranger jerseys at Peak Bikes with UK dispatch and Chesterfield workshop support.',
    editorialQualityApproved: true,
  },
  'peak-bikes': {
    slug: 'peak-bikes',
    brandKind: 'house',
    priorityTier: 'P1',
    visualTheme: 'editorial',
    palette: { primary: '#17191B', accent: '#4A6B4E', surface: '#F7F7F5', text: '#17191B' },
    tagline: 'Peak Bikes house range — engineered in Chesterfield for UK trails',
    websiteUrl: 'https://peakbikes.co.uk',
    disciplines: ['Enduro', 'Electric MTB', 'Downhill', 'Trail', 'Dirt Jump', 'Youth'],
    editorial: {
      summary:
        'Peak Bikes designs complete mountain and electric mountain bikes specified with proven Shimano, SRAM, Fox, RockShox, DT Swiss, and Maxxis hardware, built and PDI-checked by our Cytech-qualified Chesterfield workshop.',
      knownFor:
        'Peak Summit Drive e-MTB (Shimano EP801 85Nm), Peak Enduro Carbon Pro 29, Peak Gravity DH-9 Factory, and Peak Trail Scout hardtails.',
      buyingGuidance:
        'Select the Trail Scout 29 for responsive hardtail mileage, the Enduro Carbon Pro 29 for alpine and Peak District descents, or the Summit Drive e-MTB for 85Nm assisted climbing.',
      compatibilityNotes: [
        'All adult Peak full-suspension and hardtail frames use Boost 148x12mm rear spacing.',
        'Every complete bike undergoes a full pre-delivery inspection (PDI) before dispatch or collection.',
      ],
      keyFamilies: ['Summit Drive e-MTB', 'Enduro Carbon Pro 29', 'Gravity DH-9', 'Trail Scout 29', 'Slopestyle DJ-26', 'Junior Trail 24'],
      workshopNote:
        'Backed by our Chesterfield workshop and Peak Mobile Bike Shop for ongoing suspension and drivetrain servicing.',
    },
    faqs: [
      {
        question: 'Are Peak Bikes delivered built and safety-checked?',
        answer:
          'Yes. Every Peak Bikes complete bicycle receives a full Cytech workshop pre-delivery inspection (PDI) before dispatch or showroom collection.',
      },
      {
        question: 'What motor powers the Peak Summit Drive e-MTB?',
        answer:
          'The Peak Summit Drive e-MTB uses a Shimano EP801 250W motor delivering 85Nm of peak torque paired with a 720Wh integrated battery.',
      },
    ],
    seoTitle: 'Peak Bikes MTB & Electric Mountain Bikes | Chesterfield Workshop',
    seoDescription:
      'Explore Peak Bikes complete mountain bikes, e-MTBs, hardtails, and youth bikes, built and PDI-inspected by our Chesterfield workshop.',
    editorialQualityApproved: true,
  },
  endura: {
    slug: 'endura',
    brandKind: 'manufacturer',
    priorityTier: 'P1',
    visualTheme: 'dark',
    palette: { primary: '#102A43', accent: '#1B4F9E', surface: '#17191B', text: '#FFFFFF' },
    tagline: 'Scottish-engineered waterproof trail shells & Merino layers',
    websiteUrl: 'https://www.endurasport.com',
    disciplines: ['Trail', 'Enduro', 'All-Weather MTB'],
    editorial: {
      summary:
        'Born in Scotland, Endura builds high-breathability waterproof shells and thermal base layers engineered specifically for relentless British rain, mud, and wind.',
      knownFor:
        'The award-winning MT500 Waterproof Jacket II with ExoShell40DR fabric and BaaBaa Merino winter base layers.',
      buyingGuidance:
        'Pair the MT500 Waterproof Jacket II with a BaaBaa Merino base layer for cold, wet Peak District winter loops without overheating on steep climbs.',
      compatibilityNotes: [
        'MT500 Jacket II features a helmet-compatible hood and backpack-friendly shoulder panels.',
        'Reproof with PFC-free wash-in or spray-on DWR treatments after muddy rides.',
      ],
      keyFamilies: ['MT500', 'SingleTrack', 'Hummvee', 'BaaBaa Merino'],
      workshopNote:
        'Our Chesterfield team rides MT500 kit year-round across Peak District grit and limestone.',
    },
    faqs: [
      {
        question: 'How waterproof is the Endura MT500 Waterproof Jacket II?',
        answer:
          'The MT500 Waterproof Jacket II uses ExoShell40DR 3-layer fabric rated for heavy, sustained UK downpours while maintaining high breathability and underarm vents.',
      },
    ],
    seoTitle: 'Endura MTB Waterproof Jackets & Merino Layers | Peak Bikes',
    seoDescription:
      'Shop Endura MT500 waterproof MTB jackets and BaaBaa Merino base layers at Peak Bikes, engineered in Scotland for UK trail riding.',
    editorialQualityApproved: true,
  },
  peatys: {
    slug: 'peatys',
    brandKind: 'manufacturer',
    priorityTier: 'P1',
    visualTheme: 'dark',
    palette: { primary: '#141A16', accent: '#22C55E', surface: '#17191B', text: '#FFFFFF' },
    tagline: 'Sheffield-born tubeless sealants & biodegradable bike care',
    websiteUrl: 'https://peatys.co.uk',
    disciplines: ['Trail', 'Enduro', 'Downhill', 'Gravel', 'Workshop'],
    editorial: {
      summary:
        'Founded in Sheffield by downhill World Champion Steve Peat, Peaty’s develops high-performance biodegradable bike cleaners, degreasers, and Holeshot BioFibre tubeless conversion kits.',
      knownFor:
        'LoamFoam biodegradable bike cleaner, Holeshot BioFibre tubeless sealant, and precision anodised tubeless valves.',
      buyingGuidance:
        'Use the Holeshot Complete Tubeless Conversion Kit when setting up new Maxxis or DT Swiss wheels, and keep LoamFoam on hand for post-ride mud removal without harming seals or brake pads.',
      compatibilityNotes: [
        'Peaty’s Holeshot BioFibre sealant is ammonia-free and safe for alloy and carbon rims.',
        'LoamFoam is safe on anodised parts, carbon frames, and disc brake rotors when rinsed cleanly.',
      ],
      keyFamilies: ['LoamFoam', 'Holeshot Tubeless', 'LinkLube', 'Bog Brush'],
      workshopNote:
        'Used daily in our Chesterfield workshop and Peak Mobile Bike Shop vans.',
    },
    faqs: [
      {
        question: 'Is Peaty’s Holeshot sealant compatible with CO2 inflators?',
        answer:
          'Peaty’s Holeshot BioFibre sealant is formulated to remain stable with CO2 inflation when seated correctly, though topping up via the valve core after seating is good practice.',
      },
    ],
    seoTitle: "Peaty's Bike Cleaner & Holeshot Tubeless Kits | Peak Bikes",
    seoDescription:
      "Shop Sheffield-born Peaty's LoamFoam bike cleaner and Holeshot tubeless conversion kits at Peak Bikes.",
    editorialQualityApproved: true,
  },
  shimano: {
    slug: 'shimano',
    brandKind: 'manufacturer',
    priorityTier: 'P1',
    visualTheme: 'light',
    palette: { primary: '#003C71', accent: '#0066B3', surface: '#F4F7FA', text: '#17191B' },
    tagline: 'Japanese drivetrain & 4-piston hydraulic braking precision',
    websiteUrl: 'https://www.shimano.com',
    disciplines: ['Enduro', 'Trail', 'Cross-Country', 'Electric MTB'],
    editorial: {
      summary:
        'Shimano sets the global benchmark for durable mountain bike drivetrains, Ice-Tech 4-piston hydraulic disc brakes, and e-MTB drive systems like the EP801.',
      knownFor:
        'Deore XT M8100/M8120 12-speed groupsets, 4-piston Servo-Wave brakesets, XTR race components, and EP801 85Nm e-MTB motors.',
      buyingGuidance:
        'Upgrade to Shimano Deore XT M8120 4-piston brakes for consistent lever feel on long, steep descents. Match with Ice-Tech rotors and genuine Shimano mineral oil bleeds.',
      compatibilityNotes: [
        'Uses Shimano hydraulic mineral oil only — never DOT brake fluid.',
        'I-SPEC EV brake levers mount directly to compatible Shimano 12-speed shifters for a clean cockpit.',
      ],
      keyFamilies: ['Deore XT', 'XTR', 'SLX', 'Saint', 'EP801'],
      workshopNote:
        'Full Shimano hydraulic brake bleeding, pad replacement, and EP801 diagnostics available in our Chesterfield workshop.',
    },
    faqs: [
      {
        question: 'What brake fluid do Shimano Deore XT M8120 brakes use?',
        answer:
          'All Shimano hydraulic disc brakes use Shimano genuine mineral oil, never DOT 4 or DOT 5.1 fluid.',
      },
    ],
    seoTitle: 'Shimano MTB Brakes & Drivetrain Components | Peak Bikes',
    seoDescription:
      'Shop Shimano Deore XT M8120 4-piston hydraulic disc brakes and MTB components at Peak Bikes with UK workshop fitting.',
    editorialQualityApproved: true,
  },
  sram: {
    slug: 'sram',
    brandKind: 'manufacturer',
    priorityTier: 'P1',
    visualTheme: 'dark',
    palette: { primary: '#17191B', accent: '#E1001A', surface: '#1E1E1E', text: '#FFFFFF' },
    tagline: 'Wireless Eagle AXS Transmission & gravity braking systems',
    websiteUrl: 'https://www.sram.com',
    disciplines: ['Enduro', 'Trail', 'Cross-Country', 'Downhill', 'Electric MTB'],
    editorial: {
      summary:
        'SRAM leads wireless mountain bike shifting with Eagle AXS Transmission — hangerless direct-mount derailleurs engineered to shift cleanly under full pedalling load.',
      knownFor:
        'XX, X0, and GX Eagle AXS Transmission groupsets, Pod electronic controllers, and Maven / Code stealth brakes.',
      buyingGuidance:
        'Before ordering an Eagle Transmission groupset, confirm your frame uses the Universal Derailleur Hanger (UDH) interface, which Transmission mounts directly to.',
      compatibilityNotes: [
        'Eagle Transmission (T-Type) derailleurs require a UDH-compatible frame.',
        'T-Type Flattop chains and cassettes are designed as a unified system and should not be mixed with legacy Eagle parts.',
      ],
      keyFamilies: ['XX Eagle AXS Transmission', 'X0 Transmission', 'GX Eagle AXS', 'Maven', 'Code'],
      workshopNote:
        'Our workshop checks UDH frame alignment, chain sizing, and AXS firmware updates prior to handover.',
    },
    faqs: [
      {
        question: 'Does SRAM XX Eagle AXS Transmission fit any mountain bike frame?',
        answer:
          'SRAM Eagle Transmission requires a frame built to the Universal Derailleur Hanger (UDH) specification, as the derailleur mounts directly around the rear axle.',
      },
    ],
    seoTitle: 'SRAM Eagle AXS Transmission & MTB Components | Peak Bikes',
    seoDescription:
      'Shop SRAM XX Eagle AXS Transmission wireless MTB groupsets at Peak Bikes with UDH compatibility advice and workshop installation.',
    editorialQualityApproved: true,
  },
  rockshox: {
    slug: 'rockshox',
    brandKind: 'manufacturer',
    priorityTier: 'P1',
    visualTheme: 'dark',
    palette: { primary: '#17191B', accent: '#E30613', surface: '#1C1D20', text: '#FFFFFF' },
    tagline: 'Charger-damped suspension forks, coil shocks & AXS droppers',
    websiteUrl: 'https://www.sram.com/en/rockshox',
    disciplines: ['Enduro', 'Downhill', 'Trail', 'Cross-Country'],
    editorial: {
      summary:
        'RockShox builds World Cup-winning suspension forks, rear shocks, and Reverb AXS dropper posts designed for predictable mid-stroke support and straightforward serviceability.',
      knownFor:
        'ZEB Ultimate, Lyrik, Pike, Super Deluxe Ultimate Coil & Air shocks, and Reverb AXS.',
      buyingGuidance:
        'Verify your frame’s exact eye-to-eye and stroke dimensions (e.g., 230x65mm) and mounting hardware before selecting a Super Deluxe Ultimate Coil shock, and pair with a spring rate matched to your riding weight.',
      compatibilityNotes: [
        'Metric shock sizing must match your frame manufacturer specification exactly.',
        'Spring rate selection depends on rider weight and frame leverage ratio.',
      ],
      keyFamilies: ['ZEB Ultimate', 'Lyrik', 'Pike', 'Super Deluxe Ultimate', 'Reverb AXS'],
      workshopNote:
        'Peak Bikes Chesterfield performs 50-hour and 200-hour RockShox suspension servicing and spring swaps.',
    },
    faqs: [
      {
        question: 'How do I check if a RockShox Super Deluxe Coil fits my frame?',
        answer:
          'Check your frame’s required eye-to-eye length, stroke length, and eyelet mounting hardware, and confirm your frame kinematic curve works with a linear coil spring.',
      },
    ],
    seoTitle: 'RockShox MTB Suspension Forks & Rear Shocks | Peak Bikes',
    seoDescription:
      'Shop RockShox Super Deluxe Ultimate Coil shocks and suspension components at Peak Bikes with Chesterfield workshop servicing.',
    editorialQualityApproved: true,
  },
  maxxis: {
    slug: 'maxxis',
    brandKind: 'manufacturer',
    priorityTier: 'P1',
    visualTheme: 'dark',
    palette: { primary: '#17191B', accent: '#FF6B00', surface: '#1B1B1B', text: '#FFFFFF' },
    tagline: 'World Cup benchmark MTB tyres — 3C MaxxGrip, EXO+ & DoubleDown',
    websiteUrl: 'https://www.maxxis.com',
    disciplines: ['Enduro', 'Downhill', 'Trail', 'Cross-Country'],
    editorial: {
      summary:
        'Maxxis tyres are the benchmark across UK trail centres, enduro stages, and downhill tracks thanks to predictable cornering knobs and purpose-built rubber compounds.',
      knownFor:
        'Assegai, Minion DHR II, Minion DHF, and Dissector tyres in 3C MaxxGrip, 3C MaxxTerra, EXO+, and DoubleDown casings.',
      buyingGuidance:
        'Run an Assegai 29x2.50" WT 3C MaxxGrip up front for maximum wet-root and rock grip, paired with an EXO+ or DoubleDown casing depending on how hard you hit rocky Peak District descents.',
      compatibilityNotes: [
        'Wide Trail (WT) tyres are optimised for 30mm–35mm internal rim widths such as DT Swiss EX 1700.',
        'All Tubeless Ready (TR) Maxxis tyres pair cleanly with Peaty’s Holeshot sealant.',
      ],
      keyFamilies: ['Assegai', 'Minion DHR II', 'Minion DHF', 'Dissector', 'High Roller'],
      workshopNote:
        'We stock and fit tubeless tyres with Peaty’s Holeshot sealant in our Chesterfield workshop.',
    },
    faqs: [
      {
        question: 'What does 3C MaxxGrip vs 3C MaxxTerra mean on Maxxis tyres?',
        answer:
          '3C MaxxGrip uses the softest, slowest-rebounding rubber compound for maximum traction on wet roots and rocks, making it ideal as a front tyre. 3C MaxxTerra offers a firmer, faster-rolling balance suited to rear tyres and trail riding.',
      },
    ],
    seoTitle: 'Maxxis MTB Tyres — Assegai & Minion DHR II | Peak Bikes',
    seoDescription:
      'Shop Maxxis Assegai 29x2.50 WT 3C MaxxGrip tubeless mountain bike tyres at Peak Bikes.',
    editorialQualityApproved: true,
  },
  'dt-swiss': {
    slug: 'dt-swiss',
    brandKind: 'manufacturer',
    priorityTier: 'P1',
    visualTheme: 'light',
    palette: { primary: '#17191B', accent: '#E21219', surface: '#F7F7F5', text: '#17191B' },
    tagline: 'Swiss precision wheelsets & Ratchet System hubs',
    websiteUrl: 'https://www.dtswiss.com',
    disciplines: ['Enduro', 'Trail', 'All-Mountain', 'Gravel', 'Road'],
    editorial: {
      summary:
        'DT Swiss engineers precision alloy and carbon wheelsets built around their serviceable Ratchet System freehubs for long-term reliability in demanding trail and enduro conditions.',
      knownFor:
        'EX 1700 Spline 30 enduro wheelsets, XM 1700 trail wheels, and 350 / 240 Ratchet hubs.',
      buyingGuidance:
        'The EX 1700 Spline 30 pairs a 30mm internal rim width with a 350 Ratchet 36 SL hub—ideal for 2.4"–2.6" enduro tyres. Confirm your axle standard (Boost 110x15 / 148x12) and freehub body (MicroSpline or XD).',
      compatibilityNotes: [
        '30mm internal rim width matches Maxxis Wide Trail (WT) tyres.',
        'DT Swiss Ratchet freehub bodies can be swapped tool-free between Shimano MicroSpline and SRAM XD.',
      ],
      keyFamilies: ['EX 1700 Spline', 'XM 1700 Spline', 'EXC 1501', '350 Hub', '240 Hub'],
      workshopNote:
        'Wheel truing, spoke tensioning, and Ratchet hub servicing available at Peak Bikes Chesterfield.',
    },
    faqs: [
      {
        question: 'Can I change the freehub on DT Swiss EX 1700 wheels?',
        answer:
          'Yes. DT Swiss Ratchet System hubs allow tool-free conversion between Shimano MicroSpline, SRAM XD, and HG freehub bodies.',
      },
    ],
    seoTitle: 'DT Swiss MTB Wheelsets & Ratchet Hubs | Peak Bikes',
    seoDescription:
      'Shop DT Swiss EX 1700 Spline 30 enduro wheelsets at Peak Bikes with UK workshop wheel support.',
    editorialQualityApproved: true,
  },
  hope: {
    slug: 'hope',
    brandKind: 'manufacturer',
    priorityTier: 'P2',
    visualTheme: 'dark',
    palette: { primary: '#17191B', accent: '#0099FF', surface: '#1E2124', text: '#FFFFFF' },
    tagline: 'CNC-machined in Barnoldswick, Lancashire',
    websiteUrl: 'https://www.hopetech.com',
    disciplines: ['Enduro', 'Downhill', 'Trail', 'Gravel'],
    editorial: {
      summary:
        'Hope Technology machines precision brakes, hubs, pedals, and cockpit hardware in Barnoldswick, UK, renowned for rebuildable longevity and spare-parts support.',
      knownFor: 'Hope F20/F22 flat pedals, Tech 4 V4/E4 brakes, Pro 5 hubs, and Floating Rotors.',
      buyingGuidance:
        'Hope F20 flat pedals deliver a concave CNC-machined platform with replaceable pins and sealed bearings built to outlast UK winters.',
      compatibilityNotes: ['Standard 9/16" pedal spindle thread fits all modern MTB cranks.'],
      keyFamilies: ['F20 / F22 Pedals', 'Tech 4 V4', 'Pro 5 Hubs', 'Floating Rotors'],
      workshopNote: 'Full bearing and pin replacement support in our Chesterfield workshop.',
    },
    faqs: [
      {
        question: 'Are Hope F20 pedals rebuildable?',
        answer:
          'Yes. Hope F20 pedals use replaceable pins, cartridge bearings, and Norglide bushings, with spare parts supported directly from Barnoldswick.',
      },
    ],
    seoTitle: 'Hope Technology UK CNC MTB Components | Peak Bikes',
    seoDescription:
      'Shop Hope Tech F20 CNC-machined flat MTB pedals and British-engineered components at Peak Bikes.',
    editorialQualityApproved: false,
  },
  renthal: {
    slug: 'renthal',
    brandKind: 'manufacturer',
    priorityTier: 'P2',
    visualTheme: 'dark',
    palette: { primary: '#17191B', accent: '#D4AF37', surface: '#1A1A1A', text: '#FFFFFF' },
    tagline: 'Championship-proven carbon & alloy MTB cockpits',
    websiteUrl: 'https://www.renthal.com',
    disciplines: ['Enduro', 'Downhill', 'Trail'],
    editorial: {
      summary:
        'Renthal brings decades of World Championship motocross and mountain bike cockpit engineering to ultra-durable handlebars, stems, and grips.',
      knownFor: 'Fatbar Carbon 35, Fatbar Alloy, Apex 35 stems, and Lock-On grips.',
      buyingGuidance:
        'Match your stem clamp diameter (35mm vs 31.8mm) before selecting a Fatbar Carbon 35, and choose your rise (20mm–40mm) to dial in front-end stack height.',
      compatibilityNotes: ['35mm clamp diameter requires a 35mm MTB stem such as the Renthal Apex 35.'],
      keyFamilies: ['Fatbar Carbon 35', 'Fatbar Alloy', 'Apex 35', 'Integra'],
      workshopNote: 'Precision carbon bar cutting and torque-wrench cockpit installation available in-store.',
    },
    faqs: [
      {
        question: 'Can Renthal Fatbar Carbon 35 handlebars be cut shorter?',
        answer:
          'Yes, Renthal Fatbar Carbon 35 bars include width markings and can be trimmed using a fine-tooth carbon saw guide.',
      },
    ],
    seoTitle: 'Renthal MTB Handlebars & Stems | Peak Bikes',
    seoDescription:
      'Shop Renthal Fatbar Carbon 35 handlebars and championship MTB cockpits at Peak Bikes.',
    editorialQualityApproved: false,
  },
  'five-ten': {
    slug: 'five-ten',
    brandKind: 'manufacturer',
    priorityTier: 'P2',
    visualTheme: 'dark',
    palette: { primary: '#111111', accent: '#E5E5E2', surface: '#17191B', text: '#FFFFFF' },
    tagline: 'The Stealth S1 flat pedal MTB footwear benchmark',
    websiteUrl: 'https://www.adidas.co.uk/five_ten',
    disciplines: ['Trail', 'Enduro', 'Downhill', 'Dirt Jump'],
    editorial: {
      summary:
        'Five Ten defined modern flat-pedal mountain biking with Stealth S1 dot-tread rubber, locking onto pedal pins in wet and dry UK trail conditions.',
      knownFor: 'Freerider Pro, Freerider, Impact Pro, and Hellcat.',
      buyingGuidance:
        'The Freerider Pro pairs a stiffer midsole and reinforced toe box with quick-drying synthetic uppers—ideal for aggressive trail and enduro flat-pedal riding.',
      compatibilityNotes: ['Designed for flat pedals with metal pins such as Hope F20.'],
      keyFamilies: ['Freerider Pro', 'Freerider', 'Impact Pro', 'Trailcross'],
      workshopNote: 'Pair with Hope F20 flat pedals for maximum pin-to-sole traction.',
    },
    faqs: [
      {
        question: 'What makes Five Ten Freerider Pro different from the standard Freerider?',
        answer:
          'The Freerider Pro adds a stiffer pedalling platform, impact-resistant toe box, and faster-drying synthetic upper while keeping Stealth S1 rubber.',
      },
    ],
    seoTitle: 'Five Ten Freerider Pro MTB Shoes | Peak Bikes',
    seoDescription:
      'Shop Five Ten Freerider Pro Stealth S1 flat pedal mountain bike shoes at Peak Bikes.',
    editorialQualityApproved: false,
  },
  '100-percent': {
    slug: '100-percent',
    brandKind: 'manufacturer',
    priorityTier: 'P2',
    visualTheme: 'dark',
    palette: { primary: '#17191B', accent: '#E11D48', surface: '#18181B', text: '#FFFFFF' },
    tagline: 'Ultra HD optical clarity for downhill & enduro',
    websiteUrl: 'https://www.100percent.com',
    disciplines: ['Downhill', 'Enduro', 'Trail'],
    editorial: {
      summary:
        '100% engineers high-impact MTB goggles and riding eyewear built around injection-moulded Ultra HD lenses and quick-release locking systems.',
      knownFor: 'Armega goggles, Accuri 2, Strata 2, and Speedcraft sunglasses.',
      buyingGuidance:
        'The Armega goggle uses a shatterproof Ultra HD lens with 6-point locking tabs and triple-layer sweat-managing face foam for demanding downhill runs.',
      compatibilityNotes: ['Fits full-face MTB helmets including Fox Proframe RS.'],
      keyFamilies: ['Armega', 'Accuri 2', 'Strata 2', 'Speedcraft'],
      workshopNote: 'Ask our team about clear vs contrast-enhancing lenses for woodland riding.',
    },
    faqs: [
      {
        question: 'Are 100% Armega lenses interchangeable?',
        answer:
          'Yes, Armega uses a quick-release 6-point locking tab system for swapping clear, tinted, and HiPER lenses.',
      },
    ],
    seoTitle: '100% MTB Goggles & Eyewear | Peak Bikes',
    seoDescription:
      'Shop 100% Armega Ultra HD mountain bike goggles at Peak Bikes.',
    editorialQualityApproved: false,
  },
  'exposure-lights': {
    slug: 'exposure-lights',
    brandKind: 'manufacturer',
    priorityTier: 'P2',
    visualTheme: 'dark',
    palette: { primary: '#0F172A', accent: '#38BDF8', surface: '#17191B', text: '#FFFFFF' },
    tagline: 'UK-made CNC aluminium night-riding MTB lights',
    websiteUrl: 'https://www.exposurelights.com',
    disciplines: ['Night Riding', 'Trail', 'Enduro', 'Gravel'],
    editorial: {
      summary:
        'Designed and CNC-machined in West Sussex, Exposure Lights builds self-contained, cable-free mountain bike lights with intelligent Reflex++ output management.',
      knownFor: 'Diablo MK13 helmet light, Maxx-D bar light, Six Pack, and TraceR.',
      buyingGuidance:
        'The Diablo MK13 delivers 2000 lumens in a compact helmet-mountable body—ideal paired with a wide-beam bar light for technical Peak District night rides.',
      compatibilityNotes: ['Includes helmet and handlebar mounting options with no external battery cables.'],
      keyFamilies: ['Diablo', 'Maxx-D', 'Six Pack', 'TraceR'],
      workshopNote: 'Essential kit for autumn and winter Peak District evening rides.',
    },
    faqs: [
      {
        question: 'Is the Exposure Diablo MK13 best on a helmet or handlebars?',
        answer:
          'At 2000 lumens and 120g, the Diablo MK13 excels as a helmet light to illuminate corners before your handlebars turn.',
      },
    ],
    seoTitle: 'Exposure Lights UK MTB Night Lights | Peak Bikes',
    seoDescription:
      'Shop UK-manufactured Exposure Lights Diablo MK13 2000-lumen helmet lights at Peak Bikes.',
    editorialQualityApproved: false,
  },
  evoc: {
    slug: 'evoc',
    brandKind: 'manufacturer',
    priorityTier: 'P2',
    visualTheme: 'light',
    palette: { primary: '#17191B', accent: '#F97316', surface: '#F7F7F5', text: '#17191B' },
    tagline: 'Ergonomic trail hip packs, backpacks & bike travel bags',
    websiteUrl: 'https://evocsports.com',
    disciplines: ['Trail', 'Enduro', 'Travel'],
    editorial: {
      summary:
        'EVOC designs ventilated mountain bike packs, spine-protected backpacks, and travel bags engineered to keep weight stable on steep technical descents.',
      knownFor: 'Hip Pack Pro 3L, Stage backpacks, FR Enduro Protector packs, and Bike Travel Bag.',
      buyingGuidance:
        'Choose the Hip Pack Pro 3L with 1.5L bladder to keep your back cool and unrestricted on 1–3 hour trail rides while carrying tools, spares, and hydration.',
      compatibilityNotes: ['Includes magnetic hose clip and dedicated tool organisation compartments.'],
      keyFamilies: ['Hip Pack Pro 3L', 'Stage', 'FR Enduro', 'Bike Travel Bag'],
      workshopNote: 'Pairs cleanly with Crankbrothers M19 multi-tools for self-sufficient trail rides.',
    },
    faqs: [
      {
        question: 'Does the EVOC Hip Pack Pro 3L include a hydration bladder?',
        answer: 'Yes, the Peak Bikes stocked Hip Pack Pro 3L includes a 1.5L hydration bladder.',
      },
    ],
    seoTitle: 'EVOC MTB Hip Packs & Hydration Packs | Peak Bikes',
    seoDescription:
      'Shop EVOC Hip Pack Pro 3L with 1.5L hydration bladder at Peak Bikes.',
    editorialQualityApproved: false,
  },
  rrp: {
    slug: 'rrp',
    brandKind: 'manufacturer',
    priorityTier: 'P2',
    visualTheme: 'dark',
    palette: { primary: '#17191B', accent: '#4A6B4E', surface: '#1E2124', text: '#FFFFFF' },
    tagline: 'UK-designed bolt-on mudguards & workshop bearing tools',
    websiteUrl: 'https://www.rapidracerproducts.com',
    disciplines: ['Enduro', 'Trail', 'Downhill'],
    editorial: {
      summary:
        'RapidRacerProducts (RRP) builds heavy-duty bolt-on and zip-tie mountain bike mudguards designed specifically for wet, muddy British trails.',
      knownFor: 'ProGuard Bolt-On front mudguards, EnduroGuard, and bearing press kits.',
      buyingGuidance:
        'Check your fork’s brace mounting holes (Fox, RockShox, Ohlins, Marzocchi) before choosing the ProGuard Bolt-On for rattle-free, zip-tie-free protection.',
      compatibilityNotes: ['Bolt-on mount fits compatible Fox 36/38 and RockShox ZEB/Lyrik forks via adaptor brackets.'],
      keyFamilies: ['ProGuard Bolt-On', 'ProGuard Standard', 'EnduroGuard'],
      workshopNote: 'Fitted in minutes at our Chesterfield workshop.',
    },
    faqs: [
      {
        question: 'Why choose a bolt-on ProGuard over a zip-tie mudguard?',
        answer:
          'Bolt-on mounting eliminates zip-ties against fork paintwork and provides a stiffer, cleaner fit with generous mud clearance.',
      },
    ],
    seoTitle: 'RRP ProGuard MTB Mudguards | Peak Bikes',
    seoDescription:
      'Shop RapidRacerProducts (RRP) ProGuard Bolt-On mountain bike mudguards at Peak Bikes.',
    editorialQualityApproved: false,
  },
  crankbrothers: {
    slug: 'crankbrothers',
    brandKind: 'manufacturer',
    priorityTier: 'P2',
    visualTheme: 'light',
    palette: { primary: '#17191B', accent: '#475569', surface: '#F7F7F5', text: '#17191B' },
    tagline: 'Design-led trail multi-tools, pedals & pumps',
    websiteUrl: 'https://www.crankbrothers.com',
    disciplines: ['Trail', 'Enduro', 'Gravel'],
    editorial: {
      summary:
        'Crankbrothers combines clean industrial design with trail-ready durability across multi-tools, pedals, wheelsets, and dropper posts.',
      knownFor: 'M19 multi-tools, Stamp flat pedals, Mallet clipless pedals, and Synthesis wheels.',
      buyingGuidance:
        'The M19 Trail Multi-Tool packs 19 high-tensile steel tools including an integrated chain tool and spoke wrenches inside a compact protective case.',
      compatibilityNotes: ['Chain tool supports 8/9/10/11/12-speed chains.'],
      keyFamilies: ['M19 Multi-Tool', 'Stamp', 'Mallet', 'Synthesis'],
      workshopNote: 'A reliable trailside companion for every Peak District ride.',
    },
    faqs: [
      {
        question: 'Does the Crankbrothers M19 include a chain breaker?',
        answer: 'Yes, the M19 includes an integrated chain tool compatible with 8-to-12-speed chains.',
      },
    ],
    seoTitle: 'Crankbrothers Trail Tools & MTB Hardware | Peak Bikes',
    seoDescription:
      'Shop Crankbrothers M19 trail multi-tools and MTB components at Peak Bikes.',
    editorialQualityApproved: false,
  },
  'santa-cruz': {
    slug: 'santa-cruz',
    brandKind: 'manufacturer',
    priorityTier: 'P3',
    visualTheme: 'dark',
    palette: { primary: '#17191B', accent: '#FF4D00', surface: '#17191B', text: '#FFFFFF' },
    tagline: 'California VPP mountain bike heritage — catalogue pending',
    websiteUrl: 'https://www.santacruzbikes.com',
    disciplines: ['Enduro', 'Trail', 'Downhill', 'Electric MTB'],
    editorial: {
      summary:
        'Santa Cruz Bicycles is renowned for VPP virtual-pivot suspension platforms. Peak Bikes currently holds zero live Santa Cruz SKUs in stock; this listing remains non-indexable until genuine stock is added.',
      knownFor: 'Bronson, Hightower, Megatower, Nomad, and Heckler.',
      buyingGuidance: 'Contact our Chesterfield workshop for current frame and bike availability enquiries.',
      compatibilityNotes: [],
      keyFamilies: ['Hightower', 'Bronson', 'Megatower', 'Nomad'],
      workshopNote: 'Workshop servicing available for existing Santa Cruz VPP owners.',
    },
    faqs: [],
    seoTitle: 'Santa Cruz Mountain Bikes | Peak Bikes',
    seoDescription: 'Santa Cruz Bicycles brand information at Peak Bikes.',
    editorialQualityApproved: false,
  },
}

export function getBrandProfileFallback(slug: string): BrandProfileFallback | null {
  return BRAND_PROFILES[slug] || null
}
