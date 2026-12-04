/**
 * ⌘K: one place to run any command or add any of Agno's components by name.
 */

import * as D from '@radix-ui/react-dialog'
import { KINDS, labelFor, searchCatalog } from '@shepherd/catalog'
import { Command } from 'cmdk'
import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Kbd } from '@/components/ui/kbd'
import { KindIcon } from '@/lib/kinds'
import { useDoc } from '@/store/document'
import { useUi } from '@/store/ui'
import { canvasBridge } from '../canvas/bridge'
import { placeComponent } from '../canvas/placement'
import { COMMANDS } from './actions'

export function CommandPalette() {
  const open = useUi((s) => s.commandsOpen)
  const setOpen = useUi((s) => s.setCommandsOpen)
  const catalog = useDoc((s) => s.catalog)
  const project = useDoc((s) => s.project)
  const [query, setQuery] = useState('')

  const commands = useMemo(() => (open ? COMMANDS.filter((c) => c.enabled()) : []), [open])
  const components = useMemo(
    () => (catalog && project && query.trim().length > 0 ? searchCatalog(catalog, query, 30) : []),
    [catalog, project, query],
  )

  const run = (fn: () => void) => {
    setOpen(false)
    setQuery('')
    // Let the dialog close (and return focus) before the command runs.
    requestAnimationFrame(fn)
  }

  return (
    <D.Root
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (!o) setQuery('')
      }}
    >
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <D.Content
          aria-describedby={undefined}
          className="fixed top-[14vh] left-1/2 z-50 w-[600px] -translate-x-1/2 animate-pop overflow-hidden rounded-[14px] bg-overlay shadow-[var(--shadow-popover)] outline-none"
        >
          <D.Title className="sr-only">Command palette</D.Title>
          <Command loop shouldFilter={false} className="cmdk">
            <div className="flex items-center gap-2.5 border-b border-line px-4">
              <Search size={16} className="text-fg-subtle" />
              <Command.Input
                autoFocus
                value={query}
                onValueChange={setQuery}
                placeholder={project ? 'Type a command or a component to add…' : 'Type a command…'}
                className="h-12 flex-1 bg-transparent text-[15px] text-fg outline-none placeholder:text-fg-faint"
              />
              <Kbd shortcut="esc" />
            </div>
            <Command.List className="max-h-[420px] overflow-y-auto p-1.5">
              <Command.Empty className="px-3 py-8 text-center text-sm text-fg-subtle">
                No results.
              </Command.Empty>
              {components.length > 0 && (
                <Command.Group heading="Add component">
                  {components.map((c) => (
                    <Command.Item
                      key={c.type}
                      value={`add:${c.type}`}
                      onSelect={() =>
                        run(() => {
                          const sel = useDoc.getState().selection
                          placeComponent(c.type, {
                            position: canvasBridge.center(),
                            ...(sel.length === 1 && sel[0] ? { targetId: sel[0] } : {}),
                          })
                        })
                      }
                      className="cmdk-item"
                    >
                      <KindIcon kind={c.kind} size={15} />
                      <span className="truncate">{labelFor(c)}</span>
                      <span className="truncate text-xs text-fg-subtle">{KINDS[c.kind].label}</span>
                      <span className="ml-auto max-w-[200px] truncate font-mono text-[10.5px] text-fg-faint">
                        {c.className}
                      </span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              {(['Project', 'Run', 'Edit', 'View'] as const).map((group) => {
                const q = query.trim().toLowerCase()
                const items = commands.filter(
                  (c) => c.group === group && (!q || c.title.toLowerCase().includes(q)),
                )
                if (!items.length) return null
                return (
                  <Command.Group key={group} heading={group}>
                    {items.map((c) => (
                      <Command.Item
                        key={c.id}
                        value={c.id}
                        onSelect={() => run(c.run)}
                        className="cmdk-item"
                      >
                        <span>{c.title}</span>
                        {c.shortcut && <Kbd shortcut={c.shortcut} className="ml-auto" />}
                      </Command.Item>
                    ))}
                  </Command.Group>
                )
              })}
            </Command.List>
          </Command>
        </D.Content>
      </D.Portal>
    </D.Root>
  )
}
