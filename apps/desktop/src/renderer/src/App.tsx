import { useEffect, useState } from 'react'
import { Toaster } from '@/components/Toaster'
import { TooltipProvider } from '@/components/ui/tooltip'
import { host } from '@/host'
import { useDoc } from '@/store/document'
import { useRuntime } from '@/store/runtime'
import { useUi } from '@/store/ui'
import { canvasBridge } from './features/canvas/bridge'
import { Canvas } from './features/canvas/Canvas'
import { CommandPalette } from './features/command/CommandPalette'
import { Inspector } from './features/inspector/Inspector'
import { PALETTE_WIDTH, Palette } from './features/palette/Palette'
import { KeysDialog } from './features/run/KeysDialog'
import { SidePanel } from './features/shell/SidePanel'
import { StatusBar } from './features/shell/StatusBar'
import { TitleBar } from './features/shell/TitleBar'
import { useShortcuts, useWindowTitle } from './features/shell/useShortcuts'
import { NewProjectDialog } from './features/welcome/NewProjectDialog'
import { Welcome } from './features/welcome/Welcome'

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
  const paletteChoice = useUi((s) => s.paletteCollapsed)
  const windowWidth = useWindowWidth()
  // Dock the side panel beside the canvas when the canvas keeps room to work; otherwise it
  // floats over the canvas' right side so narrow windows stay usable.
  // The palette shrinks to a rail first, so the canvas keeps room to work.
  const side = INSPECTOR_W + (panelOpen ? panelWidth : 0)
  const paletteCollapsed = paletteChoice ?? windowWidth - PALETTE_WIDTH.full - side < MIN_CANVAS_W
  const paletteW = paletteCollapsed ? PALETTE_WIDTH.rail : PALETTE_WIDTH.full
  const docked = windowWidth - paletteW - INSPECTOR_W - panelWidth >= MIN_CANVAS_W
  useEffect(() => {
    canvasBridge.setInset(panelOpen && !docked ? Math.min(panelWidth, windowWidth * 0.62) : 0)
  }, [panelOpen, docked, panelWidth, windowWidth])
  // Opening a panel shrinks the visible canvas: bring the flow back into view if it got covered.
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-check whenever the visible canvas changes size
  useEffect(() => {
    const t = setTimeout(() => canvasBridge.keepInView(), 60)
    return () => clearTimeout(t)
  }, [panelOpen, docked, paletteW])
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
            <Palette collapsed={paletteCollapsed} />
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
