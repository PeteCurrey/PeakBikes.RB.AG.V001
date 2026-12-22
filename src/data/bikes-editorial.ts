export type BikeCategorySlug = 'mountain' | 'road' | 'gravel' | 'electric' | 'kids'

export interface EditorialSubcategory {
  slug: string
  title: string
  eyebrow: string
  description: string
  href: string
  image: string
  imageAlt: string
  specs?: string
}

export interface EditorialBuyingPillar {
  number: string
  title: string
  summary: string
  detail: string
  linkLabel?: string
  linkHref?: string
}

export interface EditorialGuideLink {
  eyebrow: string
  title: string
  description: string
  href: string
  cta: string
}

export interface BikeCategoryConfig {
  slug: BikeCategorySlug
  name: string
  navLabel: string
  heroEyebrow: string
  heroHeadline: string
  heroCopy: string
  heroImage: string
  heroImageAlt: string
  cardDescription: string
  cardImage: string
  cardImageAlt: string
  editorialIntro: {
    eyebrow: string
    heading: string
    lead: string
    body: string
    highlights: { label: string; value: string }[]
  }
  subcategories: EditorialSubcategory[]
  featuredSlugs: string[]
  catalogueHref: string
  catalogueCta: string
  emptyCatalogueNotice?: {
    eyebrow: string
    heading: string
    body: string
    primaryCta: { label: string; href: string }
    secondaryCta: { label: string; href: string }
  }
  brandIds: string[]
  buyingGuide: {
    eyebrow: string
    heading: string
    intro: string
    pillars: EditorialBuyingPillar[]
  }
  editorialLinks: EditorialGuideLink[]
  seo: {
    title: string
    description: string
    canonical: string
  }
}

export const BIKE_CATEGORY_ORDER: BikeCategorySlug[] = [
  'mountain',
  'road',
  'gravel',
  'electric',
  'kids',
]

export const BIKE_CATEGORIES: Record<BikeCategorySlug, BikeCategoryConfig> = {
  mountain: {
    slug: 'mountain',
    name: 'Mountain Bikes',
    navLabel: 'Mountain Bikes',
    heroEyebrow: 'Peak Bikes · Off-Road Division',
    heroHeadline: 'BUILT FOR THE TRAILS.',
    heroCopy:
      'Discover mountain bikes engineered to take on everything from flowing singletrack to the most demanding descents.',
    heroImage: '/peak-bikes-hero.png',
    heroImageAlt: 'Rider descending technical mountain singletrack on a Peak Bikes mountain bike',
    cardDescription:
      'Full-suspension enduro machines, responsive trail hardtails, and World Cup-inspired gravity rigs.',
    cardImage: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=1200&q=80',
    cardImageAlt: 'Peak Bikes mountain bike on alpine trail',
    editorialIntro: {
      eyebrow: 'Trail & Gravity Engineering',
      heading: 'Every frame dialled by Cytech-certified mechanics before it leaves our workshop.',
      lead: 'From 140mm UK trail hardtails to 200mm dual-crown downhill chassis, our mountain bike line-up is specced for real terrain — not showroom floors.',
      body: 'Every Peak Bikes mountain build ships after a 42-point Pre-Delivery Inspection, baseline suspension sag setup, and torque-checked cockpit assembly. Pair Fox Factory and RockShox Ultimate suspension with proven Maxxis rubber and 4-piston braking.',
      highlights: [
        { label: 'Travel Range', value: '100mm – 200mm' },
        { label: 'Wheel Formats', value: '29" & Mullet (29/27.5")' },
        { label: 'Workshop Check', value: '42-Point Cytech PDI' },
      ],
    },
    subcategories: [
      {
        slug: 'full-suspension',
        title: 'Full Suspension',
        eyebrow: '160mm Enduro & All-Mountain',
        description:
          'High-modulus carbon and alloy linkage platforms built to carry speed through root gardens, rock slabs, and steep alpine chutes.',
        href: '/bikes/full-suspension',
        image: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=900&q=80',
        imageAlt: 'Full suspension enduro mountain bike',
        specs: '160mm Travel · 29" Wheels',
      },
      {
        slug: 'hardtail',
        title: 'Hardtail',
        eyebrow: '140mm Trail Precision',
        description:
          'Direct power transfer, progressive slack head angles, and low-maintenance reliability for year-round UK singletrack.',
        href: '/bikes/hardtail',
        image: 'https://images.unsplash.com/photo-1544191696-102dbdaeeaa0?w=900&q=80',
        imageAlt: 'Hardtail trail mountain bike',
        specs: '140mm Travel · 29" Wheels',
      },
      {
        slug: 'downhill',
        title: 'Downhill & Gravity',
        eyebrow: '200mm Dual-Crown',
        description:
          'Long, low, and planted. Engineered for bike-park laps, uplift days, and timed gravity runs.',
        href: '/bikes/downhill',
        image: 'https://images.unsplash.com/photo-1541625602330-2277a4c46182?w=900&q=80',
        imageAlt: 'Downhill gravity mountain bike',
        specs: '200mm Travel · Mullet',
      },
      {
        slug: 'dirt-jump',
        title: 'Dirt Jump & Pumptrack',
        eyebrow: '26" Compact Alloy',
        description:
          'Snappy chainstays and 100mm air forks built for pumptracks, skateparks, and big-line dirt jumps.',
        href: '/bikes/dirt-jump',
        image: 'https://images.unsplash.com/photo-1576435728678-68d0fbf94e91?w=900&q=80',
        imageAlt: 'Dirt jump mountain bike',
        specs: '100mm Travel · 26" Wheels',
      },
      {
        slug: 'electric',
        title: 'Electric Mountain Bikes',
        eyebrow: '85Nm High-Torque e-MTB',
        description:
          'Shimano EP801 pedal-assist power paired with 720Wh batteries and 170mm enduro travel.',
        href: '/bikes/electric',
        image: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=900&q=80',
        imageAlt: 'Electric mountain bike',
        specs: '170mm Travel · 720Wh',
      },
      {
        slug: 'kids',
        title: 'Youth & Junior MTBs',
        eyebrow: '24" Trail Progression',
        description:
          'Proportional alloy geometry, 100mm trail forks, and hydraulic disc brakes for young riders.',
        href: '/bikes/kids',
        image: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=900&q=80',
        imageAlt: 'Youth trail mountain bike',
        specs: '100mm Travel · 24" Wheels',
      },
    ],
    featuredSlugs: [
      'enduro-carbon-pro-29',
      'gravity-dh-9-factory',
      'trail-scout-hardtail-29',
      'summit-drive-e-mtb',
    ],
    catalogueHref: '/bikes/all?cat=bikes',
    catalogueCta: 'View All Mountain Bikes',
    brandIds: ['peak-bikes', 'fox', 'rockshox', 'shimano', 'sram', 'dt-swiss', 'maxxis', 'renthal'],
    buyingGuide: {
      eyebrow: 'Mountain Bike Buying Guide',
      heading: 'Choosing the right travel, wheel size, and chassis.',
      intro:
        'Start with the trails you ride most often. Match suspension travel and head angle to your terrain before dialling in frame size.',
      pillars: [
        {
          number: '01',
          title: 'Suspension Travel & Platform',
          summary: '140mm Hardtail vs 160mm Enduro vs 200mm DH',
          detail:
            'A 140mm trail hardtail rewards efficiency and feedback on rolling singletrack. Step up to 160mm full suspension for steep enduro stages, or 200mm dual-crown for dedicated uplift and bike-park riding.',
        },
        {
          number: '02',
          title: '29" vs Mullet (29/27.5")',
          summary: 'Rollover speed or rear-end agility',
          detail:
            'Full 29" wheels carry momentum effortlessly over rough ground. Mullet setups pair a 29" front wheel for tracking precision with a 27.5" rear for tighter cornering and extra clearance on steep chutes.',
        },
        {
          number: '03',
          title: 'Carbon vs Hydroformed Alloy',
          summary: 'Weight savings vs rugged durability',
          detail:
            'High-modulus carbon monocoque frames shave weight and sharpen acceleration for long climbs. Hydroformed 6061-T6 alloy delivers dependable strength and value for hard-charging trail and gravity builds.',
        },
        {
          number: '04',
          title: 'Reach, Stack & Frame Sizing',
          summary: 'Dial in your cockpit fit',
          detail:
            'Modern trail geometry relies on reach and seat-tube angle rather than old-school top-tube measurements. Check our sizing guide before ordering.',
          linkLabel: 'Read Sizing & Geometry Guide',
          linkHref: '/info/advice',
        },
      ],
    },
    editorialLinks: [
      {
        eyebrow: 'Technical Resource',
        title: 'MTB Sizing & Geometry Guide',
        description:
          'Understand reach, stack, head tube angles, and how to match frame size to your height and discipline.',
        href: '/info/advice',
        cta: 'Read Sizing Guide',
      },
      {
        eyebrow: 'Workshop Standard',
        title: '42-Point Cytech Pre-Delivery Inspection',
        description:
          'See how every mountain bike is assembled, torque-checked, and boxed in our UK workshop prior to dispatch.',
        href: '/info/help',
        cta: 'Explore Workshop Guarantee',
      },
      {
        eyebrow: 'Flexible Ownership',
        title: '0% APR Finance & Cycle to Work',
        description:
          'Spread your mountain bike build over 12 to 36 months interest-free, or save up to 42% via salary sacrifice.',
        href: '/info/finance',
        cta: 'Calculate Finance',
      },
    ],
    seo: {
      title: 'Mountain Bikes | Full Suspension, Hardtail & Gravity | Peak Bikes',
      description:
        'Explore Peak Bikes mountain bikes — 160mm carbon enduro rigs, 140mm trail hardtails, 200mm downhill bikes, and high-torque e-MTBs built by Cytech mechanics.',
      canonical: '/bikes/mountain',
    },
  },

  road: {
    slug: 'road',
    name: 'Road Bikes',
    navLabel: 'Road Bikes',
    heroEyebrow: 'Peak Bikes · Tarmac & Endurance',
    heroHeadline: 'ENGINEERED FOR SPEED.',
    heroCopy:
      'Precision-built road platforms designed for alpine climbs, fast group rides, and all-day endurance tarmac.',
    heroImage: 'https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?w=1600&q=80',
    heroImageAlt: 'Road cyclist riding along open mountain tarmac pass',
    cardDescription:
      'Lightweight climbing frames, aero race silhouettes, and long-distance endurance road geometry.',
    cardImage: 'https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?w=1200&q=80',
    cardImageAlt: 'Precision road bicycle on tarmac',
    editorialIntro: {
      eyebrow: 'Tarmac Architecture',
      heading: 'Efficiency measured in watts, compliance built for British roads.',
      lead: 'Modern road riding demands more than stiffness alone. Wide tubeless tyre clearances, balanced stack-to-reach ratios, and hydraulic disc control define the contemporary road machine.',
      body: 'Our workshop team evaluates every road platform for real-world UK tarmac — from Peak District climbs to coastal endurance loops — ensuring clean internal routing, dependable braking, and true wheel tension.',
      highlights: [
        { label: 'Focus', value: 'Aero, Climb & Endurance' },
        { label: 'Braking', value: 'Hydraulic Disc Control' },
        { label: 'Workshop Support', value: 'Cytech Build & Fit' },
      ],
    },
    subcategories: [
      {
        slug: 'endurance-road',
        title: 'Endurance Road',
        eyebrow: 'All-Day Geometry',
        description:
          'Slightly taller head tubes and compliant seatstays engineered to absorb rough chipseal over 100km+ days.',
        href: '/info/advice',
        image: 'https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?w=900&q=80',
        imageAlt: 'Endurance road bike',
        specs: 'Comfort Geometry · 32mm+ Clearance',
      },
      {
        slug: 'aero-race',
        title: 'Aero & Race',
        eyebrow: 'Low-Drag Profiles',
        description:
          'Truncated aerofoil tube shapes and integrated cockpits built to hold high speeds in the peloton or solo.',
        href: '/info/advice',
        image: 'https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?w=900&q=80',
        imageAlt: 'Aero race road bike',
        specs: 'Integrated Cockpit · Race Fit',
      },
      {
        slug: 'climbing-lightweight',
        title: 'Lightweight Climbing',
        eyebrow: 'High Stiffness-to-Weight',
        description:
          'Minimalist carbon layups and compact gearing tuned for steep gradients and rapid accelerations.',
        href: '/info/advice',
        image: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=900&q=80',
        imageAlt: 'Lightweight climbing road bike',
        specs: 'Carbon Layup · Compact Gearing',
      },
    ],
    featuredSlugs: [],
    catalogueHref: '/bikes/all',
    catalogueCta: 'Browse In-Stock Bikes',
    emptyCatalogueNotice: {
      eyebrow: 'Coming Soon · Road Collection',
      heading: 'Our 2027 Road Bike range is arriving soon.',
      body: 'Road bike builds are not yet available to order online. Browse our current in-stock bikes or contact our Cytech-certified workshop team for sizing advice and build enquiries.',
      primaryCta: { label: 'Explore In-Stock Bikes', href: '/bikes/all' },
      secondaryCta: { label: 'Speak to Workshop Team', href: '/info/help' },
    },
    brandIds: ['shimano', 'sram', 'dt-swiss'],
    buyingGuide: {
      eyebrow: 'Road Bike Buying Guide',
      heading: 'Four fundamentals before choosing your road platform.',
      intro:
        'Whether you are targeting sportives, fast club runs, or solo mountain passes, frame geometry and tyre volume shape every mile.',
      pillars: [
        {
          number: '01',
          title: 'Endurance vs Race Geometry',
          summary: 'Stack-to-reach dictates your riding posture',
          detail:
            'Race frames place the bars lower and further forward for aerodynamic efficiency. Endurance frames raise the stack slightly to reduce neck and lower-back fatigue on long rides.',
        },
        {
          number: '02',
          title: 'Tyre Clearance & Tubeless',
          summary: '28mm to 34mm for grip and comfort',
          detail:
            'Wider tyres run at lower pressures roll faster on imperfect tarmac while dramatically improving wet-weather cornering confidence.',
        },
        {
          number: '03',
          title: 'Gearing for UK Gradients',
          summary: 'Compact 50/34T or semi-compact 52/36T',
          detail:
            'Pair a 50/34T chainset with an 11-34T cassette if your routes include 15%+ climbs; choose 52/36T for flatter, faster group pace.',
        },
        {
          number: '04',
          title: 'Finance & Cycle to Work',
          summary: 'Flexible ways to spread the investment',
          detail:
            'Plan your budget with our transparent 0% APR calculator or UK Cycle to Work salary-sacrifice estimator.',
          linkLabel: 'Open Finance Calculator',
          linkHref: '/info/finance',
        },
      ],
    },
    editorialLinks: [
      {
        eyebrow: 'Sizing & Fit',
        title: 'Geometry & Frame Sizing Explained',
        description:
          'Learn how stack, reach, and standover measurements translate to a confident, sustainable riding position.',
        href: '/info/advice',
        cta: 'View Geometry Guide',
      },
      {
        eyebrow: 'Flexible Payment',
        title: '0% APR Interest-Free Finance',
        description:
          'Calculate monthly payments over 12, 24, or 36 months with zero hidden fees.',
        href: '/info/finance',
        cta: 'Try Calculator',
      },
      {
        eyebrow: 'Tax-Free Scheme',
        title: 'Cycle to Work Savings',
        description:
          'Save up to 42% on bikes and safety equipment through participating UK employers.',
        href: '/info/cycle-to-work',
        cta: 'Estimate Savings',
      },
    ],
    seo: {
      title: 'Road Bikes | Endurance, Aero & Climbing | Peak Bikes',
      description:
        'Explore Peak Bikes road cycling guidance, endurance and aero geometry insights, and workshop-prepared cycling equipment.',
      canonical: '/bikes/road',
    },
  },

  gravel: {
    slug: 'gravel',
    name: 'Gravel Bikes',
    navLabel: 'Gravel Bikes',
    heroEyebrow: 'Peak Bikes · All-Road & Adventure',
    heroHeadline: 'BEYOND THE TARMAC.',
    heroCopy:
      'Built for bridleways, forest fire roads, and multi-day epics where the paved road ends and the real route begins.',
    heroImage: 'https://images.unsplash.com/photo-1544191696-102dbdaeeaa0?w=1600&q=80',
    heroImageAlt: 'Cyclist riding off-road gravel and forest trail',
    cardDescription:
      'Mixed-surface versatility with generous tyre clearance, flared bars, and expedition mounting.',
    cardImage: 'https://images.unsplash.com/photo-1544191696-102dbdaeeaa0?w=1200&q=80',
    cardImageAlt: 'Gravel and all-road adventure cycling',
    editorialIntro: {
      eyebrow: 'Mixed-Terrain Capability',
      heading: 'One platform for B-roads, bridleways, and cross-country link-ups.',
      lead: 'Gravel riding bridges the gap between road efficiency and off-road composure. Slackened head angles, 45mm+ tyre clearance, and wide-range 1x drivetrains keep you moving across unpredictable surfaces.',
      body: 'In the UK, rough limestone tracks and muddy bridleways reward tubeless setups and reliable hydraulic braking. For riders tackling rougher technical singletrack, our 140mm Trail Hardtails also bridge directly into off-road adventure.',
      highlights: [
        { label: 'Terrain', value: 'Tarmac to Bridleway' },
        { label: 'Tubeless Ready', value: 'Low-Pressure Traction' },
        { label: 'Drivetrain', value: 'Wide-Range 1x & 2x' },
      ],
    },
    subcategories: [
      {
        slug: 'adventure-gravel',
        title: 'Adventure & Bikepacking',
        eyebrow: 'Multi-Day Capacity',
        description:
          'Relaxed geometry with fork, top-tube, and rack mounts for self-supported overnighters and long-distance tracks.',
        href: '/info/advice',
        image: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=900&q=80',
        imageAlt: 'Adventure gravel cycling',
        specs: '45mm–50mm Clearance · Pack Mounts',
      },
      {
        slug: 'fast-gravel',
        title: 'Fast Gravel & All-Road',
        eyebrow: 'Race-Paced Mixed Surface',
        description:
          'Snappier wheelbase and lighter tube profiles for fast forest roads, towpaths, and gravel events.',
        href: '/info/advice',
        image: 'https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?w=900&q=80',
        imageAlt: 'Fast gravel bike',
        specs: '40mm–45mm Clearance · 1x Drivetrain',
      },
      {
        slug: 'trail-hardtail-crossover',
        title: 'Trail Hardtail Alternatives',
        eyebrow: 'In Stock Now',
        description:
          'Need more control on rocky UK bridleways? Our 140mm alloy trail hardtails handle rough singletrack with ease.',
        href: '/bikes/hardtail',
        image: 'https://images.unsplash.com/photo-1544191696-102dbdaeeaa0?w=900&q=80',
        imageAlt: 'Peak Trail Scout Hardtail 29',
        specs: 'In Stock · From £1,399',
      },
    ],
    featuredSlugs: [],
    catalogueHref: '/bikes/all',
    catalogueCta: 'Browse In-Stock Bikes',
    emptyCatalogueNotice: {
      eyebrow: 'Coming Soon · Gravel Collection',
      heading: 'Dedicated Gravel Bike builds are arriving soon.',
      body: 'Gravel bike models are not yet available to order online. For bridleway and mixed-surface riding today, explore our 140mm Trail Hardtails or shop tubeless repair essentials.',
      primaryCta: { label: 'Explore Trail Hardtails', href: '/bikes/hardtail' },
      secondaryCta: { label: 'Shop Tubeless & Repair', href: '/accessories/tubeless' },
    },
    brandIds: ['sram', 'shimano', 'dt-swiss', 'maxxis', 'peatys'],
    buyingGuide: {
      eyebrow: 'Gravel Buying Guide',
      heading: 'Dialling in tyre volume, gearing, and tubeless reliability.',
      intro:
        'British gravel ranges from smooth canal towpaths to rocky moorland tracks. Spec your setup for the roughest 20% of your route.',
      pillars: [
        {
          number: '01',
          title: 'Tyre Clearance & Tread',
          summary: '40mm for speed, 45–50mm for UK mud',
          detail:
            'Wider tyres cushion washboard gravel and prevent pinch flats. Choose fast-rolling centre treads with pronounced shoulder knobs for wet corners.',
        },
        {
          number: '02',
          title: '1x Wide-Range Drivetrains',
          summary: 'Simplicity and clutch chain retention',
          detail:
            'A clutched 1x rear derailleur paired with a 10-50T or 10-52T cassette eliminates front-mech mud clogs and keeps chains quiet over rough ground.',
        },
        {
          number: '03',
          title: 'Tubeless Conversion',
          summary: 'Essential for bridleway thorns and flint',
          detail:
            'Running tubeless sealant lets you drop tyre pressures safely for traction while sealing small punctures automatically mid-ride.',
          linkLabel: 'Shop Tubeless Kits',
          linkHref: '/accessories/tubeless',
        },
        {
          number: '04',
          title: 'Night Riding & Visibility',
          summary: 'High-lumen bar and helmet lighting',
          detail:
            'Extend winter gravel loops after dark with reliable high-output trail and all-road lighting.',
          linkLabel: 'Explore Bike Lights',
          linkHref: '/accessories/lights',
        },
      ],
    },
    editorialLinks: [
      {
        eyebrow: 'Trail Crossover',
        title: 'Peak Trail Scout Hardtail 29',
        description:
          'Looking for an in-stock off-road machine that excels on rough UK bridleways? Explore our £1,399 trail hardtail.',
        href: '/products/trail-scout-hardtail-29',
        cta: 'View Trail Scout',
      },
      {
        eyebrow: 'Puncture Protection',
        title: 'Tubeless Sealant & Trail Repair',
        description:
          "Keep rolling with Peaty's Holeshot sealant, tubeless valves, and compact trail plug kits.",
        href: '/accessories/tubeless',
        cta: 'Shop Tubeless',
      },
      {
        eyebrow: 'Cycle to Work',
        title: 'Save Up to 42% on Commute & Adventure',
        description:
          'Use your employer Cycle to Work voucher on eligible bikes, lights, and riding kit.',
        href: '/info/cycle-to-work',
        cta: 'Check Eligibility',
      },
    ],
    seo: {
      title: 'Gravel Bikes & All-Road Adventure | Peak Bikes',
      description:
        'Discover gravel cycling guidance, bikepacking setup advice, tubeless essentials, and in-stock off-road bikes at Peak Bikes.',
      canonical: '/bikes/gravel',
    },
  },

  electric: {
    slug: 'electric',
    name: 'Electric Bikes',
    navLabel: 'Electric Bikes',
    heroEyebrow: 'Peak Bikes · High-Torque Pedal Assist',
    heroHeadline: 'AMPLIFY EVERY CLIMB.',
    heroCopy:
      'High-torque pedal-assist bikes engineered to turn steep ascents into part of the descent — more laps, bigger loops, zero compromise.',
    heroImage: '/images/login/rider-trail.jpg',
    heroImageAlt: 'Electric mountain bike climbing technical forest singletrack',
    cardDescription:
      'Shimano EP801 85Nm power, 720Wh integrated batteries, and full-suspension enduro capability.',
    cardImage: 'https://images.unsplash.com/photo-1544191696-102dbdaeeaa0?w=1200&q=80',
    cardImageAlt: 'Peak Summit Drive Electric MTB',
    editorialIntro: {
      eyebrow: 'e-MTB Power & Chassis Balance',
      heading: '85Nm of natural-feeling torque paired with 170mm of enduro composure.',
      lead: 'A great electric bike should feel like a great bike first. By keeping battery mass low in the downtube and running a Mullet wheel setup, the Peak Summit Drive e-MTB climbs like a winch and descends with planted stability.',
      body: 'Every e-bike leaves our Cytech workshop with firmware updated, torque sensors calibrated, and full battery safety documentation included.',
      highlights: [
        { label: 'Peak Torque', value: '85Nm Shimano EP801' },
        { label: 'Battery Capacity', value: '720Wh Removable' },
        { label: 'Suspension', value: '170mm RockShox ZEB' },
      ],
    },
    subcategories: [
      {
        slug: 'electric-mtb',
        title: 'Full-Power e-MTB',
        eyebrow: '85Nm · 720Wh · 170mm',
        description:
          'Shimano EP801 drive unit with SRAM GX Eagle AXS wireless shifting and Mullet 29/27.5" wheels.',
        href: '/bikes/all?category=Electric+MTB',
        image: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=900&q=80',
        imageAlt: 'Peak Summit Drive e-MTB',
        specs: 'In Stock · £6,499',
      },
      {
        slug: 'emtb-components',
        title: 'e-MTB Drivetrain & Brakes',
        eyebrow: '220mm Rotor Stopping Power',
        description:
          'Upgrade your e-bike with 4-piston hydraulic brakes, oversized rotors, and reinforced wheelsets.',
        href: '/components/brakes',
        image: 'https://images.unsplash.com/photo-1541625602330-2277a4c46182?w=900&q=80',
        imageAlt: '4-piston hydraulic disc brakes',
        specs: '4-Piston Calipers · Reinforced',
      },
      {
        slug: 'emtb-battery-care',
        title: 'Battery Safety & Charging',
        eyebrow: 'UK Compliance & Storage',
        description:
          'Read our dedicated guidance on lithium-ion care, cold-weather range, and safe UK charging practices.',
        href: '/legal/ebike-battery-safety',
        image: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=900&q=80',
        imageAlt: 'E-MTB battery safety guide',
        specs: 'Safety Notice · 720Wh Care',
      },
    ],
    featuredSlugs: ['summit-drive-e-mtb'],
    catalogueHref: '/bikes/all?category=Electric+MTB',
    catalogueCta: 'Browse Electric Bikes',
    brandIds: ['peak-bikes', 'shimano', 'rockshox', 'sram', 'maxxis'],
    buyingGuide: {
      eyebrow: 'Electric Bike Buying Guide',
      heading: 'Understanding motor torque, battery Wh, and e-MTB geometry.',
      intro:
        'Battery capacity and motor tuning determine how far and how naturally your e-bike climbs.',
      pillars: [
        {
          number: '01',
          title: 'Motor Torque & Modulation',
          summary: 'Why 85Nm matters on technical climbs',
          detail:
            'The Shimano EP801 delivers up to 85Nm of smooth, predictable assistance — enough to clear rooty ledges without breaking rear-wheel traction.',
        },
        {
          number: '02',
          title: '720Wh Range & Removable Cells',
          summary: 'Big mountain loops on a single charge',
          detail:
            'A 720Wh downtube battery balances all-day elevation gain with a removable design for convenient indoor charging.',
        },
        {
          number: '03',
          title: 'Mullet Wheels & 220mm Rotors',
          summary: 'Built for the extra momentum of an e-MTB',
          detail:
            'A 29" front / 27.5" rear wheel pairing keeps handling nimble while 4-piston brakes and 220mm rotors manage sustained descents.',
        },
        {
          number: '04',
          title: 'Cycle to Work & 0% Finance',
          summary: 'Spread the cost of your e-MTB',
          detail:
            'Many employers support higher Cycle to Work limits for electric bikes, alongside our 0% APR 12–36 month finance options.',
          linkLabel: 'Calculate Monthly Cost',
          linkHref: '/info/finance',
        },
      ],
    },
    editorialLinks: [
      {
        eyebrow: 'Safety & Compliance',
        title: 'E-MTB Battery Safety Guide',
        description:
          'Essential guidance on lithium-ion battery storage, charging temperatures, and firmware care.',
        href: '/legal/ebike-battery-safety',
        cta: 'Read Safety Guide',
      },
      {
        eyebrow: '0% APR Representative',
        title: 'Interest-Free e-Bike Finance',
        description:
          'Model your deposit and monthly repayments across 12, 24, or 36 months.',
        href: '/info/finance',
        cta: 'Open Calculator',
      },
      {
        eyebrow: 'Workshop Inspection',
        title: '42-Point Cytech PDI Guarantee',
        description:
          'Every e-MTB is bench-tested, firmware-verified, and safety-checked before dispatch.',
        href: '/info/help',
        cta: 'View Workshop Guarantee',
      },
    ],
    seo: {
      title: 'Electric Bikes & e-MTBs | Shimano EP801 | Peak Bikes',
      description:
        'Shop Peak Bikes electric mountain bikes featuring Shimano EP801 85Nm motors, 720Wh batteries, and 170mm RockShox suspension. 0% APR finance available.',
      canonical: '/bikes/electric',
    },
  },

  kids: {
    slug: 'kids',
    name: "Kids' Bikes",
    navLabel: "Kids' Bikes",
    heroEyebrow: 'Peak Bikes · Youth & Junior Division',
    heroHeadline: 'BUILT FOR FUTURE RIDERS.',
    heroCopy:
      'Lightweight alloy frames, real trail geometry, and youth-tuned suspension designed to build confidence on every ride.',
    heroImage: 'https://images.unsplash.com/photo-1576435728678-68d0fbf94e91?w=1600&q=80',
    heroImageAlt: 'Youth mountain bike trail session',
    cardDescription:
      'Proportional 24" alloy frames, 100mm suspension, and hydraulic disc brakes for young trail riders.',
    cardImage: 'https://images.unsplash.com/photo-1576435728678-68d0fbf94e91?w=1200&q=80',
    cardImageAlt: 'Peak Junior Trail 24 Youth Mountain Bike',
    editorialIntro: {
      eyebrow: 'Youth Trail Progression',
      heading: 'Real mountain bike components scaled for lighter riders.',
      lead: 'Heavy, poorly proportioned bikes hold young riders back. Our youth builds use lightweight 6061-T6 alloy frames, short-reach brake levers, and 1x drivetrains that shift cleanly with minimal thumb effort.',
      body: 'Every junior bike goes through the same 42-point Cytech workshop inspection as our adult enduro machines — ensuring brakes are bedded, gears are crisp, and suspension is tuned for lighter rider weights.',
      highlights: [
        { label: 'Wheel Size', value: '24" Trail Format' },
        { label: 'Travel', value: '100mm Youth-Tuned' },
        { label: 'Frame', value: 'Lightweight Alloy' },
      ],
    },
    subcategories: [
      {
        slug: 'youth-trail-24',
        title: '24" Youth Trail MTBs',
        eyebrow: '100mm Air Fork · 10.8 kg',
        description:
          'Lightweight 6061-T6 alloy frame, SR Suntour XCR32 Air 100mm fork, and Shimano MT200 hydraulic disc brakes.',
        href: '/bikes/all?subcat=kids',
        image: 'https://images.unsplash.com/photo-1576435728678-68d0fbf94e91?w=900&q=80',
        imageAlt: 'Peak Junior Trail 24 Youth MTB',
        specs: 'In Stock · £699',
      },
      {
        slug: 'dirt-jump-progression',
        title: '26" Dirt Jump & Pumptrack',
        eyebrow: 'Next-Step Progression',
        description:
          'For older youth and teens progressing to pumptracks, dirt jumps, and skatepark lines.',
        href: '/bikes/dirt-jump',
        image: 'https://images.unsplash.com/photo-1544191696-102dbdaeeaa0?w=900&q=80',
        imageAlt: 'Peak Slopestyle DJ-26 Dirt Jump Bike',
        specs: 'In Stock · £1,199',
      },
      {
        slug: 'youth-protection',
        title: 'Helmets & Trail Protection',
        eyebrow: 'MIPS & D3O Safety',
        description:
          'Pair a new bike with certified trail or full-face helmets and flexible knee and elbow protection.',
        href: '/helmets',
        image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=900&q=80',
        imageAlt: 'Mountain bike helmets and protection',
        specs: 'Trail & Full-Face',
      },
    ],
    featuredSlugs: ['peak-junior-trail-24'],
    catalogueHref: '/bikes/all?subcat=kids',
    catalogueCta: "Browse Kids' Bikes",
    brandIds: ['peak-bikes', 'fox', 'endura', 'maxxis'],
    buyingGuide: {
      eyebrow: "Kids' Bike Buying Guide",
      heading: 'Getting wheel size, weight, and braking right for young riders.',
      intro:
        'A bike that fits today — without being oversized to "grow into" — builds far more skill and confidence on the trail.',
      pillars: [
        {
          number: '01',
          title: '24" Wheel Format (General Guidance)',
          summary: 'Typical rider height guidance: ~130cm to 150cm',
          detail:
            'As general sizing guidance, 24" wheels balance trail rollover stability with manageable standover height so younger riders can put a foot down cleanly.',
        },
        {
          number: '02',
          title: 'Hydraulic Disc Brakes',
          summary: 'One-finger control for smaller hands',
          detail:
            'Hydraulic levers require far less grip strength than mechanical cables, letting young riders modulate speed safely on steep descents.',
        },
        {
          number: '03',
          title: '1x Drivetrain Simplicity',
          summary: 'No front derailleur confusion',
          detail:
            'A single chainring up front means one shifter to learn, fewer dropped chains, and lighter overall bike weight.',
        },
        {
          number: '04',
          title: 'Sizing & Workshop Fit',
          summary: 'Check geometry before ordering',
          detail:
            'Review our sizing guide or message our workshop team for height-based recommendations.',
          linkLabel: 'View Sizing Guide',
          linkHref: '/info/advice',
        },
      ],
    },
    editorialLinks: [
      {
        eyebrow: 'Sizing Advice',
        title: 'Sizing & Geometry Guide',
        description:
          'How to measure inside leg and reach so a youth bike feels natural from the very first pedal stroke.',
        href: '/info/advice',
        cta: 'Read Sizing Guide',
      },
      {
        eyebrow: 'Safety First',
        title: 'Trail & Full-Face Helmets',
        description:
          'Explore MIPS-equipped helmets and lightweight D3O body protection for trail and bike-park sessions.',
        href: '/helmets',
        cta: 'Shop Helmets',
      },
      {
        eyebrow: 'Workshop Care',
        title: '42-Point Cytech Pre-Delivery Inspection',
        description:
          'Every youth bike arrives pre-built, safety-checked, and ready to roll with minimal home assembly.',
        href: '/info/help',
        cta: 'Learn More',
      },
    ],
    seo: {
      title: "Kids' & Youth Mountain Bikes | 24\" Trail Builds | Peak Bikes",
      description:
        "Shop lightweight kids' and youth mountain bikes at Peak Bikes. 24-inch alloy trail frames, 100mm suspension, and hydraulic disc brakes inspected by Cytech mechanics.",
      canonical: '/bikes/kids',
    },
  },
}

export interface RidingStyleItem {
  id: string
  title: string
  eyebrow: string
  description: string
  href: string
  image: string
  imageAlt: string
  stat: string
}

/**
 * Only riding styles supported by actual catalogue products.
 */
export const RIDE_YOUR_WAY_STYLES: RidingStyleItem[] = [
  {
    id: 'trail',
    title: 'Trail Riding',
    eyebrow: '140mm Hardtail',
    description: 'Crisp climbing efficiency and playful geometry for everyday UK singletrack.',
    href: '/bikes/hardtail',
    image: 'https://images.unsplash.com/photo-1544191696-102dbdaeeaa0?w=900&q=80',
    imageAlt: 'Trail riding on singletrack',
    stat: 'From £1,399',
  },
  {
    id: 'enduro',
    title: 'Enduro',
    eyebrow: '160mm Full Suspension',
    description: 'High-modulus carbon chassis built to climb to the top and charge timed descents.',
    href: '/bikes/full-suspension',
    image: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=900&q=80',
    imageAlt: 'Enduro mountain biking',
    stat: '160mm Carbon',
  },
  {
    id: 'downhill',
    title: 'Downhill',
    eyebrow: '200mm Dual-Crown',
    description: 'World Cup gravity geometry engineered for bike parks and steepest chutes.',
    href: '/bikes/downhill',
    image: 'https://images.unsplash.com/photo-1541625602330-2277a4c46182?w=900&q=80',
    imageAlt: 'Downhill mountain biking',
    stat: '200mm Mullet',
  },
  {
    id: 'emtb',
    title: 'Electric All-Mountain',
    eyebrow: '85Nm · 720Wh',
    description: 'Shimano EP801 pedal-assist power to double your descents on every outing.',
    href: '/bikes/electric',
    image: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=900&q=80',
    imageAlt: 'Electric mountain biking',
    stat: '170mm e-MTB',
  },
  {
    id: 'dirt-jump',
    title: 'Dirt Jump & Pumptrack',
    eyebrow: '26" Slopestyle',
    description: 'Compact alloy handling for pumptrack flow, tables, and street sessions.',
    href: '/bikes/dirt-jump',
    image: 'https://images.unsplash.com/photo-1576435728678-68d0fbf94e91?w=900&q=80',
    imageAlt: 'Dirt jump cycling',
    stat: '£1,199',
  },
  {
    id: 'youth',
    title: 'Youth Trail',
    eyebrow: '24" Junior MTB',
    description: 'Lightweight alloy trail bikes with real hydraulic brakes for younger riders.',
    href: '/bikes/kids',
    image: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=900&q=80',
    imageAlt: 'Youth mountain biking',
    stat: '£699',
  },
]

export const MAIN_BIKES_EDITORIAL_ARTICLES: EditorialGuideLink[] = [
  {
    eyebrow: 'Geometry & Fit',
    title: 'MTB Sizing & Geometry Guide',
    description:
      'Decode reach, stack, head-tube angle, and suspension travel to match the right frame size to your riding style.',
    href: '/info/advice',
    cta: 'Read Sizing Guide',
  },
  {
    eyebrow: 'Cytech Workshop',
    title: '42-Point Pre-Delivery Inspection',
    description:
      'Every Peak Bikes build is assembled, torque-checked, and suspension-prepped by certified mechanics before dispatch.',
    href: '/info/help',
    cta: 'Our Workshop Standard',
  },
  {
    eyebrow: 'Finance & Tax Savings',
    title: '0% APR Finance & Cycle to Work',
    description:
      'Spread your bike over 12–36 months interest-free, or save up to 42% through your employer Cycle to Work scheme.',
    href: '/info/finance',
    cta: 'Explore Finance',
  },
  {
    eyebrow: 'E-Bike Care',
    title: 'E-MTB Battery Safety & Storage',
    description:
      'Practical UK guidance on charging, winter storage, and keeping 720Wh lithium-ion cells performing at their peak.',
    href: '/legal/ebike-battery-safety',
    cta: 'Read Safety Notice',
  },
]

export function isBikeCategorySlug(value: string): value is BikeCategorySlug {
  return (BIKE_CATEGORY_ORDER as string[]).includes(value)
}
