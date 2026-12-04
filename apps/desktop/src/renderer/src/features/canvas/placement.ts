/**
 * Placing a catalog component, from a palette click or a drop on the canvas.
 *
 * - Node kinds (agent, team, db, ...) become new nodes.
 * - Inline kinds (model, tool, vector DB, ...) attach *inside* a target component, in the
 *   first parameter whose Agno type accepts them (D2.4). Driven by catalog types, not by
 *   hard-coded rules, so it works for every component Agno ships.
 */
import { initialParams, KINDS, labelFor } from '@shepherd/catalog'
import { addComponent, type ParamValue, typeAcceptsKind, V } from '@shepherd/core'
import { useDoc } from '@/store/document'
import { toast } from '@/store/toasts'
import { canvasBridge } from './bridge'
import { titleOf } from './graph'

export function placeComponent(
  type: string,
  at: { position?: { x: number; y: number }; targetId?: string },
): void {
  const { catalog, doc, apply, select } = useDoc.getState()
  if (!catalog) return
  const entry = catalog.get(type)
  if (!entry) return
  const params = initialParams(entry) as Record<string, ParamValue>

  if (KINDS[entry.kind].placement === 'inline') {
    const target = at.targetId ? doc.flow.components[at.targetId] : undefined
    const targetEntry = target ? catalog.get(target.type) : undefined
    if (!target || !targetEntry || !at.targetId) {
      toast.info(
        `Drop ${labelFor(entry)} onto a component`,
        `${KINDS[entry.kind].plural} live inside agents and teams. Drop it on one, or select one first.`,
      )
      return
    }
    const order = [...KINDS[targetEntry.kind].primary, ...targetEntry.params.map((p) => p.name)]
    const paramName = order.find((name) => {
      const p = catalog.param(target.type, name)
      return p ? typeAcceptsKind(p.type, entry.kind) && p.type.kind !== 'any' : false
    })
    if (!paramName) {
      toast.info(
        `${titleOf(target, targetEntry)} can't use a ${KINDS[entry.kind].label.toLowerCase()}`,
      )
      return
    }
    const value = V.component(type, params)
    const param = catalog.param(target.type, paramName)
    const isList =
      param?.type.kind === 'array' ||
      (param?.type.kind === 'union' && param.type.anyOf.some((m) => m.kind === 'array'))
    const current = target.params[paramName]
    const next: ParamValue = isList ? [...(Array.isArray(current) ? current : []), value] : value
    apply([{ op: 'setParam', id: at.targetId, key: paramName, value: next }], {
      label: `Add ${labelFor(entry)} to ${titleOf(target, targetEntry)}`,
    })
    select([at.targetId])
    return
  }

  const position = freeSpot(doc.layout.nodes, at.position ?? { x: 120, y: 120 })
  const created = apply(addComponent(doc, { type, params, position }), {
    label: `Add ${labelFor(entry)}`,
  })
  if (created[0]) {
    select([created[0]])
    // Wait a frame so the node exists before panning to it.
    requestAnimationFrame(() => canvasBridge.reveal(position))
  }
}

const NODE_W = 288
const NODE_H = 150
const GAP = 24

/** Nudge a position down/right until the new node doesn't sit on top of an existing one. */
export function freeSpot(
  nodes: Record<string, { x: number; y: number }>,
  start: { x: number; y: number },
): { x: number; y: number } {
  const taken = Object.values(nodes)
  const overlaps = (p: { x: number; y: number }) =>
    taken.some((t) => Math.abs(t.x - p.x) < NODE_W + GAP && Math.abs(t.y - p.y) < NODE_H + GAP)
  let p = { x: Math.round(start.x / 10) * 10, y: Math.round(start.y / 10) * 10 }
  for (let i = 0; i < 40 && overlaps(p); i++) {
    // Walk a widening ring: below first (reads naturally), then right.
    p = i % 2 === 0 ? { x: p.x, y: p.y + NODE_H + GAP } : { x: p.x + NODE_W + GAP, y: start.y }
  }
  return p
}
