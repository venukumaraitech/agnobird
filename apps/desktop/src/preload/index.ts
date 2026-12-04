/**
 * Preload: the only bridge between the sandboxed UI and the main process.
 * Exposes exactly the `HostApi` contract and nothing else (no raw ipcRenderer).
 */
import {
  type HostApi,
  type HostEvent,
  IPC,
  type LogLine,
  type RunStreamMessage,
  type RuntimeStatus,
} from '@shared/host'
import { contextBridge, ipcRenderer } from 'electron'

const listeners = new Map<HostEvent, Set<() => void>>()
ipcRenderer.on(IPC.event, (_event, name: HostEvent) => {
  for (const listener of listeners.get(name) ?? []) listener()
})

function subscribe<T>(channel: string, listener: (payload: T) => void): () => void {
  const handler = (_event: unknown, payload: T) => listener(payload)
  ipcRenderer.on(channel, handler)
  return () => ipcRenderer.removeListener(channel, handler)
}

const api: HostApi = {
  info: () => ipcRenderer.invoke(IPC.info),
  openProject: (path) => ipcRenderer.invoke(IPC.openProject, path),
  createProject: (request) => ipcRenderer.invoke(IPC.createProject, request),
  saveFlow: (request) => ipcRenderer.invoke(IPC.saveFlow, request),
  recentProjects: () => ipcRenderer.invoke(IPC.recentProjects),
  on: (event, listener) => {
    const set = listeners.get(event) ?? new Set()
    set.add(listener)
    listeners.set(event, set)
    return () => set.delete(listener)
  },
  setDocumentState: (state) => ipcRenderer.send(IPC.documentState, state),
  runtime: {
    start: (request) => ipcRenderer.invoke(IPC.runtimeStart, request),
    stop: () => ipcRenderer.invoke(IPC.runtimeStop),
    status: () => ipcRenderer.invoke(IPC.runtimeStatus),
    logs: () => ipcRenderer.invoke(IPC.runtimeLogs),
    get: (path) => ipcRenderer.invoke(IPC.runtimeGet, path),
    run: (request) => ipcRenderer.invoke(IPC.runtimeRun, request),
    cancel: (streamId) => ipcRenderer.send(IPC.runtimeCancel, streamId),
    onStatus: (listener) => subscribe<RuntimeStatus>(IPC.runtimeStatusEvent, listener),
    onLog: (listener) => subscribe<LogLine>(IPC.runtimeLogEvent, listener),
    onStream: (listener) => subscribe<RunStreamMessage>(IPC.runtimeStreamEvent, listener),
  },
  env: {
    names: (projectPath) => ipcRenderer.invoke(IPC.envNames, projectPath),
    set: (projectPath, values) => ipcRenderer.invoke(IPC.envSet, { projectPath, values }),
  },
}

contextBridge.exposeInMainWorld('shepherd', api)
