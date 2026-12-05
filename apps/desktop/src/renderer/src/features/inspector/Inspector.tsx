/**
 * Right-hand inspector: the selected component's parameters, or the flow overview.
 */
import { KINDS, labelFor, paramSections } from '@shepherd/catalog'
import {
  type CatalogComponent,
  type Component,
  type ComponentKind,
  type Diagnostic,
  deleteComponents,
  duplicateComponents,
  type ParamValue,
  setParam,
} from '@shepherd/core'
import { useMemo, useState } from 'react'
import { IconButton } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/menu'
import { cn } from '@/lib/cn'
import { KindTile } from '@/lib/kinds'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Copy,
  Info,
  MoreHorizontal,
  Search,
  Trash2,
  X,
} from '@/lib/ui-icons'
import { useDoc } from '@/store/document'
import { toast } from '@/store/toasts'
import { useUi } from '@/store/ui'
import { titleOf } from '../canvas/graph'
import { ParamField } from './fields'

/** What a newcomer needs to fill in, per kind. Everything else is one click away. */
const BASIC: Partial<Record<ComponentKind, string[]>> = {
  agent: ['name', 'model', 'instructions', 'tools'],
  team: ['name', 'mode', 'model', 'members', 'instructions'],
  workflow: ['name', 'steps'],
}

export function Inspector() {
  const selection = useDoc((s) => s.selection)
  const components = useDoc((s) => s.doc.flow.components)
  const selected = selection.filter((id) => components[id])
  return (
    <aside className="flex h-full w-[344px] shrink-0 flex-col border-l border-line bg-surface">
      {selected.length === 1 && selected[0] ? (
        <ComponentInspector key={selected[0]} id={selected[0]} />
      ) : selected.length > 1 ? (
        <MultiInspector ids={selected} />
      ) : (
        <FlowOverview />
      )}
    </aside>
  )
}

// ------------------------------------------------------------------------------ one component

function ComponentInspector({ id }: { id: string }) {
  const component = useDoc((s) => s.doc.flow.components[id]) as Component
  const catalog = useDoc((s) => s.catalog)
  const diagnostics = useDoc((s) => s.diagnostics)
  const apply = useDoc((s) => s.apply)
  const entry = catalog?.get(component.type)
  const [filter, setFilter] = useState('')
  const own = diagnostics.filter((d) => d.componentId === id)

  const sections = useMemo(() => (entry ? paramSections(entry) : []), [entry])
  const q = filter.trim().toLowerCase()
  const filtered = q
    ? sections
        .map((s) => ({
          ...s,
          params: s.params.filter(
            (p) => p.name.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q),
          ),
        }))
        .filter((s) => s.params.length)
    : sections

  const change = (key: string, value: ParamValue | undefined, opts?: { coalesce?: boolean }) => {
    const state = useDoc.getState()
    state.apply(setParam(state.doc, state.catalog ?? undefined, id, key, value), {
      label: `Edit ${key.replace(/_/g, ' ')}`,
      ...(opts?.coalesce ? { coalesceKey: `${id}.${key}` } : {}),
    })
  }

  const totalParams = sections.reduce((n, s) => n + s.params.length, 0)
  const allSettings = useUi((s) => s.allSettings)
  const setAllSettings = useUi((s) => s.setAllSettings)
  const [essentials, ...rest] = sections
  // The basic view: the few fields each kind needs, plus anything required or already set.
  const basic = new Set(entry ? (BASIC[entry.kind] ?? []) : [])
  const basicParams = (essentials?.params ?? []).filter(
    (p) => basic.has(p.name) || p.required || component.params[p.name] !== undefined,
  )
  const restCount =
    rest.reduce((n, s) => n + s.params.length, 0) +
    (essentials?.params.length ?? 0) -
    basicParams.length
  const restSet = rest.reduce(
    (n, s) => n + s.params.filter((p) => component.params[p.name] !== undefined).length,
    0,
  )
  // Only the essentials until the user asks for everything (or searches).
  const showAll = allSettings || restCount === 0

  return (
    <>
      <header className="border-b border-line px-4 pt-3.5 pb-3">
        <div className="flex items-start gap-3">
          <KindTile kind={entry?.kind} size={36} />
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="truncate text-[15px] font-semibold tracking-[-0.01em] text-fg">
              {titleOf(component, entry)}
            </div>
            <div className="flex items-center gap-1 text-xs text-fg-subtle">
              {entry ? KINDS[entry.kind].label : 'Unknown'}
              {entry &&
                entry.kind !== 'agent' &&
                entry.kind !== 'team' &&
                entry.kind !== 'workflow' && (
                  <span className="text-fg-faint">· {labelFor(entry)}</span>
                )}
            </div>
          </div>
          <Menu>
            <MenuTrigger asChild>
              <IconButton size="sm" aria-label="More actions">
                <MoreHorizontal size={15} />
              </IconButton>
            </MenuTrigger>
            <MenuContent align="end">
              <MenuItem
                icon={<Copy size={14} />}
                shortcut="mod+d"
                onSelect={() => {
                  const state = useDoc.getState()
                  const created = state.apply(duplicateComponents(state.doc, [id]), {
                    label: 'Duplicate',
                  })
                  if (created.length) state.select(created)
                }}
              >
                Duplicate
              </MenuItem>
              <MenuItem
                icon={<Copy size={14} />}
                onSelect={() => {
                  void navigator.clipboard.writeText(component.type)
                  toast.quiet('Import path copied')
                }}
              >
                Copy import path
              </MenuItem>
              <MenuItem
                danger
                icon={<Trash2 size={14} />}
                shortcut="backspace"
                onSelect={() =>
                  apply(deleteComponents(useDoc.getState().doc, [id]), {
                    label: 'Delete component',
                  })
                }
              >
                Delete
              </MenuItem>
            </MenuContent>
          </Menu>
        </div>
        {entry?.description && (
          <p className="mt-2.5 line-clamp-2 text-xs leading-[17px] text-fg-subtle">
            {entry.description}
          </p>
        )}
      </header>

      {own.length > 0 && (
        <div className="flex flex-col gap-1 border-b border-line px-3 py-2">
          {own.map((d, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: diagnostics have no ids
            <DiagnosticRow key={i} d={d} />
          ))}
        </div>
      )}

      {showAll && totalParams > 8 && (
        <div className="border-b border-line px-3 py-2">
          <div className="relative">
            <Search
              size={13}
              className="pointer-events-none absolute top-2.5 left-2.5 text-fg-faint"
            />
            <Input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search settings…"
              className="pl-7"
            />
            {filter && (
              <button
                type="button"
                onClick={() => setFilter('')}
                className="absolute top-2 right-2 text-fg-faint hover:text-fg"
                aria-label="Clear filter"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto pb-6">
        {!entry && (
          <p className="px-4 py-4 text-xs text-fg-subtle">
            This component type is not in the Agno catalog, so its settings can't be edited here.
          </p>
        )}
        {!showAll && essentials ? (
          <>
            <div className="pt-2 pb-1">
              {basicParams.map((p) => (
                <ParamField
                  key={p.name}
                  param={p}
                  value={component.params[p.name]}
                  ownerId={id}
                  onChange={(v, opts) => change(p.name, v, opts)}
                />
              ))}
            </div>
            <div className="px-3 pt-2">
              <button
                type="button"
                onClick={() => setAllSettings(true)}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[8px] text-xs font-medium text-fg-muted shadow-[inset_0_0_0_1px_var(--color-line)] transition-colors hover:bg-hover hover:text-fg"
              >
                Show all settings
                <span className="text-fg-faint">
                  · {restCount} more{restSet > 0 ? `, ${restSet} changed` : ''}
                </span>
              </button>
            </div>
          </>
        ) : (
          filtered.map((section, i) => (
            <Section
              key={section.title}
              title={section.title}
              count={section.params.filter((p) => component.params[p.name] !== undefined).length}
              defaultOpen={i === 0 || Boolean(q)}
              forceOpen={Boolean(q)}
            >
              {section.params.map((p) => (
                <ParamField
                  key={p.name}
                  param={p}
                  value={component.params[p.name]}
                  ownerId={id}
                  onChange={(v, opts) => change(p.name, v, opts)}
                />
              ))}
            </Section>
          ))
        )}
        {showAll && restCount > 0 && !q && (
          <div className="px-3 pt-3">
            <button
              type="button"
              onClick={() => setAllSettings(false)}
              className="flex h-8 w-full items-center justify-center rounded-[8px] text-xs text-fg-subtle hover:bg-hover hover:text-fg"
            >
              Show essentials only
            </button>
          </div>
        )}
        {q && filtered.length === 0 && (
          <p className="px-4 py-6 text-center text-xs text-fg-subtle">
            No settings match “{filter}”.
          </p>
        )}
      </div>
    </>
  )
}

function Section({
  title,
  count,
  defaultOpen,
  forceOpen,
  children,
}: {
  title: string
  count: number
  defaultOpen: boolean
  forceOpen: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  const isOpen = forceOpen || open
  return (
    <section className="border-b border-line last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="sticky top-0 z-[1] flex h-9 w-full items-center gap-1.5 bg-surface px-3 text-left text-xs font-semibold text-fg-muted hover:text-fg"
      >
        <ChevronRight
          size={13}
          className={cn('text-fg-faint transition-transform duration-150', isOpen && 'rotate-90')}
        />
        <span className="flex-1">{title}</span>
        {count > 0 && (
          <span className="rounded-full bg-brand-soft px-1.5 text-[10.5px] font-medium text-brand tabular-nums">
            {count}
          </span>
        )}
      </button>
      {isOpen && <div className="pb-2">{children}</div>}
    </section>
  )
}

function DiagnosticRow({ d, onClick }: { d: Diagnostic; onClick?: () => void }) {
  const Icon =
    d.severity === 'error' ? AlertCircle : d.severity === 'warning' ? AlertTriangle : Info
  const color =
    d.severity === 'error'
      ? 'text-danger'
      : d.severity === 'warning'
        ? 'text-warning'
        : 'text-fg-subtle'
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'flex w-full items-start gap-2 rounded-[6px] px-1.5 py-1 text-left text-xs text-fg-muted',
        onClick && 'hover:bg-hover',
      )}
    >
      <Icon size={13} className={cn('mt-px shrink-0', color)} />
      <span className="flex-1">{d.message}</span>
    </Tag>
  )
}

// ------------------------------------------------------------------------------ several

function MultiInspector({ ids }: { ids: string[] }) {
  const apply = useDoc((s) => s.apply)
  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="text-[15px] font-semibold text-fg">{ids.length} components selected</div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            const state = useDoc.getState()
            const created = state.apply(duplicateComponents(state.doc, ids), {
              label: `Duplicate ${ids.length} components`,
            })
            state.select(created)
          }}
          className="flex h-8 items-center gap-2 rounded-[8px] bg-raised px-3 text-sm text-fg shadow-[inset_0_0_0_1px_var(--color-line-strong)] hover:bg-overlay"
        >
          <Copy size={14} /> Duplicate
        </button>
        <button
          type="button"
          onClick={() =>
            apply(deleteComponents(useDoc.getState().doc, ids), {
              label: `Delete ${ids.length} components`,
            })
          }
          className="flex h-8 items-center gap-2 rounded-[8px] px-3 text-sm text-danger hover:bg-danger/10"
        >
          <Trash2 size={14} /> Delete
        </button>
      </div>
    </div>
  )
}

// ------------------------------------------------------------------------------ nothing selected

function FlowOverview() {
  const flow = useDoc((s) => s.doc.flow)
  const catalog = useDoc((s) => s.catalog)
  const diagnostics = useDoc((s) => s.diagnostics)
  const project = useDoc((s) => s.project)
  const select = useDoc((s) => s.select)
  const apply = useDoc((s) => s.apply)

  const counts = new Map<ComponentKind | undefined, number>()
  for (const c of Object.values(flow.components)) {
    const k = catalog?.kindOf(c.type)
    counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  const problems = diagnostics.filter((d) => d.severity !== 'info')
  const notes = diagnostics.filter((d) => d.severity === 'info')

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-line px-4 pt-3.5 pb-3">
        <div className="text-xs font-medium text-fg-subtle">
          {project?.name ?? 'Untitled project'}
        </div>
        <div className="mt-0.5 text-[15px] font-semibold text-fg">Flow overview</div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="px-4 py-3">
          <label
            className="mb-1.5 block text-xs font-medium text-fg-muted"
            htmlFor="flow-description"
          >
            Description
          </label>
          <textarea
            id="flow-description"
            value={flow.description ?? ''}
            placeholder="What does this flow do?"
            rows={3}
            onChange={(e) =>
              apply([{ op: 'setFlowInfo', description: e.target.value || null }], {
                label: 'Edit description',
                coalesceKey: 'flow.description',
              })
            }
            className="w-full resize-none rounded-[7px] bg-ink/[0.035] px-2.5 py-1.5 text-sm text-fg placeholder:text-fg-faint shadow-[inset_0_0_0_1px_var(--color-line)] focus:shadow-[inset_0_0_0_1px_var(--color-brand),0_0_0_3px_var(--color-brand-soft)] focus:outline-none"
          />
        </div>

        <div className="border-t border-line px-3 py-3">
          <div className="mb-1.5 flex items-center justify-between px-1">
            <span className="text-xs font-medium text-fg-muted">Components</span>
            <span className="text-[11px] text-fg-faint tabular-nums">
              {[...counts.entries()]
                .map(
                  ([kind, n]) =>
                    `${n} ${kind ? (n === 1 ? KINDS[kind].label : KINDS[kind].plural).toLowerCase() : 'other'}`,
                )
                .join(' · ')}
            </span>
          </div>
          {counts.size === 0 ? (
            <p className="px-1 text-xs text-fg-subtle">
              Nothing here yet. Drag a component in from the left, or press{' '}
              <span className="font-medium text-fg-muted">Ctrl K</span> to search.
            </p>
          ) : (
            <ul>
              {Object.entries(flow.components).map(([id, c]) => {
                const e = catalog?.get(c.type)
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => select([id])}
                      className="flex h-9 w-full items-center gap-2.5 rounded-[7px] px-1.5 text-left hover:bg-hover"
                    >
                      <KindTile kind={e?.kind} size={22} />
                      <span className="min-w-0 flex-1 truncate text-sm text-fg">
                        {titleOf(c, e)}
                      </span>
                      <span className="text-[11px] text-fg-faint">
                        {e ? KINDS[e.kind].label : ''}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="border-t border-line px-3 py-3">
          <div className="mb-1.5 px-1 text-xs font-medium text-fg-muted">
            Problems{' '}
            {problems.length > 0 && <span className="text-fg-faint">· {problems.length}</span>}
          </div>
          {problems.length === 0 && notes.length === 0 && (
            <p className="flex items-center gap-1.5 px-1 text-xs text-fg-subtle">
              <CheckCircle2 size={13} className="text-success" /> No problems found
            </p>
          )}
          {[...problems, ...notes].map((d, i) => {
            const c = flow.components[d.componentId]
            const e: CatalogComponent | undefined = c ? catalog?.get(c.type) : undefined
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: diagnostics have no ids
              <div key={i}>
                <DiagnosticRow
                  d={{ ...d, message: `${c ? titleOf(c, e) : 'Component'}: ${d.message}` }}
                  onClick={() => select([d.componentId])}
                />
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
