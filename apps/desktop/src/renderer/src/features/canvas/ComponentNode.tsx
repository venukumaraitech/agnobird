/**
 * The node card. Layout, top to bottom:
 *   header  — kind tile, title, kind/model subtitle, diagnostics badge
 *   chips   — inline model and tools (they live *inside* the card, D2.4)
 *   slots   — labelled rows that reference other nodes, each with an output handle
 * One input handle on the left: "something can point at me".
 */
import { Handle, type NodeProps, Position } from '@xyflow/react'
import { AlertCircle, AlertTriangle, Info } from 'lucide-react'
import { memo } from 'react'
import { cn } from '@/lib/cn'
import { KindIcon, KindTile, kindColor } from '@/lib/kinds'
import type { ComponentNode as ComponentNodeType } from './graph'

const MAX_TOOL_CHIPS = 4

function DiagnosticBadge({ data }: { data: ComponentNodeType['data'] }) {
  const errors = data.diagnostics.filter((d) => d.severity === 'error').length
  const warnings = data.diagnostics.filter((d) => d.severity === 'warning').length
  const infos = data.diagnostics.length - errors - warnings
  if (errors)
    return (
      <AlertCircle size={14} className="shrink-0 text-danger" aria-label={`${errors} errors`} />
    )
  if (warnings)
    return (
      <AlertTriangle
        size={14}
        className="shrink-0 text-warning"
        aria-label={`${warnings} warnings`}
      />
    )
  if (infos)
    return <Info size={14} className="shrink-0 text-fg-faint" aria-label={`${infos} notes`} />
  return null
}

function ComponentNodeView({ data, selected }: NodeProps<ComponentNodeType>) {
  const kind = data.entry?.kind
  const color = kindColor(kind)
  const tools = data.tools.slice(0, MAX_TOOL_CHIPS)
  const extraTools = data.tools.length - tools.length
  const hasBody = data.model || data.tools.length > 0

  return (
    <div
      className={cn(
        'group relative w-[288px] rounded-[14px] bg-surface shadow-[var(--shadow-node)] transition-[box-shadow] duration-150',
      )}
      style={{
        boxShadow: selected
          ? `0 0 0 1.5px ${color}, 0 0 0 6px color-mix(in oklch, ${color} 14%, transparent), var(--shadow-node)`
          : `inset 0 0 0 1px var(--color-line-strong), var(--shadow-node)`,
      }}
    >
      {/* Kind accent along the top edge. */}
      <div
        className="pointer-events-none absolute inset-x-4 top-0 h-px"
        style={{
          background: `linear-gradient(90deg, transparent, ${color}, transparent)`,
          opacity: 0.7,
        }}
      />

      <Handle
        type="target"
        id="in"
        position={Position.Left}
        className="!-left-[5px] !top-[27px]"
        style={{ borderColor: color }}
      />

      <div className="flex items-center gap-2.5 px-3 pt-3 pb-2.5">
        <KindTile kind={kind} size={30} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13.5px] font-semibold leading-[18px] tracking-[-0.01em] text-fg">
            {data.title}
          </div>
          <div className="truncate text-xs text-fg-subtle">
            {data.subtitle}
            {data.model?.detail && <span className="text-fg-faint"> · {data.model.detail}</span>}
          </div>
        </div>
        <DiagnosticBadge data={data} />
      </div>

      {hasBody && (
        <div className="flex flex-wrap gap-1.5 border-t border-line px-3 py-2.5">
          {data.model && (
            <span className="inline-flex h-6 max-w-full items-center gap-1.5 rounded-[6px] bg-white/[0.04] px-2 text-xs text-fg-muted shadow-[inset_0_0_0_1px_var(--color-line)]">
              <KindIcon kind="model" size={12} />
              <span className="truncate">{data.model.label}</span>
            </span>
          )}
          {tools.map((t, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: chips have no identity besides position
              key={i}
              className="inline-flex h-6 max-w-[160px] items-center gap-1.5 rounded-[6px] bg-white/[0.04] px-2 text-xs text-fg-muted shadow-[inset_0_0_0_1px_var(--color-line)]"
            >
              <KindIcon kind="toolkit" size={12} />
              <span className="truncate">{t.label}</span>
            </span>
          ))}
          {extraTools > 0 && (
            <span className="inline-flex h-6 items-center rounded-[6px] px-1.5 text-xs text-fg-subtle">
              +{extraTools}
            </span>
          )}
        </div>
      )}

      {data.slots.length > 0 && (
        <div className="border-t border-line py-1">
          {data.slots.map((slot) => {
            const filled = slot.targets.length > 0
            return (
              <div
                key={slot.key}
                className="relative flex h-7 items-center justify-between px-3 text-xs"
              >
                <span className={filled ? 'text-fg-muted' : 'text-fg-faint'}>{slot.label}</span>
                <span className="mr-2 min-w-0 truncate pl-3 text-right text-fg-faint tabular-nums">
                  {slot.list ? (filled ? slot.targets.length : '') : (slot.titles[0] ?? '')}
                </span>
                <Handle
                  type="source"
                  id={`slot:${slot.key}`}
                  position={Position.Right}
                  className="!-right-[5px]"
                  style={filled ? { background: color, borderColor: color } : undefined}
                />
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export const ComponentNode = memo(ComponentNodeView)
