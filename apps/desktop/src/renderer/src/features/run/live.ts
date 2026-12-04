/**
 * Live run activity on the canvas: which agents, teams, workflows and steps are working right
 * now, and on what. AgentOS events name their source (`agent_name`, `team_name`,
 * `workflow_name`, `step_name`); those are the Agno `name`s set on the canvas, so nodes match by
 * name. The reducer is pure and tested on streams recorded from real AgentOS.
 */
import { create } from 'zustand'

export interface LiveNode {
  state: 'working' | 'done' | 'error'
  /** The tool being called right now, if any. */
  tool?: string
  /** A team leader handing work to a member. */
  delegating?: boolean
  startedAt: number
  endedAt?: number
}

export type Live = Readonly<Record<string, LiveNode>>

/** Names are matched case- and whitespace-insensitively. */
export const liveKey = (name: string): string => name.trim().replace(/\s+/g, ' ').toLowerCase()

type Data = Record<string, unknown>
const str = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined)

function mark(live: Live, name: string | undefined, patch: Partial<LiveNode>, now: number): Live {
  if (!name) return live
  const key = liveKey(name)
  const prev = live[key]
  const next: LiveNode =
    patch.state === 'working' && prev?.state !== 'working'
      ? { state: 'working', startedAt: now }
      : { ...(prev ?? { state: 'working', startedAt: now }), ...patch }
  if (patch.state && patch.state !== 'working') {
    next.endedAt = now
    delete next.tool
    delete next.delegating
  }
  return { ...live, [key]: next }
}

const ENDED: Record<string, LiveNode['state']> = {
  Completed: 'done',
  Cancelled: 'done',
  Error: 'error',
}

export function applyLive(live: Live, event: string, data: Data, now = Date.now()): Live {
  const team = event.startsWith('Team')
  const name = team ? event.slice(4) : event
  const who = str(team ? data.team_name : data.agent_name)

  // Runs of agents and teams.
  if (name === 'RunStarted') return mark(live, who, { state: 'working' }, now)
  for (const [suffix, state] of Object.entries(ENDED))
    if (name === `Run${suffix}`) return mark(live, who, { state }, now)

  // Workflows and their steps.
  if (event === 'WorkflowStarted')
    return mark(live, str(data.workflow_name), { state: 'working' }, now)
  for (const [suffix, state] of Object.entries(ENDED)) {
    if (event === `Workflow${suffix}`) return mark(live, str(data.workflow_name), { state }, now)
    if (event === `Step${suffix}`) return mark(live, str(data.step_name), { state }, now)
  }
  if (event === 'StepStarted') return mark(live, str(data.step_name), { state: 'working' }, now)

  // Tools: what a working node is doing.
  if (name === 'ToolCallStarted') {
    const tool = str((data.tool as Data | undefined)?.tool_name)
    if (!who || !tool) return live
    if (tool.startsWith('delegate_task'))
      return mark(live, who, { state: 'working', delegating: true }, now)
    return mark(live, who, { tool, delegating: false }, now)
  }
  if (name === 'ToolCallCompleted' || name === 'ToolCallError') {
    if (!who || !live[liveKey(who)]) return live
    const { tool: _, delegating: __, ...rest } = live[liveKey(who)] as LiveNode
    return { ...live, [liveKey(who)]: rest }
  }
  return live
}

/** The stream ended: anything still working is done (or failed with the run). */
export function settleLive(live: Live, failed: boolean, now = Date.now()): Live {
  let out = live
  for (const [key, node] of Object.entries(live))
    if (node.state === 'working')
      out = {
        ...out,
        [key]: { state: failed ? 'error' : 'done', startedAt: node.startedAt, endedAt: now },
      }
  return out
}

/** How long finished nodes keep their "done" mark after a run. */
const FADE_MS = 6000
let fade: ReturnType<typeof setTimeout> | undefined

interface LiveStore {
  nodes: Live
  begin(): void
  apply(event: string, data: Data): void
  end(failed: boolean): void
  clear(): void
}

export const useLive = create<LiveStore>((set, get) => ({
  nodes: {},
  begin() {
    clearTimeout(fade)
    set({ nodes: {} })
  },
  apply(event, data) {
    const next = applyLive(get().nodes, event, data)
    if (next !== get().nodes) set({ nodes: next })
  },
  end(failed) {
    set({ nodes: settleLive(get().nodes, failed) })
    clearTimeout(fade)
    fade = setTimeout(() => set({ nodes: {} }), FADE_MS)
  },
  clear() {
    clearTimeout(fade)
    set({ nodes: {} })
  },
}))

/** Live state of the node with this Agno name, or undefined when it is idle. */
export function useLiveNode(name: string): LiveNode | undefined {
  return useLive((s) => s.nodes[liveKey(name)])
}
