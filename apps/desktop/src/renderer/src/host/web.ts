/**
 * In-memory host for running the UI in a plain browser (previews, screenshots, future web app).
 * Projects live in localStorage; there is no file system and no Python.
 */
import type { HostApi, HostEvent, ProjectSnapshot, RecentProject } from '@shared/host'

const KEY = 'shepherd.web.projects'

type Store = Record<string, ProjectSnapshot>

function load(): Store {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Store
  } catch {
    return {}
  }
}

function persist(store: Store): void {
  localStorage.setItem(KEY, JSON.stringify(store))
}

export function createWebHost(): HostApi {
  const listeners = new Map<HostEvent, Set<() => void>>()
  return {
    info: async () => ({ version: '0.1.0', platform: 'web', host: 'web' }),
    openProject: async (path) => {
      const store = load()
      const key = path ?? Object.keys(store)[0]
      return key ? (store[key] ?? null) : null
    },
    createProject: async (request) => {
      const store = load()
      const path = `web://${request.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
      const snapshot: ProjectSnapshot = {
        path,
        manifest: { schemaVersion: 1, name: request.name, agno: '>=3.3.0,<4', flows: ['main'] },
        flows: { main: { flow: request.flow, layout: request.layout } },
      }
      store[path] = snapshot
      persist(store)
      return snapshot
    },
    saveFlow: async (request) => {
      const store = load()
      const project = store[request.projectPath]
      if (!project) throw new Error('Unknown project')
      project.flows[request.slug] = { flow: request.flow, layout: request.layout }
      persist(store)
      // No file system in the browser: generated files are only shown, never written.
      return { written: [], skipped: [] }
    },
    recentProjects: async (): Promise<RecentProject[]> =>
      Object.values(load()).map((p) => ({ path: p.path, name: p.manifest.name, openedAt: 0 })),
    on: (event, listener) => {
      const set = listeners.get(event) ?? new Set()
      set.add(listener)
      listeners.set(event, set)
      return () => set.delete(listener)
    },
    setDocumentState: ({ title }) => {
      document.title = title
    },
  }
}
