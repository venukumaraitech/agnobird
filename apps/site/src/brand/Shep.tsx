/**
 * Shep, Shepherd's mascot: a sheepdog who herds your agents. Original artwork, drawn in SVG and
 * animated with motion. Idle: tail wags, ears twitch, eyes blink. `wave` lifts a paw.
 */
import { motion, useReducedMotion } from 'motion/react'

const EMBER = '#e8590c'
const EMBER_DEEP = '#b9440a'
const EAR = '#8a3410'
const CREAM = '#fff4e6'
const INK = '#1c1917'

export function Shep({
  size = 160,
  wave = false,
  className,
}: {
  size?: number
  wave?: boolean
  className?: string
}) {
  const still = useReducedMotion() ?? false
  const loop = (duration: number, delay = 0) =>
    still
      ? { duration: 0 }
      : { duration, delay, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' as const }

  return (
    <svg
      viewBox="0 0 160 168"
      width={size}
      height={(size * 168) / 160}
      className={className}
      role="img"
      aria-label="Shep the sheepdog"
    >
      <ellipse cx="80" cy="160" rx="48" ry="6" fill={INK} opacity="0.08" />

      {/* Tail */}
      <motion.path
        d="M112 128c14-4 24-16 26-34"
        stroke={EMBER}
        strokeWidth="13"
        strokeLinecap="round"
        fill="none"
        style={{ originX: '112px', originY: '128px' }}
        animate={still ? undefined : { rotate: [0, 16, -6, 16, 0] }}
        transition={loop(1.1)}
      />
      <motion.circle
        cx="138"
        cy="94"
        r="6.5"
        fill={CREAM}
        style={{ originX: '112px', originY: '128px' }}
        animate={still ? undefined : { rotate: [0, 16, -6, 16, 0] }}
        transition={loop(1.1)}
      />

      {/* Body */}
      <ellipse cx="80" cy="124" rx="40" ry="33" fill={EMBER} />
      <ellipse cx="80" cy="128" rx="21" ry="25" fill={CREAM} />

      {/* Paws: the right one waves */}
      <ellipse cx="96" cy="153" rx="11" ry="6.5" fill={CREAM} />
      {wave ? (
        <motion.g
          style={{ originX: '60px', originY: '128px' }}
          animate={still ? undefined : { rotate: [0, 24, 6, 24, 0] }}
          transition={loop(1.4)}
        >
          <path
            d="M60 128c-6-8-13-17-17-26"
            stroke={EMBER}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <circle cx="42" cy="100" r="7.5" fill={CREAM} />
        </motion.g>
      ) : (
        <ellipse cx="64" cy="153" rx="11" ry="6.5" fill={CREAM} />
      )}

      {/* Collar and tag */}
      <path
        d="M52 100c16 9 40 9 56 0"
        stroke={INK}
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
      <motion.g
        style={{ originX: '80px', originY: '106px' }}
        animate={still ? undefined : { rotate: [0, 10, -10, 0] }}
        transition={loop(2.2, 0.4)}
      >
        <circle cx="80" cy="111" r="5.5" fill="#fbbf24" stroke={INK} strokeWidth="1.5" />
      </motion.g>

      {/* Head */}
      <motion.g
        style={{ originX: '80px', originY: '96px' }}
        animate={still ? undefined : { rotate: [0, -3, 0, 3, 0] }}
        transition={loop(4)}
      >
        {/* Ears */}
        <motion.path
          d="M53 42C36 36 28 58 37 76c7-6 13-15 18-26Z"
          fill={EAR}
          style={{ originX: '53px', originY: '44px' }}
          animate={still ? undefined : { rotate: [0, -10, 0, 0, 0] }}
          transition={loop(3.2, 0.6)}
        />
        <motion.path
          d="M107 42c17-6 25 16 16 34-7-6-13-15-18-26Z"
          fill={EAR}
          style={{ originX: '107px', originY: '44px' }}
          animate={still ? undefined : { rotate: [0, 0, 0, 10, 0] }}
          transition={loop(3.2, 0.6)}
        />
        <circle cx="80" cy="66" r="36" fill={EMBER} />
        {/* Cream blaze and muzzle */}
        <path d="M76.5 33.5Q80 31.5 83.5 33.5L88 66H72Z" fill={CREAM} />
        <ellipse cx="80" cy="81" rx="21" ry="15.5" fill={CREAM} />
        {/* Cheeks */}
        <ellipse cx="57" cy="78" rx="6" ry="3.5" fill={EMBER_DEEP} opacity="0.35" />
        <ellipse cx="103" cy="78" rx="6" ry="3.5" fill={EMBER_DEEP} opacity="0.35" />
        {/* Eyes */}
        <motion.g
          style={{ originY: '62px' }}
          animate={still ? undefined : { scaleY: [1, 1, 0.1, 1, 1] }}
          transition={
            still
              ? { duration: 0 }
              : { duration: 4, times: [0, 0.9, 0.93, 0.96, 1], repeat: Number.POSITIVE_INFINITY }
          }
        >
          <circle cx="65" cy="62" r="5.2" fill={INK} />
          <circle cx="95" cy="62" r="5.2" fill={INK} />
          <circle cx="66.8" cy="60.2" r="1.7" fill="#fff" />
          <circle cx="96.8" cy="60.2" r="1.7" fill="#fff" />
        </motion.g>
        {/* Nose and smile */}
        <ellipse cx="80" cy="74.5" rx="6.5" ry="4.6" fill={INK} />
        <path
          d="M80 79v4M80 83c-2.5 3.5-7 3.5-9.5 1M80 83c2.5 3.5 7 3.5 9.5 1"
          stroke={INK}
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M76.5 87.5c1 4 6 4 7 0" fill="#f472b6" />
      </motion.g>
    </svg>
  )
}
