/**
 * The project's `.env` (git-ignored). Shepherd only writes it when the person enters keys
 * in the API keys dialog; values are read here, in main, and never sent to the UI.
 */
import { chmod, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const LINE = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/

function unquote(raw: string): string {
  const v = raw.trim()
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    const inner = v.slice(1, -1)
    return v.startsWith('"')
      ? inner.replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\')
      : inner
  }
  return v.replace(/\s+#.*$/, '')
}

function quote(value: string): string {
  return /^[A-Za-z0-9_./:@+-]*$/.test(value)
    ? value
    : `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n')}"`
}

export async function readDotEnv(root: string): Promise<Record<string, string>> {
  const text = await readFile(join(root, '.env'), 'utf8').catch(() => '')
  const out: Record<string, string> = {}
  for (const line of text.split(/\r?\n/)) {
    const m = LINE.exec(line)
    if (m) out[m[1] as string] = unquote(m[2] as string)
  }
  return out
}

/** Update or add variables, keeping comments and other lines. Empty value removes the line. */
export async function updateDotEnv(root: string, values: Record<string, string>): Promise<void> {
  const path = join(root, '.env')
  const lines = (await readFile(path, 'utf8').catch(() => '')).split(/\r?\n/)
  if (lines.at(-1) === '') lines.pop()
  const pending = new Map(Object.entries(values))
  const next: string[] = []
  for (const line of lines) {
    const name = LINE.exec(line)?.[1]
    if (name && pending.has(name)) {
      const value = pending.get(name) as string
      pending.delete(name)
      if (value) next.push(`${name}=${quote(value)}`)
    } else next.push(line)
  }
  for (const [name, value] of pending) if (value) next.push(`${name}=${quote(value)}`)
  const tmp = `${path}.${process.pid}.tmp`
  await writeFile(tmp, `${next.join('\n')}\n`, { encoding: 'utf8', mode: 0o600 })
  await rename(tmp, path)
  await chmod(path, 0o600).catch(() => {})
}
