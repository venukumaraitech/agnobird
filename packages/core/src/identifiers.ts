/**
 * Python identifiers derived from display names at codegen time (docs/DECISIONS.md, D4).
 */

const PY_KEYWORDS = new Set([
  'False',
  'None',
  'True',
  'and',
  'as',
  'assert',
  'async',
  'await',
  'break',
  'class',
  'continue',
  'def',
  'del',
  'elif',
  'else',
  'except',
  'finally',
  'for',
  'from',
  'global',
  'if',
  'import',
  'in',
  'is',
  'lambda',
  'nonlocal',
  'not',
  'or',
  'pass',
  'raise',
  'return',
  'try',
  'while',
  'with',
  'yield',
  'match',
  'case',
  'type',
  '_',
])

/** Names generated code relies on; user components must never shadow them. */
const RESERVED = new Set([
  'getenv',
  'os',
  'app',
  'agent_os',
  'print',
  'list',
  'dict',
  'str',
  'int',
  'float',
  'bool',
  'id',
  'input',
  'object',
  'super',
  'self',
  'agno',
])

/** `"Research Agent 2"` -> `research_agent_2`; `"3D bot"` -> `c_3d_bot`. */
export function toSnakeIdentifier(text: string, fallback = 'component'): string {
  const ascii = text.normalize('NFKD').replace(/[̀-ͯ]/g, '')
  const words = ascii
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
  let ident = words.join('_') || fallback
  if (/^[0-9]/.test(ident)) ident = `c_${ident}`
  if (PY_KEYWORDS.has(ident) || RESERVED.has(ident)) ident = `${ident}_`
  return ident
}

/** Assign unique identifiers in a stable order: duplicates get `_2`, `_3`, ... */
export function uniqueIdentifiers(
  entries: ReadonlyArray<{ key: string; name: string }>,
  taken: Iterable<string> = [],
): Map<string, string> {
  const used = new Set(taken)
  const out = new Map<string, string>()
  for (const { key, name } of entries) {
    const base = toSnakeIdentifier(name)
    let candidate = base
    let n = 2
    while (used.has(candidate)) candidate = `${base}_${n++}`
    used.add(candidate)
    out.set(key, candidate)
  }
  return out
}

export function isPythonIdentifier(text: string): boolean {
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(text) && !PY_KEYWORDS.has(text)
}
