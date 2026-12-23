import type { Instrumentation } from 'next'

/** Next.js calls this for every fault on the server that no page handled. */
export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const { reportError } = await import('@/lib/monitoring')
  const fault = error as Error & { digest?: string }
  await reportError({ message: fault?.message ?? String(error), digest: fault?.digest, route: context.routePath || context.routeType, where: 'server' })
}
