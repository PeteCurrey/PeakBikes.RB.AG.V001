import { z } from 'zod'

export const PRODUCT_TYPES = ['bicycle', 'component', 'accessory'] as const
export type ProductType = (typeof PRODUCT_TYPES)[number]

export const PRODUCT_STATUSES = ['draft', 'published', 'scheduled', 'archived'] as const
export type ProductStatus = (typeof PRODUCT_STATUSES)[number]

export const PRODUCT_SUBTYPES: Record<ProductType, { slug: string; label: string }[]> = {
  bicycle: [
    { slug: 'mountain', label: 'Mountain Bike' },
    { slug: 'full-suspension', label: 'Full Suspension MTB' },
    { slug: 'hardtail', label: 'Hardtail MTB' },
    { slug: 'road', label: 'Road Bike' },
    { slug: 'gravel', label: 'Gravel Bike' },
    { slug: 'hybrid', label: 'Hybrid Bike' },
    { slug: 'electric', label: 'Electric Bike (e-Bike / e-MTB)' },
    { slug: 'kids', label: "Kids' Bike" },
    { slug: 'bmx', label: 'BMX Bike' },
    { slug: 'folding', label: 'Folding Bike' },
  ],
  component: [
    { slug: 'frame', label: 'Frame' },
    { slug: 'fork', label: 'Fork' },
    { slug: 'suspension', label: 'Rear Shock / Suspension' },
    { slug: 'groupset', label: 'Groupset' },
    { slug: 'brakes', label: 'Brakes' },
    { slug: 'wheels', label: 'Wheels & Wheelsets' },
    { slug: 'tyres', label: 'Tyres' },
    { slug: 'drivetrain', label: 'Drivetrain Component' },
    { slug: 'saddle', label: 'Saddle' },
    { slug: 'handlebars', label: 'Handlebars & Cockpit' },
    { slug: 'pedals', label: 'Pedals' },
  ],
  accessory: [
    { slug: 'helmet', label: 'Helmet' },
    { slug: 'clothing', label: 'Clothing' },
    { slug: 'shoes', label: 'Shoes' },
    { slug: 'lighting', label: 'Lighting' },
    { slug: 'tools', label: 'Tools' },
    { slug: 'storage', label: 'Storage & Packs' },
    { slug: 'hydration', label: 'Hydration' },
    { slug: 'maintenance', label: 'Maintenance & Cleaning' },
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
  brand_id: z.string().uuid().nullable().optional(),
  category_id: z.string().uuid().nullable().optional(),
  category_ids: z.array(z.string().uuid()).default([]),
  status: z.enum(PRODUCT_STATUSES).default('draft'),
  scheduled_publish_at: z.string().datetime().nullable().optional(),
  price_gbp: z.coerce.number().min(0),
  compare_at_gbp: z.coerce.number().min(0).nullable().optional(),
  tax_class: z.string().trim().default('standard_vat_20'),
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
