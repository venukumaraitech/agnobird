/**
 * Reading and writing documents.
 *
 * Writing is deterministic (fixed key order for known fields, 2-space indent, trailing
 * newline) so the same document always produces the same bytes and git diffs stay minimal.
 */
import { FLOW_MIGRATIONS, LAYOUT_MIGRATIONS, type MigrationTable, migrate } from './migrations'
import {
  FLOW_SCHEMA_VERSION,
  type Flow,
  flowSchema,
  LAYOUT_SCHEMA_VERSION,
  type Layout,
  layoutSchema,
} from './schema/flow'

export type ReadResult<T> =
  | { ok: true; value: T; migratedFrom?: number }
  | { ok: false; error: string }

function read<T>(
  text: string,
  target: number,
  table: MigrationTable,
  schema: {
    safeParse(
      v: unknown,
    ):
      | { success: true; data: T }
      | { success: false; error: { issues: Array<{ path: PropertyKey[]; message: string }> } }
  },
): ReadResult<T> {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch (e) {
    return { ok: false, error: `Not valid JSON: ${(e as Error).message}` }
  }
  let migrated: { doc: Record<string, unknown>; from: number }
  try {
    migrated = migrate(raw, target, table)
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
  const parsed = schema.safeParse(migrated.doc)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const where = issue?.path.length ? ` at ${issue.path.map(String).join('.')}` : ''
    return { ok: false, error: `Invalid document${where}: ${issue?.message ?? 'unknown error'}` }
  }
  return migrated.from === target
    ? { ok: true, value: parsed.data }
    : { ok: true, value: parsed.data, migratedFrom: migrated.from }
}

export const readFlow = (text: string): ReadResult<Flow> =>
  read(text, FLOW_SCHEMA_VERSION, FLOW_MIGRATIONS, flowSchema as never)

export const readLayout = (text: string): ReadResult<Layout> =>
  read(text, LAYOUT_SCHEMA_VERSION, LAYOUT_MIGRATIONS, layoutSchema as never)

/** Known keys first in a fixed order; unknown (forward-compatible) keys after, as found. */
function ordered(obj: Record<string, unknown>, order: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const k of order) if (obj[k] !== undefined) out[k] = obj[k]
  for (const [k, v] of Object.entries(obj)) if (!(k in out) && v !== undefined) out[k] = v
  return out
}

export function writeFlow(flow: Flow): string {
  const components: Record<string, unknown> = {}
  for (const [id, c] of Object.entries(flow.components)) {
    components[id] = ordered(c, ['type', 'label', 'notes', 'params'])
  }
  const doc = ordered({ ...flow, components }, [
    'schemaVersion',
    'name',
    'description',
    'components',
  ])
  return `${JSON.stringify(doc, null, 2)}\n`
}

export function writeLayout(layout: Layout): string {
  const nodes: Record<string, unknown> = {}
  for (const [id, n] of Object.entries(layout.nodes)) {
    nodes[id] = ordered({ ...n, x: Math.round(n.x), y: Math.round(n.y) }, ['x', 'y', 'collapsed'])
  }
  const doc = ordered({ ...layout, nodes }, ['schemaVersion', 'viewport', 'nodes'])
  return `${JSON.stringify(doc, null, 2)}\n`
}
