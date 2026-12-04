import { useEffect, useState } from 'react'
import { Toaster } from '@/components/Toaster'
import { TooltipProvider } from '@/components/ui/tooltip'
import { host } from '@/host'
import { useDoc } from '@/store/document'
import { useRuntime } from '@/store/runtime'
import { useUi } from '@/store/ui'
import { Canvas } from './features/canvas/Canvas'
import { CommandPalette } from './features/command/CommandPalette'
import { Inspector } from './features/inspector/Inspector'
import { Palette } from './features/palette/Palette'
import { KeysDialog } from './features/run/KeysDialog'
import { SidePanel } from './features/shell/SidePanel'
import { StatusBar } from './features/shell/StatusBar'
import { TitleBar } from './features/shell/TitleBar'
import { useShortcuts, useWindowTitle } from './features/shell/useShortcuts'
import { NewProjectDialog } from './features/welcome/NewProjectDialog'
import { Welcome } from './features/welcome/Welcome'

const PALETTE_W = 264
const INSPECTOR_W = 340
const MIN_CANVAS_W = 480

function useWindowWidth(): number {
  const [width, setWidth] = useState(window.innerWidth)
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return width
}

export function App() {
  const project = useDoc((s) => s.project)
  const panelOpen = useUi((s) => s.panelOpen)
  const panelWidth = useUi((s) => s.panelWidth)
  const windowWidth = useWindowWidth()
  // Dock the side panel beside the canvas when the canvas keeps room to work; otherwise it
  // floats over the canvas' right side so narrow windows stay usable.
  const docked = windowWidth - PALETTE_W - INSPECTOR_W - panelWidth >= MIN_CANVAS_W
  const [electron, setElectron] = useState(false)

  useEffect(() => {
    void useDoc.getState().init()
    useRuntime.getState().init()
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
            <aside
              className="shrink-0 border-r border-line bg-surface"
              style={{ width: PALETTE_W }}
            >
              <Palette />
            </aside>
            <main className="relative min-w-0 flex-1">
              <Canvas />
              {panelOpen && !docked && <SidePanel floating />}
            </main>
            {panelOpen && docked && <SidePanel />}
            <aside
              className="shrink-0 border-l border-line bg-surface"
              style={{ width: INSPECTOR_W }}
            >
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
      <KeysDialog />
      <Toaster />
    </TooltipProvider>
  )
}
