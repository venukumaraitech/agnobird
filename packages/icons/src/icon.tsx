/**
 * The icon factory shared by every Shepherd icon: a 24px grid, round caps and joins, stroke in
 * the current text color.
 */
import type { CSSProperties, ReactNode } from 'react'

export interface IconProps {
  size?: number
  strokeWidth?: number
  className?: string
  color?: string
  /** Fill for solid glyphs such as play and stop. */
  fill?: string
  style?: CSSProperties
}

export type Icon = (props: IconProps) => ReactNode

export function icon(name: string, body: ReactNode): Icon {
  // biome-ignore lint/correctness/noComponentHookFactories: runs once per icon at module load, so each component keeps a stable identity
  const Component = ({
    size = 16,
    strokeWidth = 1.75,
    className,
    color,
    fill,
    style,
  }: IconProps) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill ?? 'none'}
      stroke={color ?? 'currentColor'}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={{ flex: 'none', ...style, ...(color ? { color } : {}) }}
      aria-hidden="true"
      data-icon={name}
    >
      {body}
    </svg>
  )
  Component.displayName = `Icon(${name})`
  return Component
}

/** A small solid circle in the stroke color (eyes, dots of an ellipsis). */
export const Dot = ({ cx, cy, r = 1.15 }: { cx: number; cy: number; r?: number }) => (
  <circle cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />
)
