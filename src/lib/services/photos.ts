import type { SupabaseClient } from '@supabase/supabase-js'
import { PHOTO_PATH } from './shared'

const BUCKET = 'workshop-photos'
const MAX_BYTES = 8 * 1024 * 1024
const MAX_VIDEO_BYTES = 50 * 1024 * 1024

/** Trusts the file's first bytes, not its name or the type the browser claims. */
export function imageKind(bytes: Uint8Array): { ext: 'jpg' | 'png' | 'webp'; type: string } | null {
  const text = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to))
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: 'jpg', type: 'image/jpeg' }
  if (bytes[0] === 0x89 && text(1, 4) === 'PNG') return { ext: 'png', type: 'image/png' }
  if (text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP') return { ext: 'webp', type: 'image/webp' }
  return null
}

export function videoKind(bytes: Uint8Array): { ext: 'mp4' | 'mov' | 'webm'; type: string } | null {
  const text = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to))
  if (text(4, 8) === 'ftyp') {
    const brand = text(8, 12)
    if (brand === 'qt  ') return { ext: 'mov', type: 'video/quicktime' }
    // HEIC photos share this container and are not video
    return /^(isom|iso2|mp41|mp42|avc1|M4V )$/.test(brand) ? { ext: 'mp4', type: 'video/mp4' } : null
  }
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return { ext: 'webm', type: 'video/webm' }
  return null
}

/** Only staff may send video, so the public booking form cannot fill the store with large files. */
export async function savePhoto(db: SupabaseClient, file: unknown, { video = false } = {}): Promise<{ path: string } | { error: string }> {
  if (!(file instanceof Blob)) return { error: 'Choose a photo first.' }
  if (file.size > (video ? MAX_VIDEO_BYTES : MAX_BYTES)) return { error: video ? 'That file is too big. The limit is 50 MB.' : 'That photo is too big. The limit is 8 MB.' }
  const bytes = new Uint8Array(await file.arrayBuffer())
  const photo = imageKind(bytes)
  if (photo && file.size > MAX_BYTES) return { error: 'That photo is too big. The limit is 8 MB.' }
  const kind = photo ?? (video ? videoKind(bytes) : null)
  if (!kind) return { error: video ? 'Use a JPG, PNG or WebP photo, or an MP4, MOV or WebM video.' : 'That file is not a photo we can open. Use a JPG, PNG or WebP.' }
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
