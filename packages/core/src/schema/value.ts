/**
 * Parameter values (docs/DECISIONS.md, D2.1).
 *
 * A component's parameters map 1:1 onto Agno constructor arguments. Each value is one of a
 * closed, versioned set of kinds:
 *
 * | kind        | JSON shape                                   | Python            |
 * |-------------|----------------------------------------------|-------------------|
 * | literal     | null, boolean, number, string, array, object | literal           |
 * | component   | { "$component": { type, params, label? } }   | `Class(...)`      |
 * | ref         | { "$ref": "c_..." }                          | variable name     |
 * | env         | { "$env": "OPENAI_API_KEY" }                 | `getenv("...")`   |
 * | code        | { "$code": "expr", imports?: [...] }         | expression as-is  |
 * | fn          | { "$fn": { module, name } }                  | imported function |
 * | dict        | { "$dict": { ... } }                         | dict literal      |
 *
 * Tagged values are objects with exactly one `$`-key (plus documented siblings such as
 * `imports`). A plain JSON object is a literal dict. A literal dict that would itself look
 * tagged must be wrapped in `$dict`; `wrapDict` does this.
 */
import { z } from 'zod'

export type JsonPrimitive = null | boolean | number | string

export interface ComponentValue {
  $component: InlineComponent
}
export interface RefValue {
  $ref: string
}
export interface EnvValue {
  $env: string
}
export interface CodeValue {
  $code: string
  /** Import lines the expression needs, e.g. `from datetime import timedelta`. */
  imports?: string[]
}
export interface FnValue {
  $fn: { module: string; name: string }
}
export interface DictValue {
  $dict: { [key: string]: ParamValue }
}

export type TaggedValue = ComponentValue | RefValue | EnvValue | CodeValue | FnValue | DictValue

export type ParamValue = JsonPrimitive | ParamValue[] | TaggedValue | { [key: string]: ParamValue }

/** A component embedded inside another component's parameter (D2.4). */
export interface InlineComponent {
  /** Fully-qualified public import path, e.g. `agno.models.openai.OpenAIChat`. */
  type: string
  params: Record<string, ParamValue>
  /** Optional display label; never emitted to Python. */
  label?: string
}

export const TAGS = ['$component', '$ref', '$env', '$code', '$fn', '$dict'] as const
export type Tag = (typeof TAGS)[number]

const ALLOWED_SIBLINGS: Partial<Record<Tag, readonly string[]>> = { $code: ['imports'] }

export type ValueKind =
  | 'null'
  | 'boolean'
  | 'number'
  | 'string'
  | 'array'
  | 'object'
  | 'component'
  | 'ref'
  | 'env'
  | 'code'
  | 'fn'
  | 'dict'

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/** The tag of a tagged value, or undefined for literals. */
export function tagOf(value: unknown): Tag | undefined {
  if (!isPlainObject(value)) return undefined
  const keys = Object.keys(value)
  const tags = keys.filter((k): k is Tag => (TAGS as readonly string[]).includes(k))
  if (tags.length !== 1) return undefined
  const tag = tags[0] as Tag
  const allowed = new Set([tag, ...(ALLOWED_SIBLINGS[tag] ?? [])])
  return keys.every((k) => allowed.has(k)) ? tag : undefined
}

export function kindOf(value: ParamValue): ValueKind {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  switch (typeof value) {
    case 'boolean':
      return 'boolean'
    case 'number':
      return 'number'
    case 'string':
      return 'string'
  }
  const tag = tagOf(value)
  return tag ? (tag.slice(1) as ValueKind) : 'object'
}

export const isComponentValue = (v: unknown): v is ComponentValue => tagOf(v) === '$component'
export const isRefValue = (v: unknown): v is RefValue => tagOf(v) === '$ref'
export const isEnvValue = (v: unknown): v is EnvValue => tagOf(v) === '$env'
export const isCodeValue = (v: unknown): v is CodeValue => tagOf(v) === '$code'
export const isFnValue = (v: unknown): v is FnValue => tagOf(v) === '$fn'
export const isDictValue = (v: unknown): v is DictValue => tagOf(v) === '$dict'

/** Constructors, so call sites never hand-write tag objects. */
export const V = {
  component: (
    type: string,
    params: Record<string, ParamValue> = {},
    label?: string,
  ): ComponentValue => ({
    $component: label === undefined ? { type, params } : { type, params, label },
  }),
  ref: (id: string): RefValue => ({ $ref: id }),
  env: (name: string): EnvValue => ({ $env: name }),
  code: (expr: string, imports?: string[]): CodeValue =>
    imports?.length ? { $code: expr, imports } : { $code: expr },
  fn: (module: string, name: string): FnValue => ({ $fn: { module, name } }),
  dict: (entries: Record<string, ParamValue>): ParamValue => wrapDict(entries),
}

/**
 * A literal dict. Wrapped in `$dict` when any key starts with `$`, so it can never be
 * mistaken for a tagged value (and so the schema accepts it).
 */
export function wrapDict(entries: Record<string, ParamValue>): ParamValue {
  return Object.keys(entries).some((k) => k.startsWith('$')) ? { $dict: entries } : entries
}

/** Entries of a dict value (plain or `$dict`-wrapped). */
export function dictEntries(value: ParamValue): Record<string, ParamValue> | undefined {
  if (isDictValue(value)) return value.$dict
  if (isPlainObject(value) && !tagOf(value)) return value as Record<string, ParamValue>
  return undefined
}

// ------------------------------------------------------------------------------- zod schema

const PY_MODULE = /^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*$/
const PY_IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/
const ENV_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/

export const componentTypeSchema = z
  .string()
  .regex(PY_MODULE, 'must be a dotted Python import path, e.g. agno.agent.Agent')
  .refine((s) => s.includes('.'), 'must include a module, e.g. agno.agent.Agent')

export const paramValueSchema: z.ZodType<ParamValue> = z.lazy(() =>
  z.union([
    z.null(),
    z.boolean(),
    z.number().refine(Number.isFinite, 'must be a finite number'),
    z.string(),
    z.array(paramValueSchema),
    z.strictObject({ $component: inlineComponentSchema }),
    z.strictObject({ $ref: z.string().min(1) }),
    z.strictObject({ $env: z.string().regex(ENV_NAME, 'invalid environment variable name') }),
    z.strictObject({ $code: z.string().min(1), imports: z.array(z.string()).optional() }),
    z.strictObject({
      $fn: z.strictObject({
        module: z.string().regex(PY_MODULE, 'invalid module path'),
        name: z.string().regex(PY_IDENT, 'invalid function name'),
      }),
    }),
    z.strictObject({ $dict: z.record(z.string(), paramValueSchema) }),
    z
      .record(z.string(), paramValueSchema)
      .refine((o) => !Object.keys(o).some((k) => k.startsWith('$')), {
        message: 'dict keys starting with "$" must be wrapped in {"$dict": ...}',
      }),
  ]),
)

export const inlineComponentSchema: z.ZodType<InlineComponent> = z.lazy(() =>
  z.object({
    type: componentTypeSchema,
    params: z.record(z.string(), paramValueSchema),
    label: z.string().optional(),
  }),
)
