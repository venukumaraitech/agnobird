import { describe, expect, it } from 'vitest'
import {
  addComponent,
  applyOperations,
  connect,
  type DocumentState,
  sequentialIds,
  V,
  validateFlow,
} from '../src'
import { catalog, emptyState } from './fixtures'

const codes = (s: DocumentState) =>
  validateFlow(s.flow, catalog).map((d) => `${d.severity}:${d.code}`)

describe('validateFlow', () => {
  it('reports the default model as info, and nothing once a model is set', () => {
    const ids = sequentialIds()
    let s = emptyState()
    const add = addComponent(s, { type: 'agno.agent.Agent' }, ids)
    s = applyOperations(s, add.ops).state
    expect(codes(s)).toEqual(['info:default-model'])
    s = applyOperations(s, [
      {
        op: 'setParam',
        id: add.created[0] as string,
        key: 'model',
        value: V.component('agno.models.openai.OpenAIChat', { id: 'gpt-5.5' }),
      },
    ]).state
    expect(codes(s)).toEqual([])
  })

  it('reports unknown types and params, including inside inline components', () => {
    const ids = sequentialIds()
    let s = emptyState()
    s = applyOperations(s, addComponent(s, { type: 'my.custom.Thing' }, ids).ops).state
    s = applyOperations(
      s,
      addComponent(
        s,
        {
          type: 'agno.agent.Agent',
          params: { nope: 1, model: V.component('agno.models.openai.OpenAIChat', { bogus: true }) },
        },
        ids,
      ).ops,
    ).state
    expect(codes(s).sort()).toEqual([
      'warning:unknown-param',
      'warning:unknown-param',
      'warning:unknown-type',
    ])
  })

  it('reports missing required params, dangling refs, kind mismatches and cycles', () => {
    const ids = sequentialIds()
    let s = emptyState()
    const team = addComponent(s, { type: 'agno.team.Team' }, ids)
    s = applyOperations(s, team.ops).state
    const teamId = team.created[0] as string
    expect(codes(s)).toContain('error:missing-required')

    const db = addComponent(s, { type: 'agno.db.sqlite.SqliteDb' }, ids)
    s = applyOperations(s, db.ops).state
    s = applyOperations(s, [
      {
        op: 'setParam',
        id: teamId,
        key: 'members',
        value: [V.ref(db.created[0] as string), V.ref('c_gone000000')],
      },
    ]).state
    expect(codes(s)).toEqual(
      expect.arrayContaining(['error:ref-kind-mismatch', 'error:dangling-ref']),
    )

    const t2 = addComponent(s, { type: 'agno.team.Team' }, ids)
    s = applyOperations(s, t2.ops).state
    const t2Id = t2.created[0] as string
    s = applyOperations(s, [
      { op: 'setParam', id: teamId, key: 'members', value: [V.ref(t2Id)] },
    ]).state
    s = applyOperations(s, connect(s, catalog, t2Id, 'members', teamId).ops).state
    expect(validateFlow(s.flow, catalog).filter((d) => d.code === 'reference-cycle')).toHaveLength(
      2,
    )
  })
})
