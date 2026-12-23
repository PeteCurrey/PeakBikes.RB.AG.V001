import type { SupabaseClient } from '@supabase/supabase-js'
import { PHOTO_PATH } from './shared'

const BUCKET = 'workshop-photos'
const MAX_BYTES = 8 * 1024 * 1024

/** Trusts the file's first bytes, not its name or the type the browser claims. */
export function imageKind(bytes: Uint8Array): { ext: 'jpg' | 'png' | 'webp'; type: string } | null {
  const text = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to))
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: 'jpg', type: 'image/jpeg' }
  if (bytes[0] === 0x89 && text(1, 4) === 'PNG') return { ext: 'png', type: 'image/png' }
  if (text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP') return { ext: 'webp', type: 'image/webp' }
  return null
}

export async function savePhoto(db: SupabaseClient, file: unknown): Promise<{ path: string } | { error: string }> {
  if (!(file instanceof Blob)) return { error: 'Choose a photo first.' }
  if (file.size > MAX_BYTES) return { error: 'That photo is too big. The limit is 8 MB.' }
  const bytes = new Uint8Array(await file.arrayBuffer())
  const kind = imageKind(bytes)
  if (!kind) return { error: 'That file is not a photo we can open. Use a JPG, PNG or WebP.' }
  const path = `${globalThis.crypto.randomUUID()}.${kind.ext}`
  const { error } = await db.storage.from(BUCKET).upload(path, bytes, { contentType: kind.type, upsert: false })
  if (error) {
    console.error('[photos] upload failed', { message: error.message })
    return { error: 'We could not save that photo. Please try again.' }
  }
  return { path }
}

/** Private photos are shown through links that stop working after an hour. */
export async function signPhotos(db: SupabaseClient, paths: string[]): Promise<Record<string, string>> {
  const safe = [...new Set(paths)].filter((path) => PHOTO_PATH.test(path))
  if (safe.length === 0) return {}
  const { data, error } = await db.storage.from(BUCKET).createSignedUrls(safe, 3600)
  if (error) console.error('[photos] signing failed', { message: error.message })
  return Object.fromEntries((data ?? []).filter((item) => item.path && item.signedUrl).map((item) => [item.path!, item.signedUrl]))
}
