/**
 * Find the canvas node behind a name from a run (a team member, a workflow step) and select it,
 * panning it into view.
 */
import { useDoc } from '@/store/document'
import { canvasBridge } from '../canvas/bridge'
import { nameOf } from '../canvas/graph'
import { liveKey } from './live'

export function componentIdByName(name: string): string | undefined {
  const { doc, catalog } = useDoc.getState()
  const key = liveKey(name)
  for (const [id, c] of Object.entries(doc.flow.components))
    if (liveKey(nameOf(c, catalog?.get(c.type))) === key) return id
  return undefined
}

/** Select the node with this name. Returns false when the flow has no such node. */
export function locateByName(name: string): boolean {
  const id = componentIdByName(name)
  if (!id) return false
  const state = useDoc.getState()
  state.select([id])
  const at = state.doc.layout.nodes[id]
  if (at) canvasBridge.reveal({ x: at.x, y: at.y })
  return true
}
