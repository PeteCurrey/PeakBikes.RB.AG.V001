'use client'

import React from 'react'
import { Link } from '@/lib/next-link'
import { ChevronRight } from 'lucide-react'

export interface BreadcrumbItem {
  label: string
  href?: string
}

export function EditorialBreadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex flex-wrap items-center gap-2 text-xs font-light tracking-[0.06em] text-av-mist"
    >
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1
        return (
          <React.Fragment key={`${item.label}-${idx}`}>
            {idx > 0 && <ChevronRight className="h-3 w-3 text-av-graphite" aria-hidden="true" />}
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="transition-colors hover:text-av-accent"
              >
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? 'text-av-ivory' : 'text-av-mist'} aria-current={isLast ? 'page' : undefined}>
                {item.label}
              </span>
            )}
          </React.Fragment>
        )
      })}
    </nav>
  )
}
