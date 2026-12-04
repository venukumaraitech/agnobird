import { Check, MessageSquare, Play } from '@shepherd/icons'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { type ReactNode, useRef } from 'react'
import { LiveDemo } from '../brand/LiveDemo'
import { Reveal } from '../brand/motion'
import { Shep } from '../brand/Shep'
import { asset, Chapter, Code, Wrap } from '../ui'

/** Chapter III: what you draw is the Python you'd write by hand. */
export function CodeChapter() {
  return (
    <section id="code" className="py-36 max-md:py-24">
      <Wrap>
        <Reveal className="grid grid-cols-[7fr_5fr] items-end gap-16 max-lg:grid-cols-1 max-lg:gap-6">
          <Chapter
            n={3}
            label="Every sheep knows its job"
            title={
              <>
                Draw it on the left. <em>Read it on the right.</em>
              </>
            }
          />
          <p className="pb-2 text-[18px] leading-[1.6] text-fg-muted">
            Every change on the canvas is the Agno you'd write by hand: no wrapper, no runtime, no
            lock-in. Templates are checked with <Code>ruff</Code> and a clean install of real Agno,
            so if you stop using Shepherd tomorrow, every line still runs.
          </p>
        </Reveal>
        <Reveal delay={0.1} className="mt-16">
          <LiveDemo />
        </Reveal>
      </Wrap>
    </section>
  )
}

const RUN_POINTS: Array<[typeof Play, string, ReactNode]> = [
  [
    Play,
    'One button',
    <>
      Shepherd installs what the project needs with <Code>uv</Code> and starts it on your computer.
    </>,
  ],
  [
    MessageSquare,
    'Talk to it',
    'A chat opens beside the canvas. Answers stream in, with every tool call shown.',
  ],
  [
    Check,
    'Watch the flock',
    'Nodes light up as each agent, team member or workflow step works, and show how long it took.',
  ],
]

/** Chapter IV: run it and watch the canvas come alive. The window tilts up into view. */
export function RunChapter() {
  const ref = useRef<HTMLDivElement>(null)
  const still = useReducedMotion() ?? false
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'center center'] })
  const rotateX = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [22, 0])
  const scale = useTransform(scrollYProgress, [0, 1], still ? [1, 1] : [0.9, 1])
  const y = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [60, 0])

  return (
    <section className="relative overflow-hidden bg-[linear-gradient(180deg,transparent,#fdf0e2_40%,transparent)] py-36 max-md:py-24">
      <Wrap>
        <Reveal>
          <Chapter
            n={4}
            center
            label="Out to pasture"
            title={
              <>
                Press run. <em>Watch them work.</em>
              </>
            }
          >
            Your flock runs on your own machine, and the canvas shows you exactly who is doing what,
            as it happens.
          </Chapter>
        </Reveal>
        <div ref={ref} className="relative mx-auto mt-18 max-w-280 [perspective:1600px]">
          <motion.figure
            style={{ rotateX, scale, y, transformOrigin: 'center bottom' }}
            className="m-0 overflow-hidden rounded-[20px] border border-line-strong bg-surface shadow-[0_40px_120px_-40px_rgb(28_25_23/0.45)]"
          >
            <div className="flex h-9 items-center gap-1.75 border-b border-line bg-raised px-4">
              {[0, 1, 2].map((i) => (
                <i key={i} className="size-2.75 rounded-full bg-[#e7e0d8]" />
              ))}
              <span className="mx-auto pr-12 text-[12px] text-fg-subtle">
                Investment research team · Running
              </span>
            </div>
            <img
              className="block h-auto w-full"
              src={asset('assets/img/hero-live.webp')}
              width={2400}
              height={1500}
              loading="lazy"
              alt="Shepherd running a research team: the team node is delegating, its researcher is thinking, and the chat shows the member at work"
            />
          </motion.figure>
          <div className="absolute -right-10 -bottom-12 w-[clamp(110px,12vw,160px)] max-xl:right-2 max-md:hidden">
            <Shep size={170} pose="sit" className="h-auto w-full" />
          </div>
          <span className="absolute top-[-18px] left-[6%] inline-flex items-center gap-2 rounded-full bg-brand px-3.5 py-2 text-[13px] font-medium text-white shadow-[0_10px_30px_-10px_rgb(232_89_12/0.7)]">
            <span className="size-3 animate-spin rounded-full border-2 border-white/35 border-t-white" />
            Web Researcher is working
          </span>
        </div>
        <div className="mx-auto mt-16 grid max-w-280 grid-cols-3 gap-10 max-md:grid-cols-1 max-md:gap-7">
          {RUN_POINTS.map(([Glyph, title, body], i) => (
            <Reveal key={title} delay={i * 0.08}>
              <span className="grid size-10 place-items-center rounded-full border border-brand-line bg-brand-soft text-brand-strong">
                <Glyph size={18} />
              </span>
              <h3 className="mt-4 text-[17px] font-semibold tracking-[-0.01em]">{title}</h3>
              <p className="mt-1.5 text-[15.5px] leading-[1.6] text-fg-muted">{body}</p>
            </Reveal>
          ))}
        </div>
      </Wrap>
    </section>
  )
}
