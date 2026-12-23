import type { Metadata } from 'next'
import { NewsletterPreferences } from '@/components/sections/NewsletterPreferences'

export const metadata: Metadata = {
  title: 'Newsletter preferences',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
}

export default async function NewsletterPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams
  return <NewsletterPreferences token={typeof token === 'string' ? token : ''} />
}
