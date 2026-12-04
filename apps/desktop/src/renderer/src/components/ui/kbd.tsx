import { cn } from '@/lib/cn'
import { formatShortcut } from '@/lib/platform'

export function Kbd({ shortcut, className }: { shortcut: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)}>
      {formatShortcut(shortcut).map((key) => (
        <kbd
          key={key}
          className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[4px] bg-white/[0.06] px-1 font-sans text-[10.5px] font-medium text-fg-subtle shadow-[inset_0_-1px_0_oklch(1_0_0/0.06)]"
        >
          {key}
        </kbd>
      ))}
    </span>
  )
}
