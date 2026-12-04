/**
 * Primitive operations (docs/DECISIONS.md, D6).
 *
 * Every change to a document, from any source (canvas, inspector, copilot, MCP client), is
 * a list of these operations. Applying one returns the new state *and its exact inverse*,
 * which is what undo, AI change review and audit are built on.
 *
 * Operations are deliberately small and validated. Higher-level intent ("delete these
 * components", "connect A to B") lives in commands.ts and compiles down to operations.
 */
import { containsRefTo } from '../refs'
import {
  COMPONENT_ID,
  type Component,
  componentSchema,
  type Flow,
  type Layout,
  type NodeLayout,
  nodeLayoutSchema,
} from '../schema/flow'
import { type ParamValue, paramValueSchema } from '../schema/value'

export interface DocumentState {
  flow: Flow
  layout: Layout
}

export type Operation =
  | { op: 'addComponent'; id: string; component: Component; layout?: NodeLayout }
  | { op: 'removeComponent'; id: string }
  | { op: 'setParam'; id: string; key: string; value: ParamValue }
  | { op: 'unsetParam'; id: string; key: string }
  | { op: 'setLabel'; id: string; label?: string }
  | { op: 'setNotes'; id: string; notes?: string }
  | { op: 'setFlowInfo'; name?: string; description?: string | null }
  | { op: 'setLayout'; id: string; layout?: NodeLayout }

export class OperationError extends Error {
  constructor(
    message: string,
    readonly operation: Operation,
  ) {
    super(message)
    this.name = 'OperationError'
  }
}

export interface Applied {
  state: DocumentState
  /** Operations that exactly undo what was applied, in the order they must run. */
  inverse: Operation[]
}

const PARAM_KEY = /^[A-Za-z_][A-Za-z0-9_]*$/

function requireComponent(state: DocumentState, id: string, op: Operation): Component {
  const component = state.flow.components[id]
  if (!component) throw new OperationError(`Unknown component "${id}"`, op)
  return component
}

function withComponent(state: DocumentState, id: string, component: Component): DocumentState {
  return {
    ...state,
    flow: { ...state.flow, components: { ...state.flow.components, [id]: component } },
  }
}

function omit<T extends Record<string, unknown>>(record: T, key: string): T {
  const { [key]: _removed, ...rest } = record
  return rest as T
}

function setOptional<T extends object, K extends string>(obj: T, key: K, value: unknown): T {
  if (value === undefined) return omit(obj as Record<string, unknown>, key) as T
  return { ...obj, [key]: value }
}

/** Apply one operation. Pure: never mutates `state`. Throws OperationError when invalid. */
export function applyOperation(state: DocumentState, op: Operation): Applied {
  switch (op.op) {
    case 'addComponent': {
      if (!COMPONENT_ID.test(op.id)) throw new OperationError(`Invalid component id "${op.id}"`, op)
      if (state.flow.components[op.id])
        throw new OperationError(`Component "${op.id}" already exists`, op)
      const parsed = componentSchema.safeParse(op.component)
      if (!parsed.success)
        throw new OperationError(`Invalid component: ${parsed.error.message}`, op)
      if (op.layout && !nodeLayoutSchema.safeParse(op.layout).success) {
        throw new OperationError('Invalid layout', op)
      }
      let next = withComponent(state, op.id, op.component)
      if (op.layout) {
        next = {
          ...next,
          layout: { ...next.layout, nodes: { ...next.layout.nodes, [op.id]: op.layout } },
        }
      }
      return { state: next, inverse: [{ op: 'removeComponent', id: op.id }] }
    }

    case 'removeComponent': {
      const component = requireComponent(state, op.id, op)
      const referencedBy = Object.entries(state.flow.components).find(
        ([otherId, other]) =>
          otherId !== op.id && Object.values(other.params).some((v) => containsRefTo(v, op.id)),
      )
      if (referencedBy) {
        throw new OperationError(
          `Component "${op.id}" is still referenced by "${referencedBy[0]}"; remove the reference first`,
          op,
        )
      }
      const layout = state.layout.nodes[op.id]
      const next: DocumentState = {
        flow: { ...state.flow, components: omit(state.flow.components, op.id) },
        layout: layout ? { ...state.layout, nodes: omit(state.layout.nodes, op.id) } : state.layout,
      }
      const restore: Operation = layout
        ? { op: 'addComponent', id: op.id, component, layout }
        : { op: 'addComponent', id: op.id, component }
      return { state: next, inverse: [restore] }
    }

    case 'setParam': {
      const component = requireComponent(state, op.id, op)
      if (!PARAM_KEY.test(op.key))
        throw new OperationError(`Invalid parameter name "${op.key}"`, op)
      const parsed = paramValueSchema.safeParse(op.value)
      if (!parsed.success) {
        throw new OperationError(`Invalid value for "${op.key}": ${parsed.error.message}`, op)
      }
      const previous = component.params[op.key]
      const next = withComponent(state, op.id, {
        ...component,
        params: { ...component.params, [op.key]: op.value },
      })
      const inverse: Operation =
        previous === undefined
          ? { op: 'unsetParam', id: op.id, key: op.key }
          : { op: 'setParam', id: op.id, key: op.key, value: previous }
      return { state: next, inverse: [inverse] }
    }

    case 'unsetParam': {
      const component = requireComponent(state, op.id, op)
      const previous = component.params[op.key]
      if (previous === undefined) return { state, inverse: [] }
      const next = withComponent(state, op.id, {
        ...component,
        params: omit(component.params, op.key),
      })
      return { state: next, inverse: [{ op: 'setParam', id: op.id, key: op.key, value: previous }] }
    }

    case 'setLabel':
    case 'setNotes': {
      const component = requireComponent(state, op.id, op)
      const field = op.op === 'setLabel' ? 'label' : 'notes'
      const value = op.op === 'setLabel' ? op.label : op.notes
      const previous = component[field] as string | undefined
      const next = withComponent(state, op.id, setOptional(component, field, value || undefined))
      const inverse: Operation =
        op.op === 'setLabel'
          ? { op: 'setLabel', id: op.id, ...(previous === undefined ? {} : { label: previous }) }
          : { op: 'setNotes', id: op.id, ...(previous === undefined ? {} : { notes: previous }) }
      return { state: next, inverse: [inverse] }
    }

    case 'setFlowInfo': {
      let flow = state.flow
      const inverse: Extract<Operation, { op: 'setFlowInfo' }> = { op: 'setFlowInfo' }
      if (op.name !== undefined) {
        if (!op.name.trim()) throw new OperationError('Flow name cannot be empty', op)
        inverse.name = flow.name
        flow = { ...flow, name: op.name }
      }
      if (op.description !== undefined) {
        inverse.description = flow.description ?? null
        flow = setOptional(flow, 'description', op.description ?? undefined)
      }
      return { state: { ...state, flow }, inverse: [inverse] }
    }

    case 'setLayout': {
      requireComponent(state, op.id, op)
      if (op.layout && !nodeLayoutSchema.safeParse(op.layout).success) {
        throw new OperationError('Invalid layout', op)
      }
      const previous = state.layout.nodes[op.id]
      const nodes = op.layout
        ? { ...state.layout.nodes, [op.id]: op.layout }
        : omit(state.layout.nodes, op.id)
      return {
        state: { ...state, layout: { ...state.layout, nodes } },
        inverse: [
          previous
            ? { op: 'setLayout', id: op.id, layout: previous }
            : { op: 'setLayout', id: op.id },
        ],
      }
    }
  }
}

/**
 * Apply a batch atomically: either every operation applies, or an OperationError is thrown
 * and the caller keeps its original state. The returned inverse undoes the whole batch.
 */
export function applyOperations(state: DocumentState, ops: readonly Operation[]): Applied {
  let current = state
  const inverse: Operation[] = []
  for (const op of ops) {
    const applied = applyOperation(current, op)
    current = applied.state
    inverse.unshift(...applied.inverse)
  }
  return { state: current, inverse }
}
