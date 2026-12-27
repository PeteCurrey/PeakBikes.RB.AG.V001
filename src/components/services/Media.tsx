import React from 'react'

/** A workshop photo or video, from its temporary link. */
export function Media({ url, label, size }: { url: string; label: string; size: string }) {
  if (/\.(mp4|mov|webm)(\?|$)/i.test(url)) {
    return <video src={url} controls playsInline preload="metadata" aria-label={`${label} video`} className="w-full max-w-sm rounded border border-line" />
  }
  return <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={label} className={`${size} rounded border border-line object-cover`} /></a>
}
