/**
 * Chat with the running project: what can be chatted with (from AgentOS), one conversation
 * per target, and streaming runs into messages.
 */
import { create } from 'zustand'
import { host } from '@/host'
import { useRuntime } from '@/store/runtime'
import { useLive } from '../run/live'
import { applyRunEvent, type ChatMessage, endRun, type TargetKind } from './runEvents'

export interface ChatTarget {
  kind: TargetKind
  id: string
  name: string
  description?: string
}

export interface Conversation {
  messages: ChatMessage[]
  sessionId?: string
  streamId?: string
}

export const targetKey = (t: Pick<ChatTarget, 'kind' | 'id'>) => `${t.kind}:${t.id}`

interface ChatStore {
  targets: ChatTarget[]
  targetsState: 'idle' | 'loading' | 'ready' | 'error'
  target: string | null
  conversations: Record<string, Conversation>
  loadTargets(): Promise<void>
  setTarget(key: string): void
  send(text: string): Promise<void>
  cancel(): void
  newChat(): void
  reset(): void
}

let seq = 0
const uid = () => `${Date.now().toString(36)}-${(seq++).toString(36)}`

/** Streams are routed to the conversation that started them. */
const streams = new Map<string, { key: string; messageId: string; kind: TargetKind }>()

export const useChat = create<ChatStore>((set, get) => {
  const patchMessage = (key: string, id: string, fn: (m: ChatMessage) => ChatMessage) =>
    set((s) => {
      const c = s.conversations[key]
      if (!c) return s
      const messages = c.messages.map((m) => (m.id === id ? fn(m) : m))
      const updated = messages.find((m) => m.id === id)
      return {
        conversations: {
          ...s.conversations,
          [key]: { ...c, messages, sessionId: c.sessionId ?? updated?.sessionId },
        },
      }
    })

  host.runtime.onStream((msg) => {
    const route = streams.get(msg.streamId)
    if (!route) return
    if (msg.type === 'event') {
      useLive.getState().apply(msg.event, msg.data)
      patchMessage(route.key, route.messageId, (m) =>
        applyRunEvent(m, route.kind, msg.event, msg.data),
      )
      return
    }
    streams.delete(msg.streamId)
    useLive.getState().end(msg.type === 'error')
    patchMessage(route.key, route.messageId, (m) =>
      endRun(m, msg.type === 'error' ? msg.message : undefined),
    )
    set((s) => {
      const c = s.conversations[route.key]
      if (!c || c.streamId !== msg.streamId) return s
      const { streamId: _, ...rest } = c
      return { conversations: { ...s.conversations, [route.key]: rest } }
    })
  })

  return {
    targets: [],
    targetsState: 'idle',
    target: null,
    conversations: {},

    async loadTargets() {
      set({ targetsState: 'loading' })
      try {
        const lists = await Promise.all(
          (['teams', 'workflows', 'agents'] as const).map(async (kind) => {
            const items = (await host.runtime.get(`/${kind}`)) as Array<Record<string, unknown>>
            return (Array.isArray(items) ? items : []).flatMap((item): ChatTarget[] => {
              const id = typeof item.id === 'string' ? item.id : null
              if (!id) return []
              const name = typeof item.name === 'string' && item.name ? item.name : id
              const description =
                typeof item.description === 'string' ? item.description : undefined
              return [{ kind, id, name, ...(description ? { description } : {}) }]
            })
          }),
        )
        const targets = lists.flat()
        const current = get().target
        // Default to the top of the flow: a team, else a workflow, else the first agent.
        const keep = current && targets.some((t) => targetKey(t) === current)
        set({
          targets,
          targetsState: 'ready',
          target: keep ? current : targets[0] ? targetKey(targets[0]) : null,
        })
      } catch {
        set({ targetsState: 'error' })
      }
    },

    setTarget(key) {
      set({ target: key })
    },

    async send(raw) {
      const text = raw.trim()
      const key = get().target
      const target = get().targets.find((t) => targetKey(t) === key)
      if (!text || !key || !target) return
      if (useRuntime.getState().status.state !== 'running') return
      const convo = get().conversations[key] ?? { messages: [] }
      if (convo.streamId) return
      const now = Date.now()
      const user: ChatMessage = {
        id: uid(),
        role: 'user',
        content: text,
        activity: [],
        state: 'done',
        startedAt: now,
      }
      const reply: ChatMessage = {
        id: uid(),
        role: 'assistant',
        content: '',
        activity: [],
        state: 'streaming',
        startedAt: now,
      }
      set((s) => ({
        conversations: {
          ...s.conversations,
          [key]: { ...convo, messages: [...convo.messages, user, reply] },
        },
      }))
      useLive.getState().begin()
      try {
        const streamId = await host.runtime.run({
          kind: target.kind,
          id: target.id,
          message: text,
          ...(convo.sessionId ? { sessionId: convo.sessionId } : {}),
        })
        streams.set(streamId, { key, messageId: reply.id, kind: target.kind })
        set((s) => {
          const c = s.conversations[key]
          return c ? { conversations: { ...s.conversations, [key]: { ...c, streamId } } } : s
        })
      } catch (e) {
        useLive.getState().end(true)
        patchMessage(key, reply.id, (m) => endRun(m, (e as Error).message))
      }
    },

    cancel() {
      const key = get().target
      const streamId = key ? get().conversations[key]?.streamId : undefined
      if (!streamId) return
      host.runtime.cancel(streamId)
      useLive.getState().end(false)
      const route = streams.get(streamId)
      if (route)
        patchMessage(route.key, route.messageId, (m) => ({ ...endRun(m), state: 'cancelled' }))
    },

    newChat() {
      const key = get().target
      if (!key) return
      get().cancel()
      set((s) => ({ conversations: { ...s.conversations, [key]: { messages: [] } } }))
    },

    reset() {
      for (const id of streams.keys()) host.runtime.cancel(id)
      streams.clear()
      set({ targets: [], targetsState: 'idle', target: null, conversations: {} })
    },
  }
})
