import { z } from 'zod'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

function randomHex6(): string {
  const bytes = new Uint8Array(3)
  globalThis.crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()
}

export function generateBookingReference(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return `PB-BK-${datePart}-${randomHex6()}`
}

export const BOOKING_STATUSES = [
  'pending_review',
  'confirmed',
  'in_progress',
  'completed',
  'cancelled',
  'rescheduled',
] as const

export type BookingStatus = (typeof BOOKING_STATUSES)[number]

export const PREFERRED_WINDOWS = [
  'Morning (08:30 – 12:00)',
  'Afternoon (12:00 – 16:30)',
  'Flexible / First Available',
] as const

export const serviceBookingCreateSchema = z
  .object({
    channel: z.enum(['workshop', 'mobile']),
    customerName: z.string().trim().min(2, 'Please enter your full name.').max(120),
    customerEmail: z.string().trim().email('Please enter a valid email address.').max(160),
    customerPhone: z.string().trim().min(7, 'Please enter a contact telephone number.').max(30),
    bikeId: z.string().uuid().optional().nullable(),
    bikeType: z.string().trim().min(2, 'Please select a bicycle type.').max(60),
    bikeManufacturer: z.string().trim().max(120).optional().nullable(),
    bikeModel: z.string().trim().max(160).optional().nullable(),
    bikeYear: z.coerce.number().int().min(1970).max(2100).optional().nullable(),
    bikeSerialNumber: z.string().trim().max(120).optional().nullable(),
    bikeNotes: z.string().trim().max(1000).optional().nullable(),
    servicePlanId: z.string().trim().max(120).optional().nullable(),
    serviceCatalogId: z.string().trim().max(120).optional().nullable(),
    selectedServiceTitle: z.string().trim().min(2, 'Please select a service or package.').max(200),
    issueDescription: z.string().trim().min(8, 'Please describe the issue or work required.').max(3000),
    slotId: z.string().uuid().optional().nullable(),
    requestedDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Please choose a valid date (YYYY-MM-DD).')
      .optional()
      .nullable(),
    requestedWindow: z.string().trim().max(80).optional().nullable(),
    // Mobile-only fields
    servicePostcode: z.string().trim().max(20).optional().nullable(),
    serviceAddressLine1: z.string().trim().max(200).optional().nullable(),
    serviceAddressLine2: z.string().trim().max(200).optional().nullable(),
    serviceCity: z.string().trim().max(100).optional().nullable(),
    parkingAccessNotes: z.string().trim().max(1000).optional().nullable(),
    photoPaths: z.array(z.string().trim().max(400)).max(4).optional(),
    website_hp: z.string().max(100).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.channel === 'mobile') {
      if (!val.servicePostcode || val.servicePostcode.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['servicePostcode'],
          message: 'Postcode is required for mobile bike servicing.',
        })
      }
      if (!val.serviceAddressLine1 || val.serviceAddressLine1.trim().length < 4) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['serviceAddressLine1'],
          message: 'Service street address is required for mobile bookings.',
        })
      }
      if (!val.serviceCity || val.serviceCity.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['serviceCity'],
          message: 'Town or city is required for mobile bookings.',
        })
      }
    }
    if (!val.slotId && !val.requestedDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['requestedDate'],
        message: 'Please select an available slot or preferred date.',
      })
    }
  })

export const customerBookingActionSchema = z.object({
  action: z.enum(['cancel', 'reschedule']),
  reason: z.string().trim().max(500).optional().nullable(),
  requestedDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable(),
  requestedWindow: z.string().trim().max(80).optional().nullable(),
})

export interface AvailableServiceSlot {
  id: string
  channel: 'workshop' | 'mobile'
  slotDate: string
  startTime: string
  endTime: string
  windowLabel: string
  remainingCapacity: number
  zoneName: string | null
}

export async function getAvailableServiceSlots(
  channel: 'workshop' | 'mobile'
): Promise<AvailableServiceSlot[]> {
  const db = createSupabaseServiceClient()
  if (!db) return []

  const today = new Date().toISOString().slice(0, 10)
  const { data, error } = await db
    .from('service_availability_slots')
    .select('id, channel, slot_date, start_time, end_time, window_label, capacity, booked_count, zone_name')
    .eq('channel', channel)
    .eq('is_active', true)
    .gte('slot_date', today)
    .order('slot_date', { ascending: true })
    .order('start_time', { ascending: true })
    .limit(60)

  if (error || !data) return []

  return data
    .filter((r: any) => Number(r.booked_count) < Number(r.capacity))
    .map((r: any) => ({
      id: String(r.id),
      channel: r.channel as 'workshop' | 'mobile',
      slotDate: String(r.slot_date),
      startTime: String(r.start_time),
      endTime: String(r.end_time),
      windowLabel: String(r.window_label),
      remainingCapacity: Math.max(0, Number(r.capacity) - Number(r.booked_count)),
      zoneName: r.zone_name ? String(r.zone_name) : null,
    }))
}

export function buildDuplicateGuardKey(params: {
  channel: string
  email: string
  bikeKey: string
  serviceTitle: string
  dateKey: string
}): string {
  return [
    params.channel.toLowerCase(),
    params.email.trim().toLowerCase(),
    params.bikeKey.trim().toLowerCase(),
    params.serviceTitle.trim().toLowerCase(),
    params.dateKey.trim(),
  ].join('|')
}

export function canCustomerModifyBooking(status: string): boolean {
  return status === 'pending_review' || status === 'confirmed' || status === 'rescheduled'
}
