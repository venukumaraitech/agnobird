/**
 * A Bleep: one of Shep's flock. Each sheep is an agent, with a screen for eyes, an antenna and a
 * bell in its kind's color. Original artwork, drawn in SVG and animated with motion.
 *
 * Moods: `idle` (blinks, breathes), `working` (eyes scan, antenna pulses fast) and `done` (happy
 * eyes). `hop` adds a little bounce.
 */
import { motion } from 'motion/react'
import { useId } from 'react'
import { settle, useLive } from './motion'

const OUT = '#2a211c'
const WOOL = '#fffdf9'
const WOOL_SHADE = '#efe6dc'
const WOOL_CURL = '#e2d6c8'
const FACE = '#3a322d'
const FACE_LIGHT = '#544a44'
const SCREEN = '#15110f'
const LEG = '#3a322d'

/** The fleece: a big centre puff ringed by smaller ones. */
const FLEECE: Array<[number, number, number]> = [
  [46, 96, 21],
  [52, 70, 21],
  [70, 54, 21],
  [92, 48, 22],
  [114, 54, 21],
  [132, 70, 21],
  [138, 96, 21],
  [128, 118, 21],
  [106, 128, 21],
  [78, 128, 21],
  [54, 118, 21],
  [92, 92, 46],
]
const TUFT: Array<[number, number, number]> = [
  [78, 70, 11],
  [92, 64, 12],
  [106, 70, 11],
]

export type Mood = 'idle' | 'working' | 'done'

/** What a sheep wears to show its job: one per building block on the site. */
export type Gear = 'headset' | 'cap' | 'hardhat' | 'goggles' | 'grad' | 'shield'

export function Bleep({
  size = 120,
  color = '#e8590c',
  mood = 'idle',
  gear,
  hop = false,
  delay = 0,
  className,
  label,
}: {
  size?: number
  /** Eyes, antenna and bell: the kind's color. */
  color?: string
  mood?: Mood
  hop?: boolean
  delay?: number
  className?: string
  /** Accessible name; decorative when left out. */
  label?: string
  gear?: Gear
}) {
  const [ref, live] = useLive<SVGSVGElement>()
  const still = !live
  const clip = useId()
  const forever = (duration: number, extra: object = {}) =>
    still
      ? { duration: 0 }
      : { duration, delay, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' as const, ...extra }
  const anim = <T extends object>(v: T) => (still ? settle(v) : v)
  const working = mood === 'working'

  return (
    <motion.svg
      ref={ref}
      viewBox="0 0 184 170"
      width={size}
      height={(size * 170) / 184}
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      strokeLinejoin="round"
      strokeLinecap="round"
      style={{ overflow: 'visible' }}
      animate={anim(hop ? { y: [0, -10, 0, 0] } : { y: 0 })}
      transition={hop ? forever(0.9, { times: [0, 0.3, 0.6, 1] }) : { duration: 0.3 }}
    >
      <defs>
        <clipPath id={clip}>
          {FLEECE.map(([x, y, r]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
          ))}
        </clipPath>
        <linearGradient id={`${clip}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.45" stopColor={WOOL} stopOpacity="0" />
          <stop offset="1" stopColor={WOOL_SHADE} />
        </linearGradient>
      </defs>
      <ellipse cx="92" cy="160" rx="62" ry="7" fill={OUT} opacity="0.12" />

      {/* Legs */}
      {[62, 82, 102, 122].map((x, i) => (
        <g key={x} opacity={i === 1 || i === 2 ? 1 : 0.9}>
          <path d={`M${x} 130v22`} stroke={OUT} strokeWidth="14" />
          <path d={`M${x} 130v22`} stroke={i === 0 || i === 3 ? '#2f2824' : LEG} strokeWidth="9" />
          <path d={`M${x - 6} 153h12`} stroke={OUT} strokeWidth="5" />
        </g>
      ))}

      {/* Fleece breathes */}
      <motion.g
        style={{ originX: 0.5, originY: 1 }}
        animate={anim({ scale: [1, 1.025, 1] })}
        transition={forever(3)}
      >
        <g>
          {FLEECE.map(([x, y, r]) => (
            <circle
              key={`o${x}-${y}`}
              cx={x}
              cy={y}
              r={r}
              fill={OUT}
              stroke={OUT}
              strokeWidth="7"
            />
          ))}
          {FLEECE.map(([x, y, r]) => (
            <circle key={`f${x}-${y}`} cx={x} cy={y} r={r} fill={WOOL} />
          ))}
        </g>
        <g clipPath={`url(#${clip})`}>
          <rect x="20" y="26" width="144" height="126" fill={`url(#${clip}g)`} />
          <path
            d="M44 84c4-6 10-6 14 0M118 46c4-6 10-6 14 0M138 84c4-6 10-6 14 0M60 122c4-6 10-6 14 0M116 124c4-6 10-6 14 0"
            stroke={WOOL_CURL}
            strokeWidth="3"
            fill="none"
          />
          <path d="M58 60c8-8 18-12 28-12" stroke="#fff" strokeWidth="6" fill="none" />
        </g>
      </motion.g>

      {/* Ears */}
      <motion.g
        style={{ originX: 1, originY: 0.4 }}
        animate={anim({ rotate: [0, 0, -16, 0, 0] })}
        transition={forever(3.6, { times: [0, 0.6, 0.66, 0.74, 1] })}
      >
        <path
          d="M68 96c-12-4-26 0-32 10 10 6 24 6 34-2Z"
          fill={FACE}
          stroke={OUT}
          strokeWidth="3.5"
        />
        <path d="M62 100c-7-1-14 1-18 5 6 2 12 2 18-1Z" fill="#f7a8b8" />
      </motion.g>
      <motion.g
        style={{ originX: 0, originY: 0.4 }}
        animate={anim({ rotate: [0, 0, 16, 0, 0] })}
        transition={forever(3.6, { times: [0, 0.62, 0.68, 0.76, 1] })}
      >
        <path
          d="M116 96c12-4 26 0 32 10-10 6-24 6-34-2Z"
          fill={FACE}
          stroke={OUT}
          strokeWidth="3.5"
        />
        <path d="M122 100c7-1 14 1 18 5-6 2-12 2-18-1Z" fill="#f7a8b8" />
      </motion.g>

      {/* Face */}
      <path
        d="M92 70c18 0 28 14 28 32 0 20-12 34-28 34s-28-14-28-34c0-18 10-32 28-32Z"
        fill={FACE}
        stroke={OUT}
        strokeWidth="3.5"
      />
      <path d="M74 92c2-8 8-14 16-15" stroke={FACE_LIGHT} strokeWidth="4" fill="none" />

      {/* Screen with eyes in the kind's color */}
      <rect
        x="70"
        y="92"
        width="44"
        height="24"
        rx="12"
        fill={SCREEN}
        stroke={color}
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      <rect x="73" y="94" width="38" height="8" rx="4" fill="#fff" opacity="0.06" />
      {mood === 'done' ? (
        <g stroke={color} strokeWidth="4" fill="none">
          <path d="M79 108c2-6 8-6 10 0M95 108c2-6 8-6 10 0" />
        </g>
      ) : (
        <motion.g
          animate={working ? anim({ x: [-4, 4, -4] }) : anim({ scaleY: [1, 1, 0.1, 1, 1], x: 0 })}
          style={{ originY: 0.5 }}
          transition={working ? forever(1.2) : forever(4.4, { times: [0, 0.88, 0.91, 0.94, 1] })}
        >
          <circle cx="84" cy="104" r="7" fill={color} opacity="0.3" />
          <circle cx="100" cy="104" r="7" fill={color} opacity="0.3" />
          <rect x="80.5" y="98" width="7" height="12" rx="3.5" fill={color} />
          <rect x="96.5" y="98" width="7" height="12" rx="3.5" fill={color} />
          <rect x="82" y="100" width="2.5" height="4" rx="1.25" fill="#fff" opacity="0.8" />
          <rect x="98" y="100" width="2.5" height="4" rx="1.25" fill="#fff" opacity="0.8" />
        </motion.g>
      )}
      {/* Smile and cheeks */}
      <path d="M86 124c3 3 9 3 12 0" stroke="#d9cec6" strokeWidth="2.5" fill="none" />
      <ellipse cx="74" cy="121" rx="4.5" ry="2.5" fill="#f7a8b8" opacity="0.45" />
      <ellipse cx="110" cy="121" rx="4.5" ry="2.5" fill="#f7a8b8" opacity="0.45" />

      {/* Tuft on top of the head */}
      {TUFT.map(([x, y, r]) => (
        <circle key={`to${x}`} cx={x} cy={y} r={r} fill={OUT} stroke={OUT} strokeWidth="7" />
      ))}
      {TUFT.map(([x, y, r]) => (
        <circle key={`tf${x}`} cx={x} cy={y} r={r} fill={WOOL} />
      ))}

      {gear && gear !== 'shield' && <HeadGear gear={gear} color={color} />}

      {/* Antenna */}
      <path d="M92 54c0-8 4-14 10-18" stroke={OUT} strokeWidth="3.5" fill="none" />
      <motion.circle
        cx="104"
        cy="34"
        r="12"
        fill={color}
        animate={anim({ opacity: working ? [0.15, 0.5, 0.15] : [0.1, 0.3, 0.1] })}
        transition={forever(working ? 0.7 : 2.4)}
      />
      <circle cx="104" cy="34" r="6.5" fill={color} stroke={OUT} strokeWidth="3" />
      <circle cx="102" cy="32" r="2" fill="#fff" opacity="0.8" />

      {/* Bell */}
      <path d="M80 134c8 4 16 4 24 0" stroke={OUT} strokeWidth="3.5" fill="none" />
      <motion.g
        style={{ originX: 0.5, originY: 0 }}
        animate={anim({ rotate: [0, 12, -12, 0] })}
        transition={forever(2.2)}
      >
        <path d="M85 146c0-6 3-9 7-9s7 3 7 9Z" fill={color} stroke={OUT} strokeWidth="3" />
        <circle cx="92" cy="147" r="2" fill={OUT} />
      </motion.g>
      {gear === 'shield' && <Shield color={color} />}
    </motion.svg>
  )
}

const NAVY = '#1f2a44'

/** Hats and headgear, drawn over the tuft; the antenna pokes through. */
function HeadGear({ gear, color }: { gear: Exclude<Gear, 'shield'>; color: string }) {
  switch (gear) {
    case 'headset':
      return (
        <g>
          <path d="M60 100C58 42 126 42 124 100" stroke={OUT} strokeWidth="8" fill="none" />
          <path d="M60 100C58 42 126 42 124 100" stroke="#4b423d" strokeWidth="4" fill="none" />
          <rect
            x="52"
            y="90"
            width="14"
            height="22"
            rx="7"
            fill={color}
            stroke={OUT}
            strokeWidth="3.5"
          />
          <rect
            x="118"
            y="90"
            width="14"
            height="22"
            rx="7"
            fill={color}
            stroke={OUT}
            strokeWidth="3.5"
          />
          <path d="M60 110c2 14 10 18 20 17" stroke={OUT} strokeWidth="3.5" fill="none" />
          <circle cx="82" cy="127" r="4.5" fill={color} stroke={OUT} strokeWidth="3" />
        </g>
      )
    case 'cap':
      return (
        <g>
          <path d="M68 64c0-22 48-22 48 0Z" fill={NAVY} stroke={OUT} strokeWidth="3.5" />
          <rect x="68" y="55" width="48" height="8" fill={color} stroke={OUT} strokeWidth="3" />
          <path
            d="M62 64h60c0 6-10 9-30 9s-30-3-30-9Z"
            fill="#141c30"
            stroke={OUT}
            strokeWidth="3.5"
          />
          <path d="M92 44l2 4h4l-3 3 1 4-4-2-4 2 1-4-3-3h4Z" fill="#ffd166" />
        </g>
      )
    case 'hardhat':
      return (
        <g>
          <path d="M66 66c0-28 52-28 52 0Z" fill="#fbbf24" stroke={OUT} strokeWidth="3.5" />
          <path d="M92 42v22" stroke="#d99a0b" strokeWidth="5" />
          <rect x="70" y="56" width="44" height="5" fill={color} />
          <rect
            x="58"
            y="63"
            width="68"
            height="8"
            rx="4"
            fill="#fbbf24"
            stroke={OUT}
            strokeWidth="3.5"
          />
          <path d="M76 50c3-5 7-8 12-9" stroke="#fff" strokeWidth="3" fill="none" opacity="0.6" />
        </g>
      )
    case 'goggles':
      return (
        <g>
          <path d="M62 76h60" stroke={OUT} strokeWidth="8" />
          <path d="M62 76h60" stroke={color} strokeWidth="4" />
          <circle cx="80" cy="74" r="10" fill="#dbeafe" stroke={OUT} strokeWidth="3.5" />
          <circle cx="104" cy="74" r="10" fill="#dbeafe" stroke={OUT} strokeWidth="3.5" />
          <path
            d="M75 70c1-2 3-3 5-3M99 70c1-2 3-3 5-3"
            stroke="#fff"
            strokeWidth="2.5"
            fill="none"
          />
        </g>
      )
    case 'grad':
      return (
        <g>
          <path d="M74 58v10c12 7 24 7 36 0V58Z" fill={NAVY} stroke={OUT} strokeWidth="3.5" />
          <path d="M54 56l38-15 38 15-38 15Z" fill="#26324f" stroke={OUT} strokeWidth="3.5" />
          <path d="M92 56l26 5 2 16" stroke={color} strokeWidth="3" fill="none" />
          <rect
            x="116"
            y="74"
            width="8"
            height="9"
            rx="2"
            fill={color}
            stroke={OUT}
            strokeWidth="2"
          />
          <circle cx="92" cy="56" r="3.5" fill={color} stroke={OUT} strokeWidth="2" />
        </g>
      )
  }
}

/** A shield held up in front: the guardrail sheep. */
function Shield({ color }: { color: string }) {
  return (
    <g>
      <path
        d="M140 100l18 7v12c0 13-9 19-18 23-9-4-18-10-18-23v-12Z"
        fill={color}
        stroke={OUT}
        strokeWidth="3.5"
      />
      <path d="M140 104l13 5v10c0 9-6 14-13 17Z" fill="#fff" opacity="0.18" />
      <path d="m132 120 6 6 10-11" stroke="#fff" strokeWidth="4" fill="none" />
    </g>
  )
}
