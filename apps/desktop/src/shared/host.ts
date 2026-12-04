/**
 * The contract between the UI and whatever hosts it (docs/DECISIONS.md, D5, D15).
 *
 * - Electron: implemented by the preload script over validated IPC (src/preload).
 * - Browser:  implemented in memory (src/renderer/src/host/web.ts) for previews and tests.
 *
 * The renderer only ever talks to `HostApi`, so it never knows (or cares) which one it has.
 * Everything crossing the IPC boundary is plain JSON and is validated with zod on arrival.
 */
import { z } from 'zod'

export const projectManifestSchema = z.looseObject({
  schemaVersion: z.literal(1),
  name: z.string().min(1),
  /** PEP 440 range of Agno versions the project targets. */
  agno: z.string().min(1),
  flows: z.array(z.string().regex(/^[a-z0-9][a-z0-9-_]*$/)).min(1),
})
export type ProjectManifest = z.infer<typeof projectManifestSchema>

/** Raw files of one flow. The renderer parses them with @shepherd/core (readFlow/readLayout). */
export interface FlowFiles {
  flow: string
  layout: string | null
}

export interface ProjectSnapshot {
  /** Absolute folder path (Electron) or a pseudo path (browser). */
  path: string
  manifest: ProjectManifest
  /** Keyed by flow slug from the manifest. */
  flows: Record<string, FlowFiles>
}

export interface RecentProject {
  path: string
  name: string
  openedAt: number
}

export const saveFlowRequestSchema = z.object({
  projectPath: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9][a-z0-9-_]*$/),
  flow: z.string(),
  layout: z.string(),
})
export type SaveFlowRequest = z.infer<typeof saveFlowRequestSchema>

export const createProjectRequestSchema = z.object({
  name: z.string().trim().min(1).max(80),
  /** Parent folder; the project folder is created inside it. Omit to ask the user. */
  parent: z.string().optional(),
  flow: z.string(),
  layout: z.string(),
})
export type CreateProjectRequest = z.infer<typeof createProjectRequestSchema>

export interface AppInfo {
  version: string
  platform: 'darwin' | 'win32' | 'linux' | 'web'
  host: 'electron' | 'web'
}

/** Menu and OS events forwarded to the UI. */
export type HostEvent =
  | 'menu:new-project'
  | 'menu:open-project'
  | 'menu:save'
  | 'menu:undo'
  | 'menu:redo'
  | 'menu:select-all'
  | 'menu:command-palette'

export interface HostApi {
  info(): Promise<AppInfo>
  /** Ask for a folder and open the project in it. Resolves null when cancelled. */
  openProject(path?: string): Promise<ProjectSnapshot | null>
  /** Create a project folder (asks for a location when `parent` is omitted). */
  createProject(request: CreateProjectRequest): Promise<ProjectSnapshot | null>
  saveFlow(request: SaveFlowRequest): Promise<void>
  recentProjects(): Promise<RecentProject[]>
  /** Subscribe to host events; returns an unsubscribe function. */
  on(event: HostEvent, listener: () => void): () => void
  /** Keep the window title (and macOS "edited" dot) in sync with the document. */
  setDocumentState(state: { title: string; dirty: boolean }): void
}

/** IPC channel names: one place, so main and preload cannot drift apart. */
export const IPC = {
  info: 'shepherd:info',
  openProject: 'shepherd:project:open',
  createProject: 'shepherd:project:create',
  saveFlow: 'shepherd:flow:save',
  recentProjects: 'shepherd:recent:list',
  documentState: 'shepherd:document:state',
  event: 'shepherd:event',
} as const
