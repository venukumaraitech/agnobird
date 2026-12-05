/**
 * Guidance on the canvas, so a new project never feels like a blank page:
 *  - an empty canvas offers the three building blocks to start from;
 *  - once something is there, a small checklist walks through the first run.
 */
import { KINDS } from '@shepherd/catalog'
import type { ComponentKind } from '@shepherd/core'
import { Kbd } from '@/components/ui/kbd'
import { cn } from '@/lib/cn'
import { KindTile } from '@/lib/kinds'
import { Check, X } from '@/lib/ui-icons'
import { useDoc } from '@/store/document'
import { useRuntime } from '@/store/runtime'
import { useUi } from '@/store/ui'
import { canvasBridge } from './bridge'
import { placeComponent } from './placement'

const STARTERS: Array<{ kind: ComponentKind; hint: string }> = [
  { kind: 'agent', hint: 'One model with instructions and tools' },
  { kind: 'team', hint: 'Several agents working together' },
  { kind: 'workflow', hint: 'Steps that run in a fixed order' },
]

function add(kind: ComponentKind) {
  const entry = useDoc.getState().catalog?.ofKind(kind)[0]
  if (entry) placeComponent(entry.type, { position: canvasBridge.center() })
}

export function CanvasGuide() {
  const empty = useDoc((s) => Object.keys(s.doc.flow.components).length === 0)
  const catalog = useDoc((s) => s.catalog)
  if (!catalog) return null
  return empty ? <EmptyCanvas /> : <Checklist />
}

function EmptyCanvas() {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-6">
      <div className="pointer-events-auto w-[420px] max-w-full animate-in text-center">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-fg">
          What do you want to build?
        </h2>
        <p className="mt-1.5 text-sm text-fg-subtle">
          Pick a starting point. You can add and connect more later.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          {STARTERS.map(({ kind, hint }) => (
            <button
              key={kind}
              type="button"
              onClick={() => add(kind)}
              className="flex items-center gap-3 rounded-[12px] bg-surface px-3.5 py-3 text-left shadow-[inset_0_0_0_1px_var(--color-line),0_1px_2px_rgb(28_25_23/0.04)] transition-shadow hover:shadow-[inset_0_0_0_1px_var(--color-line-strong),0_4px_12px_-4px_rgb(28_25_23/0.14)]"
            >
              <KindTile kind={kind} size={32} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-fg">{KINDS[kind].label}</span>
                <span className="block text-xs text-fg-subtle">{hint}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-fg-faint">
          Or drag anything from the left, or search with <Kbd shortcut="mod+k" />
        </p>
      </div>
    </div>
  )
}

function Checklist() {
  const dismissed = useUi((s) => s.guideDismissed)
  const hasRun = useUi((s) => s.hasRun)
  const components = useDoc((s) => s.doc.flow.components)
  const catalog = useDoc((s) => s.catalog)
  if (dismissed || !catalog) return null

  const list = Object.entries(components)
  const kindOf = (type: string) => catalog.get(type)?.kind
  const runnable = list.filter(([, c]) => {
    const k = kindOf(c.type)
    return k === 'agent' || k === 'team' || k === 'workflow'
  })
  const agents = list.filter(([, c]) => kindOf(c.type) === 'agent')
  const has = (v: unknown) => v !== undefined && !(Array.isArray(v) && v.length === 0) && v !== ''
  const vague = agents.find(
    ([, c]) => !has(c.params.instructions) && !has(c.params.role) && !has(c.params.description),
  )
  const steps = [
    {
      title: 'Add an agent, team or workflow',
      done: runnable.length > 0,
      action: runnable.length ? undefined : { label: 'Add agent', run: () => add('agent') },
    },
    {
      title: 'Tell each agent what to do',
      done: agents.length > 0 && !vague,
      action: vague
        ? { label: 'Open', run: () => useDoc.getState().select([vague[0]]) }
        : undefined,
    },
    {
      title: 'Run it and chat',
      done: hasRun,
      action: hasRun ? undefined : { label: 'Run', run: () => void useRuntime.getState().start() },
    },
  ]
  const doneCount = steps.filter((s) => s.done).length

  return (
    <div className="absolute right-3 bottom-3 z-10 w-[272px] animate-in rounded-[12px] bg-surface p-3 shadow-[var(--shadow-popover)]">
      <div className="flex items-center justify-between pl-0.5">
        <span className="text-xs font-semibold text-fg">
          Getting started{' '}
          <span className="font-normal text-fg-faint">
            · {doneCount} of {steps.length}
          </span>
        </span>
        <button
          type="button"
          onClick={() => useUi.getState().dismissGuide()}
          aria-label="Hide getting started"
          className="grid size-6 place-items-center rounded-[6px] text-fg-faint hover:bg-hover hover:text-fg"
        >
          <X size={13} />
        </button>
      </div>
      <ol className="mt-2 flex flex-col gap-0.5">
        {steps.map((step, i) => (
          <li key={step.title} className="flex h-8 items-center gap-2.5 rounded-[7px] px-1">
            <span
              className={cn(
                'grid size-[18px] flex-none place-items-center rounded-full text-[10px] font-semibold',
                step.done
                  ? 'bg-success text-white'
                  : 'text-fg-subtle shadow-[inset_0_0_0_1px_var(--color-line-strong)]',
              )}
            >
              {step.done ? <Check size={11} strokeWidth={3} /> : i + 1}
            </span>
            <span
              className={cn(
                'min-w-0 flex-1 truncate text-xs',
                step.done ? 'text-fg-faint line-through' : 'text-fg-muted',
              )}
            >
              {step.title}
            </span>
            {step.action && (
              <button
                type="button"
                onClick={step.action.run}
                className="h-6 rounded-[6px] px-2 text-[11px] font-medium text-brand hover:bg-brand-soft"
              >
                {step.action.label}
              </button>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}
