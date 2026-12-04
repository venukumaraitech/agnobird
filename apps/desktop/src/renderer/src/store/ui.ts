import { create } from 'zustand'

interface UiStore {
  commandsOpen: boolean
  newProject: { open: boolean; templateId: string }
  openCommands(): void
  setCommandsOpen(open: boolean): void
  setNewProject(state: { open: boolean; templateId?: string }): void
}

export const useUi = create<UiStore>((set) => ({
  commandsOpen: false,
  newProject: { open: false, templateId: 'blank' },
  openCommands: () => set({ commandsOpen: true }),
  setCommandsOpen: (commandsOpen) => set({ commandsOpen }),
  setNewProject: ({ open, templateId }) =>
    set((s) => ({ newProject: { open, templateId: templateId ?? s.newProject.templateId } })),
}))
