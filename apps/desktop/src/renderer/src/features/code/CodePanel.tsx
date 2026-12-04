/**
 * The live code panel: the Python Shepherd generates, updated on every edit.
 *
 * - Selecting a component highlights its code and scrolls to it; clicking code selects
 *   the component, so canvas and code always point at the same thing.
 * - Lines that just changed flash briefly, so you can see what an edit did to the code.
 */
import type { ProjectFile } from '@shepherd/core'
import { AlertTriangle, Check, Copy, FileCode2, X } from 'lucide-react'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { IconButton } from '@/components/ui/button'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/cn'
import { highlight, languageOf, type Token } from '@/lib/highlight'
import { useDoc } from '@/store/document'
import { toast } from '@/store/toasts'
import { CODE_WIDTH, useUi } from '@/store/ui'
import { useGenerated } from './generated'

const TAB_ORDER: ProjectFile['role'][] = ['flow', 'app', 'deps', 'env']
const TOKEN_CLASS: Record<Token['t'], string> = {
  plain: '',
  comment: 'tok-comment',
  string: 'tok-string',
  number: 'tok-number',
  keyword: 'tok-keyword',
  constant: 'tok-constant',
  type: 'tok-type',
  function: 'tok-function',
  param: 'tok-param',
  punct: 'tok-punct',
  heading: 'tok-heading',
  key: 'tok-key',
}

function basename(path: string) {
  return path.split('/').pop() ?? path
}

export function CodePanel({ floating = false }: { floating?: boolean }) {
  const project = useGenerated()
  const selection = useDoc((s) => s.selection)
  const select = useDoc((s) => s.select)
  const width = useUi((s) => s.codeWidth)
  const codeFile = useUi((s) => s.codeFile)
  const { setCodeFile, toggleCode } = useUi.getState()

  const tabs = useMemo(
    () =>
      (project?.files ?? [])
        .filter((f) => TAB_ORDER.includes(f.role))
        .sort((a, b) => TAB_ORDER.indexOf(a.role) - TAB_ORDER.indexOf(b.role)),
    [project],
  )
  const file = tabs.find((f) => f.path === codeFile) ?? tabs[0]
  const module =
    project && file?.role === 'flow'
      ? Object.values(project.modules).find((m) => m.path === file.path)
      : undefined

  if (!project || !file) return null
  return (
    <section
      className={cn(
        'flex shrink-0 flex-col border-l border-line bg-surface',
        floating
          ? 'absolute top-0 right-0 bottom-0 z-20 max-w-[62%] animate-in shadow-[var(--shadow-popover)]'
          : 'relative h-full',
      )}
      style={{ width }}
    >
      <Resizer />
      <header className="flex h-10 shrink-0 items-center gap-0.5 border-b border-line pr-1.5 pl-2">
        <div
          className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto no-scrollbar"
          role="tablist"
        >
          {tabs.map((t) => (
            <button
              key={t.path}
              type="button"
              role="tab"
              aria-selected={t === file}
              title={t.path}
              onClick={() => setCodeFile(t.path)}
              className={cn(
                'flex h-7 shrink-0 items-center gap-1.5 rounded-[7px] px-2.5 font-mono text-[11.5px] transition-colors',
                t === file
                  ? 'bg-active text-fg'
                  : 'text-fg-subtle hover:bg-hover hover:text-fg-muted',
              )}
            >
              {t.role === 'flow' && <FileCode2 size={12} className="text-brand" />}
              {basename(t.path)}
            </button>
          ))}
        </div>
        <CopyButton text={file.content} name={basename(file.path)} />
        <Tooltip content="Hide code" shortcut="mod+j">
          <IconButton size="sm" onClick={() => toggleCode(false)} aria-label="Hide code">
            <X size={14} />
          </IconButton>
        </Tooltip>
      </header>
      <div className="flex h-7 shrink-0 items-center gap-2 border-b border-line px-3 font-mono text-[10.5px] text-fg-faint">
        <span className="truncate">{file.path}</span>
        <span className="ml-auto shrink-0 font-sans">
          {file.owner === 'shepherd' ? 'Generated · read-only' : 'Created once · yours to edit'}
        </span>
      </div>
      {module && module.problems.length > 0 && (
        <div className="flex shrink-0 items-start gap-2 border-b border-line bg-warning/[0.06] px-3 py-2 text-xs text-fg-muted">
          <AlertTriangle size={13} className="mt-px shrink-0 text-warning" />
          <div>{module.problems.map((p) => p.message).join(' · ')}</div>
        </div>
      )}
      <CodeView
        path={file.path}
        content={file.content}
        language={languageOf(file.path)}
        spans={module?.spans}
        selection={selection}
        onPick={(id) => select([id])}
      />
    </section>
  )
}

function Resizer() {
  const setCodeWidth = useUi((s) => s.setCodeWidth)
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: pointer-only resize handle; width also persists
    <div
      className="group absolute top-0 bottom-0 -left-[3px] z-10 w-[6px] cursor-col-resize"
      onPointerDown={(e) => {
        const startX = e.clientX
        const startW = useUi.getState().codeWidth
        const el = e.currentTarget
        el.setPointerCapture(e.pointerId)
        const move = (ev: PointerEvent) => setCodeWidth(startW + (startX - ev.clientX))
        const up = () => {
          el.removeEventListener('pointermove', move)
          el.removeEventListener('pointerup', up)
        }
        el.addEventListener('pointermove', move)
        el.addEventListener('pointerup', up)
      }}
      onDoubleClick={() => setCodeWidth(520)}
      title={`Drag to resize (${CODE_WIDTH.min}–${CODE_WIDTH.max}px); double-click to reset`}
    >
      <div className="mx-auto h-full w-px bg-transparent transition-colors group-hover:bg-brand/60" />
    </div>
  )
}

function CopyButton({ text, name }: { text: string; name: string }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 1400)
    return () => clearTimeout(t)
  }, [copied])
  return (
    <Tooltip content={copied ? 'Copied' : `Copy ${name}`}>
      <IconButton
        size="sm"
        aria-label={`Copy ${name}`}
        onClick={() =>
          navigator.clipboard.writeText(text).then(
            () => setCopied(true),
            () => toast.error('Could not copy to the clipboard'),
          )
        }
      >
        {copied ? <Check size={14} className="text-success" /> : <Copy size={13} />}
      </IconButton>
    </Tooltip>
  )
}

interface CodeViewProps {
  path: string
  content: string
  language: ReturnType<typeof languageOf>
  spans?: Record<string, { start: number; end: number }>
  selection: string[]
  onPick(id: string): void
}

function CodeView({ path, content, language, spans, selection, onPick }: CodeViewProps) {
  const lines = useMemo(() => highlight(content, language), [content, language])
  const texts = useMemo(() => content.split('\n'), [content])
  const scroller = useRef<HTMLDivElement>(null)

  // Lines that are new since the previous render of this file flash once.
  const previous = useRef<{ path: string; lines: Set<string> } | null>(null)
  const fresh = useMemo(() => {
    const before = previous.current?.path === path ? previous.current.lines : null
    return before
      ? new Set(texts.map((t, i) => (before.has(t) ? -1 : i)).filter((i) => i >= 0))
      : new Set<number>()
  }, [texts, path])
  useEffect(() => {
    previous.current = { path, lines: new Set(texts) }
  }, [texts, path])

  const owner = useMemo(() => {
    const map = new Map<number, string>()
    for (const [id, s] of Object.entries(spans ?? {}))
      for (let l = s.start; l <= s.end; l++) map.set(l, id)
    return map
  }, [spans])
  const selected = new Set(selection)

  // Bring the selected component's code into view.
  const target = selection.length === 1 ? spans?.[selection[0] as string] : undefined
  useEffect(() => {
    const el = scroller.current
    if (!el || !target) return
    const line = el.querySelector<HTMLElement>(`[data-line="${target.start}"]`)
    const last = el.querySelector<HTMLElement>(`[data-line="${target.end}"]`)
    if (!line || !last) return
    const top = line.offsetTop
    const bottom = last.offsetTop + last.offsetHeight
    if (top >= el.scrollTop && bottom <= el.scrollTop + el.clientHeight) return
    el.scrollTo({ top: Math.max(0, top - 48), behavior: 'smooth' })
  }, [target])

  const gutter = String(lines.length).length
  return (
    <div
      ref={scroller}
      className="code-view min-h-0 flex-1 overflow-auto py-2 font-mono text-[12px] leading-[19px]"
    >
      <div className="min-w-max">
        {lines.map((tokens, i) => {
          const n = i + 1
          const id = owner.get(n)
          const isSelected = id !== undefined && selected.has(id)
          return (
            <Line
              // Keyed by content so a changed line remounts and its flash animation replays.
              key={`${n}:${texts[i]}`}
              n={n}
              gutter={gutter}
              tokens={tokens}
              selected={isSelected}
              fresh={fresh.has(i)}
              onClick={id ? () => onPick(id) : undefined}
            />
          )
        })}
      </div>
    </div>
  )
}

const Line = memo(function Line({
  n,
  gutter,
  tokens,
  selected,
  fresh,
  onClick,
}: {
  n: number
  gutter: number
  tokens: Token[]
  selected: boolean
  fresh: boolean
  onClick?: () => void
}) {
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: code lines mirror canvas selection; the canvas is the keyboard path
    // biome-ignore lint/a11y/noStaticElementInteractions: see above
    <div
      data-line={n}
      onClick={onClick}
      className={cn(
        'code-line flex pr-4',
        selected && 'code-line-selected',
        fresh && 'code-line-fresh',
        onClick && 'cursor-pointer',
      )}
    >
      <span
        className="sticky left-0 shrink-0 bg-surface pr-4 pl-3 text-right text-fg-faint select-none"
        style={{ width: `${gutter + 3.5}ch` }}
      >
        {n}
      </span>
      <span className="whitespace-pre">
        {tokens.length === 0
          ? ' '
          : tokens.map((t, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: tokens are positional and never reorder
              <span key={i} className={TOKEN_CLASS[t.t]}>
                {t.s}
              </span>
            ))}
      </span>
    </div>
  )
})
