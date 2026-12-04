import { BaseEdge, EdgeLabelRenderer, type EdgeProps, getBezierPath } from '@xyflow/react'
import { memo } from 'react'
import { cn } from '@/lib/cn'
import type { RefEdge as RefEdgeType } from './graph'

function RefEdgeView({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
}: EdgeProps<RefEdgeType>) {
  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    curvature: 0.35,
  })
  return (
    <>
      <BaseEdge id={id} path={path} interactionWidth={18} />
      {data?.label && (
        <EdgeLabelRenderer>
          <div
            className={cn(
              'nodrag nopan pointer-events-none absolute rounded-full px-1.5 py-px text-[10.5px] font-medium transition-colors',
              selected
                ? 'bg-brand text-brand-fg'
                : 'bg-canvas text-fg-faint shadow-[inset_0_0_0_1px_var(--color-line)]',
            )}
            style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
          >
            {data.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  )
}

export const RefEdge = memo(RefEdgeView)
