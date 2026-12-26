import site from '../.open-next/worker.js'

const JOB = '/api/internal/cron/orchestrator'

const worker = {
  fetch: site.fetch,

  /** The daily job. Its time is set under "triggers" in wrangler.jsonc. */
  async scheduled(_event, env, ctx) {
    if (!env.CRON_SECRET) return console.warn('Daily job skipped: CRON_SECRET is not set')
    const request = new Request(new URL(JOB, env.NEXT_PUBLIC_SITE_URL || 'https://localhost'), {
      headers: { authorization: `Bearer ${env.CRON_SECRET}` },
    })
    const response = await site.fetch(request, env, ctx)
    if (!response.ok) throw new Error(`Daily job failed with ${response.status}`)
  },
}

export default worker
