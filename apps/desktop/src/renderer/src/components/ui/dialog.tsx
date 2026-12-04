import * as D from '@radix-ui/react-dialog'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
}: {
  open: boolean
  onOpenChange(open: boolean): void
  title: string
  description?: string
  children: ReactNode
  className?: string
}) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 animate-in bg-black/50 backdrop-blur-[2px]" />
        <D.Content
          className={cn(
            'fixed top-[18vh] left-1/2 z-50 w-[440px] -translate-x-1/2 animate-pop rounded-[14px] bg-overlay p-5 shadow-[var(--shadow-popover)] outline-none',
            className,
          )}
        >
          <D.Title className="text-[15px] font-semibold tracking-[-0.01em] text-fg">
            {title}
          </D.Title>
          {description ? (
            <D.Description className="mt-1 text-sm text-fg-muted">{description}</D.Description>
          ) : (
            <D.Description className="sr-only">{title}</D.Description>
          )}
          <div className="mt-4">{children}</div>
        </D.Content>
      </D.Portal>
    </D.Root>
  )
}
