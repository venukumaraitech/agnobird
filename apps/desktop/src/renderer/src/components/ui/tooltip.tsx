import * as T from '@radix-ui/react-tooltip'
import type { ReactNode } from 'react'
import { Kbd } from './kbd'

export const TooltipProvider = ({ children }: { children: ReactNode }) => (
  <T.Provider delayDuration={350} skipDelayDuration={150}>
    {children}
  </T.Provider>
)

export function Tooltip({
  content,
  shortcut,
  side = 'bottom',
  children,
}: {
  content: ReactNode
  shortcut?: string
  side?: 'top' | 'right' | 'bottom' | 'left'
  children: ReactNode
}) {
  return (
    <T.Root>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content
          side={side}
          sideOffset={6}
          className="z-50 flex animate-in items-center gap-2 rounded-[7px] bg-overlay px-2 py-1 text-xs text-fg shadow-[var(--shadow-popover)]"
        >
          {content}
          {shortcut && <Kbd shortcut={shortcut} />}
        </T.Content>
      </T.Portal>
    </T.Root>
  )
}
