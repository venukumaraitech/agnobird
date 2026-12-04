import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseSse } from '../src/main/runtime'
import { applyLive, type Live, liveKey, settleLive } from '../src/renderer/src/features/run/live'

function events(fixture: string) {
  return readFileSync(join(import.meta.dirname, 'fixtures', fixture), 'utf8')
    .split('\n\n')
    .map(parseSse)
    .filter((e) => e !== null)
}

/** Replay a recorded stream, keeping every intermediate state. */
function frames(fixture: string): Live[] {
  const out: Live[] = []
  let live: Live = {}
  let t = 0
  for (const e of events(fixture)) {
    live = applyLive(live, e.event, e.data, ++t)
    out.push(live)
  }
  return out
}

const states = (live: Live) =>
  Object.fromEntries(Object.entries(live).map(([k, v]) => [k, v.state]))

describe('live run activity', () => {
  it('matches names loosely', () => {
    expect(liveKey('  Web   Researcher ')).toBe('web researcher')
  })

  it('team: the leader delegates, the member works with its tool, then everyone is done', () => {
    const all = frames('team-run.sse')
    // At some point the leader is delegating while the member is not yet started.
    expect(all.some((l) => l['investment research team']?.delegating)).toBe(true)
    // The member is seen working on its tool.
    expect(all.some((l) => l['web researcher']?.tool === 'search_news')).toBe(true)
    // While the member works, the leader still counts as working.
    expect(
      all.some(
        (l) =>
          l['web researcher']?.state === 'working' &&
          l['investment research team']?.state === 'working',
      ),
    ).toBe(true)
    const last = all.at(-1) as Live
    expect(states(last)).toEqual({
      'investment research team': 'done',
      'web researcher': 'done',
    })
    expect(last['web researcher']?.tool).toBeUndefined()
  })

  it('workflow: steps and the agents running them light up in order', () => {
    const all = frames('wf-run.sse')
    const order: string[] = []
    for (const l of all)
      for (const [k, v] of Object.entries(l))
        if (v.state === 'working' && !order.includes(k)) order.push(k)
    expect(order).toEqual(['content pipeline', 'research', 'researcher', 'write', 'writer'])
    expect(Object.values(states(all.at(-1) as Live))).toEqual(Array(5).fill('done'))
  })

  it('an error marks only the failing node', () => {
    let live = applyLive({}, 'TeamRunStarted', { team_name: 'T' }, 1)
    live = applyLive(live, 'RunStarted', { agent_name: 'A' }, 2)
    live = applyLive(live, 'RunError', { agent_name: 'A' }, 3)
    expect(states(live)).toEqual({ t: 'working', a: 'error' })
    expect(live.a?.endedAt).toBe(3)
  })

  it('a broken stream settles whatever is still working', () => {
    let live = applyLive({}, 'TeamRunStarted', { team_name: 'T' }, 1)
    live = applyLive(live, 'ToolCallStarted', { agent_name: 'A', tool: { tool_name: 'x' } }, 2)
    expect(states(settleLive(live, true, 9))).toEqual({ t: 'error', a: 'error' })
    expect(states(settleLive(live, false, 9))).toEqual({ t: 'done', a: 'done' })
  })

  it('ignores events it does not understand', () => {
    const live = applyLive({}, 'ModelRequestStarted', { agent_name: 'A' })
    expect(live).toEqual({})
  })
})
