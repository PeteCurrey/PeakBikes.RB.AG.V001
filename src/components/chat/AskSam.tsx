'use client'

/** Opens the assistant with a question already typed, for the customer to send. */
export function AskSam({ prompt, specialist = 'trail_assistant', label = 'Ask Sam about these' }: {
  prompt: string; specialist?: 'trail_assistant' | 'bike_builder' | 'pit_crew'; label?: string
}) {
  return (
    <button type="button" className="btn btn-secondary" onClick={() => window.dispatchEvent(new CustomEvent('pb:open-pit-crew', { detail: { prompt, specialist } }))}>
      {label}
    </button>
  )
}
