/** Set NEXT_PUBLIC_GA_MEASUREMENT_ID to turn on Google Analytics. Without it, nothing about it appears. */
export const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || null

/** The page address without searches or codes. Null for a page that is private to one customer. */
export function publicAddress(origin: string, pathname: string): string | null {
  if (/^\/(workshop\/job|newsletter|account|checkout|admin|login)(\/|$)/.test(pathname)) return null
  return `${origin}${pathname}`
}

export function removeAnalyticsCookies() {
  const parts = window.location.hostname.split('.')
  for (const name of document.cookie.split(';').map((item) => item.split('=')[0].trim()).filter((item) => /^_ga(_|$)/.test(item))) {
    document.cookie = `${name}=; Max-Age=0; path=/`
    parts.forEach((_, i) => { document.cookie = `${name}=; Max-Age=0; path=/; domain=.${parts.slice(i).join('.')}` })
  }
}
