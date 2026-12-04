/**
 * Flow -> Python module (docs/DECISIONS.md, D9).
 *
 * Each top-level component becomes one assignment, dependencies first; inline components are
 * nested constructor calls. The output is deterministic and already in `ruff format` style,
 * so regenerating never produces noise diffs.
 */
import type { Catalog, CatalogComponent, CatalogParam, ComponentKind, TypeRef } from '../catalog'
import { uniqueIdentifiers } from '../identifiers'
import type { Component, Flow } from '../schema/flow'
import { dictEntries, type InlineComponent, type ParamValue, tagOf } from '../schema/value'
import { ImportSet } from './imports'
import { type Arg, assignment, type Expr, py, pyNumber, pyString } from './python'

export interface GenerateOptions {
  /** Parameters to emit first for a component (e.g. name, model, tools). Then catalog order. */
  paramOrder?: (entry: CatalogComponent) => readonly string[]
  /** Root package(s) of the user's project, for import grouping (e.g. `my_project`). */
  firstParty?: readonly string[]
  /** Header comment lines (without `# `). */
  header?: readonly string[]
}

export interface CodegenProblem {
  id?: string
  message: string
}

export interface GeneratedModule {
  code: string
  /** Top-level component id -> 1-based inclusive line range of its assignment. */
  spans: Record<string, { start: number; end: number }>
  /** Top-level component id -> Python variable name. */
  names: Record<string, string>
  /** Root agents/teams/workflows (not used by another component), as variable names. */
  exports: { agents: string[]; teams: string[]; workflows: string[] }
  /** pip requirements of every component used, merged and sorted. */
  requirements: string[]
  /** Environment variables the components read. */
  env: string[]
  /**
   * The key each component cannot work without (its first `*_API_KEY`/`*_TOKEN`-like variable),
   * which Shepherd asks for before running. Other `env` names are optional settings.
   */
  keys: string[]
  problems: CodegenProblem[]
}

/** Variable names that hold a credential (as opposed to a region, URL or flag). */
const SECRET_ENV = /(API_KEY|_TOKEN|_KEY|SECRET)$/

const EXPORT_KINDS: Partial<Record<ComponentKind, keyof GeneratedModule['exports']>> = {
  agent: 'agents',
  team: 'teams',
  workflow: 'workflows',
}

/** Display name a component's variable is derived from. */
export function componentBaseName(component: Component, entry?: CatalogComponent): string {
  const name = component.params.name
  if (typeof name === 'string' && name.trim()) return name
  if (component.label?.trim()) return component.label
  return entry?.label ?? component.type.split('.').pop() ?? 'component'
}

function splitType(type: string): { module: string; name: string } {
  const i = type.lastIndexOf('.')
  return i < 0
    ? { module: 'builtins', name: type }
    : { module: type.slice(0, i), name: type.slice(i + 1) }
}

/** Order components so that every `$ref` target comes before its user (stable DFS). */
function topoOrder(flow: Flow, problems: CodegenProblem[]): string[] {
  const deps = new Map<string, string[]>()
  for (const [id, c] of Object.entries(flow.components)) deps.set(id, refsIn(c.params))
  const out: string[] = []
  const state = new Map<string, 'visiting' | 'done'>()
  const visit = (id: string, trail: string[]) => {
    const s = state.get(id)
    if (s === 'done') return
    if (s === 'visiting') {
      problems.push({ id, message: `Reference cycle: ${[...trail, id].join(' -> ')}` })
      return
    }
    state.set(id, 'visiting')
    for (const d of deps.get(id) ?? []) if (flow.components[d]) visit(d, [...trail, id])
    state.set(id, 'done')
    out.push(id)
  }
  for (const id of Object.keys(flow.components)) visit(id, [])
  return out
}

function refsIn(params: Record<string, ParamValue>): string[] {
  const out: string[] = []
  const walk = (v: ParamValue) => {
    if (Array.isArray(v)) return v.forEach(walk)
    if (v === null || typeof v !== 'object') return
    const tag = tagOf(v)
    if (tag === '$ref') out.push((v as { $ref: string }).$ref)
    else if (tag === '$component')
      Object.values((v as { $component: InlineComponent }).$component.params).forEach(walk)
    else if (tag === '$dict' || !tag) Object.values(dictEntries(v) ?? {}).forEach(walk)
  }
  Object.values(params).forEach(walk)
  return out
}

function enumOf(t: TypeRef | undefined): Extract<TypeRef, { kind: 'enum' }> | undefined {
  if (!t) return undefined
  if (t.kind === 'enum') return t
  if (t.kind === 'union') for (const m of t.anyOf) if (m.kind === 'enum') return m
  return undefined
}

export function generateFlowModule(
  flow: Flow,
  catalog: Catalog,
  options: GenerateOptions = {},
): GeneratedModule {
  const problems: CodegenProblem[] = []
  const order = topoOrder(flow, problems)
  const exportNames = ['agents', 'teams', 'workflows']
  const names = uniqueIdentifiers(
    order.map((id) => {
      const c = flow.components[id] as Component
      return { key: id, name: componentBaseName(c, catalog.get(c.type)) }
    }),
    exportNames,
  )
  const imports = new ImportSet(options.firstParty, [...names.values(), ...exportNames])
  const requirements = new Set<string>()
  const env = new Set<string>()
  const keys = new Set<string>()

  const noteUse = (type: string) => {
    const entry = catalog.get(type)
    for (const r of entry?.pip ?? []) requirements.add(r)
    for (const e of entry?.env ?? []) env.add(e)
    const key = entry?.env?.find((e) => SECRET_ENV.test(e))
    if (key) keys.add(key)
    return entry
  }

  const value = (v: ParamValue, param: CatalogParam | undefined, owner: string): Expr => {
    if (v === null) return py.atom('None')
    if (typeof v === 'boolean') return py.atom(v ? 'True' : 'False')
    if (typeof v === 'number') return py.atom(pyNumber(v))
    if (typeof v === 'string') {
      const e = enumOf(param?.type)
      const i = e?.enumClass && e.names ? e.values.indexOf(v) : -1
      if (e?.enumClass && e.names && i >= 0) {
        const { module, name } = splitType(e.enumClass)
        return py.atom(`${imports.use(module, name)}.${e.names[i]}`)
      }
      return py.str(v)
    }
    if (Array.isArray(v)) {
      const itemParam =
        param?.type.kind === 'array' ? { ...param, type: param.type.items } : undefined
      return py.list(v.map((x) => value(x, itemParam, owner)))
    }
    switch (tagOf(v)) {
      case '$component':
        return call((v as { $component: InlineComponent }).$component, owner)
      case '$ref': {
        const target = (v as { $ref: string }).$ref
        const name = names.get(target)
        if (!name) {
          problems.push({ id: owner, message: `Reference to a missing component (${target})` })
          return py.atom('None')
        }
        return py.atom(name)
      }
      case '$env':
        return py.call(imports.use('os', 'getenv'), [
          { value: py.str((v as { $env: string }).$env) },
        ])
      case '$code': {
        const code = v as { $code: string; imports?: string[] }
        for (const line of code.imports ?? []) imports.addLine(line)
        return py.atom(code.$code.trim() || 'None')
      }
      case '$fn': {
        const fn = (v as { $fn: { module: string; name: string } }).$fn
        return py.atom(imports.use(fn.module, fn.name))
      }
      default:
        return py.dict(
          Object.entries(dictEntries(v) ?? {}).map(([k, x]) => ({
            key: py.atom(pyString(k)),
            value: value(x, undefined, owner),
          })),
        )
    }
  }

  const call = (c: InlineComponent | Component, owner: string): Expr => {
    const entry = noteUse(c.type)
    const { module, name } = splitType(c.type)
    const callee = imports.use(module, name)
    const keys = Object.keys(c.params).filter((k) => c.params[k] !== undefined)
    const first = entry ? (options.paramOrder?.(entry) ?? []) : []
    const known = entry ? entry.params.map((p) => p.name) : []
    const rank = (k: string) => {
      const a = first.indexOf(k)
      if (a >= 0) return a
      const b = known.indexOf(k)
      return b >= 0 ? first.length + b : Number.MAX_SAFE_INTEGER
    }
    keys.sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0))
    const args: Arg[] = keys.map((k) => ({
      name: k,
      value: value(c.params[k] as ParamValue, entry && catalog.param(c.type, k), owner),
    }))
    if (!entry) problems.push({ id: owner, message: `Unknown component type ${c.type}` })
    return py.call(callee, args)
  }

  // Body first (it registers imports), then assemble.
  const body: string[] = []
  const spans: GeneratedModule['spans'] = {}
  const bodyStarts: Record<string, { start: number; length: number }> = {}
  for (const id of order) {
    const c = flow.components[id] as Component
    if (body.length) body.push('')
    if (c.notes?.trim())
      for (const line of c.notes.trim().split('\n')) body.push(`# ${line}`.trimEnd())
    const lines = assignment(names.get(id) as string, call(c, id))
    bodyStarts[id] = { start: body.length, length: lines.length }
    body.push(...lines)
  }

  const referenced = new Set(
    order.flatMap((id) => refsIn((flow.components[id] as Component).params)),
  )
  const exports: GeneratedModule['exports'] = { agents: [], teams: [], workflows: [] }
  for (const id of order) {
    const kind = catalog.kindOf((flow.components[id] as Component).type)
    const bucket = kind && EXPORT_KINDS[kind]
    if (bucket && !referenced.has(id)) exports[bucket].push(names.get(id) as string)
  }

  const head: string[] = (options.header ?? []).map((l) => (l ? `# ${l}` : '#'))
  if (flow.description?.trim()) {
    if (head.length) head.push('')
    head.push(...docstring(flow.description.trim()))
  }
  const importLines = imports.lines()
  const tail = [
    '# What app.py serves with AgentOS: the agents, teams and workflows nothing else uses.',
    ...assignment('agents', py.list(exports.agents.map(py.atom))),
    ...assignment('teams', py.list(exports.teams.map(py.atom))),
    ...assignment('workflows', py.list(exports.workflows.map(py.atom))),
  ]
  // One blank line between blocks (Ruff's isort rule after imports), two before the exports.
  const blocks = [head, importLines, body, tail].filter((b) => b.length)
  const lines: string[] = []
  let bodyOffset = 0
  for (const block of blocks) {
    if (lines.length) lines.push(...(block === tail && body.length ? ['', ''] : ['']))
    if (block === body) bodyOffset = lines.length
    lines.push(...block)
  }
  for (const [id, s] of Object.entries(bodyStarts)) {
    spans[id] = { start: bodyOffset + s.start + 1, end: bodyOffset + s.start + s.length }
  }

  return {
    code: `${lines.join('\n')}\n`,
    spans,
    names: Object.fromEntries(names),
    exports,
    requirements: mergeRequirements(requirements),
    env: [...env].sort(),
    keys: [...keys].sort(),
    problems,
  }
}

function docstring(text: string): string[] {
  const safe = text.replace(/\\/g, '\\\\').replace(/"""/g, '\\"\\"\\"')
  const lines = safe.split('\n')
  if (lines.length === 1) return [`"""${safe}"""`]
  return [`"""${lines[0]}`, ...lines.slice(1), '"""']
}

/** Distribution name of a requirement spec (`agno[os]>=3` -> `agno`), lowercased. */
export function requirementName(spec: string): string {
  return (/^[A-Za-z0-9._-]+/.exec(spec.trim())?.[0] ?? spec).toLowerCase().replace(/[-_.]+/g, '-')
}

/** One entry per distribution (the most specific spec wins), sorted by name. */
export function mergeRequirements(specs: Iterable<string>): string[] {
  const best = new Map<string, string>()
  for (const s of specs) {
    const key = requirementName(s)
    const current = best.get(key)
    if (!current || s.length > current.length) best.set(key, s)
  }
  return [...best.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([, s]) => s)
}
