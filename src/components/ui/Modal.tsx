'use client'

import React, { useEffect, useRef } from 'react'

const PLACEMENT = {
  centre: 'm-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] rounded',
  right: 'ml-auto mr-0 my-0 h-dvh max-h-none w-full max-w-md',
  full: 'm-0 h-dvh max-h-none w-full max-w-none',
}

/** A native dialog, so the browser keeps focus inside it and Escape closes it. Render it only while open. */
export function Modal({
  label,
  onClose,
  placement = 'centre',
  className = '',
  children,
}: {
  label: string
  onClose: () => void
  placement?: keyof typeof PLACEMENT
  className?: string
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose()
      }}
      className={`overflow-y-auto bg-surface p-0 text-ink backdrop:bg-night/60 ${PLACEMENT[placement]} ${className}`}
    >
      {children}
    </dialog>
  )
}
