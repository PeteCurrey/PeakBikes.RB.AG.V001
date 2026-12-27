import { z } from 'zod'

export const PRODUCT_TYPES = ['bicycle', 'component', 'accessory'] as const
export type ProductType = (typeof PRODUCT_TYPES)[number]

/** The codes in the tax_classes table. Any other code has no VAT rate, so it cannot be sold. */
export const TAX_CLASSES = [
  { value: 'standard_vat_20', label: 'UK Standard VAT (20%)' },
  { value: 'zero_rated_0', label: 'Zero-Rated (0%)' },
  { value: 'exempt', label: 'Exempt' },
] as const

export const PRODUCT_STATUSES = ['draft', 'published', 'scheduled', 'archived'] as const
export type ProductStatus = (typeof PRODUCT_STATUSES)[number]

/** What a product is. Shop sections, filters and fitting all read this. */
export const PRODUCT_SUBTYPES: Record<ProductType, { slug: string; label: string }[]> = {
  bicycle: [
    { slug: 'full-suspension', label: 'Full suspension mountain bike' },
    { slug: 'hardtail', label: 'Hardtail mountain bike' },
    { slug: 'downhill', label: 'Downhill bike' },
    { slug: 'dirt-jump', label: 'Dirt jump bike' },
    { slug: 'mountain', label: 'Other mountain bike' },
    { slug: 'road', label: 'Road bike' },
    { slug: 'gravel', label: 'Gravel bike' },
    { slug: 'hybrid', label: 'Hybrid bike' },
    { slug: 'electric', label: 'Electric bike' },
    { slug: 'kids', label: 'Kids’ bike' },
    { slug: 'bmx', label: 'BMX' },
    { slug: 'folding', label: 'Folding bike' },
    { slug: 'pre-owned', label: 'Pre-owned bike' },
  ],
  component: [
    { slug: 'frame', label: 'Frame' },
    { slug: 'fork', label: 'Fork' },
    { slug: 'suspension', label: 'Rear shock' },
    { slug: 'groupset', label: 'Groupset' },
    { slug: 'chains', label: 'Chain' },
    { slug: 'cassettes', label: 'Cassette' },
    { slug: 'rear-derailleurs', label: 'Rear derailleur' },
    { slug: 'front-derailleurs', label: 'Front derailleur' },
    { slug: 'shifters', label: 'Shifter' },
    { slug: 'chainrings', label: 'Chainring' },
    { slug: 'cranksets', label: 'Crankset' },
    { slug: 'bottom-brackets', label: 'Bottom bracket' },
    { slug: 'drivetrain', label: 'Other drivetrain part' },
    { slug: 'brakes', label: 'Complete brake' },
    { slug: 'brake-pads', label: 'Brake pads' },
    { slug: 'disc-rotors', label: 'Disc rotor' },
    { slug: 'wheels', label: 'Wheel or wheelset' },
    { slug: 'tyres', label: 'Tyre' },
    { slug: 'tubeless', label: 'Tubeless part or sealant' },
    { slug: 'tyre-inserts', label: 'Tyre insert' },
    { slug: 'handlebars', label: 'Handlebar' },
    { slug: 'stems', label: 'Stem' },
    { slug: 'grips', label: 'Grips' },
    { slug: 'bar-tape', label: 'Bar tape' },
    { slug: 'headsets', label: 'Headset' },
    { slug: 'saddle', label: 'Saddle' },
    { slug: 'seatposts', label: 'Seatpost' },
    { slug: 'dropper-posts', label: 'Dropper post' },
    { slug: 'pedals', label: 'Pedals' },
  ],
  accessory: [
    { slug: 'trail', label: 'Trail helmet' },
    { slug: 'full-face', label: 'Full-face helmet' },
    { slug: 'helmet', label: 'Other helmet' },
    { slug: 'jackets', label: 'Jacket' },
    { slug: 'jerseys', label: 'Jersey' },
    { slug: 'shorts', label: 'Shorts or trousers' },
    { slug: 'base-layers', label: 'Base layer' },
    { slug: 'gloves', label: 'Gloves' },
    { slug: 'shoes', label: 'Shoes' },
    { slug: 'pads', label: 'Knee or elbow pads' },
    { slug: 'body-armour', label: 'Body armour' },
    { slug: 'clothing', label: 'Other clothing' },
    { slug: 'goggles', label: 'Goggles or glasses' },
    { slug: 'mudguards', label: 'Mudguard' },
    { slug: 'racks', label: 'Rack' },
    { slug: 'lighting', label: 'Lights' },
    { slug: 'tools', label: 'Tools and pumps' },
    { slug: 'storage', label: 'Bags' },
    { slug: 'hydration', label: 'Hydration' },
    { slug: 'maintenance', label: 'Cleaning and lubricant' },
  ],
}

export const SPEC_TEMPLATES: Record<ProductType, string[]> = {
  bicycle: [
    'Frame Material',
    'Available Frame Sizes',
    'Wheel Size',
    'Suspension Travel',
    'Fork',
    'Rear Shock',
    'Drivetrain',
    'Gear Count',
    'Brake Type',
    'Wheelset',
    'Motor Manufacturer',
    'Motor Model',
    'Motor Torque',
    'Battery Capacity',
    'Display & Controller',
    'Weight',
  ],
  component: [
    'Wheel Size Compatibility',
    'Axle Spacing / Standard',
    'Steerer / Clamp Diameter',
    'Drivetrain Speed Compatibility',
    'Brake Mount Standard',
    'Material',
    'Weight',
  ],
  accessory: [
    'Size Range',
    'Material / Construction',
    'Safety Certification',
    'Weather / Waterproof Rating',
    'Weight',
  ],
}

export const GEOMETRY_FIELDS = [
  'Reach',
  'Stack',
  'Head Tube Angle',
  'Effective Seat Tube Angle',
  'Chainstay Length',
  'Wheelbase',
  'BB Drop',
]

export const variantInputSchema = z.object({
  id: z.string().uuid().optional(),
  sku: z.string().trim().min(2, 'SKU is required').max(64),
  barcode_gtin: z.string().trim().max(64).nullable().optional(),
  title: z.string().trim().min(1, 'Variant title is required').max(140),
  option_values: z.record(z.string(), z.string()).default({}),
  price_gbp: z.coerce.number().min(0, 'Price must be >= 0'),
  compare_at_gbp: z.coerce.number().min(0).nullable().optional(),
  cost_price_gbp: z.coerce.number().min(0).nullable().optional(),
  weight_grams: z.coerce.number().int().min(0).nullable().optional(),
  shipping_class: z.string().trim().default('standard'),
  stock_count: z.coerce.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
  sort_order: z.coerce.number().int().default(0),
})

export const mediaInputSchema = z.object({
  id: z.string().uuid().optional(),
  variant_id: z.string().uuid().nullable().optional(),
  media_type: z.enum(['image', 'video']).default('image'),
  storage_path: z.string().nullable().optional(),
  url: z.string().trim().min(1, 'Media URL is required'),
  alt_text: z.string().trim().max(255).nullable().optional(),
  caption: z.string().trim().max(255).nullable().optional(),
  is_primary: z.boolean().default(false),
  rights_basis: z.enum(['own', 'supplier']).nullable().optional(),
  sort_order: z.coerce.number().int().default(0),
})

export const documentInputSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(160),
  doc_type: z.enum(['manual', 'geometry_chart', 'warranty', 'spec_sheet']).default('manual'),
  url: z.string().trim().min(1),
  file_size_bytes: z.coerce.number().int().nullable().optional(),
})

export const productInputSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required').max(200),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(200)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase kebab-case'),
  product_type: z.enum(PRODUCT_TYPES).default('bicycle'),
  subtype: z.string().trim().nullable().optional(),
  fitting_type: z.string().trim().max(60).nullable().optional(),
  brand_id: z.string().uuid().nullable().optional(),
  category_id: z.string().uuid().nullable().optional(),
  category_ids: z.array(z.string().uuid()).default([]),
  status: z.enum(PRODUCT_STATUSES).default('draft'),
  scheduled_publish_at: z.string().datetime().nullable().optional(),
  price_gbp: z.coerce.number().min(0),
  compare_at_gbp: z.coerce.number().min(0).nullable().optional(),
  tax_class: z.enum(TAX_CLASSES.map((item) => item.value) as [string, ...string[]], { error: 'Choose a tax classification.' }).default('standard_vat_20'),
  in_stock: z.boolean().default(true),
  is_featured: z.boolean().default(false),
  short_description: z.string().trim().max(500).nullable().optional(),
  description: z.string().trim().nullable().optional(),
  highlights: z.array(z.string()).default([]),
  specs: z.record(z.string(), z.string()).default({}),
  geometry: z.record(z.string(), z.string()).default({}),
  compatibility: z.record(z.string(), z.string()).default({}),
  tags: z.array(z.string()).default([]),
  merchandising_flags: z
    .object({
      featured: z.boolean().optional(),
      best_seller: z.boolean().optional(),
      new_arrival: z.boolean().optional(),
      on_sale: z.boolean().optional(),
      homepage: z.boolean().optional(),
    })
    .default({}),
  promo_schedule: z
    .object({
      starts_at: z.string().nullable().optional(),
      ends_at: z.string().nullable().optional(),
    })
    .default({}),
  variants: z.array(variantInputSchema).default([]),
  media: z.array(mediaInputSchema).default([]),
  documents: z.array(documentInputSchema).default([]),
  related_product_ids: z.array(z.string().uuid()).default([]),
  recommended_accessory_ids: z.array(z.string().uuid()).default([]),
})

export type ProductInput = z.infer<typeof productInputSchema>
export type VariantInput = z.infer<typeof variantInputSchema>
