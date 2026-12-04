import { create } from 'zustand'

interface Persisted {
  codeOpen: boolean
  codeWidth: number
}

const KEY = 'shepherd.ui'
const DEFAULTS: Persisted = { codeOpen: true, codeWidth: 520 }

function load(): Persisted {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Persisted>) }
  } catch {
    return DEFAULTS
  }
}

interface UiStore extends Persisted {
  commandsOpen: boolean
  newProject: { open: boolean; templateId: string }
  /** Path of the file shown in the code panel; null = the flow's module. */
  codeFile: string | null
  openCommands(): void
  setCommandsOpen(open: boolean): void
  setNewProject(state: { open: boolean; templateId?: string }): void
  toggleCode(open?: boolean): void
  setCodeWidth(width: number): void
  setCodeFile(path: string | null): void
}

export const CODE_WIDTH = { min: 360, max: 960 }

export const useUi = create<UiStore>((set, get) => ({
  ...load(),
  commandsOpen: false,
  newProject: { open: false, templateId: 'blank' },
  codeFile: null,
  openCommands: () => set({ commandsOpen: true }),
  setCommandsOpen: (commandsOpen) => set({ commandsOpen }),
  setNewProject: ({ open, templateId }) =>
    set((s) => ({ newProject: { open, templateId: templateId ?? s.newProject.templateId } })),
  toggleCode: (open) => set({ codeOpen: open ?? !get().codeOpen }),
  setCodeWidth: (width) =>
    set({ codeWidth: Math.round(Math.min(CODE_WIDTH.max, Math.max(CODE_WIDTH.min, width))) }),
  setCodeFile: (codeFile) => set({ codeFile }),
}))

useUi.subscribe((s) => {
  const persisted: Persisted = { codeOpen: s.codeOpen, codeWidth: s.codeWidth }
  localStorage.setItem(KEY, JSON.stringify(persisted))
})
