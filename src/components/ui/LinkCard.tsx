import React from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from '@/lib/next-link'

/** A plain text card that leads to another page. */
export function LinkCard({ title, text, note, href, cta }: { title: string; text?: string; note?: string; href: string; cta?: string }) {
  return (
    <Link href={href} className="group flex flex-col justify-between gap-4 rounded border border-line bg-surface p-5 transition-colors hover:border-ink lg:p-6">
      <span>
        <span className="block text-lg font-medium text-ink group-hover:text-brand">{title}</span>
        {text && <span className="mt-1.5 block text-base text-body">{text}</span>}
        {note && <span className="mt-2 block text-sm text-muted">{note}</span>}
      </span>
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
        {cta || 'See more'} <ArrowRight size={16} />
      </span>
    </Link>
  )
}
