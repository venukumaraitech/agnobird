import * as P from '@radix-ui/react-popover'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export const Popover = P.Root
export const PopoverTrigger = P.Trigger
export const PopoverAnchor = P.Anchor

export function PopoverContent({
  children,
  className,
  align = 'start',
  side = 'bottom',
}: {
  children: ReactNode
  className?: string
  align?: 'start' | 'center' | 'end'
  side?: 'top' | 'right' | 'bottom' | 'left'
}) {
  return (
    <P.Portal>
      <P.Content
        align={align}
        side={side}
        sideOffset={6}
        collisionPadding={12}
        className={cn(
          'z-50 animate-pop overflow-hidden rounded-[10px] bg-overlay shadow-[var(--shadow-popover)] outline-none',
          className,
        )}
      >
        {children}
      </P.Content>
    </P.Portal>
  )
}
