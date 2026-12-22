import { createSupabaseServiceClient } from '@/lib/supabase/server'

export interface MobileServiceArea {
  id: string
  postcodePrefix: string
  zoneName: string
  townsCovered: string | null
  travelSurchargeGbp: number
  minimumBookingGbp: number | null
  isActive: boolean
  notes: string | null
}

export interface PostcodeCheckResult {
  covered: boolean
  normalizedPostcode: string
  matchedPrefix: string | null
  area: MobileServiceArea | null
  message: string
}

export const BASELINE_MOBILE_AREAS: MobileServiceArea[] = [
  {
    id: 'area-s40',
    postcodePrefix: 'S40',
    zoneName: 'Chesterfield Central & West',
    townsCovered: 'Chesterfield, Brampton, Walton',
    travelSurchargeGbp: 0,
    minimumBookingGbp: null,
    isActive: true,
    notes: 'Primary Chesterfield mobile workshop zone.',
  },
  {
    id: 'area-s41',
    postcodePrefix: 'S41',
    zoneName: 'Chesterfield North & Hasland',
    townsCovered: 'Chesterfield, Hasland, Old Whittington',
    travelSurchargeGbp: 0,
    minimumBookingGbp: null,
    isActive: true,
    notes: 'Home base zone near Unit 2 Old Brick Works Lane.',
  },
  {
    id: 'area-s42',
    postcodePrefix: 'S42',
    zoneName: 'Chesterfield South & Clay Cross',
    townsCovered: 'Wingerworth, Clay Cross, Tupton, Holymoorside',
    travelSurchargeGbp: 0,
    minimumBookingGbp: null,
    isActive: true,
    notes: 'Core mobile coverage area.',
  },
  {
    id: 'area-s43',
    postcodePrefix: 'S43',
    zoneName: 'Staveley & Barlborough',
    townsCovered: 'Staveley, Clowne, Barlborough, Eckington',
    travelSurchargeGbp: 0,
    minimumBookingGbp: null,
    isActive: true,
    notes: 'Core mobile coverage area.',
  },
  {
    id: 'area-s45',
    postcodePrefix: 'S45',
    zoneName: 'Dronfield & North Derbyshire',
    townsCovered: 'Dronfield, Coal Aston, Holmesfield',
    travelSurchargeGbp: 0,
    minimumBookingGbp: null,
    isActive: true,
    notes: 'Core mobile coverage area.',
  },
  {
    id: 'area-de4',
    postcodePrefix: 'DE4',
    zoneName: 'Matlock & Peak Edge',
    townsCovered: 'Matlock, Darley Dale, Wirksworth',
    travelSurchargeGbp: 0,
    minimumBookingGbp: null,
    isActive: true,
    notes: 'Peak District edge mobile coverage zone.',
  },
  {
    id: 'area-de45',
    postcodePrefix: 'DE45',
    zoneName: 'Bakewell & Chatsworth',
    townsCovered: 'Bakewell, Baslow, Hathersage edge',
    travelSurchargeGbp: 0,
    minimumBookingGbp: null,
    isActive: true,
    notes: 'Peak District edge mobile coverage zone.',
  },
]

export function normalizeUkPostcode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, ' ')
}

export function extractOutwardPrefix(raw: string): string {
  const compact = raw.trim().toUpperCase().replace(/\s+/g, '')
  if (compact.length <= 3) return compact
  // UK outward code is everything except the last 3 inward characters when full postcode provided
  if (/^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(compact)) {
    return compact.slice(0, -3)
  }
  return compact
}

export async function getMobileServiceAreas(): Promise<MobileServiceArea[]> {
  const db = createSupabaseServiceClient()
  if (!db) return BASELINE_MOBILE_AREAS

  const { data, error } = await db
    .from('mobile_service_areas')
    .select('*')
    .eq('is_active', true)
    .order('postcode_prefix', { ascending: true })

  if (error || !data || data.length === 0) {
    return BASELINE_MOBILE_AREAS
  }

  return data.map((r: any) => ({
    id: String(r.id),
    postcodePrefix: String(r.postcode_prefix).toUpperCase(),
    zoneName: String(r.zone_name),
    townsCovered: r.towns_covered ? String(r.towns_covered) : null,
    travelSurchargeGbp: Number(r.travel_surcharge_gbp ?? 0),
    minimumBookingGbp:
      r.minimum_booking_gbp !== null && r.minimum_booking_gbp !== undefined
        ? Number(r.minimum_booking_gbp)
        : null,
    isActive: Boolean(r.is_active),
    notes: r.notes ? String(r.notes) : null,
  }))
}

export async function checkMobilePostcodeCoverage(rawPostcode: string): Promise<PostcodeCheckResult> {
  const normalized = normalizeUkPostcode(rawPostcode)
  if (!normalized || normalized.length < 2) {
    return {
      covered: false,
      normalizedPostcode: normalized,
      matchedPrefix: null,
      area: null,
      message: 'Please enter a valid UK postcode or outward prefix (e.g. S41 7JD).',
    }
  }

  const areas = await getMobileServiceAreas()
  const outward = extractOutwardPrefix(normalized)
  const compact = normalized.replace(/\s+/g, '')

  // Match longest prefix first so DE45 matches before DE4
  const sorted = [...areas].sort((a, b) => b.postcodePrefix.length - a.postcodePrefix.length)
  const matched =
    sorted.find((a) => outward === a.postcodePrefix) ??
    sorted.find((a) => compact.startsWith(a.postcodePrefix)) ??
    null

  if (!matched) {
    return {
      covered: false,
      normalizedPostcode: normalized,
      matchedPrefix: null,
      area: null,
      message: `${normalized} is currently outside our confirmed mobile workshop coverage area. You can still book into our Chesterfield workshop or submit an out-of-area enquiry.`,
    }
  }

  const surchargeText =
    matched.travelSurchargeGbp > 0
      ? ` (Travel surcharge: £${matched.travelSurchargeGbp.toFixed(2)})`
      : ' (No travel surcharge)'

  return {
    covered: true,
    normalizedPostcode: normalized,
    matchedPrefix: matched.postcodePrefix,
    area: matched,
    message: `Good news — ${matched.zoneName} (${matched.postcodePrefix}) is within our mobile service area${surchargeText}.`,
  }
}
