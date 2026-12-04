/**
 * Walking parameter values: references, inline components and rewrites.
 */
import type { Flow } from './schema/flow'
import {
  dictEntries,
  isComponentValue,
  isDictValue,
  isRefValue,
  type ParamValue,
} from './schema/value'

/** Location of a value inside a component: top-level param key plus a path within it. */
export interface ValuePath {
  param: string
  /** Array indexes, dict keys and `params.<key>` steps into inline components. */
  path: Array<string | number>
}

export interface RefUse extends ValuePath {
  /** The component holding the reference. */
  from: string
  /** The referenced component id. */
  to: string
}

/** Depth-first visit of every value nested in `value`, including inside inline components. */
export function visitValues(
  value: ParamValue,
  visit: (value: ParamValue, path: Array<string | number>) => void,
  path: Array<string | number> = [],
): void {
  visit(value, path)
  if (Array.isArray(value)) {
    for (const [i, item] of value.entries()) visitValues(item, visit, [...path, i])
    return
  }
  if (isComponentValue(value)) {
    for (const [k, v] of Object.entries(value.$component.params)) {
      visitValues(v, visit, [...path, 'params', k])
    }
    return
  }
  const entries = dictEntries(value)
  if (entries) {
    for (const [k, v] of Object.entries(entries)) visitValues(v, visit, [...path, k])
  }
}

/** All `$ref` uses in a flow, in document order. */
export function collectRefs(flow: Flow): RefUse[] {
  const out: RefUse[] = []
  for (const [from, component] of Object.entries(flow.components)) {
    for (const [param, value] of Object.entries(component.params)) {
      visitValues(value, (v, path) => {
        if (isRefValue(v)) out.push({ from, to: v.$ref, param, path })
      })
    }
  }
  return out
}

/**
 * Return `value` with every `$ref` to `id` removed. Array items are dropped; a ref in any
 * other position becomes `undefined`, meaning "unset this parameter".
 */
export function removeRefsTo(value: ParamValue, id: string): ParamValue | undefined {
  if (isRefValue(value)) return value.$ref === id ? undefined : value
  if (Array.isArray(value)) {
    const items: ParamValue[] = []
    for (const item of value) {
      const next = removeRefsTo(item, id)
      if (next !== undefined) items.push(next)
    }
    return items
  }
  if (isComponentValue(value)) {
    const params: Record<string, ParamValue> = {}
    for (const [k, v] of Object.entries(value.$component.params)) {
      const next = removeRefsTo(v, id)
      if (next !== undefined) params[k] = next
    }
    return { $component: { ...value.$component, params } }
  }
  const entries = dictEntries(value)
  if (entries) {
    const out: Record<string, ParamValue> = {}
    for (const [k, v] of Object.entries(entries)) {
      const next = removeRefsTo(v, id)
      if (next !== undefined) out[k] = next
    }
    return isDictValue(value) ? { $dict: out } : out
  }
  return value
}

export function containsRefTo(value: ParamValue, id: string): boolean {
  let found = false
  visitValues(value, (v) => {
    if (isRefValue(v) && v.$ref === id) found = true
  })
  return found
}

/** Return `value` with every `$ref` id passed through `map` (value-aware: literals are untouched). */
export function mapRefs(value: ParamValue, map: (id: string) => string): ParamValue {
  if (isRefValue(value)) return { $ref: map(value.$ref) }
  if (Array.isArray(value)) return value.map((item) => mapRefs(item, map))
  if (isComponentValue(value)) {
    const params: Record<string, ParamValue> = {}
    for (const [k, v] of Object.entries(value.$component.params)) params[k] = mapRefs(v, map)
    return { $component: { ...value.$component, params } }
  }
  const entries = dictEntries(value)
  if (entries) {
    const out: Record<string, ParamValue> = {}
    for (const [k, v] of Object.entries(entries)) out[k] = mapRefs(v, map)
    return isDictValue(value) ? { $dict: out } : out
  }
  return value
}
