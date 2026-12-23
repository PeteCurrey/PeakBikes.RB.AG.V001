import React from 'react'
import { WORKSHOP_ADDRESS_LINE } from '@/config/facts'
import { getOpeningHours } from '@/lib/services/slots'
import { dayName } from '@/lib/storefront/structured-data'

/** The workshop's address, with its hours once they are set in admin. */
export async function VisitUs() {
  const hours = await getOpeningHours()
  return (
    <section aria-label="Where to find us" className="rounded border border-line bg-surface p-5 sm:p-6">
      <h2 className="text-xl font-medium text-ink">Where to bring your bike</h2>
      <p className="mt-2 text-body">{WORKSHOP_ADDRESS_LINE}</p>
      {hours.length > 0 && (
        <dl className="mt-4 grid max-w-xs grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-body">
          {hours.map((day) => (
            <React.Fragment key={day.weekday}>
              <dt>{dayName(day.weekday)}</dt>
              <dd className="text-right">{day.opens} to {day.closes}</dd>
            </React.Fragment>
          ))}
        </dl>
      )}
    </section>
  )
}
