/**
 * The right-hand panel: the generated Python or the chat. Docked beside the canvas when the
 * window is wide enough, otherwise floating over the canvas' right side.
 */
import { cn } from '@/lib/cn'
import { PANEL_WIDTH, useUi } from '@/store/ui'
import { ChatPanel } from '../chat/ChatPanel'
import { CodePanel } from '../code/CodePanel'

export function SidePanel({ floating = false }: { floating?: boolean }) {
  const width = useUi((s) => s.panelWidth)
  const view = useUi((s) => s.panelView)
  return (
    <section
      aria-label={view === 'code' ? 'Python code' : 'Chat'}
      className={cn(
        'flex shrink-0 flex-col border-l border-line bg-surface',
        floating
          ? 'absolute top-0 right-0 bottom-0 z-20 max-w-[62%] animate-in shadow-[var(--shadow-popover)]'
          : 'relative h-full',
      )}
      style={{ width }}
    >
      <Resizer />
      {view === 'code' ? <CodePanel /> : <ChatPanel />}
    </section>
  )
}

function Resizer() {
  const setPanelWidth = useUi((s) => s.setPanelWidth)
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: pointer-only resize handle; width also persists
    <div
      className="group absolute top-0 bottom-0 -left-[3px] z-10 w-[6px] cursor-col-resize"
      onPointerDown={(e) => {
        const startX = e.clientX
        const startW = useUi.getState().panelWidth
        const el = e.currentTarget
        el.setPointerCapture(e.pointerId)
        const move = (ev: PointerEvent) => setPanelWidth(startW + (startX - ev.clientX))
        const up = () => {
          el.removeEventListener('pointermove', move)
          el.removeEventListener('pointerup', up)
        }
        el.addEventListener('pointermove', move)
        el.addEventListener('pointerup', up)
      }}
      onDoubleClick={() => setPanelWidth(PANEL_WIDTH.default)}
      title={`Drag to resize (${PANEL_WIDTH.min}–${PANEL_WIDTH.max}px); double-click to reset`}
    >
      <div className="mx-auto h-full w-px bg-transparent transition-colors group-hover:bg-brand/60" />
    </div>
  )
}
