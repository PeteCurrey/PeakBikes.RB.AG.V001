import { registerHooks } from 'node:module'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import fs from 'node:fs'

const rootSrc = path.resolve(process.cwd(), 'src')

function resolveWithExt(candidate) {
  for (const ext of ['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx']) {
    const full = candidate + ext
    if (fs.existsSync(full) && fs.statSync(full).isFile()) {
      return pathToFileURL(full).href
    }
  }
  return null
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'next/headers' || specifier === 'next/navigation' || specifier === 'next/cache') {
      return nextResolve(`${specifier}.js`, context)
    }
    if (specifier.startsWith('@/')) {
      const target = path.join(rootSrc, specifier.slice(2))
      const resolved = resolveWithExt(target)
      if (resolved) return { url: resolved, shortCircuit: true }
    }
    if ((specifier.startsWith('./') || specifier.startsWith('../')) && context.parentURL) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL))
      const resolved = resolveWithExt(path.resolve(parentDir, specifier))
      if (resolved) return { url: resolved, shortCircuit: true }
    }
    return nextResolve(specifier, context)
  },
})
