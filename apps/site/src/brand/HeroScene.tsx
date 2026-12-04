/**
 * The hero's motion graphic: Shep watches over a research team. The team node hands work to
 * its flock, each Bleep thinks, calls a tool and finishes, the way Shepherd's canvas shows a
 * real run. Loops while on screen.
 */
import { TeamIcon } from '@shepherd/icons'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Bleep } from './Bleep'
import { Pill, type PillState, useOnScreen, useTimeline } from './motion'
import { Shep } from './Shep'

const MEMBERS = [
  { name: 'Scout', role: 'Searches the web', color: '#e8590c', y: 16, tool: 'search_web' },
  { name: 'Analyst', role: 'Reads the numbers', color: '#4f46e5', y: 44, tool: 'get_prices' },
  { name: 'Writer', role: 'Drafts the answer', color: '#0f8a7e', y: 72, tool: 'outline' },
] as const

/** What each member shows at each step of the loop: [team, scout, analyst, writer]. */
const SCRIPT: PillState[][] = [
  [null, null, null, null],
  [{ kind: 'working', text: 'Thinking…' }, null, null, null],
  [{ kind: 'working', text: 'Delegating…' }, { kind: 'working', text: 'Thinking…' }, null, null],
  [
    { kind: 'working', text: 'Delegating…' },
    { kind: 'tool', text: 'search_web' },
    { kind: 'working', text: 'Thinking…' },
    null,
  ],
  [
    { kind: 'working', text: 'Delegating…' },
    { kind: 'done', text: 'Done · 1.8s' },
    { kind: 'tool', text: 'get_prices' },
    { kind: 'working', text: 'Thinking…' },
  ],
  [
    { kind: 'working', text: 'Thinking…' },
    { kind: 'done', text: 'Done · 1.8s' },
    { kind: 'done', text: 'Done · 2.4s' },
    { kind: 'tool', text: 'outline' },
  ],
  [
    { kind: 'done', text: 'Done · 5.1s' },
    { kind: 'done', text: 'Done · 1.8s' },
    { kind: 'done', text: 'Done · 2.4s' },
    { kind: 'done', text: 'Done · 1.2s' },
  ],
  [
    { kind: 'done', text: 'Done · 5.1s' },
    { kind: 'done', text: 'Done · 1.8s' },
    { kind: 'done', text: 'Done · 2.4s' },
    { kind: 'done', text: 'Done · 1.2s' },
  ],
]

/** Team node's right edge and each member's left edge, in % of the scene. */
const FROM = { x: 37, y: 50 }
const TO_X = 58

export function HeroScene() {
  const [ref, onScreen] = useOnScreen<HTMLDivElement>()
  const step = useTimeline(SCRIPT.length, 1500, onScreen)
  const still = useReducedMotion() ?? false
  const [team, ...members] = SCRIPT[step] as PillState[]
  const working = (s: PillState | undefined) => s?.kind === 'working' || s?.kind === 'tool'
  const fit = useFit()

  return (
    <div
      ref={ref}
      className="bg-dots relative aspect-[16/12] w-full overflow-hidden rounded-[22px] border border-line-strong bg-raised shadow-float"
    >
      <div ref={fit.ref} className="absolute inset-0">
        <div className="absolute top-0 left-0 origin-top-left" style={fit.style}>
          {/* Edges: drawn once on screen, flowing while the member works. */}
          <svg
            className="absolute inset-0 size-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {MEMBERS.map((m, i) => {
              const d = `M${FROM.x} ${FROM.y} C ${FROM.x + 10} ${FROM.y}, ${TO_X - 10} ${m.y + 6}, ${TO_X} ${m.y + 6}`
              const live = working(members[i])
              return (
                <g key={m.name}>
                  <motion.path
                    d={d}
                    fill="none"
                    stroke={live ? '#e8590c' : 'rgb(28 25 23 / 0.22)'}
                    strokeWidth={live ? 2.2 : 1.6}
                    vectorEffect="non-scaling-stroke"
                    strokeLinecap="round"
                    initial={still ? false : { pathLength: 0 }}
                    animate={{ pathLength: onScreen || still ? 1 : 0 }}
                    transition={{ duration: 0.9, delay: 0.25 + i * 0.15, ease: 'easeInOut' }}
                  />
                  {live && !still && (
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
                </g>
              )
            })}
          </svg>

          {/* Team node */}
          <div className="absolute top-1/2 left-[5%] w-[32%] -translate-y-1/2">
            <div className="absolute -top-3.5 right-2">
              <Pill state={team ?? null} />
            </div>
            <div
              className={`rounded-2xl border bg-surface p-3 shadow-card transition-[border-color,box-shadow] duration-300 ${
                working(team)
                  ? 'border-brand shadow-[0_0_0_4px_rgb(232_89_12/0.15)]'
                  : 'border-line-strong'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 flex-none place-items-center rounded-[10px] bg-kind-team text-white">
                  <TeamIcon size={20} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] font-semibold">Research team</span>
                  <span className="block truncate text-[11.5px] text-fg-subtle">
                    Team · Coordinate
                  </span>
                </span>
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2 text-[11.5px] text-fg-subtle">
                Members <span className="font-mono">3</span>
              </div>
            </div>
          </div>

          {/* The flock */}
          {MEMBERS.map((m, i) => (
            <div
              key={m.name}
              className="absolute left-[58%] flex w-[38%] items-center gap-2"
              style={{ top: `${m.y - 6}%` }}
            >
              <Bleep
                size={64}
                color={m.color}
                hop={working(members[i])}
                delay={i * 0.2}
                className="flex-none"
              />
              <div className="min-w-0">
                <div className="mb-1 h-6">
                  <Pill state={members[i] ?? null} />
                </div>
                <div className="truncate text-[13px] font-semibold">{m.name}</div>
                <div className="truncate text-[11.5px] text-fg-subtle">{m.role}</div>
              </div>
            </div>
          ))}

          {/* Shep keeps watch */}
          <motion.div
            className="absolute bottom-[-2%] left-[6%]"
            initial={still ? false : { y: 40, opacity: 0 }}
            animate={onScreen || still ? { y: 0, opacity: 1 } : undefined}
            transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.5 }}
          >
            <Shep size={112} />
          </motion.div>
        </div>
      </div>
    </div>
  )
}

/** The scene is laid out for at least DESIGN_W px; on narrower screens it is scaled down whole. */
const DESIGN_W = 600

function useFit() {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState<number | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => e && setW(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  if (w === null || w >= DESIGN_W) return { ref, style: { width: '100%', height: '100%' } }
  const scale = w / DESIGN_W
  return {
    ref,
    style: { width: DESIGN_W, height: DESIGN_W * 0.75, transform: `scale(${scale})` },
  }
}
