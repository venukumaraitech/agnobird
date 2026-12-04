/**
 * "Draw it, read it": an agent is put together on a mini canvas while the Python it becomes is
 * written line by line beside it. Same steps, same timing, so the link between picture and code
 * is obvious. Loops while on screen.
 */
import { AgentIcon, FileCode2, ModelIcon, ToolIcon } from '@shepherd/icons'
import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode } from 'react'
import { useOnScreen, useTimeline } from './motion'

const k = (s: string) => <span className="text-[#a21caf]">{s}</span>
const t = (s: string) => <span className="text-[#2563eb]">{s}</span>
const p = (s: string) => <span className="text-[#9a3412]">{s}</span>
const s = (v: string) => <span className="text-[#15803d]">"{v}"</span>

/** Each line appears at a step: 0 agent dropped, 1 model added, 2 tool added, 3 instructions. */
const LINES: Array<[number, ReactNode, indent?: true]> = [
  [
    0,
    <>
      {k('from')} agno.agent {k('import')} {t('Agent')}
    </>,
  ],
  [
    1,
    <>
      {k('from')} agno.models.nvidia {k('import')} {t('Nvidia')}
    </>,
  ],
  [
    2,
    <>
      {k('from')} agno.tools.websearch {k('import')} {t('WebSearchTools')}
    </>,
  ],
  [0, ' '],
  [0, <>scout = {t('Agent')}(</>],
  [
    0,
    <>
      {p('name')}={s('Scout')},
    </>,
    true,
  ],
  [
    1,
    <>
      {p('model')}={t('Nvidia')}({p('id')}={s('meta/llama-3.3-70b-instruct')}),
    </>,
    true,
  ],
  [
    2,
    <>
      {p('tools')}=[{t('WebSearchTools')}()],
    </>,
    true,
  ],
  [
    3,
    <>
      {p('instructions')}=[{s('Cite every source.')}],
    </>,
    true,
  ],
  [0, ')'],
]

const STEPS = 6 // 4 building steps, then a pause before starting over

export function LiveDemo() {
  const [ref, onScreen] = useOnScreen<HTMLDivElement>()
  const step = useTimeline(STEPS, 1400, onScreen, 3)
  const has = (n: number) => step >= n

  return (
    <div
      ref={ref}
      className="grid grid-cols-[5fr_7fr] overflow-hidden rounded-[22px] border border-line-strong bg-surface shadow-float max-md:grid-cols-1"
    >
      {/* Mini canvas */}
      <div className="bg-dots relative min-h-80 border-r border-line bg-raised p-6 max-md:border-r-0 max-md:border-b">
        <p className="text-[12px] font-medium text-fg-subtle">Canvas</p>
        <AnimatePresence>
          <motion.div
            key={step === 0 ? 'drop' : 'stay'}
            initial={step === 0 ? { opacity: 0, y: -30, scale: 0.9 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            className="mt-6 max-w-80 rounded-2xl border border-brand bg-surface p-3 shadow-card"
          >
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-[10px] bg-kind-agent text-white">
                <AgentIcon size={20} />
              </span>
              <span>
                <span className="block text-[13.5px] font-semibold">Scout</span>
                <span className="block text-[11.5px] text-fg-subtle">Agent</span>
              </span>
            </div>
            <div className="mt-3 flex min-h-7 flex-wrap gap-1.5 border-t border-line pt-2.5">
              <AnimatePresence>
                {has(1) && (
                  <Chip
                    key="m"
                    icon={<ModelIcon size={13} />}
                    color="var(--color-kind-model)"
                    label="Nvidia"
                  />
                )}
                {has(2) && (
                  <Chip
                    key="t"
                    icon={<ToolIcon size={13} />}
                    color="var(--color-kind-tool)"
                    label="Web Search"
                  />
                )}
              </AnimatePresence>
            </div>
            <AnimatePresence>
              {has(3) && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-2.5 rounded-lg bg-sunken px-2.5 py-1.5 text-[11.5px] text-fg-muted">
                    Cite every source.
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </AnimatePresence>
        <p className="mt-4 text-[12px] text-fg-faint">
          {
            [
              'Drop an agent…',
              'Give it a model…',
              'Add a tool…',
              'Tell it how to work.',
              'That’s it.',
              'That’s it.',
            ][step]
          }
        </p>
      </div>

      {/* Code */}
      <div className="min-w-0">
        <div className="flex h-11 items-center gap-2 border-b border-line bg-raised px-4 font-mono text-[13px] font-medium">
          <FileCode2 size={16} className="text-brand" />
          generated/main.py
        </div>
        <pre className="m-0 overflow-x-auto py-4 font-mono text-[13px] leading-[1.8]">
          {LINES.map(([at, line, indent], i) => (
            <motion.div
              // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list of lines
              key={i}
              animate={{
                opacity: has(at) ? 1 : 0.12,
                backgroundColor:
                  step === at && at > 0 ? 'rgb(255 241 232)' : 'rgb(255 241 232 / 0)',
              }}
              transition={{ duration: 0.4 }}
              className="px-5"
            >
              {indent && '    '}
              {line}
            </motion.div>
          ))}
        </pre>
      </div>
    </div>
  )
}

function Chip({ icon, color, label }: { icon: ReactNode; color: string; label: string }) {
  return (
    <motion.span
      initial={{ opacity: 0, x: 40, scale: 0.8 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
      className="inline-flex h-6 items-center gap-1.5 rounded-md bg-ink/[0.04] px-2 text-[11.5px] text-fg-muted shadow-[inset_0_0_0_1px_var(--color-line)]"
    >
      <span style={{ color }}>{icon}</span>
      {label}
    </motion.span>
  )
}
