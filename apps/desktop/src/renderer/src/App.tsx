import { useEffect, useState } from 'react'
import { Toaster } from '@/components/Toaster'
import { TooltipProvider } from '@/components/ui/tooltip'
import { host } from '@/host'
import { useDoc } from '@/store/document'
import { Canvas } from './features/canvas/Canvas'
import { CommandPalette } from './features/command/CommandPalette'
import { Inspector } from './features/inspector/Inspector'
import { Palette } from './features/palette/Palette'
import { StatusBar } from './features/shell/StatusBar'
import { TitleBar } from './features/shell/TitleBar'
import { useShortcuts, useWindowTitle } from './features/shell/useShortcuts'
import { NewProjectDialog } from './features/welcome/NewProjectDialog'
import { Welcome } from './features/welcome/Welcome'

export function App() {
  const project = useDoc((s) => s.project)
  const [electron, setElectron] = useState(false)

  useEffect(() => {
    void useDoc.getState().init()
    host.info().then(
      (i) => setElectron(i.host === 'electron'),
      () => {},
    )
  }, [])
  useShortcuts()
  useWindowTitle()

  return (
    <TooltipProvider>
      <div className="flex h-full flex-col bg-canvas text-fg">
        <TitleBar electron={electron} />
        {project ? (
          <div className="flex min-h-0 flex-1">
            <aside className="w-[264px] shrink-0 border-r border-line bg-surface">
              <Palette />
            </aside>
            <main className="relative min-w-0 flex-1">
              <Canvas />
            </main>
            <aside className="w-[340px] shrink-0 border-l border-line bg-surface">
              <Inspector />
            </aside>
          </div>
        ) : (
          <main className="min-h-0 flex-1">
            <Welcome />
          </main>
        )}
        {project && <StatusBar />}
      </div>
      <CommandPalette />
      <NewProjectDialog />
      <Toaster />
    </TooltipProvider>
  )
}
