/**
 * The shop's sections. Each address lists the kinds of product it shows; a kind is the subtype
 * set on the product in admin. Wording here makes no claim about what is in stock.
 */
export type ProductType = 'bicycle' | 'component' | 'accessory'

export interface ShopSection {
  path: string
  title: string
  types?: ProductType[]
  kinds?: string[]
  /** Specifications offered as filters, when products have them. */
  facets?: string[]
}

const BIKE_FACETS = ['Wheel Size', 'Suspension Travel', 'Frame Material', 'Motor Manufacturer', 'Gear Count']
const PART_FACETS = ['Wheel Size', 'Wheel Size Compatibility', 'Axle Spacing / Standard', 'Steerer / Clamp Diameter', 'Drivetrain Speed Compatibility', 'Brake Mount Standard', 'Material']
const GEAR_FACETS = ['Material', 'Safety Certification', 'Weather / Waterproof Rating']

const bikes = (slug: string, title: string, kinds: string[]): ShopSection => ({ path: `/bikes/${slug}`, title, types: ['bicycle'], kinds, facets: BIKE_FACETS })
const parts = (slug: string, title: string, kinds: string[]): ShopSection => ({ path: `/components/${slug}`, title, kinds, facets: PART_FACETS })
const gear = (group: string, slug: string, title: string, kinds: string[]): ShopSection => ({ path: `/${group}/${slug}`, title, kinds, facets: GEAR_FACETS })

const HELMETS = ['helmet', 'helmets', 'trail', 'full-face']
const CLOTHING = ['clothing', 'jackets', 'shorts', 'jerseys', 'shoes', 'gloves', 'base-layers', 'pads', 'body-armour']

const ALL: ShopSection[] = [
  { path: '/shop', title: 'All products', facets: [] },
  { path: '/sale', title: 'Offers', facets: [] },
  { path: '/bikes', title: 'Bikes', types: ['bicycle'], facets: BIKE_FACETS },
  { path: '/bikes/all', title: 'All bikes', types: ['bicycle'], facets: BIKE_FACETS },
  bikes('mountain', 'Mountain bikes', ['mountain', 'full-suspension', 'hardtail', 'downhill', 'dirt-jump']),
  bikes('full-suspension', 'Full suspension mountain bikes', ['full-suspension']),
  bikes('hardtail', 'Hardtail mountain bikes', ['hardtail']),
  bikes('downhill', 'Downhill bikes', ['downhill']),
  bikes('dirt-jump', 'Dirt jump bikes', ['dirt-jump']),
  bikes('road', 'Road bikes', ['road']),
  bikes('gravel', 'Gravel bikes', ['gravel']),
  bikes('hybrid', 'Hybrid bikes', ['hybrid']),
  bikes('electric', 'Electric bikes', ['electric', 'electric-mtb']),
  bikes('kids', 'Kids’ bikes', ['kids']),
  bikes('bmx', 'BMX bikes', ['bmx']),
  bikes('folding', 'Folding bikes', ['folding']),
  bikes('pre-owned', 'Pre-owned bikes', ['pre-owned']),

  { path: '/components', title: 'Components', types: ['component'], facets: PART_FACETS },
  parts('frames', 'Frames', ['frame', 'frames']),
  parts('forks', 'Forks', ['fork', 'forks']),
  parts('shocks', 'Rear shocks', ['suspension', 'shocks']),
  parts('groupsets', 'Gears and drivetrain', ['groupset', 'groupsets', 'drivetrain', 'chains', 'cassettes', 'rear-derailleurs', 'front-derailleurs', 'shifters', 'chainrings', 'cranksets', 'bottom-brackets']),
  parts('brakes', 'Brakes', ['brakes', 'brake-pads', 'disc-rotors']),
  parts('wheels', 'Wheels', ['wheels']),
  parts('tyres', 'Tyres and tubeless', ['tyres', 'tubeless', 'tyre-inserts']),
  parts('cockpit', 'Bars, stems, seats and posts', ['cockpit', 'handlebars', 'stems', 'grips', 'bar-tape', 'headsets', 'saddle', 'seatposts', 'dropper-posts']),
  parts('pedals', 'Pedals', ['pedals']),

  { path: '/helmets', title: 'Helmets', kinds: HELMETS, facets: GEAR_FACETS },
  gear('helmets', 'trail', 'Trail helmets', ['trail']),
  gear('helmets', 'full-face', 'Full-face helmets', ['full-face']),

  { path: '/clothing', title: 'Clothing and protection', kinds: CLOTHING, facets: GEAR_FACETS },
  gear('clothing', 'jackets', 'Jackets', ['jackets']),
  gear('clothing', 'shorts', 'Shorts and trousers', ['shorts']),
  gear('clothing', 'jerseys', 'Jerseys', ['jerseys']),
  gear('clothing', 'shoes', 'Shoes', ['shoes']),
  gear('clothing', 'gloves', 'Gloves', ['gloves']),
  gear('clothing', 'base-layers', 'Base layers', ['base-layers']),
  gear('clothing', 'pads', 'Knee and elbow pads', ['pads']),
  gear('clothing', 'body-armour', 'Body armour', ['body-armour']),

  { path: '/accessories', title: 'Accessories', kinds: ['accessories', 'mudguards', 'racks', 'tubeless', 'hydration', 'storage', 'tools', 'lighting', 'lights', 'maintenance', 'cleaning', 'goggles'], facets: GEAR_FACETS },
  gear('accessories', 'mudguards', 'Mudguards and racks', ['mudguards', 'racks']),
  gear('accessories', 'tubeless', 'Tubeless sealant and repair', ['tubeless']),
  gear('accessories', 'hydration', 'Hydration and bags', ['hydration', 'storage']),
  gear('accessories', 'tools', 'Tools and pumps', ['tools']),
  gear('accessories', 'lights', 'Lights', ['lighting', 'lights']),
  gear('accessories', 'cleaning', 'Cleaning and lubricant', ['maintenance', 'cleaning']),
  gear('accessories', 'goggles', 'Goggles and glasses', ['goggles']),
]
export const ALL_SECTIONS: readonly ShopSection[] = ALL
const BY_PATH = new Map(ALL.map((section) => [section.path, section]))

export const shopSection = (path: string): ShopSection | null => BY_PATH.get(path) ?? null
export const sectionParent = (section: ShopSection): ShopSection | null => {
  const parent = section.path.split('/').slice(0, 2).join('/')
  return parent === section.path ? null : shopSection(parent)
}
export const sectionChildren = (section: ShopSection): ShopSection[] =>
  ALL.filter((other) => other.path.startsWith(`${(sectionParent(section) ?? section).path}/`) && other.path !== '/bikes/all')
export const TOP_SECTIONS = ['/bikes', '/components', '/helmets', '/clothing', '/accessories'].map((path) => BY_PATH.get(path)!)

/** The breadcrumb trail for a product: its section, then its narrowest list. */
export function sectionsForProduct(productType: string | undefined, kind: string | null | undefined): ShopSection[] {
  const fits = (section: ShopSection) =>
    (!section.types || section.types.includes(productType as ProductType)) && (!section.kinds || section.kinds.includes(kind ?? ''))
  const top = TOP_SECTIONS.find(fits)
  if (!top) return []
  const narrow = sectionChildren(top).filter(fits).sort((a, b) => (a.kinds?.length ?? 99) - (b.kinds?.length ?? 99))[0]
  return narrow ? [top, narrow] : [top]
}

/** "spec:Wheel Size" in the database is "wheel-size" in the address bar. */
export const facetParam = (key: string) => key.replace(/^(spec|option):/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const facetLabel = (key: string) => {
  const name = key.replace(/^(spec|option):/, '')
  return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase()
}

export const SORTS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'newest', label: 'Newest first' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
] as const
