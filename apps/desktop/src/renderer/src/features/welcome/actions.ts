/** Project-level actions shared by the welcome screen, menus and the command palette. */
import { host } from '@/host'
import { useDoc } from '@/store/document'
import { toast } from '@/store/toasts'
import { useUi } from '@/store/ui'
import { TEMPLATES } from '../templates/templates'

export async function openProject(path?: string): Promise<void> {
  try {
    const snapshot = await host.openProject(path)
    if (snapshot) useDoc.getState().openSnapshot(snapshot)
  } catch (e) {
    toast.error('Could not open project', (e as Error).message)
  }
}

/** Start the "new project" flow, optionally from a template. */
export function newProject(templateId = 'blank'): void {
  useUi.getState().setNewProject({ open: true, templateId })
}

export async function createFromTemplate(name: string, templateId: string): Promise<boolean> {
  const { catalog, createProject } = useDoc.getState()
  const template = TEMPLATES.find((t) => t.id === templateId) ?? TEMPLATES[0]
  if (!catalog || !template) return false
  try {
    await createProject(name, template.build(catalog))
    return useDoc.getState().project !== null
  } catch (e) {
    toast.error('Could not create project', (e as Error).message)
    return false
  }
}
