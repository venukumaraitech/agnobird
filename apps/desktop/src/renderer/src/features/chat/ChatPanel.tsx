/**
 * Chat with the agents, teams and workflows of the running project, streamed from AgentOS.
 * Shows what happens while they work (tool calls, team members, workflow steps), so the flow
 * on the canvas and its behaviour can be understood side by side.
 */
import type { ComponentKind } from '@shepherd/core'
import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Button, IconButton } from '@/components/ui/button'
import { Kbd } from '@/components/ui/kbd'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/menu'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/cn'
import { KindTile } from '@/lib/kinds'
import { Markdown } from '@/lib/markdown'
import {
  AlertCircle,
  ArrowUp,
  Brain,
  Check,
  ChevronDown,
  ChevronRight,
  KeyRound,
  Loader2,
  Play,
  ScrollText,
  Square,
  SquarePen,
  Terminal,
  Wrench,
  X,
} from '@/lib/ui-icons'
import { useDoc, useIsDirty } from '@/store/document'
import { isBusy, useRuntime } from '@/store/runtime'
import { useUi } from '@/store/ui'
import { componentIdByName, locateByName } from '../run/locate'
import type { Activity, ChatMessage, TargetKind } from './runEvents'
import { type ChatTarget, targetKey, useChat } from './store'

const KIND: Record<TargetKind, ComponentKind> = {
  agents: 'agent',
  teams: 'team',
  workflows: 'workflow',
}
const KIND_LABEL: Record<TargetKind, string> = {
  agents: 'Agent',
  teams: 'Team',
  workflows: 'Workflow',
}

export function ChatPanel() {
  const status = useRuntime((s) => s.status)
  const running = status.state === 'running'
  const [logsOpen, setLogsOpen] = useState(false)
  const targetsState = useChat((s) => s.targetsState)
  const conversation = useChat((s) => (s.target ? s.conversations[s.target] : undefined))

  useEffect(() => {
    if (running) void useChat.getState().loadTargets()
  }, [running])
  // A server that failed is best explained by its logs.
  useEffect(() => {
    if (status.state === 'error' && !status.missingEnv?.length && !status.needsUv) setLogsOpen(true)
  }, [status])

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex h-10 shrink-0 items-center gap-1 border-b border-line pr-1.5 pl-2">
        {running && targetsState === 'ready' ? <TargetPicker /> : <PanelTitle />}
        <span className="flex-1" />
        {running && (
          <Tooltip content="New chat">
            <IconButton
              size="sm"
              aria-label="New chat"
              disabled={!conversation?.messages.length}
              onClick={() => useChat.getState().newChat()}
            >
              <SquarePen size={14} />
            </IconButton>
          </Tooltip>
        )}
        <Tooltip content={logsOpen ? 'Hide server logs' : 'Server logs'}>
          <IconButton
            size="sm"
            active={logsOpen}
            aria-label="Server logs"
            onClick={() => setLogsOpen((o) => !o)}
          >
            <ScrollText size={14} />
          </IconButton>
        </Tooltip>
        <Tooltip content="Hide chat" shortcut="mod+l">
          <IconButton
            size="sm"
            aria-label="Hide chat"
            onClick={() => useUi.getState().togglePanel('chat', false)}
          >
            <X size={14} />
          </IconButton>
        </Tooltip>
      </header>
      <UnsavedNotice />
      {running && targetsState === 'ready' ? <Conversation /> : <NotRunning />}
      {logsOpen && <Logs onClose={() => setLogsOpen(false)} />}
      {running && targetsState === 'ready' && <Composer />}
    </div>
  )
}

function PanelTitle() {
  return <span className="px-1 text-[13px] font-medium text-fg">Chat</span>
}

function UnsavedNotice() {
  const running = useRuntime((s) => s.status.state === 'running')
  const dirty = useIsDirty()
  if (!running || !dirty) return null
  return (
    <button
      type="button"
      onClick={() => void useDoc.getState().save()}
      className="flex h-7 shrink-0 items-center gap-1.5 border-b border-line bg-info/[0.07] px-3 text-left text-[11.5px] text-fg-muted transition-colors hover:bg-info/[0.11]"
    >
      <span className="size-1.5 rounded-full bg-info" />
      <span className="flex-1">
        Your latest changes are not running yet. Save to restart with them.
      </span>
      <Kbd shortcut="mod+s" />
    </button>
  )
}

function TargetPicker() {
  const targets = useChat((s) => s.targets)
  const target = useChat((s) => s.targets.find((t) => targetKey(t) === s.target))
  if (!target) return <PanelTitle />
  return (
    <Menu>
      <MenuTrigger asChild>
        <button
          type="button"
          className="flex h-7 min-w-0 items-center gap-2 rounded-[7px] pr-1.5 pl-1 text-[13px] font-medium text-fg transition-colors hover:bg-hover data-[state=open]:bg-active"
        >
          <KindTile kind={KIND[target.kind]} size={20} />
          <span className="truncate">{target.name}</span>
          <ChevronDown size={13} className="shrink-0 text-fg-subtle" />
        </button>
      </MenuTrigger>
      <MenuContent className="w-[280px]">
        {(['teams', 'workflows', 'agents'] as const).map((kind) => {
          const items = targets.filter((t) => t.kind === kind)
          if (!items.length) return null
          return (
            <div key={kind}>
              <div className="px-2 pt-1.5 pb-1 text-[10.5px] font-medium tracking-[0.04em] text-fg-faint uppercase">
                {KIND_LABEL[kind]}s
              </div>
              {items.map((t) => (
                <MenuItem
                  key={targetKey(t)}
                  icon={<KindTile kind={KIND[t.kind]} size={18} />}
                  onSelect={() => useChat.getState().setTarget(targetKey(t))}
                >
                  <span className="flex items-center gap-2">
                    <span className="truncate">{t.name}</span>
                    {targetKey(t) === targetKey(target) && (
                      <Check size={13} className="ml-auto text-brand" />
                    )}
                  </span>
                </MenuItem>
              ))}
            </div>
          )
        })}
      </MenuContent>
    </Menu>
  )
}

// ---------------------------------------------------------------------------- not running

function NotRunning() {
  const status = useRuntime((s) => s.status)
  const targetsState = useChat((s) => s.targetsState)
  const count = useDoc(
    (s) =>
      Object.values(s.doc.flow.components).filter((c) => /\.(agent|team|workflow)\./.test(c.type))
        .length,
  )
  const { start, stop } = useRuntime.getState()

  let body: React.ReactNode
  if (
    status.state === 'preparing' ||
    status.state === 'starting' ||
    status.state === 'stopping' ||
    (status.state === 'running' && targetsState !== 'error')
  ) {
    const step = status.state === 'preparing' ? 1 : status.state === 'starting' ? 2 : 3
    body = (
      <>
        <Loader2 size={22} className="animate-spin text-brand" />
        <h3 className="mt-4 text-[15px] font-semibold text-fg">
          {status.state === 'stopping' ? 'Stopping…' : 'Starting your agents'}
        </h3>
        {status.state !== 'stopping' && (
          <ol className="mt-4 flex flex-col gap-2 text-left text-[12.5px]">
            <Step
              n={1}
              at={step}
              label="Install Python dependencies"
              hint="uv sync, fast after the first time"
            />
            <Step n={2} at={step} label="Start AgentOS on this computer" />
            <Step n={3} at={step} label="Connect the chat" />
          </ol>
        )}
        {status.state !== 'stopping' && (
          <Button size="sm" variant="ghost" className="mt-5" onClick={() => void stop()}>
            Cancel
          </Button>
        )}
      </>
    )
  } else if (status.state === 'error' || targetsState === 'error') {
    const keys = status.missingEnv?.length
    body = (
      <>
        <span className="flex size-10 items-center justify-center rounded-full bg-danger/10">
          {keys ? (
            <KeyRound size={18} className="text-warning" />
          ) : (
            <AlertCircle size={18} className="text-danger" />
          )}
        </span>
        <h3 className="mt-4 text-[15px] font-semibold text-fg">
          {keys
            ? 'An API key is needed'
            : status.needsUv
              ? 'Install uv to run agents'
              : 'Your agents could not start'}
        </h3>
        <p className="mt-1.5 max-w-[320px] text-[12.5px] leading-[1.55] text-fg-muted">
          {status.needsUv ? (
            <>
              Shepherd runs your project with{' '}
              <a
                href="https://docs.astral.sh/uv/getting-started/installation/"
                target="_blank"
                rel="noreferrer"
                className="text-brand hover:underline"
              >
                uv
              </a>
              , a fast Python package manager. Install it, then try again.
            </>
          ) : targetsState === 'error' ? (
            'AgentOS started, but did not answer. See the server logs.'
          ) : (
            status.message
          )}
        </p>
        <div className="mt-5 flex gap-2">
          {keys ? (
            <Button
              size="sm"
              variant="primary"
              onClick={() =>
                useUi.getState().setKeys({ open: true, missing: status.missingEnv ?? [] })
              }
            >
              <KeyRound size={13} /> Add key
            </Button>
          ) : (
            <Button size="sm" variant="primary" onClick={() => void start()}>
              <Play size={12} fill="currentColor" /> Try again
            </Button>
          )}
        </div>
      </>
    )
  } else {
    body = (
      <>
        <span className="relative flex size-12 items-center justify-center rounded-[14px] bg-brand/[0.1] shadow-[inset_0_0_0_1px_var(--color-brand-line)]">
          <Play size={18} className="ml-0.5 text-brand" fill="currentColor" />
        </span>
        <h3 className="mt-4 text-[15px] font-semibold text-fg">Talk to your agents</h3>
        <p className="mt-1.5 max-w-[300px] text-[12.5px] leading-[1.55] text-fg-muted">
          {count
            ? 'Run the project to chat with its agents, teams and workflows. It runs on this computer with AgentOS.'
            : 'Add an agent to the canvas, then run the project to chat with it.'}
        </p>
        <Button
          size="md"
          variant="primary"
          className="mt-5"
          disabled={!count}
          onClick={() => void start()}
        >
          <Play size={12} fill="currentColor" /> Run project
          <Kbd
            shortcut="mod+r"
            className="ml-1 opacity-70 [&_kbd]:bg-white/20 [&_kbd]:text-white"
          />
        </Button>
        <p className="mt-3 text-[11px] text-fg-faint">
          Uses your own API keys. Shepherd asks for any that are missing.
        </p>
      </>
    )
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-8 pb-10 text-center">
      {body}
    </div>
  )
}

function Step({ n, at, label, hint }: { n: number; at: number; label: string; hint?: string }) {
  const done = n < at
  const active = n === at
  return (
    <li className={cn('flex items-center gap-2.5', !done && !active && 'text-fg-faint')}>
      <span
        className={cn(
          'flex size-[18px] items-center justify-center rounded-full text-[10px] font-semibold',
          done ? 'bg-brand/15 text-brand' : active ? 'bg-ink/[0.08] text-fg' : 'bg-ink/[0.04]',
        )}
      >
        {done ? (
          <Check size={11} strokeWidth={3} />
        ) : active ? (
          <Loader2 size={11} className="animate-spin" />
        ) : (
          n
        )}
      </span>
      <span className={active ? 'text-fg' : done ? 'text-fg-muted' : undefined}>{label}</span>
      {hint && active && <span className="text-[11px] text-fg-faint">{hint}</span>}
    </li>
  )
}

// ---------------------------------------------------------------------------- conversation

function Conversation() {
  const target = useChat((s) => s.targets.find((t) => targetKey(t) === s.target))
  const messages =
    useChat((s) => (s.target ? s.conversations[s.target]?.messages : undefined)) ?? []
  const scroller = useRef<HTMLDivElement>(null)
  const stick = useRef(true)

  // Follow the stream while the reader is at the bottom; leave them alone if they scrolled up.
  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll whenever messages change
  useLayoutEffect(() => {
    const el = scroller.current
    if (el && stick.current) el.scrollTop = el.scrollHeight
  }, [messages])

  if (!target) return null
  return (
    <div
      ref={scroller}
      onScroll={(e) => {
        const el = e.currentTarget
        stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40
      }}
      className="min-h-0 flex-1 overflow-y-auto"
    >
      {messages.length === 0 ? (
        <Intro target={target} />
      ) : (
        <div className="flex flex-col gap-5 px-4 py-4">
          {messages.map((m) =>
            m.role === 'user' ? (
              <UserMessage key={m.id} message={m} />
            ) : (
              <AssistantMessage key={m.id} message={m} target={target} />
            ),
          )}
        </div>
      )}
    </div>
  )
}

const STARTERS = ['What can you help me with?', 'Show me what you can do with a quick example.']

function Intro({ target }: { target: ChatTarget }) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-8 pb-6 text-center">
      <KindTile kind={KIND[target.kind]} size={40} />
      <h3 className="mt-3.5 text-[15px] font-semibold text-fg">{target.name}</h3>
      <p className="mt-1 max-w-[320px] text-[12.5px] leading-[1.55] text-fg-muted">
        {target.description ||
          `${KIND_LABEL[target.kind]} running on this computer. Ask it anything.`}
      </p>
      <div className="mt-5 flex flex-col items-center gap-1.5">
        {STARTERS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => void useChat.getState().send(s)}
            className="rounded-full bg-ink/[0.04] px-3 py-1.5 text-xs text-fg-muted shadow-[inset_0_0_0_1px_var(--color-line)] transition-colors hover:bg-ink/[0.07] hover:text-fg"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}

const UserMessage = memo(function UserMessage({ message }: { message: ChatMessage }) {
  return (
    <div className="flex justify-end pl-10">
      <div className="rounded-[14px] rounded-br-[5px] bg-raised px-3.5 py-2 text-[13px] leading-[1.55] whitespace-pre-wrap text-fg shadow-[inset_0_0_0_1px_var(--color-line-strong)]">
        {message.content}
      </div>
    </div>
  )
})

const AssistantMessage = memo(function AssistantMessage({
  message,
  target,
}: {
  message: ChatMessage
  target: ChatTarget
}) {
  const streaming = message.state === 'streaming'
  const waiting =
    streaming && !message.content && !message.activity.some((a) => a.state === 'running')
  return (
    <div className="flex gap-2.5">
      <div className="pt-0.5">
        <KindTile kind={KIND[target.kind]} size={22} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex h-[22px] items-center gap-2 text-xs">
          <span className="font-medium text-fg">{target.name}</span>
          <Meta message={message} />
        </div>
        {message.reasoning && (
          <Reasoning text={message.reasoning} live={streaming && !message.content} />
        )}
        {message.activity.length > 0 && <ActivityList activity={message.activity} />}
        {waiting && (
          <div className="mt-1.5 flex items-center gap-1 py-1" role="status" aria-label="Thinking">
            <span className="typing-dot" />
            <span className="typing-dot [animation-delay:120ms]" />
            <span className="typing-dot [animation-delay:240ms]" />
          </div>
        )}
        {message.content && (
          <div
            className={cn('mt-1 text-[13px] leading-[1.6] text-fg', streaming && 'md-streaming')}
          >
            <Markdown text={message.content} />
          </div>
        )}
        {message.state === 'error' && <RunError message={message} />}
        {message.state === 'cancelled' && (
          <p className="mt-1.5 text-[11.5px] text-fg-faint">Stopped.</p>
        )}
      </div>
    </div>
  )
})

function Meta({ message }: { message: ChatMessage }) {
  if (message.state === 'streaming' || !message.endedAt) return null
  const seconds = (message.endedAt - message.startedAt) / 1000
  return (
    <span className="truncate text-[11px] text-fg-faint">
      {message.model && <span className="font-mono">{message.model}</span>}
      {message.model && ' · '}
      {seconds < 10 ? seconds.toFixed(1) : Math.round(seconds)}s
    </span>
  )
}

function RunError({ message }: { message: ChatMessage }) {
  return (
    <div className="mt-1.5 flex items-start gap-2 rounded-[9px] bg-danger/[0.07] px-3 py-2 text-[12.5px] text-fg-muted shadow-[inset_0_0_0_1px_rgb(244_63_94/0.2)]">
      <AlertCircle size={14} className="mt-px shrink-0 text-danger" />
      <div className="min-w-0 flex-1">
        <p className="break-words">{message.error}</p>
        {message.keyProblem && (
          <button
            type="button"
            onClick={() => useUi.getState().setKeys({ open: true })}
            className="mt-1.5 flex items-center gap-1 text-xs font-medium text-fg hover:text-brand"
          >
            <KeyRound size={12} /> Check API keys
          </button>
        )}
      </div>
    </div>
  )
}

function Reasoning({ text, live }: { text: string; live: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="mt-1">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 text-[11.5px] text-fg-subtle hover:text-fg-muted"
      >
        <Brain size={12} />
        {live ? 'Thinking…' : 'Reasoning'}
        {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
      </button>
      {open && (
        <div className="mt-1 border-l-2 border-line pl-3 text-[12px] leading-[1.55] whitespace-pre-wrap text-fg-subtle">
          {text}
        </div>
      )}
    </div>
  )
}

function ActivityList({ activity }: { activity: Activity[] }) {
  return (
    <div className="mt-1.5 flex flex-col gap-1">
      {activity.map((a) => (
        <ActivityRow key={a.id} activity={a} />
      ))}
    </div>
  )
}

function argSummary(args: Record<string, unknown> | undefined): string {
  if (!args) return ''
  const values = Object.values(args).filter((v) => v !== null && v !== undefined && v !== '')
  const first = values[0]
  if (first === undefined) return ''
  const s = typeof first === 'string' ? first : JSON.stringify(first)
  return values.length > 1 ? `${s}, …` : s
}

function ActivityRow({ activity: a }: { activity: Activity }) {
  const [open, setOpen] = useState(false)
  const expandable = a.kind === 'tool' && (a.args || a.result)
  // Members and steps are nodes on the canvas: clicking one shows it there.
  const node = a.kind === 'member' || a.kind === 'step' ? a.label : undefined
  const locatable = node !== undefined && componentIdByName(node) !== undefined
  const Icon = a.kind === 'tool' ? Wrench : a.kind === 'step' ? ChevronRight : null
  const verb =
    a.kind === 'member'
      ? a.state === 'running'
        ? 'is working'
        : 'finished'
      : a.kind === 'step'
        ? 'Step'
        : ''
  return (
    <div className="min-w-0">
      <button
        type="button"
        disabled={!expandable && !locatable}
        title={locatable ? 'Show on canvas' : undefined}
        onClick={() => (expandable ? setOpen((o) => !o) : node && locateByName(node))}
        className="group flex h-6 max-w-full items-center gap-1.5 rounded-[6px] bg-ink/[0.035] pr-2 pl-1.5 text-[11.5px] text-fg-muted shadow-[inset_0_0_0_1px_var(--color-line)] transition-colors enabled:hover:bg-ink/[0.06] disabled:cursor-default"
      >
        {a.state === 'running' ? (
          <Loader2 size={11} className="shrink-0 animate-spin text-brand" />
        ) : a.state === 'error' ? (
          <AlertCircle size={11} className="shrink-0 text-danger" />
        ) : (
          <Check size={11} strokeWidth={2.5} className="shrink-0 text-success" />
        )}
        {a.kind === 'member' ? (
          <KindTile kind="agent" size={14} />
        ) : (
          Icon && <Icon size={11} className="shrink-0 text-fg-faint" />
        )}
        {a.kind === 'step' && <span className="text-fg-faint">{verb}</span>}
        <span className={cn('shrink-0 text-fg', a.kind === 'tool' && 'font-mono text-[11px]')}>
          {a.label}
        </span>
        {a.kind === 'member' && <span className="text-fg-faint">{verb}</span>}
        {a.kind === 'tool' && argSummary(a.args) && (
          <span className="truncate text-fg-subtle">{argSummary(a.args)}</span>
        )}
        {a.by && <span className="shrink-0 text-fg-faint">· {a.by}</span>}
        {expandable &&
          (open ? (
            <ChevronDown size={11} className="shrink-0 text-fg-faint" />
          ) : (
            <ChevronRight
              size={11}
              className="shrink-0 text-fg-faint opacity-0 group-hover:opacity-100"
            />
          ))}
      </button>
      {open && expandable && (
        <div className="mt-1 mb-1 ml-1 flex flex-col gap-1.5 rounded-[8px] bg-ink/[0.03] p-2.5 font-mono text-[11px] leading-[1.5] shadow-[inset_0_0_0_1px_var(--color-line)]">
          {a.args && Object.keys(a.args).length > 0 && (
            <div>
              <div className="mb-0.5 font-sans text-[10.5px] font-medium tracking-[0.04em] text-fg-faint uppercase">
                Input
              </div>
              <pre className="whitespace-pre-wrap break-words text-fg-muted">
                {JSON.stringify(a.args, null, 2)}
              </pre>
            </div>
          )}
          {a.result && (
            <div>
              <div className="mb-0.5 font-sans text-[10.5px] font-medium tracking-[0.04em] text-fg-faint uppercase">
                Result
              </div>
              <pre className="max-h-[220px] overflow-auto whitespace-pre-wrap break-words text-fg-muted">
                {a.result.length > 4000 ? `${a.result.slice(0, 4000)}…` : a.result}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------- composer

function Composer() {
  const [text, setText] = useState('')
  const ref = useRef<HTMLTextAreaElement>(null)
  const target = useChat((s) => s.targets.find((t) => targetKey(t) === s.target))
  const streaming = useChat((s) => Boolean(s.target && s.conversations[s.target]?.streamId))
  const { send, cancel } = useChat.getState()

  // biome-ignore lint/correctness/useExhaustiveDependencies: focus when switching targets
  useEffect(() => {
    ref.current?.focus()
  }, [target?.id])
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-measure when the text changes
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(200, el.scrollHeight)}px`
  }, [text])

  const submit = () => {
    if (!text.trim() || streaming) return
    void send(text)
    setText('')
  }

  return (
    <div className="shrink-0 px-3 pt-1 pb-3">
      <div className="rounded-[12px] bg-raised shadow-[inset_0_0_0_1px_var(--color-line-strong)] transition-shadow focus-within:shadow-[inset_0_0_0_1px_var(--color-brand),0_0_0_3px_var(--color-brand-soft)]">
        <textarea
          ref={ref}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              submit()
            } else if (e.key === 'Escape' && streaming) {
              cancel()
            }
          }}
          placeholder={target ? `Message ${target.name}…` : 'Message…'}
          className="block max-h-[200px] w-full resize-none bg-transparent px-3 pt-2.5 pb-1 text-[13px] leading-[1.5] text-fg placeholder:text-fg-faint focus:outline-none"
        />
        <div className="flex items-center gap-2 px-2 pb-2">
          <span className="pl-1 text-[10.5px] text-fg-faint">
            {streaming ? 'Esc to stop' : 'Enter to send · Shift+Enter for a new line'}
          </span>
          <span className="flex-1" />
          {streaming ? (
            <Tooltip content="Stop">
              <button
                type="button"
                onClick={cancel}
                aria-label="Stop"
                className="flex size-7 items-center justify-center rounded-[8px] bg-fg text-canvas transition-opacity hover:opacity-90"
              >
                <Square size={10} fill="currentColor" />
              </button>
            </Tooltip>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={!text.trim()}
              aria-label="Send"
              className="flex size-7 items-center justify-center rounded-[8px] bg-brand text-brand-fg transition-all hover:bg-brand-strong disabled:bg-ink/[0.06] disabled:text-fg-faint"
            >
              <ArrowUp size={15} strokeWidth={2.25} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------- logs

function Logs({ onClose }: { onClose(): void }) {
  const logs = useRuntime((s) => s.logs)
  const ref = useRef<HTMLDivElement>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: follow new lines
  useLayoutEffect(() => {
    const el = ref.current
    if (el) el.scrollTop = el.scrollHeight
  }, [logs.length])
  return (
    <div className="flex h-[38%] min-h-[140px] shrink-0 flex-col border-t border-line bg-canvas">
      <div className="flex h-8 shrink-0 items-center gap-2 border-b border-line pr-1.5 pl-3 text-[11.5px] text-fg-muted">
        <Terminal size={12} />
        Server logs
        <span className="flex-1" />
        <IconButton size="sm" aria-label="Close logs" onClick={onClose}>
          <X size={13} />
        </IconButton>
      </div>
      <div
        ref={ref}
        className="min-h-0 flex-1 overflow-auto px-3 py-2 font-mono text-[11px] leading-[1.6] select-text"
      >
        {logs.length === 0 ? (
          <p className="font-sans text-fg-faint">
            Nothing yet. Logs appear here when the project runs.
          </p>
        ) : (
          logs.map((l, i) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: log lines are append-only
              key={i}
              className={cn(
                'break-all whitespace-pre-wrap',
                l.stream === 'shepherd'
                  ? 'text-brand/80'
                  : /error|traceback|exception/i.test(l.text)
                    ? 'text-danger'
                    : 'text-fg-subtle',
              )}
            >
              {l.text}
            </div>
          ))
        )}
      </div>
    </div>
  )
}

/** Small status chip + Run/Stop button for the title bar. */
export function RunControl() {
  const status = useRuntime((s) => s.status)
  const toggle = useRuntime((s) => s.toggle)
  const busy = isBusy(status)
  if (status.state === 'running')
    return (
      <div className="flex h-7 items-center gap-0.5 rounded-[7px] bg-success/[0.1] pr-0.5 pl-2.5 shadow-[inset_0_0_0_1px_rgb(34_197_94/0.25)]">
        <span className="relative mr-1.5 flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
          <span className="relative inline-flex size-1.5 rounded-full bg-success" />
        </span>
        <span className="text-xs font-medium text-success">Running</span>
        <Tooltip content="Stop" shortcut="mod+r">
          <button
            type="button"
            onClick={toggle}
            aria-label="Stop"
            className="ml-1 flex size-6 items-center justify-center rounded-[5px] text-fg-muted transition-colors hover:bg-ink/[0.08] hover:text-fg"
          >
            <Square size={10} fill="currentColor" />
          </button>
        </Tooltip>
      </div>
    )
  if (busy)
    return (
      <Tooltip content="Cancel">
        <button
          type="button"
          onClick={toggle}
          className="flex h-7 items-center gap-1.5 rounded-[7px] bg-ink/[0.05] px-2.5 text-xs font-medium text-fg-muted shadow-[inset_0_0_0_1px_var(--color-line)]"
        >
          <Loader2 size={13} className="animate-spin text-brand" />
          {status.state === 'stopping' ? 'Stopping…' : 'Starting…'}
        </button>
      </Tooltip>
    )
  return (
    <Tooltip content="Run the project and chat with it" shortcut="mod+r">
      <button
        type="button"
        onClick={toggle}
        className="flex h-7 items-center gap-1.5 rounded-[7px] bg-brand px-3 text-[12px] font-medium text-brand-fg shadow-[inset_0_1px_0_rgb(255_255_255/0.22)] transition-colors hover:bg-brand-strong"
      >
        <Play size={11} fill="currentColor" />
        Run
      </button>
    </Tooltip>
  )
}
