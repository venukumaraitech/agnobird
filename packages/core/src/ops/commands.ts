/**
 * Commands: user-level intent compiled into primitive operations.
 *
 * Commands read the current state and return the operations to apply; they never mutate.
 * The canvas, the inspector, the copilot and MCP tools all go through these, so every
 * source of change gets the same validation, undo and review behavior.
 */
import type { Catalog } from '../catalog'
import { type IdGenerator, randomComponentId } from '../ids'
import { containsRefTo, mapRefs, removeRefsTo } from '../refs'
import type { Component, NodeLayout } from '../schema/flow'
import { isRefValue, type ParamValue, V } from '../schema/value'
import type { DocumentState, Operation } from './operations'

export interface CommandResult {
  ops: Operation[]
  /** Ids of components created by the command, in creation order. */
  created: string[]
}

const result = (ops: Operation[], created: string[] = []): CommandResult => ({ ops, created })

export interface NewComponent {
  type: string
  params?: Record<string, ParamValue>
  label?: string
  position?: { x: number; y: number }
}

/** Add a component, optionally placed on the canvas. */
export function addComponent(
  _state: DocumentState,
  input: NewComponent,
  newId: IdGenerator = randomComponentId,
): CommandResult {
  const id = newId()
  const component: Component = { type: input.type, params: { ...(input.params ?? {}) } }
  if (input.label) component.label = input.label
  const op: Operation = input.position
    ? { op: 'addComponent', id, component, layout: { x: input.position.x, y: input.position.y } }
    : { op: 'addComponent', id, component }
  return result([op], [id])
}

/**
 * Delete components and every reference to them. References inside arrays are dropped;
 * single-valued references are unset.
 */
export function deleteComponents(state: DocumentState, ids: readonly string[]): CommandResult {
  const doomed = new Set(ids.filter((id) => state.flow.components[id]))
  const ops: Operation[] = []
  for (const [otherId, other] of Object.entries(state.flow.components)) {
    if (doomed.has(otherId)) continue
    for (const [key, value] of Object.entries(other.params)) {
      let next: ParamValue | undefined = value
      for (const id of doomed) {
        if (next !== undefined && containsRefTo(next, id)) next = removeRefsTo(next, id)
      }
      if (next === value) continue
      ops.push(
        next === undefined || (Array.isArray(next) && next.length === 0)
          ? { op: 'unsetParam', id: otherId, key }
          : { op: 'setParam', id: otherId, key, value: next },
      )
    }
  }
  // Components that reference each other inside the deleted set: clear those refs first.
  for (const id of doomed) {
    const component = state.flow.components[id]
    if (!component) continue
    for (const [key, value] of Object.entries(component.params)) {
      if ([...doomed].some((d) => d !== id && containsRefTo(value, d))) {
        ops.push({ op: 'unsetParam', id, key })
      }
    }
  }
  for (const id of doomed) ops.push({ op: 'removeComponent', id })
  return result(ops)
}

/** Whether a parameter holds a list (tools, members, steps, ...) according to the catalog. */
export function isListParam(catalog: Catalog | undefined, type: string, key: string): boolean {
  const param = catalog?.param(type, key)
  if (!param) return false
  const t = param.type
  const isList = (m: typeof t): boolean =>
    m.kind === 'array' || (m.kind === 'class' && LIST_ALIASES.has(m.name))
  return isList(t) || (t.kind === 'union' && t.anyOf.some(isList))
}

/** Agno type aliases that are lists at heart (e.g. `WorkflowSteps = Union[..., List[...]]`). */
const LIST_ALIASES = new Set(['WorkflowSteps'])

/**
 * Point `from.params[key]` at component `to`. List parameters get the reference appended
 * (once); single-valued parameters are replaced.
 */
export function connect(
  state: DocumentState,
  catalog: Catalog | undefined,
  from: string,
  key: string,
  to: string,
): CommandResult {
  const source = state.flow.components[from]
  if (!source || !state.flow.components[to] || from === to) return result([])
  const current = source.params[key]
  if (isListParam(catalog, source.type, key)) {
    const items = Array.isArray(current) ? current : current === undefined ? [] : [current]
    if (items.some((v) => isRefValue(v) && v.$ref === to)) return result([])
    return result([{ op: 'setParam', id: from, key, value: [...items, V.ref(to)] }])
  }
  if (isRefValue(current) && current.$ref === to) return result([])
  return result([{ op: 'setParam', id: from, key, value: V.ref(to) }])
}

/** Remove the reference(s) from `from` to `to`, in one parameter or all of them. */
export function disconnect(
  state: DocumentState,
  from: string,
  to: string,
  key?: string,
): CommandResult {
  const source = state.flow.components[from]
  if (!source) return result([])
  const ops: Operation[] = []
  for (const [k, value] of Object.entries(source.params)) {
    if (key !== undefined && k !== key) continue
    if (!containsRefTo(value, to)) continue
    const next = removeRefsTo(value, to)
    ops.push(
      next === undefined || (Array.isArray(next) && next.length === 0)
        ? { op: 'unsetParam', id: from, key: k }
        : { op: 'setParam', id: from, key: k, value: next },
    )
  }
  return result(ops)
}

/** Set a parameter, or unset it when the value equals the catalog default (D2.2). */
export function setParam(
  state: DocumentState,
  catalog: Catalog | undefined,
  id: string,
  key: string,
  value: ParamValue | undefined,
): CommandResult {
  const component = state.flow.components[id]
  if (!component) return result([])
  const param = catalog?.param(component.type, key)
  const isDefault =
    value === undefined ||
    (param !== undefined &&
      'default' in param &&
      JSON.stringify(param.default) === JSON.stringify(value))
  if (isDefault) {
    return result(component.params[key] === undefined ? [] : [{ op: 'unsetParam', id, key }])
  }
  if (JSON.stringify(component.params[key]) === JSON.stringify(value)) return result([])
  return result([{ op: 'setParam', id, key, value }])
}

/** Move nodes on the canvas. */
export function moveNodes(
  state: DocumentState,
  positions: Readonly<Record<string, { x: number; y: number }>>,
): CommandResult {
  const ops: Operation[] = []
  for (const [id, pos] of Object.entries(positions)) {
    if (!state.flow.components[id]) continue
    const prev: NodeLayout | undefined = state.layout.nodes[id]
    if (prev && prev.x === pos.x && prev.y === pos.y) continue
    ops.push({ op: 'setLayout', id, layout: { ...prev, x: pos.x, y: pos.y } })
  }
  return result(ops)
}

/** Duplicate components (with their internal references remapped), offset on the canvas. */
export function duplicateComponents(
  state: DocumentState,
  ids: readonly string[],
  newId: IdGenerator = randomComponentId,
  offset = { x: 40, y: 40 },
): CommandResult {
  const mapping = new Map<string, string>()
  for (const id of ids) if (state.flow.components[id]) mapping.set(id, newId())
  const remap = (value: ParamValue): ParamValue => mapRefs(value, (ref) => mapping.get(ref) ?? ref)
  const ops: Operation[] = []
  for (const [oldId, id] of mapping) {
    const original = state.flow.components[oldId] as Component
    const params = Object.fromEntries(
      Object.entries(original.params).map(([k, v]) => [k, remap(v)]),
    )
    const copy: Component = { ...original, params }
    if (copy.label) copy.label = `${copy.label} copy`
    const at = state.layout.nodes[oldId]
    ops.push(
      at
        ? {
            op: 'addComponent',
            id,
            component: copy,
            layout: { x: at.x + offset.x, y: at.y + offset.y },
          }
        : { op: 'addComponent', id, component: copy },
    )
  }
  return result(ops, [...mapping.values()])
}
