function randomHex6(): string {
  const bytes = new Uint8Array(3)
  globalThis.crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()
}

export const BIKE_CATEGORIES = [
  { value: 'mtb', label: 'Mountain (MTB)' },
  { value: 'emtb', label: 'Electric MTB (e-MTB)' },
  { value: 'road', label: 'Road' },
  { value: 'gravel', label: 'Gravel & Adventure' },
  { value: 'hybrid', label: 'Hybrid & Commuter' },
  { value: 'bmx', label: 'BMX' },
  { value: 'kids', label: 'Kids' },
  { value: 'other', label: 'Other' },
] as const

export const COMPONENT_CATEGORIES = [
  { value: 'fork', label: 'Fork' },
  { value: 'rear_shock', label: 'Rear Shock' },
  { value: 'brakes', label: 'Brakes' },
  { value: 'drivetrain', label: 'Drivetrain' },
  { value: 'wheels', label: 'Wheels' },
  { value: 'tyres', label: 'Tyres' },
  { value: 'dropper_post', label: 'Dropper Post' },
  { value: 'handlebars', label: 'Handlebars' },
  { value: 'saddle', label: 'Saddle' },
  { value: 'other', label: 'Other' },
] as const

export const BIKE_VERIFICATION_STATUSES = [
  'pending',
  'verified',
  'rejected',
  'requires_info',
] as const

export const SERVICE_VERIFICATION_STATUSES = [
  'customer_submitted',
  'documentation_provided',
  'admin_verified',
  'approved_provider_verified',
] as const

export function generateOwnershipReference(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return `PB-BIKE-${datePart}-${randomHex6()}`
}

export function generateServiceReference(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return `PB-SVC-${datePart}-${randomHex6()}`
}

export function normalizeSerialNumber(serial?: string | null): string | null {
  if (!serial) return null
  const trimmed = serial.trim().toUpperCase()
  return trimmed.length > 0 ? trimmed : null
}

export function computeMaintenanceTaskStatus(
  nextDueAt?: string | null,
  lastCompletedAt?: string | null,
  now: Date = new Date()
): 'upcoming' | 'due_soon' | 'overdue' | 'completed' {
  if (!nextDueAt) {
    return lastCompletedAt ? 'completed' : 'upcoming'
  }
  const due = new Date(nextDueAt)
  if (Number.isNaN(due.getTime())) {
    return 'upcoming'
  }
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const dueUtc = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate())
  const diffDays = Math.floor((dueUtc - todayUtc) / 86_400_000)

  if (diffDays < 0) return 'overdue'
  if (diffDays <= 14) return 'due_soon'
  return 'upcoming'
}

export function addDaysIsoDate(baseDateStr: string, intervalDays: number): string | null {
  const d = new Date(baseDateStr)
  if (Number.isNaN(d.getTime()) || intervalDays <= 0) return null
  d.setUTCDate(d.getUTCDate() + intervalDays)
  return d.toISOString().slice(0, 10)
}
