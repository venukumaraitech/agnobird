/**
 * Folds AgentOS run events (Server-Sent Events from `/agents|teams|workflows/{id}/runs`) into a
 * chat message: streamed text, reasoning, and an activity trail of tool calls, team members
 * and workflow steps. Pure, so it is unit-tested without a server.
 */

export type TargetKind = 'agents' | 'teams' | 'workflows'

export interface Activity {
  id: string
  kind: 'tool' | 'member' | 'step'
  label: string
  /** Who did it (a team member's name), when it was not the chat target itself. */
  by?: string
  args?: Record<string, unknown>
  result?: string
  state: 'running' | 'done' | 'error'
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  reasoning?: string
  activity: Activity[]
  state: 'streaming' | 'done' | 'error' | 'cancelled'
  error?: string
  /** The error looks like a missing, wrong or unauthorized API key / provider problem. */
  keyProblem?: boolean
  model?: string
  startedAt: number
  endedAt?: number
  sessionId?: string
}

type Data = Record<string, unknown>

const str = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined)

function text(v: unknown): string {
  if (v === null || v === undefined) return ''
  if (typeof v === 'string') return v
  try {
    return `\`\`\`json\n${JSON.stringify(v, null, 2)}\n\`\`\``
  } catch {
    return String(v)
  }
}

function upsert(
  list: Activity[],
  id: string,
  patch: Partial<Activity> & { kind: Activity['kind']; label?: string },
): Activity[] {
  const i = list.findIndex((a) => a.id === id)
  if (i < 0) return [...list, { id, label: patch.label ?? '', state: 'running', ...patch }]
  const next = list.slice()
  next[i] = {
    ...(next[i] as Activity),
    ...patch,
    label: patch.label || (next[i] as Activity).label,
  }
  return next
}

const KEY_PROBLEM =
  /\b(401|403)\b|unauthori[sz]ed|forbidden|api[ _-]?key|authentication|credential/i

export function describeError(
  raw: string | undefined,
  data?: Data,
): { error: string; keyProblem: boolean } {
  const message = raw?.trim() || 'The run failed.'
  const provider = data?.error_type === 'model_provider_error'
  const keyProblem = KEY_PROBLEM.test(message) || provider
  if (provider && /connection error/i.test(message))
    return {
      error: 'Could not reach the model provider. Check your internet connection and API key.',
      keyProblem,
    }
  return { error: message, keyProblem }
}

/** True when the event belongs to the chat target itself, not a member, step or nested run. */
function isRoot(kind: TargetKind, team: boolean, data: Data): boolean {
  if (kind === 'workflows') return false
  if (str(data.parent_run_id) || str(data.workflow_id)) return false
  return kind === 'teams' ? team : !team
}

export function applyRunEvent(
  m: ChatMessage,
  kind: TargetKind,
  event: string,
  data: Data,
): ChatMessage {
  const team = event.startsWith('Team')
  const name = team ? event.slice(4) : event
  const root = isRoot(kind, team, data)
  const sessionId = m.sessionId ?? str(data.session_id)
  const base: ChatMessage = sessionId ? { ...m, sessionId } : m
  const who = str(team ? data.team_name : data.agent_name)

  switch (name) {
    case 'RunStarted':
      if (root) return { ...base, model: str(data.model) ?? base.model }
      // In a workflow, the agent running a step is shown on the step itself.
      if (kind === 'workflows' && str(data.step_name)) {
        const step = `step:${str(data.step_id) ?? str(data.step_name)}`
        if (!who || !base.activity.some((a) => a.id === step)) return base
        return { ...base, activity: upsert(base.activity, step, { kind: 'step', by: who }) }
      }
      return {
        ...base,
        activity: upsert(base.activity, `run:${str(data.run_id) ?? who}`, {
          kind: 'member',
          label: who ?? 'Member',
          state: 'running',
        }),
      }
    case 'RunCompleted':
    case 'RunError':
    case 'RunCancelled': {
      if (!root) {
        const id = `run:${str(data.run_id) ?? who}`
        if (!base.activity.some((a) => a.id === id) && kind === 'workflows') return base
        return {
          ...base,
          activity: upsert(base.activity, id, {
            kind: 'member',
            label: who ?? 'Member',
            state: name === 'RunError' ? 'error' : 'done',
            ...(name === 'RunError' ? { result: text(data.content) } : {}),
          }),
        }
      }
      if (name === 'RunError') {
        return {
          ...base,
          state: 'error',
          endedAt: Date.now(),
          ...describeError(str(data.content) ?? str(data.error), data),
        }
      }
      if (name === 'RunCancelled') return { ...base, state: 'cancelled', endedAt: Date.now() }
      return {
        ...base,
        content: base.content || text(data.content),
        state: 'done',
        endedAt: Date.now(),
      }
    }
    case 'RunContent': {
      if (kind === 'workflows' && !team) {
        // Live output of the step that is running; replaced by the workflow's final output.
        return typeof data.content === 'string'
          ? { ...base, content: base.content + data.content }
          : base
      }
      if (!root) return base
      const delta = typeof data.content === 'string' ? data.content : ''
      const reasoning = str(data.reasoning_content)
      return {
        ...base,
        content: base.content + delta,
        ...(reasoning ? { reasoning: (base.reasoning ?? '') + reasoning } : {}),
      }
    }
    case 'ReasoningContentDelta':
      if (!root) return base
      return { ...base, reasoning: (base.reasoning ?? '') + (str(data.reasoning_content) ?? '') }
    case 'ToolCallStarted':
    case 'ToolCallCompleted':
    case 'ToolCallError': {
      const tool = (data.tool ?? {}) as Data
      const toolName = str(tool.tool_name) ?? 'tool'
      // Team delegation shows up as the member's own activity.
      if (toolName.startsWith('delegate_task')) return base
      const id = `tool:${str(tool.tool_call_id) ?? `${toolName}:${base.activity.length}`}`
      const failed = name === 'ToolCallError' || tool.tool_call_error === true
      return {
        ...base,
        activity: upsert(base.activity, id, {
          kind: 'tool',
          label: toolName,
          ...(!root && who ? { by: who } : {}),
          ...(tool.tool_args && typeof tool.tool_args === 'object'
            ? { args: tool.tool_args as Record<string, unknown> }
            : {}),
          ...(name === 'ToolCallStarted'
            ? { state: 'running' }
            : {
                state: failed ? 'error' : 'done',
                result: str(tool.result) ?? str(data.error) ?? text(data.content),
              }),
        }),
      }
    }
    case 'StepStarted':
    case 'StepCompleted':
    case 'StepError': {
      const step = str(data.step_name) ?? 'Step'
      return {
        ...base,
        content: name === 'StepStarted' ? '' : base.content,
        activity: upsert(base.activity, `step:${str(data.step_id) ?? step}`, {
          kind: 'step',
          label: step,
          state: name === 'StepStarted' ? 'running' : name === 'StepError' ? 'error' : 'done',
          ...(name === 'StepError' ? { result: str(data.error) } : {}),
        }),
      }
    }
    case 'WorkflowCompleted':
      return {
        ...base,
        content: text(data.content) || base.content,
        state: 'done',
        endedAt: Date.now(),
      }
    case 'WorkflowError':
      return {
        ...base,
        state: 'error',
        endedAt: Date.now(),
        ...describeError(str(data.error) ?? str(data.content), data),
      }
    case 'WorkflowCancelled':
      return { ...base, state: 'cancelled', endedAt: Date.now() }
    default:
      return base
  }
}

/** The stream ended (or broke) without a final event. */
export function endRun(m: ChatMessage, error?: string): ChatMessage {
  if (m.state !== 'streaming') return m
  const activity = m.activity.map((a) =>
    a.state === 'running' ? { ...a, state: 'done' as const } : a,
  )
  if (error) return { ...m, activity, state: 'error', endedAt: Date.now(), ...describeError(error) }
  return { ...m, activity, state: 'done', endedAt: Date.now() }
}
