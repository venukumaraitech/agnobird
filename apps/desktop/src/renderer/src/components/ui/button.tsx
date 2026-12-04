import { type ButtonHTMLAttributes, forwardRef } from 'react'
import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md'

const variants: Record<Variant, string> = {
  // Agno's call-to-action style: solid signal orange, uppercase mono label.
  primary:
    'bg-brand text-brand-fg hover:bg-brand-strong shadow-[inset_0_1px_0_rgb(255_255_255/0.22)] font-mono font-medium uppercase tracking-[0.04em]',
  secondary:
    'bg-raised text-fg hover:bg-overlay shadow-[inset_0_0_0_1px_var(--color-line-strong)] font-mono uppercase tracking-[0.04em]',
  ghost: 'text-fg-muted hover:text-fg hover:bg-hover',
  danger: 'text-danger hover:bg-danger/10',
}
const sizes: Record<Size, string> = {
  sm: 'h-7 px-2.5 gap-1.5 text-[11px] rounded-[7px]',
  md: 'h-8 px-3.5 gap-2 text-[12px] rounded-[8px]',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'secondary', size = 'md', className, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap transition-colors duration-100 disabled:pointer-events-none disabled:opacity-40',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  ),
)
Button.displayName = 'Button'

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  size?: 'sm' | 'md'
  active?: boolean
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ size = 'md', active, className, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-[7px] text-fg-subtle transition-colors duration-100 hover:bg-hover hover:text-fg disabled:pointer-events-none disabled:opacity-40',
        size === 'sm' ? 'size-6' : 'size-8',
        active && 'bg-active text-fg',
        className,
      )}
      {...props}
    />
  ),
)
IconButton.displayName = 'IconButton'
