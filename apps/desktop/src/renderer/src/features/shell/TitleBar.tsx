import { canRedo, canUndo } from '@shepherd/core'
import { Code2, MessageSquare, Redo2, Save, Search, Undo2 } from 'lucide-react'
import { LogoMark } from '@/components/Logo'
import { IconButton } from '@/components/ui/button'
import { Kbd } from '@/components/ui/kbd'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/cn'
import { isMac } from '@/lib/platform'
import { useDoc, useIsDirty } from '@/store/document'
import { type PanelView, useUi } from '@/store/ui'
import { RunControl } from '../chat/ChatPanel'

export function TitleBar({ electron }: { electron: boolean }) {
  const project = useDoc((s) => s.project)
  const history = useDoc((s) => s.history)
  const dirty = useIsDirty()
  const { undo, redo, save } = useDoc.getState()
  const openCommands = useUi((s) => s.openCommands)

  return (
    <header
      className={cn(
        'drag relative flex h-10 shrink-0 items-center gap-2 border-b border-line bg-surface',
        electron && isMac ? 'pl-[84px]' : 'pl-3',
        electron && !isMac ? 'pr-[150px]' : 'pr-2',
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        <LogoMark size={18} />
        <span className="text-sm font-semibold tracking-[-0.01em] text-fg">
          {project?.name ?? 'Shepherd'}
        </span>
        {project && (
          <>
            <span className="text-fg-faint">/</span>
            <span className="text-sm text-fg-muted">Main flow</span>
            <span
              className={cn(
                'size-1.5 rounded-full transition-opacity',
                dirty ? 'bg-fg-muted opacity-100' : 'opacity-0',
              )}
              title={dirty ? 'Unsaved changes' : undefined}
            />
          </>
        )}
      </div>

      <div className="absolute left-1/2 -translate-x-1/2">
        <button
          type="button"
          onClick={openCommands}
          className="no-drag flex h-7 w-[340px] items-center gap-2 rounded-[8px] bg-white/[0.04] px-2.5 text-xs text-fg-subtle shadow-[inset_0_0_0_1px_var(--color-line)] transition-colors hover:bg-white/[0.06] hover:text-fg-muted"
        >
          <Search size={13} />
          <span className="flex-1 text-left">Search components and commands…</span>
          <Kbd shortcut="mod+k" />
        </button>
      </div>

      <div className="no-drag ml-auto flex items-center gap-0.5">
        {project && (
          <>
            <Tooltip content="Undo" shortcut="mod+z">
              <IconButton size="sm" disabled={!canUndo(history)} onClick={undo} aria-label="Undo">
                <Undo2 size={15} />
              </IconButton>
            </Tooltip>
            <Tooltip content="Redo" shortcut={isMac ? 'mod+shift+z' : 'mod+y'}>
              <IconButton size="sm" disabled={!canRedo(history)} onClick={redo} aria-label="Redo">
                <Redo2 size={15} />
              </IconButton>
            </Tooltip>
            <Tooltip content={dirty ? 'Save' : 'All changes saved'} shortcut="mod+s">
              <IconButton size="sm" disabled={!dirty} onClick={() => void save()} aria-label="Save">
                <Save size={14} />
              </IconButton>
            </Tooltip>
            <span className="mx-1.5 h-4 w-px bg-line" />
            <PanelToggle view="code" label="Python" icon={<Code2 size={14} />} shortcut="mod+j" />
            <PanelToggle
              view="chat"
              label="Chat"
              icon={<MessageSquare size={13} />}
              shortcut="mod+l"
            />
            <span className="mx-1.5 h-4 w-px bg-line" />
            <RunControl />
          </>
        )}
      </div>
    </header>
  )
}

function PanelToggle({
  view,
  label,
  icon,
  shortcut,
}: {
  view: PanelView
  label: string
  icon: React.ReactNode
  shortcut: string
}) {
  const active = useUi((s) => s.panelOpen && s.panelView === view)
  const togglePanel = useUi((s) => s.togglePanel)
  return (
    <Tooltip
      content={active ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
      shortcut={shortcut}
    >
      <button
        type="button"
        onClick={() => togglePanel(view)}
        aria-pressed={active}
        className={cn(
          'flex h-7 items-center gap-1.5 rounded-[7px] px-2.5 text-xs font-medium transition-colors',
          active
            ? 'bg-brand/[0.12] text-brand shadow-[inset_0_0_0_1px_oklch(0.84_0.15_162/0.25)]'
            : 'text-fg-muted hover:bg-hover hover:text-fg',
        )}
      >
        {icon}
        {label}
      </button>
    </Tooltip>
  )
}
