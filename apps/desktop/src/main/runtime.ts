/**
 * Runs the user's project: `uv sync`, then its AgentOS app on a free localhost port
 * (docs/DECISIONS.md, D10, D11). One runtime per app; starting another project stops the
 * previous one. Chat requests are proxied from here, so the sandboxed UI never talks to the
 * network itself.
 */
import { type ChildProcess, spawn } from 'node:child_process'
import { access, constants } from 'node:fs/promises'
import { createServer } from 'node:net'
import { homedir } from 'node:os'
import { delimiter, join } from 'node:path'
import type { LogLine, RunStreamMessage, RuntimeRunRequest, RuntimeStatus } from '@shared/host'
import { readDotEnv } from './dotenv'

type StreamPayload = RunStreamMessage extends infer M
  ? M extends RunStreamMessage
    ? Omit<M, 'streamId'>
    : never
  : never

export interface RuntimeEvents {
  status(status: RuntimeStatus): void
  log(line: LogLine): void
  stream(message: RunStreamMessage): void
}

const isWindows = process.platform === 'win32'
const MAX_LOG_LINES = 2000
const START_TIMEOUT_MS = 120_000

/** Where uv usually lives; GUI apps on macOS don't inherit the shell's PATH. */
async function findUv(): Promise<string | null> {
  const exe = isWindows ? 'uv.exe' : 'uv'
  const home = homedir()
  const candidates = [
    process.env.SHEPHERD_UV,
    ...(process.env.PATH ?? '').split(delimiter).map((d) => d && join(d, exe)),
    join(home, '.local', 'bin', exe),
    join(home, '.cargo', 'bin', exe),
    '/opt/homebrew/bin/uv',
    '/usr/local/bin/uv',
    isWindows ? join(process.env.LOCALAPPDATA ?? '', 'Programs', 'uv', exe) : undefined,
  ].filter((p): p is string => Boolean(p))
  for (const path of candidates) {
    try {
      await access(path, isWindows ? constants.F_OK : constants.X_OK)
      return path
    } catch {}
  }
  return null
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.unref()
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      server.close(() => resolve(port))
    })
  })
}

function killTree(child: ChildProcess, signal: NodeJS.Signals): void {
  if (child.pid === undefined || child.exitCode !== null) return
  try {
    if (isWindows) spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true })
    else process.kill(-child.pid, signal) // the whole process group (detached spawn)
  } catch {}
}

export class Runtime {
  private status: RuntimeStatus = { state: 'stopped' }
  private logs: LogLine[] = []
  private server: ChildProcess | null = null
  private generation = 0
  private readonly streams = new Map<string, AbortController>()

  constructor(private readonly events: RuntimeEvents) {}

  getStatus(): RuntimeStatus {
    return this.status
  }

  getLogs(): LogLine[] {
    return this.logs
  }

  private setStatus(status: RuntimeStatus): void {
    this.status = status
    this.events.status(status)
  }

  private log(stream: LogLine['stream'], text: string): void {
    for (const part of text.replace(/\r/g, '').split('\n')) {
      if (!part.trim()) continue
      const line = { at: Date.now(), stream, text: part }
      this.logs.push(line)
      this.events.log(line)
    }
    if (this.logs.length > MAX_LOG_LINES) this.logs = this.logs.slice(-MAX_LOG_LINES)
  }

  async start(root: string, requiredEnv: string[]): Promise<RuntimeStatus> {
    await this.stop()
    const generation = ++this.generation
    const stale = () => generation !== this.generation
    this.logs = []

    const dotenv = await readDotEnv(root)
    const missingEnv = requiredEnv.filter((k) => !dotenv[k] && !process.env[k])
    if (missingEnv.length) {
      this.setStatus({
        state: 'error',
        projectPath: root,
        missingEnv,
        message: `Add ${missingEnv.join(', ')} to run your agents.`,
      })
      return this.status
    }
    const uv = await findUv()
    if (!uv) {
      this.setStatus({
        state: 'error',
        projectPath: root,
        needsUv: true,
        message: 'Shepherd runs projects with uv, which was not found on this computer.',
      })
      return this.status
    }
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      AGNO_TELEMETRY: 'false',
      PYTHONUNBUFFERED: '1',
      UV_NO_PROGRESS: '1',
      ...dotenv,
    }

    this.setStatus({ state: 'preparing', projectPath: root, message: 'Installing dependencies…' })
    this.log('shepherd', `$ uv sync  (in ${root})`)
    const synced = await new Promise<number | null>((resolve) => {
      const child = spawn(uv, ['sync'], { cwd: root, env, windowsHide: true })
      child.stdout.on('data', (d: Buffer) => this.log('out', d.toString()))
      child.stderr.on('data', (d: Buffer) => this.log('err', d.toString()))
      child.on('error', (e) => {
        this.log('shepherd', e.message)
        resolve(null)
      })
      child.on('exit', resolve)
      this.server = child
    })
    if (stale()) return this.status
    if (synced !== 0) {
      this.setStatus({
        state: 'error',
        projectPath: root,
        message: 'Installing dependencies failed. See the logs for details.',
      })
      return this.status
    }

    const port = await freePort()
    this.setStatus({ state: 'starting', projectPath: root, port, message: 'Starting AgentOS…' })
    const args = [
      'run',
      '--no-sync',
      'uvicorn',
      'app:app',
      '--host',
      '127.0.0.1',
      '--port',
      String(port),
    ]
    this.log('shepherd', `$ uv ${args.join(' ')}`)
    const server = spawn(uv, args, { cwd: root, env, detached: !isWindows, windowsHide: true })
    this.server = server
    server.stdout?.on('data', (d: Buffer) => this.log('out', d.toString()))
    server.stderr?.on('data', (d: Buffer) => this.log('err', d.toString()))
    server.on('exit', (code, signal) => {
      if (this.server !== server) return
      this.server = null
      if (this.status.state === 'stopping' || stale()) return
      const last = [...this.logs].reverse().find((l) => l.stream === 'err')?.text
      this.log('shepherd', `AgentOS exited (${signal ?? `code ${code}`})`)
      this.setStatus({
        state: 'error',
        projectPath: root,
        message: last ? `AgentOS stopped: ${last}` : 'AgentOS stopped unexpectedly.',
      })
    })

    const deadline = Date.now() + START_TIMEOUT_MS
    while (Date.now() < deadline) {
      if (stale() || this.server !== server) return this.status
      try {
        const res = await fetch(`http://127.0.0.1:${port}/health`, {
          signal: AbortSignal.timeout(1500),
        })
        if (res.ok) {
          this.log('shepherd', `AgentOS is running on http://127.0.0.1:${port}`)
          this.setStatus({ state: 'running', projectPath: root, port })
          return this.status
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 300))
    }
    if (!stale()) {
      await this.stop()
      this.setStatus({
        state: 'error',
        projectPath: root,
        message: 'AgentOS did not start within 2 minutes.',
      })
    }
    return this.status
  }

  async stop(): Promise<void> {
    this.generation++
    for (const controller of this.streams.values()) controller.abort()
    this.streams.clear()
    const child = this.server
    this.server = null
    if (!child || child.exitCode !== null) {
      if (this.status.state !== 'error') this.setStatus({ state: 'stopped' })
      return
    }
    this.setStatus({ ...this.status, state: 'stopping', message: 'Stopping…' })
    await new Promise<void>((resolve) => {
      const done = setTimeout(() => {
        killTree(child, 'SIGKILL')
        resolve()
      }, 4000)
      child.once('exit', () => {
        clearTimeout(done)
        resolve()
      })
      killTree(child, 'SIGTERM')
    })
    this.setStatus({ state: 'stopped' })
  }

  /** Synchronous best effort for app quit. */
  kill(): void {
    if (this.server) killTree(this.server, 'SIGKILL')
  }

  private base(): string {
    if (this.status.state !== 'running' || !this.status.port)
      throw new Error('Your agents are not running.')
    return `http://127.0.0.1:${this.status.port}`
  }

  async get(path: string): Promise<unknown> {
    if (!/^\/[A-Za-z0-9_\-/.]*(\?[A-Za-z0-9_\-=&%.]*)?$/.test(path)) throw new Error('Invalid path')
    const res = await fetch(this.base() + path, { signal: AbortSignal.timeout(15_000) })
    if (!res.ok) throw new Error(`AgentOS answered ${res.status} for ${path}`)
    return res.json()
  }

  run(request: RuntimeRunRequest): string {
    const base = this.base()
    const streamId = `s_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
    const controller = new AbortController()
    this.streams.set(streamId, controller)
    const form = new FormData()
    form.set('message', request.message)
    form.set('stream', 'true')
    if (request.sessionId) form.set('session_id', request.sessionId)
    const url = `${base}/${request.kind}/${encodeURIComponent(request.id)}/runs`
    const send = (m: StreamPayload) => this.events.stream({ streamId, ...m } as RunStreamMessage)

    void (async () => {
      try {
        const res = await fetch(url, { method: 'POST', body: form, signal: controller.signal })
        if (!res.ok || !res.body) {
          const detail = await res.text().catch(() => '')
          throw new Error(
            `AgentOS answered ${res.status}${detail ? `: ${detail.slice(0, 400)}` : ''}`,
          )
        }
        const decoder = new TextDecoder()
        let buffer = ''
        const reader = res.body.getReader()
        for (;;) {
          const { value, done } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n')
          let cut = buffer.indexOf('\n\n')
          while (cut >= 0) {
            const block = buffer.slice(0, cut)
            buffer = buffer.slice(cut + 2)
            const event = parseSse(block)
            if (event) send({ type: 'event', ...event })
            cut = buffer.indexOf('\n\n')
          }
        }
        send({ type: 'end' })
      } catch (e) {
        if (controller.signal.aborted) send({ type: 'end' })
        else send({ type: 'error', message: (e as Error).message })
      } finally {
        this.streams.delete(streamId)
      }
    })()
    return streamId
  }

  cancel(streamId: string): void {
    this.streams.get(streamId)?.abort()
  }
}

export function parseSse(block: string): { event: string; data: Record<string, unknown> } | null {
  let event = 'message'
  const data: string[] = []
  for (const line of block.split('\n')) {
    if (line.startsWith('event:')) event = line.slice(6).trim()
    else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''))
  }
  if (!data.length) return null
  try {
    const parsed = JSON.parse(data.join('\n')) as unknown
    return {
      event,
      data:
        parsed && typeof parsed === 'object'
          ? (parsed as Record<string, unknown>)
          : { value: parsed },
    }
  } catch {
    return { event, data: { content: data.join('\n') } }
  }
}
