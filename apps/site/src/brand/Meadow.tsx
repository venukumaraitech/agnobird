/**
 * The hero's illustration: a meadow at golden hour. Shep waves from the front hill while the
 * flock works on the slopes, each sheep an agent cycling through a real run (thinking, calling a
 * tool, done). Hills drift apart as the page scrolls; clouds float by.
 */
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useRef } from 'react'
import { Bleep, type Mood } from './Bleep'
import { useTimeline } from './motion'
import { Shep } from './Shep'

interface Sheep {
  name: string
  color: string
  /** Position of the sheep's feet, in % of the meadow. */
  x: number
  y: number
  size: number
  /** What it shows at each step of the loop. */
  script: Array<[Mood, string]>
  hideOnPhone?: boolean
}

const W = (t: string): [Mood, string] => ['working', t]
const D = (t: string): [Mood, string] => ['done', t]
const I: [Mood, string] = ['idle', '']

const FLOCK: Sheep[] = [
  {
    name: 'Scout',
    color: '#e8590c',
    x: 47,
    y: 72,
    size: 118,
    script: [W('Thinking…'), W('search_web'), D('Done · 1.8s'), D('Done · 1.8s'), I, I],
  },
  {
    name: 'Analyst',
    color: '#4f46e5',
    x: 66,
    y: 60,
    size: 96,
    script: [I, W('Thinking…'), W('get_prices'), D('Done · 2.4s'), D('Done · 2.4s'), I],
  },
  {
    name: 'Writer',
    color: '#0f8a7e',
    x: 83,
    y: 76,
    size: 128,
    script: [I, I, W('Thinking…'), W('outline'), D('Done · 1.2s'), D('Done · 1.2s')],
  },
  {
    name: 'Critic',
    color: '#7c3aed',
    x: 93,
    y: 52,
    size: 72,
    script: [I, I, I, W('Reviewing…'), D('Approved'), I],
    hideOnPhone: true,
  },
]

const STEPS = 6

export function Meadow() {
  const ref = useRef<HTMLDivElement>(null)
  const still = useReducedMotion() ?? false
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const back = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [-30, 40])
  const mid = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [-10, 20])
  const step = useTimeline(STEPS, 1600, true, 4)

  return (
    <div
      ref={ref}
      className="relative h-[clamp(340px,40vw,560px)] w-full overflow-hidden"
      aria-hidden="true"
    >
      {/* Sun with slowly turning rays */}
      <div className="absolute top-[6%] left-[62%] size-[clamp(120px,14vw,200px)]">
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 200 200"
          className="size-full"
          animate={still ? undefined : { rotate: 360 }}
          transition={{ duration: 80, repeat: Number.POSITIVE_INFINITY, ease: 'linear' }}
        >
          {Array.from({ length: 12 }, (_, i) => (
            <rect
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed rays
              key={i}
              x="96"
              y="0"
              width="8"
              height="34"
              rx="4"
              fill="#ffb26b"
              opacity="0.45"
              transform={`rotate(${i * 30} 100 100)`}
            />
          ))}
          <circle cx="100" cy="100" r="54" fill="#ffc58a" />
          <circle cx="100" cy="100" r="44" fill="#ffd3a3" />
        </motion.svg>
      </div>

      {/* Clouds */}
      {[
        { top: '10%', w: 150, dur: 70, delay: -10 },
        { top: '24%', w: 100, dur: 90, delay: -50 },
        { top: '4%', w: 120, dur: 110, delay: -80 },
      ].map((c) => (
        <motion.div
          key={c.top}
          className="absolute"
          style={{ top: c.top, width: c.w }}
          initial={{ left: '30%' }}
          animate={still ? undefined : { left: ['-15%', '110%'] }}
          transition={{
            duration: c.dur,
            delay: c.delay,
            repeat: Number.POSITIVE_INFINITY,
            ease: 'linear',
          }}
        >
          <svg aria-hidden="true" viewBox="0 0 120 50" className="w-full">
            <path
              d="M14 44c-10 0-14-10-6-16 0-12 14-16 22-8 4-14 26-18 34-4 10-6 24 0 22 12 12 0 16 16 2 16Z"
              fill="#fff"
              opacity="0.92"
            />
          </svg>
        </motion.div>
      ))}

      {/* Hills, back to front */}
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 1440 560"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 size-full"
        style={{ y: back }}
      >
        <path
          d="M0 330C180 250 360 240 560 300s380 40 560-40 260-50 320-30V560H0Z"
          fill="#d6e8c6"
        />
      </motion.svg>
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 1440 560"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 size-full"
        style={{ y: mid }}
      >
        <path d="M0 400c220-90 420-80 640-30s480 40 800-70V560H0Z" fill="#b5d7a3" />
        {/* Little fence along the ridge */}
        <g stroke="#b9875f" strokeWidth="5" strokeLinecap="round">
          {[1060, 1110, 1160, 1210].map((x, i) => (
            <path key={x} d={`M${x} ${368 - i * 9}v-34`} />
          ))}
          <path d="M1054 352l162-36M1054 368l162-36" />
        </g>
      </motion.svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 560"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 size-full"
      >
        <path d="M0 470c160-120 360-140 520-80s300 80 520 40 300-20 400 10V560H0Z" fill="#94c587" />
        <path d="M0 470c160-120 360-140 520-80" stroke="#a9d39b" strokeWidth="6" fill="none" />
        {/* Grass tufts and flowers */}
        <g stroke="#6fa968" strokeWidth="4" strokeLinecap="round" fill="none">
          {[90, 300, 610, 820, 1010, 1300].map((x) => (
            <path key={x} d={`M${x} 520l-6-16M${x} 520v-20M${x} 520l6-16`} />
          ))}
        </g>
        {[
          [180, 500, '#fff'],
          [420, 470, '#ffd166'],
          [700, 520, '#fff'],
          [940, 490, '#f9a8d4'],
          [1180, 510, '#ffd166'],
          [1380, 530, '#fff'],
        ].map(([x, y, c]) => (
          <g key={`${x}`}>
            <circle cx={x} cy={y} r="7" fill={c as string} />
            <circle cx={x} cy={y} r="2.6" fill="#f59e0b" />
          </g>
        ))}
      </svg>

      {/* The flock */}
      {FLOCK.map((s, i) => {
        const [mood, text] = s.script[step] ?? I
        return (
          <div
            key={s.name}
            className={`absolute flex -translate-x-1/2 -translate-y-full flex-col items-center ${
              s.hideOnPhone ? 'max-md:hidden' : ''
            }`}
            style={{ left: `${s.x}%`, top: `${s.y}%` }}
          >
            <Tag name={s.name} mood={mood} text={text} color={s.color} />
            <div style={{ width: `clamp(${s.size * 0.55}px, ${s.size / 14}vw, ${s.size}px)` }}>
              <Bleep
                size={s.size}
                color={s.color}
                mood={mood}
                hop={mood === 'working'}
                delay={i * 0.15}
                className="h-auto w-full"
              />
            </div>
          </div>
        )
      })}

      {/* Shep on the front hill */}
      <motion.div
        className="absolute bottom-[16%] left-[17%] w-[clamp(130px,16vw,236px)] -translate-x-1/2 max-md:bottom-[8%] max-md:left-[18%]"
        initial={still ? false : { y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 110, damping: 13, delay: 0.6 }}
      >
        <Shep size={250} pose="wave" className="h-auto w-full" />
      </motion.div>
    </div>
  )
}

function Tag({
  name,
  mood,
  text,
  color,
}: {
  name: string
  mood: Mood
  text: string
  color: string
}) {
  return (
    <div className="mb-1.5 flex h-7 items-center gap-1.5 rounded-full border border-line bg-surface/95 py-1 pr-2.5 pl-1.5 text-[12px] font-medium whitespace-nowrap shadow-card max-sm:scale-90">
      <span className="size-4 rounded-full" style={{ background: color }} />
      <span className="font-semibold">{name}</span>
      {mood !== 'idle' && (
        <motion.span
          key={text}
          initial={{ opacity: 0, x: -4 }}
          animate={{ opacity: 1, x: 0 }}
          className={`inline-flex items-center gap-1 ${mood === 'done' ? 'text-[#15803d]' : 'text-fg-muted'}`}
        >
          {mood === 'working' ? (
            <span className="size-2.5 animate-spin rounded-full border-[1.5px] border-current/30 border-t-current" />
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              width="12"
              height="12"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
          )}
          <span className={text.includes('_') ? 'font-mono text-[11px]' : undefined}>{text}</span>
        </motion.span>
      )}
    </div>
  )
}
