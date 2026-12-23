"use client"

import { SiteError } from '@/components/ui/SiteError'

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  return <SiteError error={error} retry={retry} area="checkout" />
}
