/**
 * Import collection and printing, in the layout Ruff's isort rules (I001) expect:
 * sections stdlib / third-party / first-party separated by a blank line; within a section
 * `import x` lines first, then `from x import ...`, sorted by module; names ordered
 * CONSTANTS, Classes, functions; long `from` imports exploded one name per line.
 */
import { LINE_LENGTH } from './python'

const STDLIB = new Set([
  'abc',
  'asyncio',
  'base64',
  'collections',
  'contextlib',
  'copy',
  'dataclasses',
  'datetime',
  'decimal',
  'enum',
  'functools',
  'hashlib',
  'inspect',
  'io',
  'itertools',
  'json',
  'logging',
  'math',
  'operator',
  'os',
  'pathlib',
  'random',
  're',
  'shutil',
  'string',
  'subprocess',
  'sys',
  'tempfile',
  'textwrap',
  'time',
  'typing',
  'urllib',
  'uuid',
  'zoneinfo',
])

type Section = 0 | 1 | 2

export class ImportSet {
  /** module -> imported name -> local name */
  private readonly from = new Map<string, Map<string, string>>()
  private readonly plain = new Set<string>()
  /** Local names in use, by imports or by the module's own variables. */
  private readonly locals = new Map<string, string>()

  constructor(
    private readonly firstParty: readonly string[] = [],
    reserved: Iterable<string> = [],
  ) {
    for (const name of reserved) this.locals.set(name, '<reserved>')
  }

  /** Import `name` from `module`; returns the local name to use (aliased on collision). */
  use(module: string, name: string): string {
    const existing = this.from.get(module)?.get(name)
    if (existing) return existing
    const key = `${module}.${name}`
    let local = name
    if (this.locals.has(local) && this.locals.get(local) !== key) {
      const seg = module.split('.').pop() ?? 'm'
      const base = /^[A-Z]/.test(name)
        ? seg.replace(/(^|_)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase()) + name
        : `${seg}_${name}`
      local = base
      for (let n = 2; this.locals.has(local); n++) local = `${base}${n}`
    }
    this.locals.set(local, key)
    const names = this.from.get(module) ?? new Map<string, string>()
    names.set(name, local)
    this.from.set(module, names)
    return local
  }

  /** Add a raw import line (from `$code` values). Simple forms are merged; others kept as-is. */
  addLine(line: string): void {
    const text = line.trim()
    const m = /^from\s+([\w.]+)\s+import\s+([\w\s,]+)$/.exec(text)
    if (m) {
      for (const n of (m[2] as string)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)) {
        this.use(m[1] as string, n)
      }
      return
    }
    const p = /^import\s+([\w.]+)$/.exec(text)
    if (p) this.plain.add(p[1] as string)
    else if (text) this.plain.add(`\u0000${text}`) // unparsed: kept verbatim, placed last
  }

  private section(module: string): Section {
    const root = module.split('.')[0] as string
    if (STDLIB.has(root) || root === '__future__') return 0
    return this.firstParty.includes(root) ? 2 : 1
  }

  lines(): string[] {
    const sections: string[][] = [[], [], []]
    const verbatim: string[] = []
    const plain = [...this.plain].filter((p) => !p.startsWith('\u0000')).sort(moduleOrder)
    for (const mod of plain) sections[this.section(mod)]?.push(`import ${mod}`)
    for (const mod of [...this.from.keys()].sort(moduleOrder)) {
      const names = [...(this.from.get(mod) as Map<string, string>)]
        .sort(([a], [b]) => nameOrder(a, b))
        .map(([name, local]) => (name === local ? name : `${name} as ${local}`))
      const line = `from ${mod} import ${names.join(', ')}`
      const out =
        line.length <= LINE_LENGTH
          ? [line]
          : [`from ${mod} import (`, ...names.map((n) => `    ${n},`), ')']
      sections[this.section(mod)]?.push(...out)
    }
    for (const p of this.plain) if (p.startsWith('\u0000')) verbatim.push(p.slice(1))
    const blocks = sections.filter((s) => s.length)
    if (verbatim.length) blocks.push(verbatim)
    return blocks.flatMap((b, i) => (i === 0 ? b : ['', ...b]))
  }
}

/** isort's force-sort: case-insensitive by module path. */
function moduleOrder(a: string, b: string): number {
  const x = a.toLowerCase()
  const y = b.toLowerCase()
  return x < y ? -1 : x > y ? 1 : 0
}

/** isort `order-by-type`: CONSTANTS, then Classes, then everything else; each case-sensitive. */
function nameOrder(a: string, b: string): number {
  const rank = (s: string) => (s.length > 1 && s === s.toUpperCase() ? 0 : /^[A-Z]/.test(s) ? 1 : 2)
  const r = rank(a) - rank(b)
  if (r) return r
  const x = a.toLowerCase()
  const y = b.toLowerCase()
  return x < y ? -1 : x > y ? 1 : a < b ? -1 : a > b ? 1 : 0
}
