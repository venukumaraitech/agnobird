/**
 * A miniature of a flow: its nodes where the canvas puts them and the references between them.
 * Drawn from the real document, so a template's card shows exactly what it creates.
 */
import { type Catalog, collectRefs, type DocumentState } from '@shepherd/core'
import { memo, useMemo } from 'react'
import { kindColor } from '@/lib/kinds'

const W = 288
const H = 132
const PRIMITIVE = new Set(['agent', 'team', 'workflow'])

export const FlowPreview = memo(function FlowPreview({
  doc,
  catalog,
  height = 150,
}: {
  doc: DocumentState
  catalog: Catalog
  height?: number
}) {
  const view = useMemo(() => {
    const nodes = Object.entries(doc.layout.nodes)
      .filter(([id]) => doc.flow.components[id])
      .map(([id, p]) => ({
        id,
        x: p.x,
        y: p.y,
        kind: catalog.kindOf(doc.flow.components[id]?.type ?? ''),
      }))
    if (!nodes.length) return null
    const minX = Math.min(...nodes.map((n) => n.x))
    const minY = Math.min(...nodes.map((n) => n.y))
    const maxX = Math.max(...nodes.map((n) => n.x + W))
    const maxY = Math.max(...nodes.map((n) => n.y + H))
    const pad = 60
    const at = new Map(nodes.map((n) => [n.id, n]))
    const edges = collectRefs(doc.flow).flatMap((r) => {
      const a = at.get(r.from)
      const b = at.get(r.to)
      return a && b ? [{ id: `${r.from}-${r.to}-${r.param}`, a, b }] : []
    })
    return {
      nodes,
      edges,
      box: `${minX - pad} ${minY - pad} ${maxX - minX + pad * 2} ${maxY - minY + pad * 2}`,
    }
  }, [doc, catalog])

  if (!view) return null
  return (
    <svg
      viewBox={view.box}
      preserveAspectRatio="xMidYMid meet"
      style={{ width: '100%', height }}
      aria-hidden="true"
    >
      {view.edges.map(({ id, a, b }) => {
        const x1 = a.x + W
        const y1 = a.y + 62
        const x2 = b.x
        const y2 = b.y + 26
        const dx = Math.max(40, (x2 - x1) / 2)
        return (
          <path
            key={id}
            d={`M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`}
            fill="none"
            stroke="rgb(250 250 250 / 0.22)"
            strokeWidth={3}
          />
        )
      })}
      {view.nodes.map((n) => {
        const color = n ? kindColor(n.kind) : 'var(--color-fg-subtle)'
        const primitive = n.kind && PRIMITIVE.has(n.kind)
        return (
          <g key={n.id} transform={`translate(${n.x} ${n.y})`}>
            <rect
              width={W}
              height={H}
              rx={18}
              fill="#1c1c20"
              stroke="rgb(250 250 250 / 0.12)"
              strokeWidth={2}
            />
            <rect
              x={16}
              y={16}
              width={36}
              height={36}
              rx={10}
              fill={primitive ? color : 'rgb(250 250 250 / 0.08)'}
            />
            <rect x={66} y={20} width={128} height={12} rx={6} fill="rgb(250 250 250 / 0.7)" />
            <rect x={66} y={40} width={84} height={9} rx={4.5} fill="rgb(250 250 250 / 0.22)" />
            <line x1={0} x2={W} y1={70} y2={70} stroke="rgb(250 250 250 / 0.08)" strokeWidth={2} />
            <rect x={16} y={86} width={70} height={24} rx={7} fill="rgb(250 250 250 / 0.06)" />
            <rect x={94} y={86} width={92} height={24} rx={7} fill="rgb(250 250 250 / 0.06)" />
          </g>
        )
      })}
    </svg>
  )
})
