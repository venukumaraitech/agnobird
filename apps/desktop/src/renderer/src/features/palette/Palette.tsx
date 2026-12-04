/**
 * Left sidebar: everything Agno can do, draggable onto the canvas.
 */
import {
  componentsForPicker,
  isFeatured,
  KINDS,
  labelFor,
  PALETTE_KINDS,
  searchCatalog,
} from '@shepherd/catalog'
import type { CatalogComponent, ComponentKind } from '@shepherd/core'
import { ChevronRight, Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/cn'
import { KindIcon, KindTile, kindColor } from '@/lib/kinds'
import { useDoc } from '@/store/document'
import { canvasBridge } from '../canvas/bridge'
import { setDragPayload } from '../canvas/dnd'
import { placeComponent } from '../canvas/placement'

const HERO: ComponentKind[] = ['agent', 'team', 'workflow']
const PREVIEW = 6

function place(entry: CatalogComponent) {
  const { selection } = useDoc.getState()
  const targetId =
    KINDS[entry.kind].placement === 'inline' && selection.length === 1 ? selection[0] : undefined
  placeComponent(entry.type, { position: canvasBridge.center(), ...(targetId ? { targetId } : {}) })
}

export function Palette() {
  const catalog = useDoc((s) => s.catalog)
  const [query, setQuery] = useState('')
  const results = useMemo(
    () => (catalog && query ? searchCatalog(catalog, query, 60) : []),
    [catalog, query],
  )

  if (!catalog) return <aside className="w-[264px] shrink-0 border-r border-line bg-surface" />

  return (
    <aside className="flex h-full w-[264px] shrink-0 flex-col border-r border-line bg-surface">
      <div className="px-3 pt-3 pb-2">
        <div className="relative">
          <Search
            size={13}
            className="pointer-events-none absolute top-2.5 left-2.5 text-fg-faint"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${catalog.size} components…`}
            className="pl-7"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute top-2 right-2 text-fg-faint hover:text-fg"
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        {query ? (
          <div className="pt-1">
            {results.length === 0 && (
              <p className="px-2 py-6 text-center text-xs text-fg-subtle">
                No components match “{query}”.
              </p>
            )}
            {results.map((c) => (
              <PaletteItem key={c.type} entry={c} showKind />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-1.5 px-1 pt-1 pb-3">
              {HERO.map((kind) => {
                const entry = catalog.ofKind(kind)[0]
                if (!entry) return null
                return (
                  <Tooltip key={kind} content={KINDS[kind].blurb} side="bottom">
                    <button
                      type="button"
                      draggable
                      onDragStart={(e) => setDragPayload(e, entry.type)}
                      onClick={() => place(entry)}
                      className="group flex cursor-grab flex-col items-center gap-2 rounded-[10px] bg-white/[0.025] px-1 pt-3 pb-2.5 shadow-[inset_0_0_0_1px_var(--color-line)] transition-all duration-150 hover:-translate-y-px hover:bg-white/[0.045] active:cursor-grabbing"
                      style={{ ['--k' as string]: kindColor(kind) }}
                    >
                      <KindTile kind={kind} size={32} />
                      <span className="text-xs font-medium text-fg">{KINDS[kind].label}</span>
                    </button>
                  </Tooltip>
                )
              })}
            </div>
            {PALETTE_KINDS.filter((k) => !HERO.includes(k)).map((kind) => (
              <KindSection
                key={kind}
                kind={kind}
                items={componentsForPicker(catalog, kind)}
                onBrowse={() => setQuery(KINDS[kind].label)}
              />
            ))}
          </>
        )}
      </div>
    </aside>
  )
}

function KindSection({
  kind,
  items,
  onBrowse,
}: {
  kind: ComponentKind
  items: CatalogComponent[]
  onBrowse: () => void
}) {
  const [open, setOpen] = useState(kind === 'model' || kind === 'toolkit')
  const [all, setAll] = useState(false)
  const featured = items.filter(isFeatured)
  const shown = all ? items : (featured.length ? featured : items).slice(0, PREVIEW)
  const hidden = items.length - shown.length
  return (
    <section className="mb-0.5">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex h-8 w-full items-center gap-1.5 rounded-[6px] px-2 text-left text-xs font-semibold text-fg-muted hover:text-fg"
      >
        <ChevronRight
          size={13}
          className={cn('text-fg-faint transition-transform duration-150', open && 'rotate-90')}
        />
        <span className="flex-1">{KINDS[kind].plural}</span>
        <span className="text-[10.5px] font-normal text-fg-faint tabular-nums">{items.length}</span>
      </button>
      {open && (
        <div className="pb-1">
          {shown.map((c) => (
            <PaletteItem key={c.type} entry={c} />
          ))}
          {hidden > 0 && (
            <button
              type="button"
              onClick={() => (items.length > 40 ? onBrowse() : setAll(true))}
              className="ml-2 flex h-7 items-center rounded-[6px] px-2 text-xs text-fg-subtle hover:bg-hover hover:text-fg"
            >
              Show {hidden} more
            </button>
          )}
        </div>
      )}
    </section>
  )
}

function PaletteItem({ entry, showKind }: { entry: CatalogComponent; showKind?: boolean }) {
  return (
    <button
      type="button"
      draggable
      onDragStart={(e) => setDragPayload(e, entry.type)}
      onClick={() => place(entry)}
      title={entry.description ?? entry.type}
      className="group flex h-8 w-full cursor-grab items-center gap-2.5 rounded-[7px] px-2 text-left text-sm text-fg-muted transition-colors duration-100 hover:bg-hover hover:text-fg active:cursor-grabbing"
    >
      <KindIcon kind={entry.kind} size={14} />
      <span className="flex-1 truncate">{labelFor(entry)}</span>
      {showKind && <span className="text-[10.5px] text-fg-faint">{KINDS[entry.kind].label}</span>}
    </button>
  )
}
