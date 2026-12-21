import { z } from 'zod'

export const PRIVATE_CUSTOMER_DOC_BUCKET = 'customer-documents' as const
export const MAX_CUSTOMER_DOC_BYTES = 10 * 1024 * 1024 // 10 MB
export const SIGNED_URL_TTL_SECONDS = 300 // 5 minutes

export const ALLOWED_CUSTOMER_DOC_MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
] as const

export const CUSTOMER_DOC_TYPES = [
  'invoice',
  'receipt',
  'credit_note',
  'warranty_certificate',
] as const

export type CustomerDocType = (typeof CUSTOMER_DOC_TYPES)[number]

export const customerDocUploadSchema = z.object({
  orderId: z.string().uuid(),
  customerId: z.string().uuid().nullable().optional(),
  docType: z.enum(CUSTOMER_DOC_TYPES),
})

export function validateCustomerDocumentFile(file: {
  name: string
  type: string
  size: number
}): { ok: true; safeFileName: string; mimeType: string } | { ok: false; error: string } {
  if (!file || file.size <= 0) {
    return { ok: false, error: 'Document file is empty.' }
  }
  if (file.size > MAX_CUSTOMER_DOC_BYTES) {
    return { ok: false, error: 'Document exceeds the 10 MB maximum file size.' }
  }

  const mimeType = (file.type || '').toLowerCase().trim()
  if (!ALLOWED_CUSTOMER_DOC_MIME_TYPES.includes(mimeType as any)) {
    return {
      ok: false,
      error: 'Unsupported document type. Allowed types: PDF, PNG, JPEG.',
    }
  }

  const baseName = file.name.split(/[/\\]/).pop() ?? 'document.pdf'
  const safeFileName = baseName
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/\.{2,}/g, '.')
    .toLowerCase()

  if (!safeFileName || safeFileName.startsWith('.')) {
    return { ok: false, error: 'Invalid document filename.' }
  }

  return { ok: true, safeFileName, mimeType }
}

export function buildPrivateDocumentPath(params: {
  orderId: string
  docType: CustomerDocType
  safeFileName: string
  timestampMs?: number
}): string {
  const ts = params.timestampMs ?? Date.now()
  return `orders/${params.orderId}/${params.docType}/${ts}-${params.safeFileName}`
}

/**
 * Verifies that a customer owns a document record before issuing a signed URL.
 * Rejects any cross-customer access attempt.
 */
export function assertCustomerOwnsDocument(params: {
  documentCustomerId: string | null
  authenticatedCustomerId: string
}): void {
  if (
    !params.documentCustomerId ||
    params.documentCustomerId !== params.authenticatedCustomerId
  ) {
    throw new Error('Forbidden: document does not belong to the authenticated customer.')
  }
}
