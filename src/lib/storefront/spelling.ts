/** Puts a misspelt search right using words from our own product and brand names. No outside service. */
function distance(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) rows[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      // Two letters the wrong way round count once
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1)
    }
  }
  return rows[a.length][b.length]
}

export const vocabulary = (texts: string[]) =>
  [...new Set(texts.flatMap((t) => t.toLowerCase().split(/[^a-z0-9]+/)).filter((w) => w.length > 2))]

/** The corrected search, or null when there is nothing close enough to suggest. */
export function correctQuery(query: string, words: string[]): string | null {
  let changed = false
  const fixed = query.toLowerCase().trim().split(/\s+/).map((word) => {
    // Codes, sizes and short words are left as typed
    if (word.length < 4 || /\d/.test(word) || words.some((w) => w.includes(word))) return word
    const limit = word.length > 6 ? 2 : 1
    let best = word
    let bestDistance = limit + 1
    for (const candidate of words) {
      if (Math.abs(candidate.length - word.length) > limit) continue
      const d = distance(word, candidate)
      if (d < bestDistance) [best, bestDistance] = [candidate, d]
    }
    if (best !== word) changed = true
    return best
  })
  return changed ? fixed.join(' ') : null
}
