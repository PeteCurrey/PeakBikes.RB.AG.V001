import { z } from 'zod'
import { PHOTO_PATH, PREFERRED_WINDOWS } from './shared.ts'

/** Checks a booking on the server. Kept out of shared.ts so pages do not download it. */
const optionalText = (max: number) => z.string().trim().max(max).optional().nullable()

export const serviceBookingCreateSchema = z
  .object({
    channel: z.enum(['workshop', 'mobile']),
    services: z.array(z.string().trim().max(120)).min(1, 'Choose a service first.').max(12),
    customerName: z.string().trim().min(2, 'Enter your name.').max(120),
    customerEmail: z.string().trim().email('Enter a valid email address.').max(160),
    customerPhone: z.string().trim().min(7, 'Enter a phone number.').max(30),
    bikeId: z.string().uuid().optional().nullable(),
    bikeType: z.string().trim().min(2, 'Choose your type of bike.').max(60),
    bikeName: optionalText(160),
    motorSystem: optionalText(80),
    notes: optionalText(3000),
    photoPaths: z.array(z.string().regex(PHOTO_PATH)).max(4).optional(),
    startsAt: z.string().datetime({ offset: true }).optional().nullable(),
    requestedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date.').optional().nullable(),
    requestedWindow: z.enum(PREFERRED_WINDOWS).optional().nullable(),
    reminderConsent: z.boolean().optional(),
    servicePostcode: optionalText(20),
    serviceAddressLine1: optionalText(200),
    serviceCity: optionalText(100),
    parkingAccessNotes: optionalText(1000),
    website_hp: z.string().max(100).optional(),
  })
  .superRefine((value, ctx) => {
    const need = (path: string, ok: unknown, message: string) => {
      if (!ok) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message })
    }
    if (value.channel === 'mobile') {
      need('servicePostcode', value.servicePostcode, 'Enter the postcode for the visit.')
      need('serviceAddressLine1', (value.serviceAddressLine1 ?? '').length > 3, 'Enter the address for the visit.')
      need('serviceCity', (value.serviceCity ?? '').length > 1, 'Enter the town for the visit.')
    }
    need('requestedDate', value.startsAt || value.requestedDate, 'Choose a time or a date.')
  })
