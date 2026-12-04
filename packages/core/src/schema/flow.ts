/**
 * Flow documents (docs/DECISIONS.md, D2–D4).
 *
 * A flow is a set of components keyed by opaque, stable ids. Relationships live in
 * parameters as `$ref` values; the canvas derives edges from them. Positions live in a
 * separate layout document so semantic diffs stay clean.
 *
 * Unknown fields are preserved (loose objects) so a file written by a newer Shepherd
 * survives a round-trip through an older one.
 */
import { z } from 'zod'
import { componentTypeSchema, type ParamValue, paramValueSchema } from './value'

/** Current document schema versions. Bump only together with a migration (see migrations.ts). */
export const FLOW_SCHEMA_VERSION = 1
export const LAYOUT_SCHEMA_VERSION = 1

export const COMPONENT_ID = /^c_[a-z0-9]{6,32}$/

export interface Component {
  /** Fully-qualified public import path, e.g. `agno.agent.Agent`. */
  type: string
  /** Constructor arguments that differ from Agno's defaults (D2.2). */
  params: Record<string, ParamValue>
  /**
   * Display label. When absent the UI uses `params.name` (agents, teams, ...) or the
   * catalog label. Never emitted to Python; the variable name is derived at codegen.
   */
  label?: string
  /** Free-form notes shown in the inspector. */
  notes?: string
  [extra: string]: unknown
}

export interface Flow {
  schemaVersion: number
  name: string
  description?: string
  components: Record<string, Component>
  [extra: string]: unknown
}

export interface NodeLayout {
  x: number
  y: number
  collapsed?: boolean
  [extra: string]: unknown
}

export interface Layout {
  schemaVersion: number
  nodes: Record<string, NodeLayout>
  viewport?: { x: number; y: number; zoom: number }
  [extra: string]: unknown
}

const finite = z.number().refine(Number.isFinite, 'must be a finite number')

export const componentSchema = z.looseObject({
  type: componentTypeSchema,
  params: z.record(z.string(), paramValueSchema),
  label: z.string().optional(),
  notes: z.string().optional(),
}) satisfies z.ZodType<Component>

export const flowSchema = z.looseObject({
  schemaVersion: z.literal(FLOW_SCHEMA_VERSION),
  name: z.string(),
  description: z.string().optional(),
  components: z.record(z.string().regex(COMPONENT_ID, 'invalid component id'), componentSchema),
}) satisfies z.ZodType<Flow>

export const nodeLayoutSchema = z.looseObject({
  x: finite,
  y: finite,
  collapsed: z.boolean().optional(),
}) satisfies z.ZodType<NodeLayout>

export const layoutSchema = z.looseObject({
  schemaVersion: z.literal(LAYOUT_SCHEMA_VERSION),
  nodes: z.record(z.string(), nodeLayoutSchema),
  viewport: z.object({ x: finite, y: finite, zoom: finite }).optional(),
}) satisfies z.ZodType<Layout>

export function emptyFlow(name = 'Untitled flow'): Flow {
  return { schemaVersion: FLOW_SCHEMA_VERSION, name, components: {} }
}

export function emptyLayout(): Layout {
  return { schemaVersion: LAYOUT_SCHEMA_VERSION, nodes: {} }
}
