import React from 'react'
import NextLink, { type LinkProps } from 'next/link'

interface CompatLinkProps extends Omit<LinkProps, 'href'> {
  to?: string
  href?: string
  className?: string
  children?: React.ReactNode
  onClick?: React.MouseEventHandler<HTMLAnchorElement>
  [key: string]: unknown
}

export function Link({ to, href, children, ...rest }: CompatLinkProps) {
  const target = href ?? to ?? '/'
  return (
    <NextLink href={target} {...rest}>
      {children}
    </NextLink>
  )
}

export default Link
