import { describe, expect, it } from 'vitest'
import {
  addComponent,
  canRedo,
  canUndo,
  commit,
  createHistory,
  redo,
  sequentialIds,
  undo,
} from '../src'
import { emptyState } from './fixtures'

describe('history', () => {
  it('undoes and redoes', () => {
    const ids = sequentialIds()
    const s0 = emptyState()
    const add = addComponent(s0, { type: 'agno.agent.Agent' }, ids)
    const c1 = commit(s0, createHistory(), add.ops, { label: 'Add agent' })
    const id = add.created[0] as string
    const c2 = commit(
      c1.state,
      c1.history,
      [{ op: 'setParam', id, key: 'markdown', value: true }],
      { label: 'Edit' },
    )

    const u1 = undo(c2.state, c2.history)
    expect(u1.state).toEqual(c1.state)
    const u2 = undo(u1.state, u1.history)
    expect(u2.state).toEqual(s0)
    expect(canUndo(u2.history)).toBe(false)

    const r1 = redo(u2.state, u2.history)
    const r2 = redo(r1.state, r1.history)
    expect(r2.state).toEqual(c2.state)
    expect(canRedo(r2.history)).toBe(false)
  })

  it('clears redo on new changes', () => {
    const ids = sequentialIds()
    const s0 = emptyState()
    const c1 = commit(
      s0,
      createHistory(),
      addComponent(s0, { type: 'agno.agent.Agent' }, ids).ops,
      { label: 'a' },
    )
    const u = undo(c1.state, c1.history)
    const c2 = commit(
      u.state,
      u.history,
      addComponent(u.state, { type: 'agno.agent.Agent' }, ids).ops,
      { label: 'b' },
    )
    expect(canRedo(c2.history)).toBe(false)
  })

  it('coalesces rapid edits with the same key into one undo step', () => {
    const ids = sequentialIds()
    const s0 = emptyState()
    const add = addComponent(s0, { type: 'agno.agent.Agent' }, ids)
    const id = add.created[0] as string
    let { state, history } = commit(s0, createHistory(), add.ops, { label: 'add', at: 0 })
    for (const [i, name] of ['R', 'Re', 'Res'].entries()) {
      ;({ state, history } = commit(
        state,
        history,
        [{ op: 'setParam', id, key: 'name', value: name }],
        {
          label: 'Rename',
          coalesceKey: `${id}.name`,
          at: 100 + i * 200,
        },
      ))
    }
    expect(history.past).toHaveLength(2)
    const u = undo(state, history)
    expect(u.state.flow.components[id]?.params.name).toBeUndefined()
  })

  it('does not coalesce across the time window or sources', () => {
    const ids = sequentialIds()
    const s0 = emptyState()
    const add = addComponent(s0, { type: 'agno.agent.Agent' }, ids)
    const id = add.created[0] as string
    let { state, history } = commit(s0, createHistory(), add.ops, { label: 'add', at: 0 })
    const edit = (value: string, at: number, source: 'user' | 'copilot' = 'user') =>
      ({ state, history } = commit(state, history, [{ op: 'setParam', id, key: 'name', value }], {
        label: 'Rename',
        coalesceKey: 'k',
        at,
        source,
      }))
    edit('a', 100)
    edit('b', 5000)
    edit('c', 5100, 'copilot')
    expect(history.past).toHaveLength(4)
  })

  it('respects the history limit', () => {
    const ids = sequentialIds()
    let state = emptyState()
    let history = createHistory(3)
    for (let i = 0; i < 5; i++) {
      ;({ state, history } = commit(
        state,
        history,
        addComponent(state, { type: 'agno.agent.Agent' }, ids).ops,
        { label: `${i}` },
      ))
    }
    expect(history.past.map((e) => e.label)).toEqual(['2', '3', '4'])
  })
})
