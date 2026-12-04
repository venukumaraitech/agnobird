import {
  forwardRef,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
  useLayoutEffect,
  useRef,
} from 'react'
import { cn } from '@/lib/cn'

const field =
  'w-full rounded-[7px] bg-ink/[0.035] px-2.5 text-sm text-fg placeholder:text-fg-faint shadow-[inset_0_0_0_1px_var(--color-line)] transition-shadow duration-100 hover:shadow-[inset_0_0_0_1px_var(--color-line-strong)] focus:outline-none focus:shadow-[inset_0_0_0_1px_var(--color-brand),0_0_0_3px_var(--color-brand-soft)] disabled:opacity-50'

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { mono?: boolean }
>(({ className, mono, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      field,
      'h-8',
      mono && 'font-mono text-xs placeholder:font-sans placeholder:text-sm',
      className,
    )}
    spellCheck={false}
    {...props}
  />
))
Input.displayName = 'Input'

/** Textarea that grows with its content (up to `maxRows`). */
export const AutoTextarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & {
    minRows?: number
    maxRows?: number
    mono?: boolean
  }
>(({ className, minRows = 2, maxRows = 14, mono, value, ...props }, forwarded) => {
  const inner = useRef<HTMLTextAreaElement | null>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-measure whenever the content changes
  useLayoutEffect(() => {
    const el = inner.current
    if (!el) return
    const line = 18
    el.style.height = 'auto'
    const rows = Math.min(maxRows, Math.max(minRows, Math.ceil((el.scrollHeight - 12) / line)))
    el.style.height = `${rows * line + 12}px`
  }, [value, minRows, maxRows])
  return (
    <textarea
      ref={(el) => {
        inner.current = el
        if (typeof forwarded === 'function') forwarded(el)
        else if (forwarded) forwarded.current = el
      }}
      value={value}
      className={cn(
        field,
        'resize-none py-1.5 leading-[18px]',
        mono && 'font-mono text-xs placeholder:font-sans placeholder:text-sm',
        className,
      )}
      {...props}
    />
  )
})
AutoTextarea.displayName = 'AutoTextarea'
