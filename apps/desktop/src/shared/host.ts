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

/**
 * Project-relative path of a generated file: forward slashes, no `..`, no hidden folders
 * except a top-level `.env.example`, and never Shepherd's own documents.
 */
export const GENERATED_FILE_PATH =
  /^(?!flows\/|shepherd\.json$|\.env$)(?:\.env\.example|[A-Za-z0-9_][A-Za-z0-9_.-]*(?:\/[A-Za-z0-9_][A-Za-z0-9_.-]*)*)$/

export const generatedFileSchema = z.object({
  path: z.string().max(260).regex(GENERATED_FILE_PATH),
  content: z.string().max(5_000_000),
  /** `shepherd`: rewritten when changed. `user`: only created, never overwritten. */
  owner: z.enum(['shepherd', 'user']),
})
export type GeneratedFile = z.infer<typeof generatedFileSchema>

export const saveFlowRequestSchema = z.object({
  projectPath: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9][a-z0-9-_]*$/),
  flow: z.string(),
  layout: z.string(),
  /** The generated Python project (docs/DECISIONS.md, D3, D7). */
  files: z.array(generatedFileSchema).max(500).default([]),
})
export type SaveFlowRequest = z.input<typeof saveFlowRequestSchema>

export interface SaveResult {
  /** Files written because they were new or changed. */
  written: string[]
  /** Files left alone on purpose, e.g. a file Shepherd would own but that a person wrote. */
  skipped: Array<{ path: string; reason: string }>
}

export const createProjectRequestSchema = z.object({
  name: z.string().trim().min(1).max(80),
  /** Parent folder; the project folder is created inside it. Omit to ask the user. */
  parent: z.string().optional(),
  flow: z.string(),
  layout: z.string(),
})
export type CreateProjectRequest = z.infer<typeof createProjectRequestSchema>

// ---------------------------------------------------------------------------- runtime (M2)

/** The user's project running as an AgentOS server on localhost (docs/DECISIONS.md, D10). */
export type RuntimeState = 'stopped' | 'preparing' | 'starting' | 'running' | 'stopping' | 'error'

export interface RuntimeStatus {
  state: RuntimeState
  projectPath?: string
  port?: number
  /** What is happening, or what went wrong, in plain words. */
  message?: string
  /** Environment variables the project needs that are not set (in .env or the shell). */
  missingEnv?: string[]
  /** uv (the Python package manager Shepherd runs projects with) was not found. */
  needsUv?: boolean
}

export interface LogLine {
  at: number
  stream: 'out' | 'err' | 'shepherd'
  text: string
}

const ENV_NAME = /^[A-Za-z_][A-Za-z0-9_]{0,127}$/

export const runtimeStartSchema = z.object({
  projectPath: z.string().min(1),
  /** Env vars the generated code reads that must be set before starting. */
  requiredEnv: z.array(z.string().regex(ENV_NAME)).max(100).default([]),
})
export type RuntimeStartRequest = z.input<typeof runtimeStartSchema>

export const runtimeKinds = ['agents', 'teams', 'workflows'] as const
export type RuntimeKind = (typeof runtimeKinds)[number]

export const runtimeRunSchema = z.object({
  kind: z.enum(runtimeKinds),
  id: z.string().min(1).max(200),
  message: z.string().min(1).max(200_000),
  sessionId: z.string().max(200).optional(),
})
export type RuntimeRunRequest = z.infer<typeof runtimeRunSchema>

/** One Server-Sent Event from an AgentOS run, or the end of the stream. */
export type RunStreamMessage = { streamId: string } & (
  | { type: 'event'; event: string; data: Record<string, unknown> }
  | { type: 'end' }
  | { type: 'error'; message: string }
)

export const envSetSchema = z.object({
  projectPath: z.string().min(1),
  values: z.record(z.string().regex(ENV_NAME), z.string().max(10_000)),
})

export interface RuntimeApi {
  start(request: RuntimeStartRequest): Promise<RuntimeStatus>
  stop(): Promise<void>
  status(): Promise<RuntimeStatus>
  logs(): Promise<LogLine[]>
  /** GET a JSON resource from the running AgentOS (e.g. `/agents`). */
  get(path: string): Promise<unknown>
  /** Start a streaming run; events arrive through `onStream`. Returns the stream id. */
  run(request: RuntimeRunRequest): Promise<string>
  cancel(streamId: string): void
  onStatus(listener: (status: RuntimeStatus) => void): () => void
  onLog(listener: (line: LogLine) => void): () => void
  onStream(listener: (message: RunStreamMessage) => void): () => void
}

export interface EnvApi {
  /** Names of variables that have a value in the project's .env (values never leave main). */
  names(projectPath: string): Promise<string[]>
  /** Set variables in the project's .env (git-ignored). Empty values remove the line. */
  set(projectPath: string, values: Record<string, string>): Promise<void>
}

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
  | 'menu:toggle-code'
  | 'menu:toggle-chat'
  | 'menu:run'
  | 'menu:api-keys'
  | 'menu:command-palette'

export interface HostApi {
  info(): Promise<AppInfo>
  /** Ask for a folder and open the project in it. Resolves null when cancelled. */
  openProject(path?: string): Promise<ProjectSnapshot | null>
  /** Create a project folder (asks for a location when `parent` is omitted). */
  createProject(request: CreateProjectRequest): Promise<ProjectSnapshot | null>
  saveFlow(request: SaveFlowRequest): Promise<SaveResult>
  recentProjects(): Promise<RecentProject[]>
  /** Subscribe to host events; returns an unsubscribe function. */
  on(event: HostEvent, listener: () => void): () => void
  /** Keep the window title (and macOS "edited" dot) in sync with the document. */
  setDocumentState(state: { title: string; dirty: boolean }): void
  runtime: RuntimeApi
  env: EnvApi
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
  runtimeStart: 'shepherd:runtime:start',
  runtimeStop: 'shepherd:runtime:stop',
  runtimeStatus: 'shepherd:runtime:status',
  runtimeLogs: 'shepherd:runtime:logs',
  runtimeGet: 'shepherd:runtime:get',
  runtimeRun: 'shepherd:runtime:run',
  runtimeCancel: 'shepherd:runtime:cancel',
  runtimeStatusEvent: 'shepherd:runtime:status-event',
  runtimeLogEvent: 'shepherd:runtime:log-event',
  runtimeStreamEvent: 'shepherd:runtime:stream-event',
  envNames: 'shepherd:env:names',
  envSet: 'shepherd:env:set',
} as const
