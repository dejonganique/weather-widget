import type { CSSProperties } from 'react'

type IconProps = {
  /** URL of a single-colour SVG */
  src: string
  className?: string
}

/** Decorative icon in the current text colour; always put the meaning in visible text next to it. */
export function Icon({ src, className = '' }: IconProps) {
  return (
    <span
      aria-hidden="true"
      className={`icon ${className}`}
      style={{ '--icon': `url("${src}")` } as CSSProperties}
    />
  )
}
