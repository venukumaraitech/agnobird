import { cn } from '@/lib/cn'

export function Segmented<T extends string | number | boolean>({
  value,
  options,
  onChange,
  className,
}: {
  value: T | undefined
  options: Array<{ value: T; label: string }>
  onChange: (value: T) => void
  className?: string
}) {
  return (
    <div
      role="radiogroup"
      className={cn(
        'flex h-8 w-full items-center gap-0.5 rounded-[8px] bg-white/[0.035] p-0.5 shadow-[inset_0_0_0_1px_var(--color-line)]',
        className,
      )}
    >
      {options.map((o) => {
        const selected = o.value === value
        return (
          // biome-ignore lint/a11y/useSemanticElements: a styled segmented control; buttons with radio semantics are the WAI-ARIA pattern
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={cn(
              'h-full min-w-0 flex-auto truncate rounded-[6px] px-1.5 text-xs capitalize transition-colors duration-100',
              selected
                ? 'bg-raised text-fg shadow-[inset_0_0_0_1px_var(--color-line-strong)]'
                : 'text-fg-subtle hover:text-fg',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
