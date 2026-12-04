/**
 * Searchable picker over the catalog (models, tools, vector DBs, ...). Featured first.
 */
import { componentsForPicker, isFeatured, KINDS, labelFor } from '@shepherd/catalog'
import type { CatalogComponent, ComponentKind } from '@shepherd/core'
import { Command } from 'cmdk'
import { type ReactNode, useMemo, useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { KindIcon } from '@/lib/kinds'
import { Search } from '@/lib/ui-icons'
import { useDoc } from '@/store/document'

export function ComponentPicker({
  kinds,
  onPick,
  children,
  placeholder,
}: {
  kinds: ComponentKind[]
  onPick: (entry: CatalogComponent) => void
  children: ReactNode
  placeholder?: string
}) {
  const catalog = useDoc((s) => s.catalog)
  const [open, setOpen] = useState(false)
  const groups = useMemo(
    () => (catalog ? kinds.map((k) => ({ kind: k, items: componentsForPicker(catalog, k) })) : []),
    [catalog, kinds],
  )
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="w-[340px]" align="start">
        <Command
          loop
          filter={(value, search, keywords) => {
            const hay = `${value} ${keywords?.join(' ') ?? ''}`.toLowerCase()
            return search
              .toLowerCase()
              .split(/\s+/)
              .every((w) => hay.includes(w))
              ? 1
              : 0
          }}
        >
          <div className="flex items-center gap-2 border-b border-line px-3">
            <Search size={14} className="text-fg-faint" />
            <Command.Input
              autoFocus
              placeholder={
                placeholder ??
                `Search ${kinds.map((k) => KINDS[k].plural.toLowerCase()).join(', ')}…`
              }
              className="h-10 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-fg-faint"
            />
          </div>
          <Command.List className="max-h-[360px] overflow-y-auto p-1">
            <Command.Empty className="px-3 py-6 text-center text-xs text-fg-subtle">
              Nothing matches.
            </Command.Empty>
            {groups.map(({ kind, items }) => {
              const featured = items.filter(isFeatured)
              const rest = items.filter((c) => !isFeatured(c))
              return (
                <div key={kind}>
                  {featured.length > 0 && (
                    <Command.Group heading={`Popular ${KINDS[kind].plural.toLowerCase()}`}>
                      {featured.map((c) => (
                        <PickerItem
                          key={c.type}
                          entry={c}
                          onSelect={() => {
                            onPick(c)
                            setOpen(false)
                          }}
                        />
                      ))}
                    </Command.Group>
                  )}
                  <Command.Group
                    heading={
                      featured.length
                        ? `All ${KINDS[kind].plural.toLowerCase()}`
                        : KINDS[kind].plural
                    }
                  >
                    {rest.map((c) => (
                      <PickerItem
                        key={c.type}
                        entry={c}
                        onSelect={() => {
                          onPick(c)
                          setOpen(false)
                        }}
                      />
                    ))}
                  </Command.Group>
                </div>
              )
            })}
          </Command.List>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

function PickerItem({ entry, onSelect }: { entry: CatalogComponent; onSelect: () => void }) {
  return (
    <Command.Item
      value={`${labelFor(entry)} ${entry.type}`}
      keywords={[entry.className, entry.provider ?? '', entry.description ?? '']}
      onSelect={onSelect}
      className="flex h-9 cursor-default items-center gap-2.5 rounded-[6px] px-2 text-sm text-fg outline-none data-[selected=true]:bg-active"
    >
      <KindIcon kind={entry.kind} size={14} />
      <span className="flex-1 truncate">{labelFor(entry)}</span>
      <span className="max-w-[120px] truncate font-mono text-[10.5px] text-fg-faint">
        {entry.className}
      </span>
    </Command.Item>
  )
}
