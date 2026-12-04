/**
 * Global keyboard shortcuts and host (menu) events. Shortcuts stand down while typing in a
 * field, except the ones that make sense everywhere (save, command palette).
 */
import { useEffect } from 'react'
import { host } from '@/host'
import { isEditingText, isMod } from '@/lib/platform'
import { useDoc } from '@/store/document'
import { useUi } from '@/store/ui'
import { command } from '../command/actions'

function runCommand(id: string): boolean {
  const c = command(id)
  if (!c?.enabled()) return false
  c.run()
  return true
}

export function useShortcuts(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = isMod(e)
      const key = e.key.toLowerCase()
      if (mod && key === 'k') {
        e.preventDefault()
        const ui = useUi.getState()
        ui.setCommandsOpen(!ui.commandsOpen)
        return
      }
      if (mod && key === 's') {
        e.preventDefault()
        runCommand('project.save')
        return
      }
      if (mod && key === 'j') {
        e.preventDefault()
        runCommand('view.code')
        return
      }
      if (mod && key === 'b') {
        e.preventDefault()
        runCommand('view.palette')
        return
      }
      if (mod && key === 'l') {
        e.preventDefault()
        runCommand('view.chat')
        return
      }
      if (mod && key === 'r') {
        e.preventDefault()
        runCommand('run.toggle')
        return
      }
      if (mod && key === 'n') {
        e.preventDefault()
        runCommand('project.new')
        return
      }
      if (mod && key === 'o') {
        e.preventDefault()
        runCommand('project.open')
        return
      }
      if (isEditingText() || useUi.getState().commandsOpen) return
      if (mod && key === 'z') {
        e.preventDefault()
        runCommand(e.shiftKey ? 'edit.redo' : 'edit.undo')
      } else if (mod && key === 'y') {
        e.preventDefault()
        runCommand('edit.redo')
      } else if (mod && key === 'd') {
        e.preventDefault()
        runCommand('edit.duplicate')
      } else if (mod && key === 'a') {
        if (runCommand('edit.select-all')) e.preventDefault()
      } else if (e.shiftKey && e.code === 'Digit1') {
        e.preventDefault()
        runCommand('view.fit')
      } else if (key === 'escape' && useDoc.getState().selection.length) {
        useDoc.getState().select([])
      }
    }
    window.addEventListener('keydown', onKey)

    const offs = [
      host.on('menu:new-project', () => runCommand('project.new')),
      host.on('menu:open-project', () => runCommand('project.open')),
      host.on('menu:save', () => runCommand('project.save')),
      // Menu undo/redo must not steal native text undo inside fields.
      host.on('menu:undo', () =>
        isEditingText() ? document.execCommand('undo') : runCommand('edit.undo'),
      ),
      host.on('menu:redo', () =>
        isEditingText() ? document.execCommand('redo') : runCommand('edit.redo'),
      ),
      host.on('menu:select-all', () =>
        isEditingText() ? document.execCommand('selectAll') : runCommand('edit.select-all'),
      ),
      host.on('menu:toggle-code', () => runCommand('view.code')),
      host.on('menu:toggle-chat', () => runCommand('view.chat')),
      host.on('menu:run', () => runCommand('run.toggle')),
      host.on('menu:api-keys', () => runCommand('run.keys')),
      host.on('menu:command-palette', () => useUi.getState().openCommands()),
    ]
    return () => {
      window.removeEventListener('keydown', onKey)
      for (const off of offs) off()
    }
  }, [])
}

/** Mirror the document's name and dirty state into the window title (and macOS edited dot). */
export function useWindowTitle(): void {
  const name = useDoc((s) => s.project?.name)
  const dirty = useDoc((s) => s.revision !== s.savedRevision)
  useEffect(() => {
    host.setDocumentState({
      title: name ? `${name} — Shepherd` : 'Shepherd',
      dirty: Boolean(name) && dirty,
    })
  }, [name, dirty])
}
