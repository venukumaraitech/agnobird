/**
 * The component catalog contract (docs/DECISIONS.md, D8).
 *
 * Catalog JSON is generated from Agno's source by `sidecar/shepherd_sidecar/catalog.py`.
 * Hand-written overlays (packages/catalog) refine it for UX. Core only depends on this
 * contract, never on a specific Agno version.
 */

export const CATALOG_FORMAT = 1

export type ComponentKind =
  | 'agent'
  | 'team'
  | 'workflow'
  | 'step'
  | 'model'
  | 'toolkit'
  | 'db'
  | 'vectordb'
  | 'embedder'
  | 'reader'
  | 'chunking'
  | 'reranker'
  | 'knowledge'
  | 'memory'
  | 'guardrail'
  | 'eval'

export type TypeRef =
  | {
      kind: 'string' | 'integer' | 'number' | 'boolean' | 'null' | 'object' | 'any' | 'callable'
      optional?: boolean
      raw?: string
    }
  | {
      kind: 'enum'
      values: Array<string | number | boolean>
      /** Python member names, parallel to `values` (e.g. `route` for "route"). */
      names?: string[]
      /** Python enum class to emit members of, e.g. `agno.team.TeamMode` -> `TeamMode.route`. */
      enumClass?: string
      optional?: boolean
      raw?: string
    }
  | { kind: 'array'; items: TypeRef; optional?: boolean; raw?: string }
  | { kind: 'class'; name: string; optional?: boolean; raw?: string }
  | { kind: 'union'; anyOf: TypeRef[]; optional?: boolean; raw?: string }

export interface CatalogParam {
  name: string
  type: TypeRef
  /** JSON default. Absent when the default is an expression (`defaultExpr`) or required. */
  default?: unknown
  /** Python source of a non-literal default, e.g. `list()`. */
  defaultExpr?: string
  required?: boolean
  description?: string
  /** Agno's own section heading for this parameter, e.g. "Agent Memory". */
  group?: string
  /** Declared by a base class (e.g. Toolkit's include_tools). */
  inherited?: boolean
}

export interface CatalogComponent {
  /** Public import path; the `type` used in flow documents. */
  type: string
  kind: ComponentKind
  className: string
  module: string
  label: string
  description?: string
  params: CatalogParam[]
  /** Requirements needed whenever the component is used. */
  pip?: string[]
  /** Requirements for optional features (e.g. CEL expressions, remote content). */
  pipOptional?: string[]
  /** Environment variables the component reads (typically API keys). */
  env?: string[]
  /** Models only. */
  provider?: string
  defaultId?: string
}

export interface CatalogData {
  format: number
  /** Agno version the catalog was generated from. */
  agno: string
  components: CatalogComponent[]
}

/** Indexed, read-only view over catalog data. */
export class Catalog {
  readonly agnoVersion: string
  private readonly byType = new Map<string, CatalogComponent>()
  private readonly byKindCache = new Map<ComponentKind, CatalogComponent[]>()
  private readonly paramIndex = new Map<string, Map<string, CatalogParam>>()

  constructor(data: CatalogData) {
    if (data.format !== CATALOG_FORMAT) {
      throw new Error(`Unsupported catalog format ${data.format} (expected ${CATALOG_FORMAT})`)
    }
    this.agnoVersion = data.agno
    for (const c of data.components) {
      this.byType.set(c.type, c)
      const list = this.byKindCache.get(c.kind) ?? []
      list.push(c)
      this.byKindCache.set(c.kind, list)
      this.paramIndex.set(c.type, new Map(c.params.map((p) => [p.name, p])))
    }
  }

  get size(): number {
    return this.byType.size
  }

  all(): Iterable<CatalogComponent> {
    return this.byType.values()
  }

  get(type: string): CatalogComponent | undefined {
    return this.byType.get(type)
  }

  ofKind(kind: ComponentKind): readonly CatalogComponent[] {
    return this.byKindCache.get(kind) ?? []
  }

  param(type: string, name: string): CatalogParam | undefined {
    return this.paramIndex.get(type)?.get(name)
  }

  kindOf(type: string): ComponentKind | undefined {
    return this.byType.get(type)?.kind
  }
}

/** True when a parameter's type accepts a given component kind (by Agno class names). */
export function typeAcceptsKind(ref: TypeRef, kind: ComponentKind): boolean {
  const classes = KIND_CLASS_NAMES[kind]
  const visit = (t: TypeRef): boolean => {
    switch (t.kind) {
      case 'class':
        return classes.includes(t.name)
      case 'array':
        return visit(t.items)
      case 'union':
        return t.anyOf.some(visit)
      case 'any':
        return true
      default:
        return false
    }
  }
  return visit(ref)
}

/** Agno base-class names that identify a kind inside parameter annotations. */
export const KIND_CLASS_NAMES: Record<ComponentKind, string[]> = {
  agent: ['Agent'],
  team: ['Team'],
  workflow: ['Workflow'],
  step: ['Step', 'Steps', 'Parallel', 'Condition', 'Loop', 'Router', 'WorkflowSteps'],
  model: ['Model'],
  toolkit: ['Toolkit', 'Function'],
  db: ['BaseDb', 'AsyncBaseDb'],
  vectordb: ['VectorDb'],
  embedder: ['Embedder'],
  reader: ['Reader'],
  chunking: ['ChunkingStrategy'],
  reranker: ['Reranker'],
  knowledge: ['Knowledge', 'KnowledgeProtocol'],
  memory: ['MemoryManager'],
  guardrail: ['BaseGuardrail'],
  eval: ['BaseEval'],
}
