import { z } from 'zod'

export const LEAD_STATUSES = [
  'new',
  'contacted',
  'qualified',
  'quoted',
  'negotiating',
  'won',
  'lost',
] as const

export type LeadStatus = (typeof LEAD_STATUSES)[number]

export const ENQUIRY_TYPES = [
  'general',
  'bike_sizing',
  'custom_build',
  'finance',
  'cycle_to_work',
  'workshop',
  'fleet',
] as const

export const LEAD_PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const

export const CONSENT_PURPOSES = [
  'marketing_email',
  'sms_alerts',
  'service_reminders',
  'analytics',
] as const

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function validateLeadTransition(params: {
  nextStatus: LeadStatus
  wonLostReason?: string | null
}): void {
  if (
    (params.nextStatus === 'won' || params.nextStatus === 'lost') &&
    (!params.wonLostReason || params.wonLostReason.trim().length < 3)
  ) {
    throw new Error(`A won/lost reason is required when marking a lead as ${params.nextStatus}.`)
  }
}

export function calculateQuoteTotalGbp(
  items: { unitPriceGbp: number; qty: number }[]
): number {
  const raw = items.reduce((sum, i) => sum + i.unitPriceGbp * i.qty, 0)
  return Math.round((raw + Number.EPSILON) * 100) / 100
}

export function buildEnquiryCustomerDefaults(email: string, name: string) {
  const parts = name.trim().split(/\s+/)
  return {
    email: normalizeEmail(email),
    firstName: parts[0] || name.trim(),
    lastName: parts.slice(1).join(' ') || null,
    // Submitting an enquiry must NEVER automatically opt the customer into marketing
    marketingOptIn: false,
  }
}

export const leadUpdateSchema = z.object({
  leadId: z.string().uuid(),
  status: z.enum(LEAD_STATUSES).optional(),
  priority: z.enum(LEAD_PRIORITIES).optional(),
  assignedTo: z.string().uuid().nullable().optional(),
  estimatedValueGbp: z.coerce.number().min(0).nullable().optional(),
  nextFollowUpAt: z.string().nullable().optional(),
  wonLostReason: z.string().trim().max(300).nullable().optional(),
  convertedOrderId: z.string().uuid().nullable().optional(),
})

export const leadTaskSchema = z.object({
  leadId: z.string().uuid(),
  title: z.string().trim().min(2).max(200),
  dueAt: z.string().nullable().optional(),
  assignedTo: z.string().uuid().nullable().optional(),
})

export const leadCommSchema = z.object({
  leadId: z.string().uuid(),
  direction: z.enum(['inbound', 'outbound', 'internal_note']),
  channel: z.enum(['email', 'phone', 'in_store', 'web_form', 'note']),
  subject: z.string().trim().max(160).optional(),
  body: z.string().trim().min(2).max(2000),
})

export const createQuoteSchema = z.object({
  customerId: z.string().uuid(),
  leadId: z.string().uuid().nullable().optional(),
  validUntil: z.string().nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
  items: z
    .array(
      z.object({
        sku: z.string().trim().min(1),
        title: z.string().trim().min(1),
        qty: z.coerce.number().int().min(1),
        unitPriceGbp: z.coerce.number().min(0),
      })
    )
    .min(1),
})

export const consentSchema = z.object({
  customerId: z.string().uuid(),
  purpose: z.enum(CONSENT_PURPOSES),
  channel: z.string().trim().default('web'),
  source: z.string().trim().min(2),
  status: z.enum(['granted', 'withdrawn']),
})

export const privacyRequestSchema = z.object({
  customerId: z.string().uuid(),
  requestType: z.enum(['access_export', 'erasure']),
  notes: z.string().trim().max(400).optional(),
})
