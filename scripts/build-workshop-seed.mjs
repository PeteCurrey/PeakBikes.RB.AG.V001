/**
 * Turns data/workshop-price-list.csv and its wording into supabase/seed/workshop_price_list.sql.
 * The seed only adds rows that are missing, so running it twice never undoes a change made in admin.
 */
import fs from 'node:fs'

const [head, ...lines] = fs.readFileSync('data/workshop-price-list.csv', 'utf8').trim().split(/\r?\n/)
const keys = head.split(',')
const rows = lines.map((line) => {
  const cells = line.split(',')
  if (cells.length !== keys.length) throw new Error(`Wrong number of columns: ${line}`)
  return Object.fromEntries(keys.map((key, i) => [key, cells[i]]))
})
const slugs = new Set(rows.map((row) => row.slug))

const content = new Map(
  fs.readFileSync('data/workshop-service-content.psv', 'utf8').split('\n')
    .filter((line) => line.trim() && !line.startsWith('#'))
    .map((line) => line.split('|').map((cell) => cell.trim()))
    .map(([slug, summary, symptoms, included, extra]) => {
      if (!slugs.has(slug) || !extra) throw new Error(`Bad wording row: ${slug}`)
      return [slug, { summary, symptoms, included: included.split(';'), extra: extra.split(';') }]
    })
)

/**
 * Decision 5: a pair of bleeds costs less with Performance, and Premium includes it.
 * Nobody pays twice for work the package already covers, so those jobs cost nothing with it.
 */
const TUNED = ['essential-service', 'standard-service', 'performance-service', 'premium-strip-rebuild', 'kids-bike-service', 'ebike-essential-service', 'ebike-standard-service', 'ebike-premium-service']
const TRUED = TUNED.filter((slug) => !slug.includes('essential') && !slug.includes('kids'))
const DEEP = ['performance-service', 'premium-strip-rebuild', 'ebike-premium-service']
const covered = (packages) => Object.fromEntries(packages.map((slug) => [slug, 0]))
const PACKAGE_PRICES = {
  'hydraulic-brake-bleed-pair': { 'performance-service': 45, 'premium-strip-rebuild': 0 },
  'hydraulic-brake-bleed-single': { 'premium-strip-rebuild': 0 },
  'brake-adjustment-single': covered(TUNED), 'brake-adjustment-pair': covered(TUNED),
  'gear-indexing-single-derailleur': covered(TUNED), 'full-gear-adjustment': covered(TUNED),
  'wheel-true-minor': covered(TRUED), 'full-drivetrain-clean-and-degrease': covered(TRUED),
  'headset-adjustment': covered(TRUED), 'drivetrain-removal-and-deep-clean': covered(DEEP),
}
const EBIKES = ['emtb', 'ebike']
const PEDAL_BIKES = ['mtb', 'road', 'gravel', 'hybrid']
const PACKAGE_BIKES = {
  'kids-bike-service': ['kids'],
  'essential-service': PEDAL_BIKES, 'standard-service': PEDAL_BIKES,
  'performance-service': PEDAL_BIKES, 'premium-strip-rebuild': PEDAL_BIKES,
}

for (const slug of Object.keys(PACKAGE_PRICES)) if (!slugs.has(slug)) throw new Error(`Unknown job ${slug}`)

const text = (value) => (value === null || value === '' ? 'null' : `'${String(value).replaceAll("'", "''")}'`)
const list = (values) => `array[${values.map(text).join(', ')}]::text[]`
const json = (value) => `${text(JSON.stringify(value))}::jsonb`

const values = rows.map((row, i) => {
  const words = content.get(row.slug)
  const visible = ['instant', 'assessment_first'].includes(row.booking_mode)
  if (visible && !words) throw new Error(`No wording for ${row.slug}`)
  if (row.duplicate_of && !slugs.has(row.duplicate_of)) throw new Error(`Unknown duplicate_of on ${row.slug}`)
  const free = row.free_fitting_with ? row.free_fitting_with.split('|') : []
  const unknown = free.find((slug) => !slugs.has(slug))
  if (unknown) throw new Error(`Unknown package ${unknown} on ${row.slug}`)
  const pair = row.slug.replace(/-single(-wheel)?$/, '-pair')
  const bikes = PACKAGE_BIKES[row.slug] ?? (row.slug.startsWith('ebike-') ? EBIKES : [...PEDAL_BIKES, 'kids', ...EBIKES])
  return `  (${[
    text(row.category), text(row.slug), text(row.name.replaceAll(' – ', ', ')), text(words?.summary ?? row.name),
    text(words?.symptoms ?? ''), text(words?.included.join('. ') ?? row.name), list(bikes),
    text(row.mobile_available === 'yes' ? 'both' : 'workshop_only'), row.mobile_available === 'yes', visible,
    row.price_gbp, row.price_confirmed === 'yes', text(row.price_type), row.min_minutes || 'null', row.max_minutes || 'null',
    text(row.booking_mode), text(row.duplicate_of), text(row.fits_product_type), list(free),
    json(PACKAGE_PRICES[row.slug] ?? {}), text(pair !== row.slug && slugs.has(pair) ? pair : null),
    json(words?.included ?? []), json(words?.extra ?? []), i + 1,
  ].join(', ')})`
})

fs.writeFileSync('supabase/seed/workshop_price_list.sql', `-- Built by scripts/build-workshop-seed.mjs from data/workshop-price-list.csv. Do not edit by hand.
-- Adds missing rows only: after the first load, admin is the source of truth.
-- Load to staging first. Run on production only with Pete's explicit yes.
insert into public.service_catalog (
  category_id, slug, name, short_description, symptoms_or_reasons, work_involved, supported_bike_types,
  operation_mode, mobile_capability_verified, workshop_capability_verified, workshop_price_gbp, mobile_price_gbp,
  is_price_confirmed, price_type, pricing_mode, min_minutes, max_minutes, estimated_duration_minutes,
  is_duration_confirmed, booking_mode, duplicate_of, fits_product_type, free_fitting_with, package_prices, pair_slug,
  inclusions_json, exclusions_json, parts_note, sort_order, is_active
)
select
  (select id from public.service_categories where slug = v.category), v.slug, v.name, v.summary, v.symptoms,
  v.work, v.bikes, v.operation_mode, v.mobile, v.visible, v.price, case when v.mobile then v.price end,
  v.confirmed, v.price_type, case v.price_type when 'from' then 'starting_from' else 'fixed' end, v.min_minutes, v.max_minutes,
  v.max_minutes, v.max_minutes is not null, v.booking_mode, v.duplicate_of, v.fits, v.free_with, v.package_prices, v.pair_slug,
  v.included, v.extra, 'Parts extra.', v.sort_order, true
from (values
${values.join(',\n')}
) as v (category, slug, name, summary, symptoms, work, bikes, operation_mode, mobile, visible, price, confirmed,
  price_type, min_minutes, max_minutes, booking_mode, duplicate_of, fits, free_with, package_prices, pair_slug, included, extra, sort_order)
on conflict (slug) do nothing;
`)
console.log(`${rows.length} services, ${content.size} with wording`)
