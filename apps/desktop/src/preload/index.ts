/**
 * Preload: the only bridge between the sandboxed UI and the main process.
 * Exposes exactly the `HostApi` contract and nothing else (no raw ipcRenderer).
 */
import { type HostApi, type HostEvent, IPC } from '@shared/host'
import { contextBridge, ipcRenderer } from 'electron'

const listeners = new Map<HostEvent, Set<() => void>>()
ipcRenderer.on(IPC.event, (_event, name: HostEvent) => {
  for (const listener of listeners.get(name) ?? []) listener()
})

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
}

contextBridge.exposeInMainWorld('shepherd', api)
