/**
 * Every user-invocable command lives here once, so the command palette, keyboard shortcuts and
 * menus can never disagree about what a command is called or what it does.
 */
import { canRedo, canUndo, deleteComponents, duplicateComponents } from '@shepherd/core'
import { useDoc } from '@/store/document'
import { useRuntime } from '@/store/runtime'
import { toast } from '@/store/toasts'
import { useUi } from '@/store/ui'
import { canvasBridge } from '../canvas/bridge'
import { useChat } from '../chat/store'
import { generate } from '../code/generated'
import { newProject, openProject } from '../welcome/actions'

export interface AppCommand {
  id: string
  title: string
  group: 'Project' | 'Run' | 'Edit' | 'View'
  shortcut?: string
  /** Hidden from the palette when false. */
  enabled(): boolean
  run(): void
}

const hasProject = () => useDoc.getState().project !== null
const hasSelection = () => hasProject() && useDoc.getState().selection.length > 0

export function duplicateSelection(): void {
  const { doc, selection, apply, select } = useDoc.getState()
  if (!selection.length) return
  const created = apply(duplicateComponents(doc, selection), {
    label:
      selection.length > 1 ? `Duplicate ${selection.length} components` : 'Duplicate component',
  })
  if (created.length) select(created)
}

export function deleteSelection(): void {
  const { doc, selection, apply } = useDoc.getState()
  if (!selection.length) return
  apply(deleteComponents(doc, selection), {
    label: selection.length > 1 ? `Delete ${selection.length} components` : 'Delete component',
  })
}

export const COMMANDS: AppCommand[] = [
  {
    id: 'project.new',
    title: 'New project…',
    group: 'Project',
    shortcut: 'mod+n',
    enabled: () => true,
    run: () => newProject(),
  },
  {
    id: 'project.open',
    title: 'Open folder…',
    group: 'Project',
    shortcut: 'mod+o',
    enabled: () => true,
    run: () => void openProject(),
  },
  {
    id: 'project.save',
    title: 'Save',
    group: 'Project',
    shortcut: 'mod+s',
    enabled: hasProject,
    run: () => void useDoc.getState().save(),
  },
  {
    id: 'project.close',
    title: 'Close project',
    group: 'Project',
    enabled: hasProject,
    run: () => useDoc.getState().closeProject(),
  },
  {
    id: 'run.toggle',
    title: 'Run / stop project',
    group: 'Run',
    shortcut: 'mod+r',
    enabled: hasProject,
    run: () => useRuntime.getState().toggle(),
  },
  {
    id: 'run.keys',
    title: 'API keys…',
    group: 'Run',
    enabled: hasProject,
    run: () => useUi.getState().setKeys({ open: true }),
  },
  {
    id: 'run.chat',
    title: 'New chat',
    group: 'Run',
    enabled: () => hasProject() && useRuntime.getState().status.state === 'running',
    run: () => {
      useUi.getState().togglePanel('chat', true)
      useChat.getState().newChat()
    },
  },
  {
    id: 'edit.undo',
    title: 'Undo',
    group: 'Edit',
    shortcut: 'mod+z',
    enabled: () => canUndo(useDoc.getState().history),
    run: () => useDoc.getState().undo(),
  },
  {
    id: 'edit.redo',
    title: 'Redo',
    group: 'Edit',
    shortcut: 'mod+shift+z',
    enabled: () => canRedo(useDoc.getState().history),
    run: () => useDoc.getState().redo(),
  },
  {
    id: 'edit.duplicate',
    title: 'Duplicate selection',
    group: 'Edit',
    shortcut: 'mod+d',
    enabled: hasSelection,
    run: duplicateSelection,
  },
  {
    id: 'edit.delete',
    title: 'Delete selection',
    group: 'Edit',
    shortcut: 'backspace',
    enabled: hasSelection,
    run: deleteSelection,
  },
  {
    id: 'edit.select-all',
    title: 'Select all',
    group: 'Edit',
    shortcut: 'mod+a',
    enabled: hasProject,
    run: () => {
      const s = useDoc.getState()
      s.select(Object.keys(s.doc.layout.nodes).filter((id) => s.doc.flow.components[id]))
    },
  },
  {
    id: 'view.code',
    title: 'Toggle Python code',
    group: 'View',
    shortcut: 'mod+j',
    enabled: hasProject,
    run: () => useUi.getState().togglePanel('code'),
  },
  {
    id: 'view.palette',
    title: 'Toggle components sidebar',
    group: 'View',
    shortcut: 'mod+b',
    enabled: hasProject,
    run: () => {
      const rail = document.querySelector('[aria-label="Expand components"]') !== null
      useUi.getState().setPaletteCollapsed(!rail)
    },
  },
  {
    id: 'view.chat',
    title: 'Toggle chat',
    group: 'View',
    shortcut: 'mod+l',
    enabled: hasProject,
    run: () => useUi.getState().togglePanel('chat'),
  },
  {
    id: 'code.copy',
    title: 'Copy generated Python',
    group: 'View',
    enabled: hasProject,
    run: () => {
      const { doc, catalog, project } = useDoc.getState()
      if (!catalog || !project) return
      const main = generate(doc.flow, catalog, project).files.find((f) => f.role === 'flow')
      if (main)
        void navigator.clipboard.writeText(main.content).then(() => toast.quiet('Python copied'))
    },
  },
  {
    id: 'view.fit',
    title: 'Fit to screen',
    group: 'View',
    shortcut: 'shift+1',
    enabled: hasProject,
    run: () => canvasBridge.fit(),
  },
  {
    id: 'view.commands',
    title: 'Command palette',
    group: 'View',
    shortcut: 'mod+k',
    enabled: () => false,
    run: () => useUi.getState().openCommands(),
  },
]

export const command = (id: string) => COMMANDS.find((c) => c.id === id)
