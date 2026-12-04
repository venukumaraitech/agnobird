import { execFileSync } from 'node:child_process'
import { cp, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import type { RunStreamMessage, RuntimeStatus } from '@shared/host'
import { afterEach, describe, expect, it } from 'vitest'
import { readDotEnv, updateDotEnv } from '../src/main/dotenv'
import { parseSse, Runtime } from '../src/main/runtime'

const dirs: string[] = []
async function tmp(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'shepherd-rt-'))
  dirs.push(dir)
  return dir
}
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true })
})

describe('.env', () => {
  it('updates in place, keeps comments, quotes when needed and removes empty values', async () => {
    const dir = await tmp()
    await writeFile(join(dir, '.env'), '# keys\nA=1\nexport B="two words"\nC=3 # note\n')
    expect(await readDotEnv(dir)).toEqual({ A: '1', B: 'two words', C: '3' })
    await updateDotEnv(dir, { A: '', B: 'x"y', D: 'nvapi-abc' })
    expect(await readFile(join(dir, '.env'), 'utf8')).toBe(
      '# keys\nB="x\\"y"\nC=3 # note\nD=nvapi-abc\n',
    )
    expect(await readDotEnv(dir)).toEqual({ B: 'x"y', C: '3', D: 'nvapi-abc' })
    if (process.platform !== 'win32')
      expect((await stat(join(dir, '.env'))).mode & 0o777).toBe(0o600)
  })
})

describe('SSE parsing', () => {
  it('reads event name and JSON data', () => {
    expect(parseSse('event: RunContent\ndata: {"content":"Hi"}')).toEqual({
      event: 'RunContent',
      data: { content: 'Hi' },
    })
    expect(parseSse(': keep-alive')).toBeNull()
    expect(parseSse('data: plain')).toEqual({ event: 'message', data: { content: 'plain' } })
  })
})

const golden = resolve(import.meta.dirname, '../../../packages/catalog/test/golden/research-agent')
const hasUv = (() => {
  try {
    execFileSync('uv', ['--version'])
    return true
  } catch {
    return false
  }
})()

describe.skipIf(!hasUv || !process.env.SHEPHERD_SLOW)('runtime (slow: real uv and AgentOS)', () => {
  it('reports missing keys, then serves the project and streams a run', async () => {
    const dir = await tmp()
    await cp(golden, dir, { recursive: true })
    const statuses: RuntimeStatus[] = []
    const streams: RunStreamMessage[] = []
    const runtime = new Runtime({
      status: (s) => statuses.push(s),
      log: () => {},
      stream: (m) => streams.push(m),
    })

    const missing = await runtime.start(dir, ['SHEPHERD_TEST_MISSING_KEY'])
    expect(missing).toMatchObject({ state: 'error', missingEnv: ['SHEPHERD_TEST_MISSING_KEY'] })

    await updateDotEnv(dir, { NVIDIA_API_KEY: process.env.NVIDIA_API_KEY ?? 'nvapi-dummy' })
    const running = await runtime.start(dir, ['NVIDIA_API_KEY'])
    try {
      expect(running.state, statuses.at(-1)?.message).toBe('running')
      expect(statuses.map((s) => s.state)).toContain('preparing')
      const agents = (await runtime.get('/agents')) as { id: string }[]
      expect(agents.length).toBeGreaterThan(0)

      const id = runtime.run({
        kind: 'agents',
        id: agents[0]?.id as string,
        message: 'Say hi in 3 words.',
      })
      const end = await new Promise<RunStreamMessage>((done) => {
        const timer = setInterval(() => {
          const last = streams.find((m) => m.streamId === id && m.type !== 'event')
          if (last) {
            clearInterval(timer)
            done(last)
          }
        }, 100)
      })
      if (process.env.SHEPHERD_DUMP)
        console.log(
          JSON.stringify(
            streams.filter((m) => m.streamId === id),
            null,
            1,
          ).slice(0, 4000),
        )
      expect(end.type).toBe('end')
      const events = streams.filter((m) => m.streamId === id && m.type === 'event')
      expect(events.length).toBeGreaterThan(0)
    } finally {
      await runtime.stop()
    }
    expect(runtime.getStatus().state).toBe('stopped')
  }, 300_000)
})
