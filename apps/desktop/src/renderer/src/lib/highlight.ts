/**
 * Small, fast syntax highlighting for the read-only code panel: Python, TOML, dotenv and
 * Markdown. Line-based with a little state (triple-quoted strings), which is all generated
 * code needs. Monaco arrives when people edit their own code (custom/), not before.
 */
export type TokenType =
  | 'plain'
  | 'comment'
  | 'string'
  | 'number'
  | 'keyword'
  | 'constant'
  | 'type'
  | 'function'
  | 'param'
  | 'punct'
  | 'heading'
  | 'key'

export interface Token {
  t: TokenType
  s: string
}

export type Language = 'python' | 'toml' | 'dotenv' | 'markdown' | 'text'

export function languageOf(path: string): Language {
  if (path.endsWith('.py')) return 'python'
  if (path.endsWith('.toml')) return 'toml'
  if (path.endsWith('.md')) return 'markdown'
  if (/(^|\/)\.env(\.|$)/.test(path)) return 'dotenv'
  return 'text'
}

const PY_KEYWORDS = new Set(
  'and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case'.split(
    ' ',
  ),
)
const PY_CONSTANTS = new Set(['True', 'False', 'None'])

export function highlight(code: string, language: Language): Token[][] {
  const lines = code.replace(/\n$/, '').split('\n')
  switch (language) {
    case 'python':
      return python(lines)
    case 'toml':
      return lines.map(toml)
    case 'dotenv':
      return lines.map(dotenv)
    case 'markdown':
      return markdown(lines)
    default:
      return lines.map((s) => [{ t: 'plain', s }])
  }
}

function push(out: Token[], t: TokenType, s: string) {
  if (!s) return
  const last = out[out.length - 1]
  if (last && last.t === t) last.s += s
  else out.push({ t, s })
}

function python(lines: string[]): Token[][] {
  let open: string | null = null // pending triple-quote delimiter
  return lines.map((line) => {
    const out: Token[] = []
    let i = 0
    if (open) {
      const end = line.indexOf(open)
      if (end < 0) return [{ t: 'string', s: line }]
      push(out, 'string', line.slice(0, end + 3))
      i = end + 3
      open = null
    }
    while (i < line.length) {
      const rest = line.slice(i)
      const ch = line[i] as string
      if (ch === '#') {
        push(out, 'comment', rest)
        break
      }
      const str = /^([rRbBfFuU]{0,2})("""|'''|"|')/.exec(rest)
      if (str) {
        const quote = str[2] as string
        let j = str[0].length
        if (quote.length === 3) {
          const end = rest.indexOf(quote, j)
          if (end < 0) {
            push(out, 'string', rest)
            open = quote
            break
          }
          j = end + 3
        } else {
          while (j < rest.length && rest[j] !== quote) j += rest[j] === '\\' ? 2 : 1
          j = Math.min(j + 1, rest.length)
        }
        push(out, 'string', rest.slice(0, j))
        i += j
        continue
      }
      const num = /^\d[\d_]*(\.\d+)?([eE][+-]?\d+)?/.exec(rest)
      if (num) {
        push(out, 'number', num[0])
        i += num[0].length
        continue
      }
      const word = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest)
      if (word) {
        const w = word[0]
        const after = line.slice(i + w.length)
        let t: TokenType = 'plain'
        if (PY_KEYWORDS.has(w)) t = 'keyword'
        else if (PY_CONSTANTS.has(w)) t = 'constant'
        else if (/^=(?!=)/.test(after)) t = 'param'
        else if (/^[A-Z]/.test(w) && !/^[A-Z0-9_]+$/.test(w)) t = 'type'
        else if (after.startsWith('(')) t = 'function'
        push(out, t, w)
        i += w.length
        continue
      }
      push(out, /[()[\]{}=,.:*]/.test(ch) ? 'punct' : 'plain', ch)
      i += 1
    }
    return out
  })
}

function toml(line: string): Token[] {
  const out: Token[] = []
  if (/^\s*#/.test(line)) return [{ t: 'comment', s: line }]
  const header = /^(\s*)(\[\[?[^\]]+\]\]?)(.*)$/.exec(line)
  if (header) {
    push(out, 'plain', header[1] as string)
    push(out, 'heading', header[2] as string)
    push(out, 'plain', header[3] as string)
    return out
  }
  const kv = /^(\s*)([A-Za-z0-9_.-]+)(\s*=\s*)(.*)$/.exec(line)
  if (kv) {
    push(out, 'plain', kv[1] as string)
    push(out, 'key', kv[2] as string)
    push(out, 'punct', kv[3] as string)
    value(out, kv[4] as string)
    return out
  }
  value(out, line)
  return out
}

function value(out: Token[], text: string) {
  const re = /("(?:[^"\\]|\\.)*"|'[^']*')|(\btrue\b|\bfalse\b)|(-?\d[\d_.]*)|(#.*$)|([^"'#\d]+|.)/g
  for (const m of text.matchAll(re)) {
    if (m[1]) push(out, 'string', m[1])
    else if (m[2]) push(out, 'constant', m[2])
    else if (m[3]) push(out, 'number', m[3])
    else if (m[4]) push(out, 'comment', m[4])
    else push(out, /^[[\]{},]+$/.test(m[0]) ? 'punct' : 'plain', m[0])
  }
}

function dotenv(line: string): Token[] {
  if (/^\s*#/.test(line)) return [{ t: 'comment', s: line }]
  const kv = /^([A-Za-z_][A-Za-z0-9_]*)(=)(.*)$/.exec(line)
  if (!kv) return [{ t: 'plain', s: line }]
  return [
    { t: 'key', s: kv[1] as string },
    { t: 'punct', s: '=' },
    ...(kv[3] ? [{ t: 'string' as const, s: kv[3] }] : []),
  ]
}

function markdown(lines: string[]): Token[][] {
  let fence = false
  return lines.map((line) => {
    if (line.startsWith('```')) {
      fence = !fence
      return [{ t: 'comment', s: line }]
    }
    if (fence) return [{ t: 'string', s: line }]
    if (/^#{1,6} /.test(line)) return [{ t: 'heading', s: line }]
    const out: Token[] = []
    for (const part of line.split(/(`[^`]+`)/))
      push(out, part.startsWith('`') ? 'string' : 'plain', part)
    return out
  })
}
