/**
 * Parameter editors, chosen from the Agno type of each parameter (catalog TypeRef).
 *
 * Every editor works on a `ParamValue` and reports changes through `onChange`; `undefined`
 * means "use Agno's default" (D2.2). Editors never touch the store directly, so the same
 * editors serve top-level components and components nested inside them (a model's params).
 */
import { initialParams, KINDS, labelFor, paramSections } from '@shepherd/catalog'
import {
  type CatalogComponent,
  type CatalogParam,
  type ComponentKind,
  isCodeValue,
  isComponentValue,
  isEnvValue,
  isFnValue,
  isRefValue,
  type ParamValue,
  type TypeRef,
  typeAcceptsKind,
  V,
} from '@shepherd/core'
import { type ReactNode, useState } from 'react'
import { IconButton } from '@/components/ui/button'
import { AutoTextarea, Input } from '@/components/ui/input'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { Segmented } from '@/components/ui/segmented'
import { Switch } from '@/components/ui/switch'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/cn'
import { KindIcon, KindTile } from '@/lib/kinds'
import { DEFAULT_TEAM_MODE, isTeamModeEnum, TEAM_MODES } from '@/lib/teamModes'
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Code2,
  KeyRound,
  Link2,
  Plus,
  RotateCcw,
  X,
} from '@/lib/ui-icons'
import { useDoc } from '@/store/document'
import { titleOf } from '../canvas/graph'
import { ComponentPicker } from './ComponentPicker'

// ------------------------------------------------------------------------------ helpers

const INLINE_KINDS: ComponentKind[] = [
  'model',
  'toolkit',
  'vectordb',
  'embedder',
  'reader',
  'chunking',
  'reranker',
  'guardrail',
  'eval',
]
const NODE_KINDS: ComponentKind[] = [
  'agent',
  'team',
  'workflow',
  'step',
  'knowledge',
  'db',
  'memory',
]

const MULTILINE = new Set([
  'description',
  'system_message',
  'expected_output',
  'additional_context',
  'introduction',
  'role',
  'additional_instructions',
  'parser_model_prompt',
  'output_model_prompt',
  'session_summary_prompt',
])

const SECRET = /(api_key|apikey|token|secret|password)$/i

export function humanizeParam(name: string): string {
  const s = name
    .replace(/_/g, ' ')
    .replace(/\b(id|url|db|api|llm|mcp|ssl|uri|json|ttl|os)\b/gi, (m) => m.toUpperCase())
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** Kinds a parameter's type can hold, split into inline and node kinds. */
function acceptedKinds(t: TypeRef): { inline: ComponentKind[]; node: ComponentKind[] } {
  if (t.kind === 'any') return { inline: [], node: [] }
  return {
    inline: INLINE_KINDS.filter((k) => typeAcceptsKind(t, k)),
    node: NODE_KINDS.filter((k) => typeAcceptsKind(t, k)),
  }
}

function isList(t: TypeRef): boolean {
  return (
    t.kind === 'array' ||
    (t.kind === 'class' && t.name === 'WorkflowSteps') ||
    (t.kind === 'union' && t.anyOf.some((m) => m.kind === 'array'))
  )
}

function isStringish(t: TypeRef): boolean {
  return (
    t.kind === 'string' ||
    (t.kind === 'union' &&
      t.anyOf.every(
        (m) => m.kind === 'string' || (m.kind === 'array' && m.items.kind === 'string'),
      ))
  )
}

function isStringList(t: TypeRef): boolean {
  if (t.kind === 'array') return t.items.kind === 'string'
  return (
    t.kind === 'union' &&
    t.anyOf.some((m) => m.kind === 'array' && m.items.kind === 'string') &&
    t.anyOf.every((m) => m.kind === 'string' || m.kind === 'array' || m.kind === 'callable')
  )
}

function defaultText(param: CatalogParam): string {
  if (param.defaultExpr) return param.defaultExpr
  if (!('default' in param) || param.default === null || param.default === undefined) return ''
  return typeof param.default === 'string' ? param.default : JSON.stringify(param.default)
}

// ------------------------------------------------------------------------------ field shell

export function FieldShell({
  param,
  value,
  onReset,
  children,
  inlineControl,
}: {
  param: CatalogParam
  value: ParamValue | undefined
  onReset: () => void
  children?: ReactNode
  /** Small controls (switch) rendered on the label row. */
  inlineControl?: ReactNode
}) {
  const set = value !== undefined
  return (
    <div className="group/field flex flex-col gap-1.5 px-4 py-2">
      <div className="flex min-h-[18px] items-center gap-1.5">
        <Tooltip
          side="left"
          content={
            <div className="max-w-[280px] py-0.5">
              <div className="font-mono text-[11px] text-fg">{param.name}</div>
              {param.description && (
                <div className="mt-1 text-xs leading-[16px] text-fg-muted">{param.description}</div>
              )}
              {defaultText(param) && (
                <div className="mt-1 text-[11px] text-fg-subtle">
                  Default: <span className="font-mono">{defaultText(param)}</span>
                </div>
              )}
            </div>
          }
        >
          <span
            className={cn(
              'cursor-default truncate text-xs font-medium',
              set ? 'text-fg' : 'text-fg-muted',
            )}
          >
            {humanizeParam(param.name)}
            {param.required && <span className="ml-0.5 text-danger">*</span>}
          </span>
        </Tooltip>
        {set && (
          <span className="size-1 shrink-0 rounded-full bg-brand" title="Changed from default">
            <span className="sr-only">Changed from default</span>
          </span>
        )}
        <span className="flex-1" />
        {set && !param.required && (
          <Tooltip content="Reset to Agno default" side="top">
            <button
              type="button"
              onClick={onReset}
              className="text-fg-faint opacity-0 transition-opacity hover:text-fg group-hover/field:opacity-100"
              aria-label={`Reset ${param.name}`}
            >
              <RotateCcw size={12} />
            </button>
          </Tooltip>
        )}
        {inlineControl}
      </div>
      {children}
    </div>
  )
}

// ------------------------------------------------------------------------------ dispatcher

export interface FieldProps {
  param: CatalogParam
  value: ParamValue | undefined
  onChange: (value: ParamValue | undefined, opts?: { coalesce?: boolean }) => void
  /** The component that owns this parameter (for references, to avoid self-links). */
  ownerId?: string
}

export function ParamField(props: FieldProps) {
  const { param, value, onChange } = props
  const t = param.type
  const reset = () => onChange(undefined)

  // Values the dedicated editors cannot show: env, code and fn references.
  if (value !== undefined && (isEnvValue(value) || isCodeValue(value) || isFnValue(value))) {
    return (
      <FieldShell param={param} value={value} onReset={reset}>
        <ExpressionField value={value} onChange={onChange} />
      </FieldShell>
    )
  }

  const kinds = acceptedKinds(t)

  if (kinds.inline.length && !kinds.node.length) {
    return (
      <FieldShell param={param} value={value} onReset={reset}>
        {isList(t) ? (
          <InlineListField kinds={kinds.inline} value={value} onChange={onChange} />
        ) : (
          <InlineComponentField kinds={kinds.inline} value={value} onChange={onChange} />
        )}
      </FieldShell>
    )
  }

  if (kinds.node.length) {
    return (
      <FieldShell param={param} value={value} onReset={reset}>
        <RefField
          kinds={kinds.node}
          list={isList(t)}
          value={value}
          onChange={onChange}
          ownerId={props.ownerId}
        />
      </FieldShell>
    )
  }

  if (t.kind === 'boolean') {
    const checked = value === undefined ? param.default === true : value === true
    return (
      <FieldShell
        param={param}
        value={value}
        onReset={reset}
        inlineControl={
          <Switch checked={checked} onCheckedChange={(v) => onChange(v)} aria-label={param.name} />
        }
      />
    )
  }

  if (t.kind === 'enum' && isTeamModeEnum(t.enumClass)) {
    return (
      <FieldShell param={param} value={value} onReset={reset}>
        <TeamModeField value={value} onChange={onChange} />
      </FieldShell>
    )
  }

  if (t.kind === 'enum') {
    const current =
      value === undefined
        ? (param.default as string | number | undefined)
        : (value as string | number)
    const options = t.values.map((v) => ({ value: v as string | number, label: String(v) }))
    return (
      <FieldShell param={param} value={value} onReset={reset}>
        {options.length <= 4 ? (
          <Segmented value={current} options={options} onChange={(v) => onChange(v)} />
        ) : (
          <Select value={current} options={options} onChange={(v) => onChange(v)} />
        )}
      </FieldShell>
    )
  }

  if (t.kind === 'integer' || t.kind === 'number') {
    return (
      <FieldShell param={param} value={value} onReset={reset}>
        <NumberInput
          param={param}
          value={value}
          integer={t.kind === 'integer'}
          onChange={onChange}
        />
      </FieldShell>
    )
  }

  if (isStringList(t)) {
    return (
      <FieldShell param={param} value={value} onReset={reset}>
        <StringListField param={param} value={value} onChange={onChange} />
      </FieldShell>
    )
  }

  if (isStringish(t)) {
    return (
      <FieldShell param={param} value={value} onReset={reset}>
        <TextField param={param} value={value} onChange={onChange} />
      </FieldShell>
    )
  }

  return (
    <FieldShell param={param} value={value} onReset={reset}>
      <ExpressionField value={value} onChange={onChange} />
    </FieldShell>
  )
}

// ------------------------------------------------------------------------------ scalar editors

function TextField({ param, value, onChange }: Omit<FieldProps, 'ownerId'>) {
  const text = typeof value === 'string' ? value : ''
  const secret = SECRET.test(param.name)
  if (secret) return <SecretField param={param} value={value} onChange={onChange} />
  const placeholder = defaultText(param) || (param.required ? 'Required' : 'Default')
  if (MULTILINE.has(param.name)) {
    return (
      <AutoTextarea
        value={text}
        placeholder={placeholder}
        minRows={2}
        onChange={(e) =>
          onChange(e.target.value === '' ? undefined : e.target.value, { coalesce: true })
        }
      />
    )
  }
  return (
    <Input
      value={text}
      placeholder={placeholder}
      mono={param.name === 'id' || param.name.endsWith('_url') || param.name.endsWith('_file')}
      onChange={(e) =>
        onChange(e.target.value === '' ? undefined : e.target.value, { coalesce: true })
      }
    />
  )
}

/** API keys: default to an environment variable; never encourage literals in flow files. */
function SecretField({ param, value, onChange }: Omit<FieldProps, 'ownerId'>) {
  if (value === undefined) {
    return (
      <div className="flex items-center gap-2 rounded-[7px] bg-ink/[0.02] px-2.5 py-1.5 text-xs text-fg-subtle shadow-[inset_0_0_0_1px_var(--color-line)]">
        <KeyRound size={13} className="shrink-0" />
        <span className="flex-1">Read from the environment by Agno</span>
        <button
          type="button"
          className="text-fg-muted hover:text-fg"
          onClick={() => onChange(V.env(param.name.toUpperCase()))}
        >
          Customize
        </button>
      </div>
    )
  }
  return <ExpressionField value={value} onChange={onChange} />
}

function NumberInput({
  param,
  value,
  integer,
  onChange,
}: Omit<FieldProps, 'ownerId'> & { integer: boolean }) {
  const [draft, setDraft] = useState<string | null>(null)
  const shown = draft ?? (typeof value === 'number' ? String(value) : '')
  const commit = (text: string) => {
    setDraft(null)
    if (text.trim() === '') return onChange(undefined)
    const n = Number(text)
    if (Number.isFinite(n)) onChange(integer ? Math.round(n) : n)
  }
  return (
    <Input
      inputMode={integer ? 'numeric' : 'decimal'}
      value={shown}
      placeholder={defaultText(param) || 'Default'}
      mono
      onChange={(e) => setDraft(e.target.value)}
      onBlur={(e) => commit(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit((e.target as HTMLInputElement).value)
        if (e.key === 'Escape') setDraft(null)
      }}
    />
  )
}

function Select<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T | undefined
  options: Array<{ value: T; label: string }>
  onChange: (v: T) => void
}) {
  const current = options.find((o) => o.value === value)
  return (
    <Menu>
      <MenuTrigger asChild>
        <button
          type="button"
          className="flex h-8 w-full items-center justify-between rounded-[7px] bg-ink/[0.035] px-2.5 text-sm text-fg shadow-[inset_0_0_0_1px_var(--color-line)] hover:shadow-[inset_0_0_0_1px_var(--color-line-strong)]"
        >
          <span className={cn('truncate', !current && 'text-fg-faint')}>
            {current?.label ?? 'Default'}
          </span>
          <ChevronDown size={14} className="text-fg-subtle" />
        </button>
      </MenuTrigger>
      <MenuContent className="max-h-[300px] overflow-y-auto">
        {options.map((o) => (
          <MenuItem key={String(o.value)} onSelect={() => onChange(o.value)}>
            {o.label}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  )
}

/** Lists of text, e.g. instructions. A single string value is shown as a one-item list. */
function StringListField({ param, value, onChange }: Omit<FieldProps, 'ownerId'>) {
  const items: string[] = Array.isArray(value)
    ? value.filter((v): v is string => typeof v === 'string')
    : typeof value === 'string'
      ? [value]
      : []
  const update = (next: string[], coalesce = false) =>
    onChange(next.length ? next : undefined, { coalesce })
  return (
    <div className="flex flex-col gap-1.5">
      {items.map((item, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: rows are positional
        <div key={i} className="group/row relative">
          <AutoTextarea
            value={item}
            minRows={1}
            placeholder="Instruction"
            className="pr-7"
            onChange={(e) =>
              update(
                items.map((x, j) => (j === i ? e.target.value : x)),
                true,
              )
            }
          />
          <button
            type="button"
            aria-label="Remove"
            onClick={() => update(items.filter((_, j) => j !== i))}
            className="absolute top-2 right-2 text-fg-faint opacity-0 transition-opacity hover:text-fg group-hover/row:opacity-100"
          >
            <X size={13} />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => update([...items, ''])}
        className="flex h-7 items-center gap-1.5 self-start rounded-[6px] px-1.5 text-xs text-fg-subtle hover:bg-hover hover:text-fg"
      >
        <Plus size={13} /> Add {param.name === 'instructions' ? 'instruction' : 'item'}
      </button>
    </div>
  )
}

/** `$env`, `$code`, `$fn` and anything without a dedicated editor: edit as a Python expression. */
function ExpressionField({
  value,
  onChange,
}: {
  value: ParamValue | undefined
  onChange: FieldProps['onChange']
}) {
  if (value !== undefined && isEnvValue(value)) {
    return (
      <div className="flex items-center gap-2">
        <span className="inline-flex h-8 items-center gap-1.5 rounded-[7px] bg-ink/[0.035] px-2.5 text-xs text-fg-muted shadow-[inset_0_0_0_1px_var(--color-line)]">
          <KeyRound size={12} /> env
        </span>
        <Input
          mono
          value={value.$env}
          onChange={(e) =>
            onChange(V.env(e.target.value.replace(/[^A-Za-z0-9_]/g, '') || 'VAR'), {
              coalesce: true,
            })
          }
        />
      </div>
    )
  }
  const code =
    value === undefined
      ? ''
      : isCodeValue(value)
        ? value.$code
        : isFnValue(value)
          ? `${value.$fn.module}.${value.$fn.name}`
          : JSON.stringify(value)
  return (
    <div className="relative">
      <Code2 size={12} className="pointer-events-none absolute top-2.5 left-2.5 text-fg-faint" />
      <Input
        mono
        className="pl-7"
        placeholder="Python expression"
        value={code}
        onChange={(e) =>
          onChange(e.target.value === '' ? undefined : V.code(e.target.value), { coalesce: true })
        }
      />
    </div>
  )
}

// ------------------------------------------------------------------------------ components

/** A single inline component (model, vector DB, embedder...) with its essential params. */
function InlineComponentField({
  kinds,
  value,
  onChange,
}: {
  kinds: ComponentKind[]
  value: ParamValue | undefined
  onChange: FieldProps['onChange']
}) {
  const catalog = useDoc((s) => s.catalog)
  const inline = value !== undefined && isComponentValue(value) ? value.$component : null
  const entry = inline ? catalog?.get(inline.type) : undefined
  const pick = (e: CatalogComponent) =>
    onChange(V.component(e.type, initialParams(e) as Record<string, ParamValue>))

  if (!inline) {
    return (
      <ComponentPicker kinds={kinds} onPick={pick}>
        <button
          type="button"
          className="flex h-9 w-full items-center gap-2 rounded-[8px] border border-dashed border-line-strong px-2.5 text-xs text-fg-subtle transition-colors hover:border-fg-faint hover:text-fg"
        >
          <Plus size={13} /> Choose {KINDS[kinds[0] as ComponentKind].label.toLowerCase()}
        </button>
      </ComponentPicker>
    )
  }
  return (
    <NestedComponentCard
      entry={entry}
      type={inline.type}
      params={inline.params}
      onParams={(params, coalesce) => onChange({ $component: { ...inline, params } }, { coalesce })}
      onRemove={() => onChange(undefined)}
      switcher={
        <ComponentPicker kinds={kinds} onPick={pick}>
          <button type="button" className="flex min-w-0 flex-1 items-center gap-1 text-left">
            <span className="truncate text-sm font-medium text-fg">
              {entry ? labelFor(entry) : inline.type}
            </span>
            <ChevronDown size={13} className="shrink-0 text-fg-subtle" />
          </button>
        </ComponentPicker>
      }
    />
  )
}

/** Lists of inline components, e.g. tools. */
function InlineListField({
  kinds,
  value,
  onChange,
}: {
  kinds: ComponentKind[]
  value: ParamValue | undefined
  onChange: FieldProps['onChange']
}) {
  const catalog = useDoc((s) => s.catalog)
  const items: ParamValue[] = Array.isArray(value) ? value : []
  const set = (next: ParamValue[], coalesce = false) =>
    onChange(next.length ? next : undefined, { coalesce })
  return (
    <div className="flex flex-col gap-1.5">
      {items.map((item, i) => {
        if (!isComponentValue(item)) {
          return (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: list items have no identity beyond their position
              key={i}
              className="flex h-9 items-center gap-2 rounded-[8px] bg-ink/[0.03] px-2.5 text-xs text-fg-muted shadow-[inset_0_0_0_1px_var(--color-line)]"
            >
              <Link2 size={13} />{' '}
              <span className="flex-1 truncate font-mono">
                {isRefValue(item) ? 'Shared component' : 'Custom value'}
              </span>
              <IconButton
                size="sm"
                aria-label="Remove"
                onClick={() => set(items.filter((_, j) => j !== i))}
              >
                <X size={13} />
              </IconButton>
            </div>
          )
        }
        const entry = catalog?.get(item.$component.type)
        return (
          <NestedComponentCard
            // biome-ignore lint/suspicious/noArrayIndexKey: positional
            key={i}
            entry={entry}
            type={item.$component.type}
            params={item.$component.params}
            collapsedByDefault
            onParams={(params, coalesce) =>
              set(
                items.map((x, j) => (j === i ? { $component: { ...item.$component, params } } : x)),
                coalesce,
              )
            }
            onRemove={() => set(items.filter((_, j) => j !== i))}
          />
        )
      })}
      <ComponentPicker
        kinds={kinds}
        onPick={(e) =>
          set([...items, V.component(e.type, initialParams(e) as Record<string, ParamValue>)])
        }
      >
        <button
          type="button"
          className="flex h-9 w-full items-center gap-2 rounded-[8px] border border-dashed border-line-strong px-2.5 text-xs text-fg-subtle transition-colors hover:border-fg-faint hover:text-fg"
        >
          <Plus size={13} /> Add {KINDS[kinds[0] as ComponentKind].label.toLowerCase()}
        </button>
      </ComponentPicker>
    </div>
  )
}

function NestedComponentCard({
  entry,
  type,
  params,
  onParams,
  onRemove,
  switcher,
  collapsedByDefault,
}: {
  entry: CatalogComponent | undefined
  type: string
  params: Record<string, ParamValue>
  onParams: (params: Record<string, ParamValue>, coalesce: boolean) => void
  onRemove: () => void
  switcher?: ReactNode
  collapsedByDefault?: boolean
}) {
  const [open, setOpen] = useState(!collapsedByDefault)
  const [more, setMore] = useState(false)
  const essentials = entry ? (paramSections(entry)[0]?.params ?? []).slice(0, 6) : []
  // Required and already-set fields first; the rest wait behind "More options".
  const key = (p: CatalogParam) => p.required || params[p.name] !== undefined || p.name === 'id'
  const shown = more ? essentials : essentials.filter(key)
  const hiddenCount = essentials.length - shown.length
  const setCount = Object.keys(params).length
  return (
    <div className="overflow-hidden rounded-[10px] bg-ink/[0.025] shadow-[inset_0_0_0_1px_var(--color-line)]">
      <div className="flex h-10 items-center gap-2 pr-1.5 pl-2">
        <KindTile kind={entry?.kind} size={22} />
        {switcher ?? (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
          >
            <span className="truncate text-sm font-medium text-fg">
              {entry ? labelFor(entry) : type}
            </span>
            {setCount > 0 && <span className="text-[10.5px] text-fg-faint">{setCount} set</span>}
          </button>
        )}
        {essentials.length > 0 && (
          <IconButton
            size="sm"
            onClick={() => setOpen(!open)}
            aria-label={open ? 'Collapse' : 'Expand'}
          >
            <ChevronDown size={14} className={cn('transition-transform', open && 'rotate-180')} />
          </IconButton>
        )}
        <IconButton size="sm" onClick={onRemove} aria-label="Remove">
          <X size={13} />
        </IconButton>
      </div>
      {open && essentials.length > 0 && (
        <div className="border-t border-line py-1">
          {shown.map((p) => (
            <ParamField
              key={p.name}
              param={p}
              value={params[p.name]}
              onChange={(v, opts) => {
                const next = { ...params }
                const isDefault =
                  v === undefined ||
                  ('default' in p && JSON.stringify(p.default) === JSON.stringify(v))
                if (isDefault && !(p.name === 'id' && entry?.kind === 'model')) delete next[p.name]
                else if (v !== undefined) next[p.name] = v
                else delete next[p.name]
                onParams(next, Boolean(opts?.coalesce))
              }}
            />
          ))}
          {hiddenCount > 0 && (
            <button
              type="button"
              onClick={() => setMore(true)}
              className="mx-3 my-1 flex h-7 items-center gap-1 text-xs font-medium text-fg-subtle hover:text-fg"
            >
              <Plus size={12} /> {hiddenCount} more option{hiddenCount === 1 ? '' : 's'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

// ------------------------------------------------------------------------------ references

function RefField({
  kinds,
  list,
  value,
  onChange,
  ownerId,
}: {
  kinds: ComponentKind[]
  list: boolean
  value: ParamValue | undefined
  onChange: FieldProps['onChange']
  ownerId: string | undefined
}) {
  const catalog = useDoc((s) => s.catalog)
  const components = useDoc((s) => s.doc.flow.components)
  const select = useDoc((s) => s.select)
  const refs = (list ? (Array.isArray(value) ? value : []) : value !== undefined ? [value] : [])
    .filter(isRefValue)
    .map((r) => r.$ref)
  const candidates = Object.entries(components).filter(([id, c]) => {
    const k = catalog?.kindOf(c.type)
    return id !== ownerId && k !== undefined && kinds.includes(k) && !refs.includes(id)
  })
  const setRefs = (ids: string[]) => {
    if (list) onChange(ids.length ? ids.map((id) => V.ref(id)) : undefined)
    else onChange(ids[0] ? V.ref(ids[0]) : undefined)
  }
  const move = (i: number, d: -1 | 1) => {
    const next = [...refs]
    const [item] = next.splice(i, 1)
    if (item) next.splice(i + d, 0, item)
    setRefs(next)
  }

  return (
    <div className="flex flex-col gap-1.5">
      {refs.map((id, i) => {
        const c = components[id]
        const entry = c ? catalog?.get(c.type) : undefined
        return (
          <div
            key={id}
            className="group/ref flex h-9 items-center gap-2 rounded-[8px] bg-ink/[0.03] pr-1 pl-2 shadow-[inset_0_0_0_1px_var(--color-line)]"
          >
            <KindIcon kind={entry?.kind} size={14} />
            <button
              type="button"
              onClick={() => select([id])}
              className="flex-1 truncate text-left text-sm text-fg hover:underline"
            >
              {c ? titleOf(c, entry) : <span className="text-danger">Missing component</span>}
            </button>
            {list && refs.length > 1 && (
              <div className="flex opacity-0 transition-opacity group-hover/ref:opacity-100">
                <IconButton
                  size="sm"
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                  aria-label="Move up"
                >
                  <ArrowUp size={13} />
                </IconButton>
                <IconButton
                  size="sm"
                  disabled={i === refs.length - 1}
                  onClick={() => move(i, 1)}
                  aria-label="Move down"
                >
                  <ArrowDown size={13} />
                </IconButton>
              </div>
            )}
            <IconButton
              size="sm"
              onClick={() => setRefs(refs.filter((r) => r !== id))}
              aria-label="Disconnect"
            >
              <X size={13} />
            </IconButton>
          </div>
        )
      })}
      {(list || refs.length === 0) && (
        <Menu>
          <MenuTrigger asChild>
            <button
              type="button"
              className="flex h-9 w-full items-center gap-2 rounded-[8px] border border-dashed border-line-strong px-2.5 text-xs text-fg-subtle transition-colors hover:border-fg-faint hover:text-fg"
            >
              <Link2 size={13} /> {list ? 'Add' : 'Connect'}{' '}
              {kinds.map((k) => KINDS[k].label.toLowerCase()).join(' or ')}
            </button>
          </MenuTrigger>
          <MenuContent className="w-[280px]">
            {candidates.length === 0 && (
              <div className="px-2 py-2 text-xs text-fg-subtle">Nothing to connect yet.</div>
            )}
            {candidates.map(([id, c]) => {
              const entry = catalog?.get(c.type)
              return (
                <MenuItem
                  key={id}
                  icon={<KindIcon kind={entry?.kind} size={14} />}
                  onSelect={() => setRefs(list ? [...refs, id] : [id])}
                >
                  {titleOf(c, entry)}
                </MenuItem>
              )
            })}
            <MenuSeparator />
            <div className="px-2 py-1.5 text-[11px] text-fg-faint">
              Tip: drag from a slot on the canvas to connect.
            </div>
          </MenuContent>
        </Menu>
      )}
    </div>
  )
}

/** Team modes as a radio list, each with what it means, so nobody has to look it up. */
function TeamModeField({
  value,
  onChange,
}: {
  value: ParamValue | undefined
  onChange: (v: ParamValue | undefined) => void
}) {
  const current = typeof value === 'string' ? value : DEFAULT_TEAM_MODE
  return (
    <div role="radiogroup" aria-label="Team mode" className="flex flex-col gap-1">
      {Object.entries(TEAM_MODES).map(([key, mode]) => {
        const on = key === current
        return (
          // biome-ignore lint/a11y/useSemanticElements: a styled radio card, keyboard-operable as a button
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(key)}
            className={cn(
              'flex items-start gap-2.5 rounded-[8px] px-2.5 py-2 text-left transition-colors',
              on
                ? 'bg-brand/[0.07] shadow-[inset_0_0_0_1px_var(--color-brand-line)]'
                : 'hover:bg-ink/[0.04]',
            )}
          >
            <span
              className={cn(
                'mt-[3px] grid size-3.5 flex-none place-items-center rounded-full border',
                on ? 'border-brand' : 'border-line-strong',
              )}
            >
              {on && <span className="size-1.5 rounded-full bg-brand" />}
            </span>
            <span className="min-w-0">
              <span
                className={cn('block text-[13px] font-medium', on ? 'text-fg' : 'text-fg-muted')}
              >
                {mode.label}
              </span>
              <span className="block text-xs leading-[16px] text-fg-subtle">{mode.summary}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
