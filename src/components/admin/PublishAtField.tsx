/** Turns a stored time into what a date-and-time box needs, in the clock staff use. */
export function toLocalInput(iso?: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

export function PublishAtField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="block text-xs text-body">
      Publish on or after
      <input
        type="datetime-local"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 block w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink"
      />
      <span className="mt-1 block text-muted">
        Scheduled items go live in the next overnight update after this time. To go live at an exact time, publish by hand.
      </span>
    </label>
  )
}
