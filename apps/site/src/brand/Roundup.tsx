/**
 * Chapters I and II of the page's story, driven by scroll. First the flock is scattered among
 * stray files and loose keys. Scrolling on, Shep runs in, the mess fades, a canvas appears and
 * the sheep line up behind a team node with their edges drawn in: the picture Shepherd gives you.
 */

import { TeamIcon } from '@shepherd/icons'
import {
  AnimatePresence,
  type MotionValue,
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'motion/react'
import { useRef, useState } from 'react'
import { Chapter } from '../ui'
import { Bleep, type Mood } from './Bleep'
import { Shep } from './Shep'

/** Each sheep: where it wanders (x, y, tilt) and where it ends up on the canvas, in %. */
const SHEEP = [
  { name: 'Scout', role: 'Web search', color: '#e8590c', from: [16, 30, -16], to: [70, 26] },
  { name: 'Analyst', role: 'Finance data', color: '#4f46e5', from: [84, 22, 14], to: [70, 54] },
  { name: 'Writer', role: 'Report', color: '#0f8a7e', from: [74, 80, -10], to: [70, 82] },
] as const

const MESS = [
  { x: 8, y: 52, text: 'OPENAI_API_KEY=sk-…', mono: true, r: -6 },
  { x: 40, y: 10, text: 'agent_final_v3.py', mono: true, r: 4 },
  { x: 34, y: 86, text: 'TODO: give the writer tools', mono: false, r: 3 },
  { x: 46, y: 50, text: 'which prompt is live?', mono: false, r: -3 },
  { x: 4, y: 74, text: 'prompt_v2 (final).txt', mono: true, r: 5 },
  { x: 58, y: 66, text: 'pip install agno==??', mono: true, r: -5 },
] as const

/** Team node's right edge, and each member's left edge, in % of the stage. */
const HUB = { x: 40, y: 54 }

export function Roundup() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const gather = useTransform(p, [0.28, 0.58], [0, 1])
  const mess = useTransform(p, [0.22, 0.42], [1, 0])
  const canvas = useTransform(p, [0.36, 0.56], [0, 1])
  const edges = useTransform(p, [0.56, 0.74], [0, 1])
  const shepX = useTransform(p, [0.24, 0.5], ['-140%', '0%'])
  const shepIn = useTransform(p, [0.24, 0.34], [0, 1])
  const teamScale = useTransform(canvas, [0, 1], [0.85, 1])
  const [phase, setPhase] = useState<1 | 2>(1)
  const [mood, setMood] = useState<Mood>('idle')
  useMotionValueEvent(p, 'change', (v) => {
    setPhase(v < 0.42 ? 1 : 2)
    setMood(v < 0.74 ? 'idle' : v < 0.9 ? 'working' : 'done')
  })

  return (
    <section id="story" ref={ref} className="relative h-[320vh]">
      <div className="sticky top-0 flex h-svh items-center overflow-hidden">
        <div className="mx-auto grid w-[min(1200px,100%-48px)] grid-cols-[5fr_7fr] items-center gap-16 max-lg:grid-cols-1 max-lg:gap-6">
          <div className="relative min-h-90 max-lg:min-h-0">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={phase}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              >
                {phase === 1 ? (
                  <Chapter
                    n={1}
                    label="The scattered flock"
                    title={
                      <>
                        Agents wander off <em>on their own.</em>
                      </>
                    }
                  >
                    A model here, a toolkit there, keys in a stray file and a prompt nobody
                    remembers changing. As agents grow into teams, the whole picture lives only in
                    your head.
                  </Chapter>
                ) : (
                  <Chapter
                    n={2}
                    label="Shep rounds them up"
                    title={
                      <>
                        Draw the flock <em>into shape.</em>
                      </>
                    }
                  >
                    On Shepherd's canvas every agent, team and workflow is something you can see.
                    Connect models, tools, knowledge and memory by dragging, from all 342 Agno
                    components. Start blank, or from a research agent, a research team or a content
                    workflow.
                  </Chapter>
                )}
              </motion.div>
            </AnimatePresence>
            <div className="mt-10 flex items-center gap-2 max-lg:mt-5">
              {[1, 2].map((n) => (
                <span
                  key={n}
                  className={`h-1.5 rounded-full transition-all duration-500 ${
                    phase === n ? 'w-10 bg-brand' : 'w-4 bg-line-strong'
                  }`}
                />
              ))}
              <span className="ml-3 text-[13px] text-fg-subtle">Keep scrolling</span>
            </div>
          </div>

          {/* The stage */}
          <div className="relative mx-auto aspect-[1.1] w-full max-w-170 max-lg:max-w-[min(100%,calc(54svh*1.1))]">
            <motion.div
              style={{ opacity: canvas }}
              className="bg-dots absolute inset-0 rounded-[28px] border border-line-strong bg-surface/70 shadow-float"
            >
              <div className="flex h-10 items-center gap-1.5 border-b border-line px-4">
                {[0, 1, 2].map((i) => (
                  <i key={i} className="size-2.5 rounded-full bg-[#e7e0d8]" />
                ))}
                <span className="ml-3 text-[12px] text-fg-subtle">research_team · Main flow</span>
              </div>
            </motion.div>

            {/* Edges */}
            <svg
              className="absolute inset-0 size-full"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {SHEEP.map((s) => (
                <Edge key={s.name} to={s.to} progress={edges} working={mood === 'working'} />
              ))}
            </svg>

            {/* Team node */}
            <motion.div
              style={{ opacity: canvas, scale: teamScale }}
              className="absolute top-[54%] left-[6%] w-[34%] -translate-y-1/2 max-sm:w-[42%]"
            >
              <div className="rounded-2xl border border-brand bg-surface p-3 shadow-card">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-9 flex-none place-items-center rounded-[10px] bg-kind-team text-white">
                    <TeamIcon size={20} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13.5px] font-semibold">
                      Research team
                    </span>
                    <span className="block truncate text-[11.5px] text-fg-subtle">
                      Team · Coordinate
                    </span>
                  </span>
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2 text-[11.5px] text-fg-subtle">
                  Members <span className="font-mono">3</span>
                </div>
              </div>
            </motion.div>

            {/* The mess: a tangle of loose ends, and the stray files and questions */}
            <motion.svg
              style={{ opacity: mess }}
              className="absolute inset-0 size-full"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M10 40C30 10 50 70 30 60S60 20 70 50 40 90 60 80 90 30 80 20"
                fill="none"
                stroke="rgb(28 25 23 / 0.22)"
                strokeWidth="1.5"
                strokeDasharray="4 5"
                vectorEffect="non-scaling-stroke"
              />
            </motion.svg>
            {MESS.map((m, i) => (
              <motion.div
                key={m.text}
                style={{ opacity: mess, left: `${m.x}%`, top: `${m.y}%`, rotate: m.r }}
                className="absolute"
              >
                <motion.span
                  animate={{ y: [0, -6, 0] }}
                  transition={{
                    duration: 3 + i * 0.4,
                    repeat: Number.POSITIVE_INFINITY,
                    ease: 'easeInOut',
                  }}
                  className={`block rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-[12.5px] whitespace-nowrap text-fg-muted shadow-card ${
                    m.mono ? 'font-mono text-[11.5px]' : ''
                  }`}
                >
                  {m.text}
                </motion.span>
              </motion.div>
            ))}

            {SHEEP.map((s, i) => (
              <Sheep key={s.name} sheep={s} gather={gather} mood={mood} index={i} />
            ))}

            {/* Shep runs in */}
            <motion.div
              style={{ x: shepX, opacity: shepIn }}
              className="absolute bottom-[-4%] left-[2%] w-[26%]"
            >
              <Shep size={200} pose={mood === 'done' ? 'wave' : 'sit'} className="h-auto w-full" />
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Sheep({
  sheep,
  gather,
  mood,
  index,
}: {
  sheep: (typeof SHEEP)[number]
  gather: MotionValue<number>
  mood: Mood
  index: number
}) {
  const [fx, fy, fr] = sheep.from
  const [tx, ty] = sheep.to
  const left = useTransform(gather, [0, 1], [`${fx}%`, `${tx}%`])
  const top = useTransform(gather, [0, 1], [`${fy}%`, `${ty}%`])
  const rotate = useTransform(gather, [0, 1], [fr, 0])
  const label = useTransform(gather, [0.7, 1], [0, 1])
  const lost = useTransform(gather, [0, 0.35], [1, 0])
  return (
    <motion.div
      style={{ left, top, rotate }}
      className="absolute flex -translate-y-1/2 items-center gap-2"
      data-sheep={sheep.name}
    >
      <motion.span
        style={{ opacity: lost }}
        className="absolute -top-7 left-[38%] grid size-8 place-items-center rounded-full rounded-bl-sm border border-line-strong bg-surface font-display text-[20px] text-brand shadow-card"
      >
        ?
      </motion.span>
      <Bleep
        size={104}
        color={sheep.color}
        mood={mood}
        hop={mood === 'working'}
        delay={index * 0.2}
        className="h-auto w-[clamp(60px,7.5vw,104px)] flex-none"
      />
      <motion.div style={{ opacity: label }} className="min-w-0 max-sm:hidden">
        <div className="text-[13px] font-semibold">{sheep.name}</div>
        <div className="text-[11.5px] text-fg-subtle">{sheep.role}</div>
      </motion.div>
    </motion.div>
  )
}

function Edge({
  to,
  progress,
  working,
}: {
  to: readonly [number, number]
  progress: MotionValue<number>
  working: boolean
}) {
  const [x, y] = to
  const d = `M${HUB.x} ${HUB.y} C ${HUB.x + 12} ${HUB.y}, ${x - 12} ${y}, ${x} ${y}`
  return (
    <>
      <motion.path
        d={d}
        fill="none"
        stroke={working ? '#e8590c' : 'rgb(28 25 23 / 0.28)'}
        strokeWidth={working ? 2.2 : 1.6}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        style={{ pathLength: progress }}
      />
      {working && (
        <path
          d={d}
          fill="none"
          stroke="#fff"
          strokeWidth={2.2}
          strokeDasharray="3 9"
          vectorEffect="non-scaling-stroke"
          className="animate-[dash_0.8s_linear_infinite]"
        />
      )}
    </>
  )
}
