/**
 * The project running as AgentOS: start/stop, status, server logs.
 *
 * Bring your own key: before starting, Shepherd checks the keys the flow's components need
 * (e.g. NVIDIA_API_KEY for the default NVIDIA NIM model) and asks for any that are missing.
 * Keys go to the project's git-ignored .env, never into the flow or the generated code.
 */
import type { LogLine, RuntimeStatus } from '@shared/host'
import { create } from 'zustand'
import { generate } from '@/features/code/generated'
import { host } from '@/host'
import { saveListeners, useDoc } from './document'
import { toast } from './toasts'
import { useUi } from './ui'

const MAX_LOGS = 1500

interface RuntimeStore {
  status: RuntimeStatus
  logs: LogLine[]
  /** Document revision the running server was generated from (to flag unsaved changes). */
  runningRevision: number | null
  init(): void
  /** Save if needed, check keys, then start (or restart) the project. */
  start(): Promise<void>
  stop(): Promise<void>
  toggle(): void
}

/** Keys the open flow's components need, from the generated project. */
export function requiredKeys(): string[] {
  const { doc, catalog, project } = useDoc.getState()
  if (!catalog || !project) return []
  const modules = Object.values(generate(doc.flow, catalog, project).modules)
  return [...new Set(modules.flatMap((m) => m.keys))].sort()
}

export const isBusy = (s: RuntimeStatus) =>
  s.state === 'preparing' || s.state === 'starting' || s.state === 'stopping'

let initialized = false

export const useRuntime = create<RuntimeStore>((set, get) => ({
  status: { state: 'stopped' },
  logs: [],
  runningRevision: null,

  init() {
    if (initialized) return
    initialized = true
    host.runtime.onStatus((status) => {
      set({ status })
      if (status.state === 'running') useUi.getState().markRun()
    })
    host.runtime.onLog((line) => set((s) => ({ logs: [...s.logs, line].slice(-MAX_LOGS) })))
    void host.runtime.status().then((status) => set({ status }))
    void host.runtime.logs().then((logs) => set({ logs: logs.slice(-MAX_LOGS) }))

    // Restart when a save changed the Python the server runs.
    saveListeners.add((result) => {
      const { status } = get()
      if (restartSuppressed || !result.written.length) return
      if (status.state === 'running' || status.state === 'starting') {
        toast.quiet('Restarting your agents with the saved changes…')
        void get().start()
      }
    })
    // A different project (or none): stop the old one.
    useDoc.subscribe((s, prev) => {
      if (s.project?.path !== prev.project?.path && get().status.state !== 'stopped') {
        void get().stop()
      }
    })
  },

  async start() {
    const doc = useDoc.getState()
    const project = doc.project
    if (!project) return
    if (doc.diagnostics.some((d) => d.severity === 'error')) {
      toast.error('Fix the problems first', 'Your flow has errors, so its code would not run.')
      return
    }
    const required = requiredKeys()
    const present = new Set(await host.env.names(project.path))
    const missing = required.filter((k) => !present.has(k))
    if (missing.length) {
      useUi.getState().setKeys({ open: true, missing })
      return
    }
    // Always save first: it writes the generated project (skipping unchanged files), which a
    // new project has not done yet. Quietly, and without the save listener's restart.
    if (!(await saveWithoutRestart())) return
    set({ logs: [], runningRevision: useDoc.getState().revision })
    const status = await host.runtime.start({ projectPath: project.path, requiredEnv: required })
    set({ status })
    if (status.missingEnv?.length)
      useUi.getState().setKeys({ open: true, missing: status.missingEnv })
  },

  async stop() {
    await host.runtime.stop()
    set({ runningRevision: null })
  },

  toggle() {
    const { state } = get().status
    if (state === 'running' || state === 'preparing' || state === 'starting') void get().stop()
    else if (state !== 'stopping') {
      useUi.getState().togglePanel('chat', true)
      void get().start()
    }
  },
}))

let restartSuppressed = false
async function saveWithoutRestart(): Promise<boolean> {
  restartSuppressed = true
  try {
    return (await useDoc.getState().save({ quiet: true })) !== null
  } finally {
    restartSuppressed = false
  }
}
