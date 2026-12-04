import { describe, expect, it } from 'vitest'
import {
  applyRunEvent,
  type ChatMessage,
  endRun,
  type TargetKind,
} from '../src/renderer/src/features/chat/runEvents'

const fresh = (): ChatMessage => ({
  id: 'm',
  role: 'assistant',
  content: '',
  activity: [],
  state: 'streaming',
  startedAt: 0,
})
const run = (kind: TargetKind, events: Array<[string, Record<string, unknown>]>) =>
  events.reduce((m, [e, d]) => applyRunEvent(m, kind, e, d), fresh())

describe('agent runs', () => {
  it('streams content, records tools and the session', () => {
    const m = run('agents', [
      ['RunStarted', { session_id: 's1', model: 'meta/llama-3.3-70b-instruct' }],
      [
        'ToolCallStarted',
        { tool: { tool_call_id: 't1', tool_name: 'search', tool_args: { q: 'agno' } } },
      ],
      ['ToolCallCompleted', { tool: { tool_call_id: 't1', tool_name: 'search', result: 'found' } }],
      ['RunContent', { content: 'Hel' }],
      ['RunContent', { content: 'lo' }],
      ['RunCompleted', { content: 'Hello' }],
    ])
    expect(m).toMatchObject({
      content: 'Hello',
      state: 'done',
      sessionId: 's1',
      model: 'meta/llama-3.3-70b-instruct',
    })
    expect(m.activity).toEqual([
      {
        id: 'tool:t1',
        kind: 'tool',
        label: 'search',
        args: { q: 'agno' },
        result: 'found',
        state: 'done',
      },
    ])
  })

  it('explains provider errors and flags key problems', () => {
    const m = run('agents', [
      ['RunError', { content: 'Connection error.', error_type: 'model_provider_error' }],
    ])
    expect(m.state).toBe('error')
    expect(m.keyProblem).toBe(true)
    expect(m.error).toMatch(/model provider/)
    expect(
      run('agents', [['RunError', { content: 'Error code: 401 - Unauthorized' }]]).keyProblem,
    ).toBe(true)
  })
})

describe('team runs', () => {
  it('shows members as activity and only streams the leader', () => {
    const m = run('teams', [
      ['TeamRunStarted', { session_id: 's', model: 'x' }],
      [
        'TeamToolCallStarted',
        { tool: { tool_call_id: 'd', tool_name: 'delegate_task_to_member' } },
      ],
      ['RunStarted', { run_id: 'r1', agent_name: 'Researcher', parent_run_id: 'p' }],
      ['RunContent', { content: 'member text', parent_run_id: 'p', agent_name: 'Researcher' }],
      [
        'ToolCallStarted',
        {
          parent_run_id: 'p',
          agent_name: 'Researcher',
          tool: { tool_call_id: 't', tool_name: 'search' },
        },
      ],
      ['RunCompleted', { run_id: 'r1', agent_name: 'Researcher', parent_run_id: 'p' }],
      ['TeamRunContent', { content: 'Answer' }],
      ['TeamRunCompleted', {}],
    ])
    expect(m.content).toBe('Answer')
    expect(m.activity.map((a) => [a.kind, a.label, a.by, a.state])).toEqual([
      ['member', 'Researcher', undefined, 'done'],
      ['tool', 'search', 'Researcher', 'running'],
    ])
    expect(endRun(m)).toBe(m) // already done
  })
})

describe('workflow runs', () => {
  it('tracks steps and ends with the final output', () => {
    const m = run('workflows', [
      ['WorkflowStarted', { session_id: 'w' }],
      ['StepStarted', { step_id: '1', step_name: 'Research' }],
      ['RunContent', { content: 'draft', workflow_id: 'wf' }],
      ['StepCompleted', { step_id: '1', step_name: 'Research' }],
      ['WorkflowCompleted', { content: 'Final' }],
    ])
    expect(m).toMatchObject({ content: 'Final', state: 'done', sessionId: 'w' })
    expect(m.activity).toEqual([{ id: 'step:1', kind: 'step', label: 'Research', state: 'done' }])
  })

  it('a broken stream ends as an error and settles running activity', () => {
    const m = endRun(run('workflows', [['StepStarted', { step_name: 'A' }]]), 'socket hang up')
    expect(m.state).toBe('error')
    expect(m.activity[0]?.state).toBe('done')
  })
})

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseSse } from '../src/main/runtime'

/** Real streams recorded from AgentOS (agno 3.3.0) serving the golden projects. */
function replay(kind: TargetKind, fixture: string): ChatMessage {
  const text = readFileSync(join(import.meta.dirname, 'fixtures', fixture), 'utf8')
  return text
    .split('\n\n')
    .map(parseSse)
    .filter((e) => e !== null)
    .reduce((m, e) => applyRunEvent(m, kind, e.event, e.data), fresh())
}

describe('recorded AgentOS streams', () => {
  it('team: the leader streams the answer, the member and its tool show as activity', () => {
    const m = replay('teams', 'team-run.sse')
    expect(m.state).toBe('done')
    expect(m.sessionId).toBeTruthy()
    expect(m.content).toMatch(/^Here's a quick overview of \*\*Agno\*\* teams\./)
    expect(m.activity.map((a) => [a.kind, a.label, a.by, a.state])).toEqual([
      ['member', 'Web Researcher', undefined, 'done'],
      ['tool', 'search_news', 'Web Researcher', 'done'],
    ])
  })

  it('workflow: steps show who ran them and the final output wins', () => {
    const m = replay('workflows', 'wf-run.sse')
    expect(m.state).toBe('done')
    expect(m.content).toMatch(/^Here's a quick overview/)
    expect(m.activity.map((a) => [a.label, a.by, a.state])).toEqual([
      ['Research', 'Researcher', 'done'],
      ['Write', 'Writer', 'done'],
    ])
  })
})
