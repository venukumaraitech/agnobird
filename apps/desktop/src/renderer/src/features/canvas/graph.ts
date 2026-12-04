/**
 * Derive the canvas graph from the document (docs/DECISIONS.md, D2).
 *
 * Every top-level component is a node. Edges are *derived* from `$ref` values and never
 * stored, so the picture can never disagree with the document.
 */

import { KINDS, labelFor } from '@shepherd/catalog'
import {
  type Catalog,
  type CatalogComponent,
  type Component,
  type ComponentKind,
  collectRefs,
  type Diagnostic,
  type DocumentState,
  isComponentValue,
  isRefValue,
  type ParamValue,
  typeAcceptsKind,
} from '@shepherd/core'
import type { Edge, Node } from '@xyflow/react'
import { teamModeLabel } from '@/lib/teamModes'

/** Kinds that live as nodes and can therefore be the target of a slot (D2.4). */
const LINKABLE: ComponentKind[] = ['agent', 'team', 'workflow', 'step', 'knowledge', 'db', 'memory']

export interface Slot {
  key: string
  label: string
  list: boolean
  accepts: ComponentKind[]
}

export interface Chip {
  kind: ComponentKind | undefined
  label: string
  detail?: string
}

export interface ComponentNodeData extends Record<string, unknown> {
  id: string
  component: Component
  entry: CatalogComponent | undefined
  title: string
  /** The Agno `name` (what run events report), falling back to the title. */
  name: string
  subtitle: string
  model: Chip | null
  tools: Chip[]
  slots: Array<Slot & { targets: string[]; titles: string[] }>
  diagnostics: Diagnostic[]
}

export type ComponentNode = Node<ComponentNodeData, 'component'>
export type RefEdge = Edge<{ label: string; targetName: string }, 'ref'>

const slotCache = new WeakMap<CatalogComponent, Slot[]>()

const SLOT_LABELS: Record<string, string> = {
  db: 'Database',
  memory_manager: 'Memory',
  vector_db: 'Vector DB',
  contents_db: 'Contents DB',
}

function humanize(key: string): string {
  return SLOT_LABELS[key] ?? key.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
}

/** Parameters of a component type that can reference node-placed components. */
export function slotsFor(entry: CatalogComponent): Slot[] {
  const cached = slotCache.get(entry)
  if (cached) return cached
  const slots: Slot[] = []
  for (const p of entry.params) {
    if (p.type.kind === 'any') continue
    const accepts = LINKABLE.filter((k) => typeAcceptsKind(p.type, k))
    if (accepts.length === 0) continue
    const list =
      p.type.kind === 'array' ||
      (p.type.kind === 'class' && p.type.name === 'WorkflowSteps') ||
      (p.type.kind === 'union' && p.type.anyOf.some((m) => m.kind === 'array'))
    slots.push({ key: p.name, label: humanize(p.name), list, accepts })
  }
  slotCache.set(entry, slots)
  return slots
}

function refTargets(value: ParamValue | undefined): string[] {
  if (value === undefined) return []
  if (isRefValue(value)) return [value.$ref]
  if (Array.isArray(value)) return value.flatMap((v) => (isRefValue(v) ? [v.$ref] : []))
  return []
}

/** Display title: explicit label, then the Agno `name` param, then the catalog label. */
export function titleOf(component: Component, entry: CatalogComponent | undefined): string {
  if (component.label) return component.label
  const name = component.params.name
  if (typeof name === 'string' && name.trim()) return name
  return entry ? labelFor(entry) : (component.type.split('.').pop() ?? component.type)
}

/** The name AgentOS reports in run events: Agno's `name` param, else the title. */
export function nameOf(component: Component, entry: CatalogComponent | undefined): string {
  const name = component.params.name
  return typeof name === 'string' && name.trim() ? name : titleOf(component, entry)
}

function chipFor(catalog: Catalog, value: ParamValue): Chip | null {
  if (!isComponentValue(value)) return null
  const entry = catalog.get(value.$component.type)
  const id = value.$component.params.id
  return {
    kind: entry?.kind,
    label: entry
      ? (entry.provider ?? labelFor(entry))
      : (value.$component.type.split('.').pop() ?? '?'),
    ...(typeof id === 'string' ? { detail: id } : {}),
  }
}

export function buildGraph(
  doc: DocumentState,
  catalog: Catalog,
  diagnostics: Diagnostic[],
  selection: readonly string[],
): { nodes: ComponentNode[]; edges: RefEdge[] } {
  const byComponent = new Map<string, Diagnostic[]>()
  for (const d of diagnostics) {
    const list = byComponent.get(d.componentId) ?? []
    list.push(d)
    byComponent.set(d.componentId, list)
  }
  const selected = new Set(selection)

  const titleById = new Map<string, string>()
  for (const [id, c] of Object.entries(doc.flow.components))
    titleById.set(id, titleOf(c, catalog.get(c.type)))

  const nodes: ComponentNode[] = []
  let auto = 0
  for (const [id, component] of Object.entries(doc.flow.components)) {
    const entry = catalog.get(component.type)
    const kind = entry?.kind
    const primary = new Set(kind ? KINDS[kind].primary : [])
    const slots = (entry ? slotsFor(entry) : [])
      .filter((s) => primary.has(s.key) || component.params[s.key] !== undefined)
      .map((s) => {
        const targets = refTargets(component.params[s.key])
        return { ...s, targets, titles: targets.map((t) => titleById.get(t) ?? 'Missing') }
      })

    const model =
      component.params.model !== undefined ? chipFor(catalog, component.params.model) : null
    const tools = Array.isArray(component.params.tools)
      ? component.params.tools.flatMap((t) => {
          const chip = chipFor(catalog, t)
          if (chip) return [chip]
          return isRefValue(t) ? [{ kind: 'toolkit' as const, label: 'Shared tool' }] : []
        })
      : []

    const layout = doc.layout.nodes[id]
    const position = layout
      ? { x: layout.x, y: layout.y }
      : { x: 80 + (auto % 4) * 340, y: 80 + Math.floor(auto / 4) * 260 }
    if (!layout) auto++

    nodes.push({
      id,
      type: 'component',
      position,
      selected: selected.has(id),
      data: {
        id,
        component,
        entry,
        title: titleOf(component, entry),
        name: nameOf(component, entry),
        subtitle: entry
          ? kind === 'model' || kind === 'toolkit'
            ? entry.className
            : entry.kind === 'team'
              ? `${KINDS.team.label} · ${teamModeLabel(component.params.mode)}`
              : KINDS[entry.kind].label
          : 'Unknown component',
        model,
        tools,
        slots,
        diagnostics: byComponent.get(id) ?? [],
      },
    })
  }

  const edges: RefEdge[] = []
  for (const ref of collectRefs(doc.flow)) {
    if (ref.path.includes('params')) continue // refs inside inline components: no node handle
    if (!doc.flow.components[ref.to]) continue
    const eid = `${ref.from}:${ref.param}:${ref.to}`
    if (edges.some((e) => e.id === eid)) continue
    const entry = catalog.get(doc.flow.components[ref.from]?.type ?? '')
    const slot = entry ? slotsFor(entry).find((s) => s.key === ref.param) : undefined
    if (!slot) continue // shown in the inspector; no handle to draw from
    edges.push({
      id: eid,
      type: 'ref',
      source: ref.from,
      target: ref.to,
      sourceHandle: `slot:${ref.param}`,
      targetHandle: 'in',
      data: {
        label: slot.label,
        targetName: nameOf(
          doc.flow.components[ref.to] as Component,
          catalog.get(doc.flow.components[ref.to]?.type ?? ''),
        ),
      },
    })
  }
  return { nodes, edges }
}
