import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useUi } from '@/store/ui'
import { TEMPLATES } from '../templates/templates'
import { createFromTemplate } from './actions'

export function NewProjectDialog() {
  const { open, templateId } = useUi((s) => s.newProject)
  const setNewProject = useUi((s) => s.setNewProject)
  const template = TEMPLATES.find((t) => t.id === templateId)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open) setName(template && template.id !== 'blank' ? template.title : 'My agents')
  }, [open, template])

  const submit = async () => {
    const trimmed = name.trim()
    if (!trimmed || busy) return
    setBusy(true)
    const ok = await createFromTemplate(trimmed, templateId)
    setBusy(false)
    if (ok) setNewProject({ open: false })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => setNewProject({ open: o })}
      title="New project"
      description={
        template && template.id !== 'blank'
          ? `Starts from the “${template.title}” template. You'll pick a folder next.`
          : "A Shepherd project is a normal Python project folder. You'll pick where it lives next."
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <label className="mb-1.5 block text-xs font-medium text-fg-muted" htmlFor="project-name">
          Name
        </label>
        <Input
          id="project-name"
          autoFocus
          value={name}
          maxLength={80}
          onChange={(e) => setName(e.target.value)}
          onFocus={(e) => e.target.select()}
        />
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setNewProject({ open: false })}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!name.trim() || busy}>
            {busy ? 'Creating…' : 'Create project'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
