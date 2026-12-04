import { describe, expect, it } from 'vitest'
import {
  addComponent,
  applyOperations,
  MigrationError,
  migrate,
  readFlow,
  readLayout,
  sequentialIds,
  V,
  writeFlow,
  writeLayout,
} from '../src'
import { emptyState } from './fixtures'

function sample() {
  const ids = sequentialIds()
  let s = emptyState()
  s = applyOperations(
    s,
    addComponent(
      s,
      {
        type: 'agno.agent.Agent',
        params: {
          name: 'Researcher',
          model: V.component('agno.models.openai.OpenAIChat', { id: 'gpt-5.5' }),
          instructions: ['Cite sources'],
        },
        position: { x: 10.4, y: 20.6 },
      },
      ids,
    ).ops,
  ).state
  return s
}

describe('serialization', () => {
  it('round-trips flows and layouts', () => {
    const s = sample()
    const flow = readFlow(writeFlow(s.flow))
    expect(flow).toEqual({ ok: true, value: s.flow })
    const layout = readLayout(writeLayout(s.layout))
    expect(layout.ok && layout.value.nodes).toEqual({ c_test000001: { x: 10, y: 21 } })
  })

  it('writes deterministically with known keys first', () => {
    const s = sample()
    const text = writeFlow(s.flow)
    expect(writeFlow(JSON.parse(text))).toBe(text)
    expect(text.indexOf('"schemaVersion"')).toBeLessThan(text.indexOf('"components"'))
    expect(text.endsWith('}\n')).toBe(true)
  })

  it('preserves unknown fields from newer writers', () => {
    const s = sample()
    const raw = JSON.parse(writeFlow(s.flow))
    raw.futureField = { keep: true }
    raw.components.c_test000001.futureFlag = 1
    const back = readFlow(JSON.stringify(raw))
    expect(back.ok && back.value.futureField).toEqual({ keep: true })
    expect(back.ok && JSON.parse(writeFlow(back.value)).components.c_test000001.futureFlag).toBe(1)
  })

  it('explains bad input', () => {
    expect(readFlow('{nope')).toMatchObject({ ok: false })
    expect(readFlow('{"schemaVersion": 99, "name": "x", "components": {}}')).toMatchObject({
      ok: false,
      error: expect.stringMatching(/newer version/),
    })
    expect(
      readFlow(
        '{"schemaVersion": 1, "name": "x", "components": {"BAD": {"type": "a.B", "params": {}}}}',
      ),
    ).toMatchObject({ ok: false, error: expect.stringMatching(/components\.BAD/) })
  })
})

describe('migrate', () => {
  it('runs each step in order and reports the starting version', () => {
    const table = {
      1: (d: Record<string, unknown>) => ({ ...d, a: 1 }),
      2: (d: Record<string, unknown>) => ({ ...d, b: (d.a as number) + 1 }),
    }
    expect(migrate({ schemaVersion: 1 }, 3, table)).toEqual({
      doc: { schemaVersion: 3, a: 1, b: 2 },
      from: 1,
    })
  })

  it('fails clearly on gaps and garbage', () => {
    expect(() => migrate({ schemaVersion: 1 }, 2, {})).toThrow(MigrationError)
    expect(() => migrate([], 1, {})).toThrow(/not a JSON object/)
    expect(() => migrate({}, 1, {})).toThrow(/schemaVersion/)
  })
})
