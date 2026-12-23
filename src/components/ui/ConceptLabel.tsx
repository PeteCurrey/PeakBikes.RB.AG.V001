import React from 'react'

/** Goes on every picture that is not a photograph of the real van, workshop or bike. Its parent must be `relative`. */
export function ConceptLabel({ className = 'bottom-3 left-3' }: { className?: string }) {
  return (
    <span className={`absolute z-10 rounded-sm bg-night/90 px-2.5 py-1 text-xs font-medium text-white ${className}`}>
      Concept visualisation
    </span>
  )
}
