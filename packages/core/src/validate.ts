/**
 * Flow validation: diagnostics shown on canvas nodes, in the problems panel, and handed to
 * the copilot so it can propose fixes. Validation never throws and never blocks editing.
 */
import { type Catalog, type ComponentKind, typeAcceptsKind } from './catalog'
import { collectRefs, visitValues } from './refs'
import type { Flow } from './schema/flow'
import { type InlineComponent, isComponentValue, type ParamValue } from './schema/value'

export type Severity = 'error' | 'warning' | 'info'

export type DiagnosticCode =
  | 'unknown-type'
  | 'unknown-param'
  | 'missing-required'
  | 'dangling-ref'
  | 'ref-kind-mismatch'
  | 'reference-cycle'
  | 'default-model'

export interface Diagnostic {
  severity: Severity
  code: DiagnosticCode
  /** Component the diagnostic belongs to. */
  componentId: string
  /** Top-level parameter, when the diagnostic is about one. */
  param?: string
  message: string
}

const MODEL_KINDS = new Set<ComponentKind>(['agent', 'team'])

export function validateFlow(flow: Flow, catalog: Catalog): Diagnostic[] {
  const out: Diagnostic[] = []
  const kinds = new Map<string, ComponentKind | undefined>()
  for (const [id, c] of Object.entries(flow.components)) kinds.set(id, catalog.kindOf(c.type))

  const checkComponent = (
    componentId: string,
    type: string,
    params: Record<string, ParamValue>,
    where: string,
  ) => {
    const entry = catalog.get(type)
    if (!entry) {
      out.push({
        severity: 'warning',
        code: 'unknown-type',
        componentId,
        message: `${where}"${type}" is not in the Agno ${catalog.agnoVersion} catalog`,
      })
      return
    }
    for (const key of Object.keys(params)) {
      if (!catalog.param(type, key)) {
        out.push({
          severity: 'warning',
          code: 'unknown-param',
          componentId,
          param: key,
          message: `${where}${entry.label} has no parameter "${key}"`,
        })
      }
    }
    for (const p of entry.params) {
      if (p.required && params[p.name] === undefined) {
        out.push({
          severity: 'error',
          code: 'missing-required',
          componentId,
          param: p.name,
          message: `${where}${entry.label} requires "${p.name}"`,
        })
      }
    }
    if (MODEL_KINDS.has(entry.kind) && params.model === undefined && !where) {
      out.push({
        severity: 'info',
        code: 'default-model',
        componentId,
        param: 'model',
        message: `No model set: Agno will use its default (OpenAI). Pick a model to make it explicit.`,
      })
    }
  }

  for (const [id, component] of Object.entries(flow.components)) {
    checkComponent(id, component.type, component.params, '')
    // Inline components nested anywhere in the parameters.
    for (const [key, value] of Object.entries(component.params)) {
      visitValues(value, (v) => {
        if (isComponentValue(v)) {
          const inline: InlineComponent = v.$component
          checkComponent(id, inline.type, inline.params, `${key}: `)
        }
      })
    }
  }

  // References: dangling, and pointing at a component of the wrong kind.
  for (const ref of collectRefs(flow)) {
    if (!flow.components[ref.to]) {
      out.push({
        severity: 'error',
        code: 'dangling-ref',
        componentId: ref.from,
        param: ref.param,
        message: `"${ref.param}" points to a component that no longer exists`,
      })
      continue
    }
    const source = flow.components[ref.from]
    const targetKind = kinds.get(ref.to)
    // Only top-level references are checked against the catalog type.
    if (!source || !targetKind || ref.path.some((p) => p === 'params')) continue
    const param = catalog.param(source.type, ref.param)
    if (param && !typeAcceptsKind(param.type, targetKind)) {
      out.push({
        severity: 'error',
        code: 'ref-kind-mismatch',
        componentId: ref.from,
        param: ref.param,
        message: `"${ref.param}" does not accept a ${targetKind}`,
      })
    }
  }

  out.push(...findCycles(flow))
  return out
}

/** Reference cycles (e.g. a team that is, through other teams, its own member). */
function findCycles(flow: Flow): Diagnostic[] {
  const edges = new Map<string, Set<string>>()
  for (const ref of collectRefs(flow)) {
    if (!flow.components[ref.to]) continue
    const set = edges.get(ref.from) ?? new Set<string>()
    set.add(ref.to)
    edges.set(ref.from, set)
  }
  const state = new Map<string, 'visiting' | 'done'>()
  const reported = new Set<string>()
  const out: Diagnostic[] = []
  const visit = (id: string, stack: string[]) => {
    state.set(id, 'visiting')
    for (const next of edges.get(id) ?? []) {
      const s = state.get(next)
      if (s === 'visiting') {
        const cycle = stack.slice(stack.indexOf(next))
        for (const member of cycle) {
          if (reported.has(member)) continue
          reported.add(member)
          out.push({
            severity: 'error',
            code: 'reference-cycle',
            componentId: member,
            message: 'This component is part of a reference cycle',
          })
        }
      } else if (s === undefined) {
        visit(next, [...stack, next])
      }
    }
    state.set(id, 'done')
  }
  for (const id of Object.keys(flow.components)) if (!state.has(id)) visit(id, [id])
  return out
}
