/**
 * A Bleep: one of Shep's flock. Each sheep is an agent, with a screen for a face and an antenna
 * in its kind's color. Original artwork, drawn in SVG and animated with motion.
 */
import { motion, useReducedMotion } from 'motion/react'

const WOOL = '#fffdf8'
const WOOL_LINE = 'rgb(28 25 23 / 0.16)'
const INK = '#1c1917'

/** Wool as overlapping puffs; drawn twice so only the outer edge gets a line. */
const PUFFS: Array<[number, number, number]> = [
  [22, 48, 12],
  [30, 34, 14],
  [50, 27, 16],
  [70, 34, 14],
  [78, 48, 12],
  [32, 60, 13],
  [50, 63, 13],
  [68, 60, 13],
  [50, 46, 22],
]

export function Bleep({
  size = 96,
  color = '#e8590c',
  hop = true,
  delay = 0,
  className,
}: {
  size?: number
  /** Eyes and antenna: the kind's color. */
  color?: string
  hop?: boolean
  delay?: number
  className?: string
}) {
  const still = (useReducedMotion() ?? false) || !hop
  const forever = { repeat: Number.POSITIVE_INFINITY, delay }

  return (
    <motion.svg
      viewBox="0 0 100 92"
      width={size}
      height={(size * 92) / 100}
      className={className}
      role="img"
      aria-label="A Bleep, one of Shep's agents"
      style={{ overflow: 'visible' }}
      animate={still ? undefined : { y: [0, -10, 0, 0], scaleY: [1, 1.04, 0.94, 1] }}
      transition={
        still
          ? undefined
          : { duration: 1.2, times: [0, 0.35, 0.6, 1], ease: 'easeInOut', ...forever }
      }
    >
      <ellipse cx="50" cy="88" rx="26" ry="3.5" fill={INK} opacity="0.08" />
      {/* Legs */}
      {[36, 45, 55, 64].map((x) => (
        <rect key={x} x={x - 2.5} y="68" width="5" height="14" rx="2.5" fill={INK} />
      ))}
      {/* Ears, behind the wool */}
      <ellipse cx="17" cy="38" rx="9" ry="4.5" fill="#57534e" transform="rotate(-28 17 38)" />
      <ellipse cx="83" cy="38" rx="9" ry="4.5" fill="#57534e" transform="rotate(28 83 38)" />
      {/* Wool */}
      <g fill={WOOL_LINE}>
        {PUFFS.map(([x, y, r]) => (
          <circle key={`o${x}${y}`} cx={x} cy={y} r={r + 1.75} />
        ))}
      </g>
      <g fill={WOOL}>
        {PUFFS.map(([x, y, r]) => (
          <circle key={`i${x}${y}`} cx={x} cy={y} r={r} />
        ))}
      </g>
      {/* Antenna */}
      <path d="M50 11V4" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      <motion.circle
        cx="50"
        cy="3.5"
        r="3.5"
        fill={color}
        animate={still ? undefined : { opacity: [1, 0.35, 1] }}
        transition={still ? undefined : { duration: 1.6, ...forever }}
      />
      {/* Face screen */}
      <rect x="32" y="34" width="36" height="25" rx="9" fill={INK} />
      <motion.g
        style={{ originY: '46.5px' }}
        animate={still ? undefined : { scaleY: [1, 1, 0.15, 1] }}
        transition={still ? undefined : { duration: 3.4, times: [0, 0.9, 0.94, 1], ...forever }}
      >
        <rect x="40.5" y="42" width="6" height="9" rx="3" fill={color} />
        <rect x="53.5" y="42" width="6" height="9" rx="3" fill={color} />
      </motion.g>
    </motion.svg>
  )
}
