import { z } from 'zod'

export const UK_POSTCODE_REGEX =
  /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i

export function normalizeUkPostcode(postcode: string): string {
  const cleaned = postcode.trim().toUpperCase().replace(/\s+/g, '')
  if (cleaned.length <= 3) return cleaned
  return `${cleaned.slice(0, -3)} ${cleaned.slice(-3)}`
}

export const customerProfileSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required.').max(80),
  lastName: z.string().trim().min(1, 'Last name is required.').max(80),
  phone: z
    .string()
    .trim()
    .max(30)
    .optional()
    .nullable(),
  preferredUnits: z.enum(['metric', 'imperial']).default('metric'),
})

export const customerEmailChangeSchema = z.object({
  newEmail: z.string().trim().email('Enter a valid email address.'),
})

export const customerAddressSchema = z.object({
  label: z.string().trim().max(40).optional().nullable(),
  recipientName: z.string().trim().min(2, 'Recipient name is required.').max(120),
  phone: z.string().trim().max(30).optional().nullable(),
  line1: z.string().trim().min(2, 'Address line 1 is required.').max(160),
  line2: z.string().trim().max(160).optional().nullable(),
  city: z.string().trim().min(2, 'City or town is required.').max(100),
  county: z.string().trim().max(100).optional().nullable(),
  postcode: z
    .string()
    .trim()
    .refine(
      (val) => UK_POSTCODE_REGEX.test(val.trim()),
      'Enter a valid UK postcode (e.g. SW1A 1AA).'
    )
    .transform((val) => normalizeUkPostcode(val)),
  country: z.string().trim().min(2).max(2).default('GB'),
  isDefaultShipping: z.boolean().default(false),
  isDefaultBilling: z.boolean().default(false),
})

export const customerConsentUpdateSchema = z.object({
  purpose: z.enum(['marketing_email', 'sms_alerts', 'service_reminders', 'analytics']),
  status: z.enum(['granted', 'withdrawn']),
})

export const customerPrivacyRequestCreateSchema = z.object({
  requestType: z.enum(['access_export', 'erasure']),
  notes: z.string().trim().max(500).optional().nullable(),
})

export interface CustomerLinkCandidate {
  id: string
  email: string
  auth_user_id: string | null
}

export type CustomerLinkDecision =
  | { action: 'reject_unverified' }
  | { action: 'already_linked'; customer: CustomerLinkCandidate }
  | { action: 'link_existing'; customer: CustomerLinkCandidate }
  | { action: 'create_new' }
  | { action: 'ambiguous_duplicate' }
  | { action: 'conflict_claimed' }

/**
 * Pure, deterministic state-machine deciding how to link an authenticated
 * Supabase user to `public.customers`.
 *
 * Security guarantees:
 * - Never links an unverified email (`emailConfirmedAt` must be truthy).
 * - Never claims a customer record already linked to a different `auth_user_id`.
 * - Rejects ambiguous duplicate email records rather than guessing.
 */
export function resolveVerifiedCustomerLinkAction(params: {
  authUserId: string
  emailConfirmedAt: string | null | undefined
  matchingCustomers: CustomerLinkCandidate[]
}): CustomerLinkDecision {
  if (!params.emailConfirmedAt) {
    return { action: 'reject_unverified' }
  }

  const alreadyOwned = params.matchingCustomers.find(
    (c) => c.auth_user_id === params.authUserId
  )
  if (alreadyOwned) {
    return { action: 'already_linked', customer: alreadyOwned }
  }

  if (params.matchingCustomers.length > 1) {
    return { action: 'ambiguous_duplicate' }
  }

  if (params.matchingCustomers.length === 1) {
    const candidate = params.matchingCustomers[0]
    if (candidate.auth_user_id && candidate.auth_user_id !== params.authUserId) {
      return { action: 'conflict_claimed' }
    }
    return { action: 'link_existing', customer: candidate }
  }

  return { action: 'create_new' }
}
