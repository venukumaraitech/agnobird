import * as M from '@radix-ui/react-dropdown-menu'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { Kbd } from './kbd'

export const Menu = M.Root
export const MenuTrigger = M.Trigger

export function MenuContent({
  children,
  align = 'start',
  className,
}: {
  children: ReactNode
  align?: 'start' | 'end' | 'center'
  className?: string
}) {
  return (
    <M.Portal>
      <M.Content
        align={align}
        sideOffset={6}
        className={cn(
          'z-50 min-w-[200px] animate-pop rounded-[10px] bg-overlay p-1 shadow-[var(--shadow-popover)]',
          className,
        )}
      >
        {children}
      </M.Content>
    </M.Portal>
  )
}

export function MenuItem({
  children,
  icon,
  shortcut,
  danger,
  onSelect,
  disabled,
}: {
  children: ReactNode
  icon?: ReactNode
  shortcut?: string
  danger?: boolean
  onSelect?: () => void
  disabled?: boolean
}) {
  return (
    <M.Item
      disabled={disabled}
      onSelect={onSelect}
      className={cn(
        'flex h-8 cursor-default items-center gap-2.5 rounded-[6px] px-2 text-sm outline-none data-[disabled]:opacity-40 data-[highlighted]:bg-active',
        danger ? 'text-danger' : 'text-fg',
      )}
    >
      {icon && <span className="flex w-4 justify-center text-fg-subtle">{icon}</span>}
      <span className="flex-1">{children}</span>
      {shortcut && <Kbd shortcut={shortcut} />}
    </M.Item>
  )
}

export const MenuSeparator = () => <M.Separator className="my-1 h-px bg-line" />
