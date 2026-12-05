import { create } from 'zustand'

/** What the right-hand side panel shows: the generated Python or a chat with the running agents. */
export type PanelView = 'code' | 'chat'

interface Persisted {
  /** null = automatic: a slim rail when the window is too narrow for the full palette. */
  paletteCollapsed: boolean | null
  panelOpen: boolean
  panelView: PanelView
  panelWidth: number
  /** Inspector: every setting (true) or only the essentials (false). */
  allSettings: boolean
  /** The getting-started checklist was dismissed. */
  guideDismissed: boolean
  /** The project has been run at least once (ticks the last checklist step). */
  hasRun: boolean
}

const KEY = 'shepherd.ui'
const DEFAULTS: Persisted = {
  paletteCollapsed: null,
  panelOpen: false,
  panelView: 'code',
  panelWidth: 440,
  allSettings: false,
  guideDismissed: false,
  hasRun: false,
}

function load(): Persisted {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Persisted> & {
      codeOpen?: boolean
      codeWidth?: number
    }
    return {
      paletteCollapsed: typeof raw.paletteCollapsed === 'boolean' ? raw.paletteCollapsed : null,
      panelOpen: raw.panelOpen ?? raw.codeOpen ?? DEFAULTS.panelOpen,
      panelView: raw.panelView === 'chat' ? 'chat' : 'code',
      panelWidth: raw.panelWidth ?? raw.codeWidth ?? DEFAULTS.panelWidth,
      allSettings: raw.allSettings === true,
      guideDismissed: raw.guideDismissed === true,
      hasRun: raw.hasRun === true,
    }
  } catch {
    return DEFAULTS
  }
}

interface UiStore extends Persisted {
  commandsOpen: boolean
  newProject: { open: boolean; templateId: string }
  /** The API keys dialog; `missing` lists keys a run is waiting for. */
  keys: { open: boolean; missing: string[] }
  /** Path of the file shown in the code panel; null = the flow's module. */
  codeFile: string | null
  openCommands(): void
  setCommandsOpen(open: boolean): void
  setNewProject(state: { open: boolean; templateId?: string }): void
  setKeys(state: { open: boolean; missing?: string[] }): void
  /** Show `view` (or hide the panel if it is already showing `view`). */
  togglePanel(view: PanelView, open?: boolean): void
  setPanelWidth(width: number): void
  /** Collapse or expand the palette (an explicit choice that overrides the automatic one). */
  setPaletteCollapsed(collapsed: boolean): void
  setCodeFile(path: string | null): void
  setAllSettings(all: boolean): void
  dismissGuide(): void
  markRun(): void
}

export const PANEL_WIDTH = { min: 360, max: 960, default: 440 }

export const useUi = create<UiStore>((set, get) => ({
  ...load(),
  commandsOpen: false,
  newProject: { open: false, templateId: 'blank' },
  keys: { open: false, missing: [] },
  codeFile: null,
  openCommands: () => set({ commandsOpen: true }),
  setCommandsOpen: (commandsOpen) => set({ commandsOpen }),
  setNewProject: ({ open, templateId }) =>
    set((s) => ({ newProject: { open, templateId: templateId ?? s.newProject.templateId } })),
  setKeys: ({ open, missing }) => set({ keys: { open, missing: missing ?? [] } }),
  togglePanel: (view, open) => {
    const { panelOpen, panelView } = get()
    const showing = panelOpen && panelView === view
    const next = open ?? !showing
    set(next ? { panelOpen: true, panelView: view } : { panelOpen: showing ? false : panelOpen })
  },
  setPanelWidth: (width) =>
    set({
      panelWidth: Math.round(Math.min(PANEL_WIDTH.max, Math.max(PANEL_WIDTH.min, width))),
    }),
  setCodeFile: (codeFile) => set({ codeFile }),
  setPaletteCollapsed: (paletteCollapsed) => set({ paletteCollapsed }),
  setAllSettings: (allSettings) => set({ allSettings }),
  dismissGuide: () => set({ guideDismissed: true }),
  markRun: () => set({ hasRun: true }),
}))

useUi.subscribe((s) => {
  const persisted: Persisted = {
    paletteCollapsed: s.paletteCollapsed,
    panelOpen: s.panelOpen,
    panelView: s.panelView,
    panelWidth: s.panelWidth,
    allSettings: s.allSettings,
    guideDismissed: s.guideDismissed,
    hasRun: s.hasRun,
  }
  localStorage.setItem(KEY, JSON.stringify(persisted))
})
