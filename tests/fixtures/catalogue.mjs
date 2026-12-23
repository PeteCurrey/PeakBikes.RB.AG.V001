/** Made-up products for unit tests only. Never seed or publish these. */
const base = {
  brand: 'Test Brand',
  subcategory: null,
  wheelSize: undefined,
  travel: undefined,
  frameMaterial: undefined,
  rrp: null,
  badge: null,
  image: null,
  gallery: [],
  inStock: true,
  stockCount: 5,
  leadTime: undefined,
  rating: undefined,
  reviewsCount: 0,
  isFeatured: false,
  description: '',
  highlights: [],
  specs: {},
  geometry: {},
  tags: [],
  variants: [],
}

export const enduroBike = {
  ...base,
  id: 'test-enduro',
  slug: 'test-enduro-29',
  name: 'Test Enduro 29',
  category: 'Full Suspension',
  subcategory: 'full-suspension',
  wheelSize: '29"',
  travel: '160mm',
  frameMaterial: 'Carbon',
  price: 3999,
  specs: { Frame: '160mm travel, Boost 148x12mm', Fork: '160mm travel, 44mm offset' },
}

export const trailBike = {
  ...base,
  id: 'test-trail',
  slug: 'test-trail-hardtail-29',
  name: 'Test Trail Hardtail 29',
  category: 'Hardtail',
  subcategory: 'hardtail',
  wheelSize: '29"',
  travel: '140mm',
  frameMaterial: 'Alloy',
  price: 1399,
}

export const longTravelFork = {
  ...base,
  id: 'test-fork',
  slug: 'test-fork-29-170',
  name: 'Test Fork 29 170mm',
  category: 'Components',
  subcategory: 'forks',
  wheelSize: '29"',
  travel: '170mm',
  price: 1249,
  specs: { 'Wheel Size': '29"', Travel: '170mm', Axle: '15QRx110 Boost', Steerer: '1.5" Tapered' },
}

export const pedals = {
  ...base,
  id: 'test-pedals',
  slug: 'test-flat-pedals',
  name: 'Test Flat Pedals',
  category: 'Components',
  subcategory: 'pedals',
  price: 145,
}

export const CATALOGUE = [enduroBike, trailBike, longTravelFork, pedals]
