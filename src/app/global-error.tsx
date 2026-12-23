"use client"

import { SiteError } from '@/components/ui/SiteError'
import '@/index.css'

/** The last resort, when the frame around every page has failed. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <title>Something went wrong | Peak Bikes</title>
        <SiteError error={error} retry={retry} area="site" />
      </body>
    </html>
  )
}
