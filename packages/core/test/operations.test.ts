import { describe, expect, it } from 'vitest'
import {
  addComponent,
  applyOperation,
  applyOperations,
  connect,
  type DocumentState,
  deleteComponents,
  disconnect,
  duplicateComponents,
  moveNodes,
  type Operation,
  OperationError,
  sequentialIds,
  setParam,
  V,
} from '../src'
import { catalog, emptyState } from './fixtures'

function run(state: DocumentState, ops: Operation[]) {
  return applyOperations(state, ops).state
}

/** Every op batch must round-trip: apply, then apply the inverse, gives the original. */
function expectInvertible(state: DocumentState, ops: Operation[]) {
  const applied = applyOperations(state, ops)
  const restored = applyOperations(applied.state, applied.inverse).state
  expect(restored).toEqual(state)
  return applied.state
}

function seeded() {
  const ids = sequentialIds()
  let state = emptyState()
  const agent = addComponent(
    state,
    { type: 'agno.agent.Agent', params: { name: 'Researcher' }, position: { x: 0, y: 0 } },
    ids,
  )
  state = run(state, agent.ops)
  const db = addComponent(
    state,
    { type: 'agno.db.sqlite.SqliteDb', label: 'Main DB', position: { x: 300, y: 0 } },
    ids,
  )
  state = run(state, db.ops)
  const [agentId] = agent.created as [string]
  const [dbId] = db.created as [string]
  return { state, agentId, dbId, ids }
}

describe('operations', () => {
  it('adds, edits and removes with exact inverses', () => {
    const { state, agentId } = seeded()
    expectInvertible(state, [{ op: 'setParam', id: agentId, key: 'markdown', value: true }])
    expectInvertible(state, [{ op: 'unsetParam', id: agentId, key: 'name' }])
    expectInvertible(state, [{ op: 'setLabel', id: agentId, label: 'R' }])
    expectInvertible(state, [{ op: 'setNotes', id: agentId, notes: 'note' }])
    expectInvertible(state, [{ op: 'setFlowInfo', name: 'Renamed', description: 'desc' }])
    expectInvertible(state, [{ op: 'setLayout', id: agentId, layout: { x: 5, y: 6 } }])
    expectInvertible(state, [{ op: 'setLayout', id: agentId }])
    expectInvertible(state, [{ op: 'removeComponent', id: agentId }])
  })

  it('never mutates the input state', () => {
    const { state, agentId } = seeded()
    const snapshot = JSON.parse(JSON.stringify(state))
    applyOperation(state, { op: 'setParam', id: agentId, key: 'markdown', value: true })
    applyOperation(state, { op: 'removeComponent', id: agentId })
    expect(state).toEqual(snapshot)
  })

  it('rejects invalid operations', () => {
    const { state, agentId, dbId } = seeded()
    expect(() =>
      applyOperation(state, { op: 'setParam', id: 'c_missing00', key: 'x', value: 1 }),
    ).toThrow(OperationError)
    expect(() =>
      applyOperation(state, { op: 'setParam', id: agentId, key: 'bad-key', value: 1 }),
    ).toThrow(/parameter name/)
    expect(() =>
      applyOperation(state, {
        op: 'setParam',
        id: agentId,
        key: 'x',
        value: { $env: '1nope' } as never,
      }),
    ).toThrow(/Invalid value/)
    expect(() =>
      applyOperation(state, {
        op: 'addComponent',
        id: agentId,
        component: { type: 'agno.agent.Agent', params: {} },
      }),
    ).toThrow(/already exists/)
    expect(() =>
      applyOperation(state, {
        op: 'addComponent',
        id: 'BAD',
        component: { type: 'agno.agent.Agent', params: {} },
      }),
    ).toThrow(/Invalid component id/)
    const linked = run(state, connect(state, catalog, agentId, 'db', dbId).ops)
    expect(() => applyOperation(linked, { op: 'removeComponent', id: dbId })).toThrow(
      /still referenced/,
    )
  })

  it('applies batches atomically', () => {
    const { state, agentId } = seeded()
    expect(() =>
      applyOperations(state, [
        { op: 'setParam', id: agentId, key: 'markdown', value: true },
        { op: 'setParam', id: 'c_missing00', key: 'x', value: 1 },
      ]),
    ).toThrow(OperationError)
    expect(state.flow.components[agentId]?.params.markdown).toBeUndefined()
  })
})

describe('commands', () => {
  it('connects single-valued params by replacing and list params by appending once', () => {
    const { state, agentId, dbId, ids } = seeded()
    const s1 = expectInvertible(state, connect(state, catalog, agentId, 'db', dbId).ops)
    expect(s1.flow.components[agentId]?.params.db).toEqual(V.ref(dbId))

    const tool = addComponent(s1, { type: 'agno.tools.duckduckgo.DuckDuckGoTools' }, ids)
    const s2 = run(s1, tool.ops)
    const toolId = tool.created[0] as string
    const s3 = run(s2, connect(s2, catalog, agentId, 'tools', toolId).ops)
    expect(s3.flow.components[agentId]?.params.tools).toEqual([V.ref(toolId)])
    expect(connect(s3, catalog, agentId, 'tools', toolId).ops).toEqual([])
  })

  it('deletes components and cleans every reference to them', () => {
    const { state, agentId, dbId, ids } = seeded()
    const team = addComponent(state, { type: 'agno.team.Team' }, ids)
    let s = run(state, team.ops)
    const teamId = team.created[0] as string
    s = run(s, connect(s, catalog, agentId, 'db', dbId).ops)
    s = run(s, connect(s, catalog, teamId, 'members', agentId).ops)

    const del = deleteComponents(s, [dbId, agentId])
    const after = expectInvertible(s, del.ops)
    expect(Object.keys(after.flow.components)).toEqual([teamId])
    expect(after.flow.components[teamId]?.params.members).toBeUndefined()
    expect(after.layout.nodes[agentId]).toBeUndefined()
  })

  it('disconnects one reference', () => {
    const { state, agentId, dbId } = seeded()
    const s = run(state, connect(state, catalog, agentId, 'db', dbId).ops)
    const after = run(s, disconnect(s, agentId, dbId).ops)
    expect(after.flow.components[agentId]?.params.db).toBeUndefined()
  })

  it('setParam stores only non-default values (D2.2)', () => {
    const { state, agentId } = seeded()
    expect(setParam(state, catalog, agentId, 'markdown', false).ops).toEqual([])
    const s = run(state, setParam(state, catalog, agentId, 'markdown', true).ops)
    expect(setParam(s, catalog, agentId, 'markdown', false).ops).toEqual([
      { op: 'unsetParam', id: agentId, key: 'markdown' },
    ])
    expect(setParam(s, catalog, agentId, 'markdown', true).ops).toEqual([])
  })

  it('moves nodes and skips no-op moves', () => {
    const { state, agentId } = seeded()
    expect(moveNodes(state, { [agentId]: { x: 0, y: 0 } }).ops).toEqual([])
    const s = expectInvertible(state, moveNodes(state, { [agentId]: { x: 10, y: 20 } }).ops)
    expect(s.layout.nodes[agentId]).toEqual({ x: 10, y: 20 })
  })

  it('duplicates with internal references remapped and external ones kept', () => {
    const { state, agentId, dbId, ids } = seeded()
    const s = run(state, connect(state, catalog, agentId, 'db', dbId).ops)
    const onlyAgent = duplicateComponents(s, [agentId], ids)
    const s1 = run(s, onlyAgent.ops)
    expect(s1.flow.components[onlyAgent.created[0] as string]?.params.db).toEqual(V.ref(dbId))

    const both = duplicateComponents(s, [agentId, dbId], ids)
    const s2 = run(s, both.ops)
    const [newAgent, newDb] = both.created as [string, string]
    expect(s2.flow.components[newAgent]?.params.db).toEqual(V.ref(newDb))
    expect(s2.layout.nodes[newAgent]).toEqual({ x: 40, y: 40 })
  })
})

describe('list aliases', () => {
  it('treats WorkflowSteps as a list', async () => {
    const { isListParam, Catalog } = await import('../src')
    const catalog = new Catalog({
      format: 1,
      agno: 'x',
      components: [
        {
          type: 'agno.workflow.Workflow',
          kind: 'workflow',
          className: 'Workflow',
          module: 'agno.workflow',
          label: 'Workflow',
          params: [
            {
              name: 'steps',
              type: { kind: 'class', name: 'WorkflowSteps', optional: true },
              default: null,
            },
          ],
        },
      ],
    })
    expect(isListParam(catalog, 'agno.workflow.Workflow', 'steps')).toBe(true)
  })
})
