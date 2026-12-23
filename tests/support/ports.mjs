/** Each suite can run in its own slot, so several can use the one build at the same time. */
const slot = Number(process.env.TEST_SLOT ?? 0)
export const SITE_PORT = 3199 + slot
export const SITE = `http://127.0.0.1:${SITE_PORT}`
export const SUPABASE_PORT = 54399 + slot * 10
export const PROVIDERS_PORT = 54398 + slot * 10
