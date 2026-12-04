/**
 * The host the UI runs in: Electron (preload bridge) or a browser (in-memory). See shared/host.ts.
 */
import type { HostApi } from '@shared/host'
import { createWebHost } from './web'

declare global {
  interface Window {
    shepherd?: HostApi
  }
}

export const host: HostApi = window.shepherd ?? createWebHost()
