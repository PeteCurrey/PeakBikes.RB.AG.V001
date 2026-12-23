/** Checks a deployed site from outside: npm run check:site -- https://www.your-domain. It only reads. */
import dns from 'node:dns/promises'

const [address] = process.argv.slice(2)
if (!/^https?:\/\//.test(address ?? '')) {
  console.error('Give the address to check: npm run check:site -- https://www.your-domain')
  process.exit(2)
}
const { origin, hostname } = new URL(address)
let failures = 0
const check = (ok, name, detail = '') => {
  if (!ok) failures += 1
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`)
}
const get = (path) => fetch(new URL(path, origin), { redirect: 'manual', signal: AbortSignal.timeout(15_000) })

if (!(await dns.lookup(hostname).then(() => true, () => false))) {
  console.log(`FAIL ${hostname} does not exist on the internet. Is the domain registered and connected?`)
  process.exit(1)
}
try {
  const home = await get('/')
  check(home.status === 200, 'home page', String(home.status))
  for (const name of ['content-security-policy', 'x-content-type-options', 'x-frame-options', 'referrer-policy', 'strict-transport-security']) check(home.headers.has(name), name)
  const listed = !(home.headers.get('x-robots-tag') ?? '').includes('noindex')
  const real = !hostname.endsWith('.vercel.app')
  check(listed === real, 'search listing', listed ? 'may be listed' : 'hidden from search')
  check((await get('/api/health')).status === 200, 'site can read its database')
  check((await get('/a-page-that-does-not-exist')).status === 404, 'unknown page is a 404')
  const sitemap = (await (await get('/robots.txt')).text()).match(/^Sitemap: (.*)$/m)?.[1]
  check(!real || sitemap?.startsWith(`${origin}/`), 'robots.txt names this address', sitemap)
  const urls = [...(await (await get('/sitemap.xml')).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  check(urls.length > 0, 'sitemap', `${urls.length} pages`)
  const step = Math.max(1, Math.floor(urls.length / 10))
  for (const url of urls.filter((_, i) => i % step === 0).slice(0, 10)) {
    const { pathname } = new URL(url)
    const res = await get(pathname)
    const canonical = (await res.text()).match(/<link rel="canonical" href="([^"]*)/)?.[1]
    check(res.status === 200 && canonical?.replace(/\/$/, '') === url.replace(/\/$/, ''), pathname, `${res.status}, canonical ${canonical}`)
  }
  const again = await get('/')
  check(/HIT|STALE|PRERENDER/.test(again.headers.get('x-vercel-cache') ?? again.headers.get('x-nextjs-cache') ?? ''), 'home page is stored')
} catch (error) {
  check(false, 'the site did not answer', error.cause?.code ?? error.message)
}
console.log(failures ? `\n${failures} failed` : '\nAll passed')
process.exit(failures ? 1 : 0)
