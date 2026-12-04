/**
 * A tiny Python expression printer whose output is stable under `ruff format` (D9).
 *
 * It follows Black's wrapping rules, which Ruff implements:
 * - An expression that fits on its line stays on one line.
 * - Otherwise split at its outermost brackets. A call's arguments then go on one indented
 *   line if they fit there; otherwise one per line with a trailing comma.
 * - A list/dict literal with two or more items that has to split always goes one item per
 *   line with a trailing comma ("collections always explode").
 * - A single item that doesn't fit is split recursively, without a trailing comma.
 */

export const LINE_LENGTH = 88
const INDENT = '    '

export type Expr =
  | { t: 'atom'; text: string }
  | { t: 'call'; callee: string; args: Arg[] }
  | { t: 'list'; items: Expr[] }
  | { t: 'dict'; entries: Array<{ key: Expr; value: Expr }> }

export interface Arg {
  name?: string
  value: Expr
}

export const py = {
  atom: (text: string): Expr => ({ t: 'atom', text }),
  call: (callee: string, args: Arg[] = []): Expr => ({ t: 'call', callee, args }),
  list: (items: Expr[]): Expr => ({ t: 'list', items }),
  dict: (entries: Array<{ key: Expr; value: Expr }>): Expr => ({ t: 'dict', entries }),
  str: (value: string): Expr => ({ t: 'atom', text: pyString(value) }),
}

/** A Python string literal. Double quotes unless single quotes avoid escaping (Ruff's rule). */
export function pyString(value: string): string {
  const quote = value.includes('"') && !value.includes("'") ? "'" : '"'
  let out = ''
  for (const ch of value) {
    const code = ch.codePointAt(0) as number
    if (ch === '\\') out += '\\\\'
    else if (ch === quote) out += `\\${quote}`
    else if (ch === '\n') out += '\\n'
    else if (ch === '\r') out += '\\r'
    else if (ch === '\t') out += '\\t'
    else if (code < 0x20 || code === 0x7f) out += `\\x${code.toString(16).padStart(2, '0')}`
    else out += ch
  }
  return quote + out + quote
}

/** A Python literal for a JSON number. */
export function pyNumber(value: number): string {
  if (Number.isInteger(value) && Math.abs(value) < 1e16) return String(value)
  const s = String(value)
  // JS writes 1e+21; Python accepts 1e21 and Ruff normalizes exponents to lower case without '+'.
  return s.replace('e+', 'e')
}

interface Parts {
  open: string
  close: string
  items: Array<{ prefix: string; expr: Expr }>
  /** Collection literals always explode when split (Black's `should_split_line`). */
  collection: boolean
}

function parts(e: Exclude<Expr, { t: 'atom' }>): Parts {
  switch (e.t) {
    case 'call':
      return {
        open: `${e.callee}(`,
        close: ')',
        items: e.args.map((a) => ({ prefix: a.name ? `${a.name}=` : '', expr: a.value })),
        collection: false,
      }
    case 'list':
      return {
        open: '[',
        close: ']',
        items: e.items.map((expr) => ({ prefix: '', expr })),
        collection: true,
      }
    case 'dict':
      return {
        open: '{',
        close: '}',
        items: e.entries.map(({ key, value }) => ({ prefix: `${flat(key)}: `, expr: value })),
        collection: true,
      }
  }
}

export function flat(e: Expr): string {
  if (e.t === 'atom') return e.text
  const p = parts(e)
  return p.open + p.items.map((i) => i.prefix + flat(i.expr)).join(', ') + p.close
}

const fits = (line: string) => line.length <= LINE_LENGTH && !line.includes('\n')

/** Lay out `prefix + expr + suffix` starting at `indent`. */
export function layout(e: Expr, indent = '', prefix = '', suffix = ''): string[] {
  const one = indent + prefix + flat(e) + suffix
  if (e.t === 'atom' || fits(one)) return [one]
  const p = parts(e)
  if (p.items.length === 0) return [one]
  const inner = indent + INDENT
  const head = indent + prefix + p.open
  const tail = indent + p.close + suffix

  if (p.items.length === 1) {
    const item = p.items[0] as Parts['items'][number]
    return [head, ...layout(item.expr, inner, item.prefix, ''), tail]
  }
  if (!p.collection) {
    const body = inner + p.items.map((i) => i.prefix + flat(i.expr)).join(', ')
    if (fits(body)) return [head, body, tail]
  }
  return [head, ...p.items.flatMap((i) => layout(i.expr, inner, i.prefix, ',')), tail]
}

/** `name = expr` as source lines. */
export function assignment(name: string, e: Expr): string[] {
  return layout(e, '', `${name} = `)
}
