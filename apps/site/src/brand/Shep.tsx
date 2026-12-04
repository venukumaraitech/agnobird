/**
 * Shep, Shepherd's mascot: a sheepdog who herds your agents. Original artwork, drawn in SVG and
 * animated with motion. Poses: `sit` (idle: tail wags, ears flick, blinks), `wave` (a paw up) and
 * `sleep` (curled, breathing, with floating z's).
 */
import { SHEP, ShepEarLeft, ShepEarRight, ShepEyes, ShepFace, ShepMuzzle } from '@shepherd/icons'
import { motion } from 'motion/react'
import { settle, useLive } from './motion'

const { out: OUT, coat: COAT, coatDeep: COAT_DEEP, coatLight: COAT_LIGHT, cream: CREAM } = SHEP
const { creamShade: CREAM_SHADE, ear: EAR, eye: EYE, bandana: BANDANA } = SHEP

type Pose = 'sit' | 'wave' | 'sleep'

export function Shep({
  size = 200,
  pose = 'sit',
  className,
}: {
  size?: number
  pose?: Pose
  className?: string
}) {
  const [ref, live] = useLive<SVGSVGElement>()
  const still = !live
  const loop = (duration: number, delay = 0, times?: number[]) =>
    still
      ? { duration: 0 }
      : {
          duration,
          delay,
          times,
          repeat: Number.POSITIVE_INFINITY,
          ease: 'easeInOut' as const,
        }
  const anim = <T extends object>(v: T) => (still ? settle(v) : v)

  if (pose === 'sleep') return <Sleeping size={size} className={className} />

  return (
    <svg
      ref={ref}
      viewBox="0 0 240 260"
      width={size}
      height={(size * 260) / 240}
      className={className}
      role="img"
      aria-label="Shep the sheepdog"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <ellipse cx="120" cy="250" rx="78" ry="8" fill={OUT} opacity="0.12" />

      {/* Tail, behind everything: a fluffy wagging brush with a cream tip */}
      <motion.g
        style={{ originX: 0, originY: 1 }}
        animate={anim({ rotate: [0, 18, -4, 18, 0] })}
        transition={loop(1.1)}
      >
        <path d="M160 216c30-2 46-26 46-62" stroke={OUT} strokeWidth="26" fill="none" />
        <path d="M160 216c30-2 46-26 46-62" stroke={COAT} strokeWidth="20" fill="none" />
        <path d="M206 168c1-5 0-10 0-14" stroke={CREAM} strokeWidth="20" fill="none" />
        <path
          d="M196 196c6-6 9-13 10-20"
          stroke={COAT_LIGHT}
          strokeWidth="3"
          fill="none"
          opacity="0.7"
        />
      </motion.g>

      {/* Body */}
      <path
        d="M120 140c-40 0-64 34-64 72 0 22 10 32 22 34h84c12-2 22-12 22-34 0-38-24-72-64-72Z"
        fill={COAT}
        stroke={OUT}
        strokeWidth="3.5"
      />
      <path
        d="M150 158c14 12 22 30 24 50"
        stroke={COAT_DEEP}
        strokeWidth="8"
        fill="none"
        opacity="0.35"
      />
      {/* Chest bib, fluffy at the top */}
      <path
        d="M90 156l6 8 6-8 6 9 6-9 6 9 6-9 6 9 6-8 6 8c4 30-2 62-30 84-28-22-34-54-30-93Z"
        fill={CREAM}
        stroke={OUT}
        strokeWidth="3"
      />
      <path d="M110 200c4 8 16 8 20 0" stroke={CREAM_SHADE} strokeWidth="3" fill="none" />
      <path d="M108 218c6 7 18 7 24 0" stroke={CREAM_SHADE} strokeWidth="3" fill="none" />

      {/* Haunches */}
      <path
        d="M58 214c0-20 14-30 30-26 10 3 14 16 10 32-3 14-14 26-30 26-8 0-10-12-10-32Z"
        fill={COAT}
        stroke={OUT}
        strokeWidth="3.5"
      />
      <path
        d="M182 214c0-20-14-30-30-26-10 3-14 16-10 32 3 14 14 26 30 26 8 0 10-12 10-32Z"
        fill={COAT}
        stroke={OUT}
        strokeWidth="3.5"
      />
      <ellipse cx="72" cy="246" rx="16" ry="7" fill={CREAM} stroke={OUT} strokeWidth="3" />
      <ellipse cx="168" cy="246" rx="16" ry="7" fill={CREAM} stroke={OUT} strokeWidth="3" />

      {/* Front legs: the left one waves in the wave pose */}
      <Leg x={136} />
      {pose === 'wave' ? null : <Leg x={104} />}

      {/* Bandana */}
      <path
        d="M78 146c26 16 58 16 84 0l-6 14c-8 18-22 30-36 36-14-6-28-18-36-36Z"
        fill={BANDANA}
        stroke={OUT}
        strokeWidth="3"
      />
      <path
        d="M86 152c22 12 46 12 68 0"
        stroke="#fff"
        strokeWidth="1.8"
        strokeDasharray="3 4"
        fill="none"
        opacity="0.55"
      />
      <circle cx="120" cy="172" r="3" fill={COAT_LIGHT} />
      <circle cx="106" cy="164" r="2.2" fill={COAT_LIGHT} />
      <circle cx="134" cy="164" r="2.2" fill={COAT_LIGHT} />

      {/* Head: tilts gently */}
      <motion.g
        style={{ originX: 0.5, originY: 0.95 }}
        animate={anim({ rotate: [0, -4, 0, 3, 0] })}
        transition={loop(5)}
      >
        {/* Ears flop and flick */}
        <motion.g
          style={{ originX: 0.85, originY: 0.15 }}
          animate={anim({ rotate: [0, -12, 0, 0, 0] })}
          transition={loop(3.4, 0.5, [0, 0.08, 0.2, 0.6, 1])}
        >
          <ShepEarLeft />
        </motion.g>
        <motion.g
          style={{ originX: 0.15, originY: 0.15 }}
          animate={anim({ rotate: [0, 0, 0, 12, 0] })}
          transition={loop(3.4, 0.5, [0, 0.4, 0.6, 0.68, 0.8])}
        >
          <ShepEarRight />
        </motion.g>

        <ShepFace />

        {/* Eyes: big and glossy, blinking */}
        <motion.g
          style={{ originY: 0.5 }}
          animate={anim({ scaleY: [1, 1, 0.08, 1, 1] })}
          transition={loop(4.2, 0, [0, 0.9, 0.93, 0.96, 1])}
        >
          <ShepEyes />
        </motion.g>
        <ShepMuzzle />
      </motion.g>

      {/* The waving paw, in front of everything */}
      {pose === 'wave' && (
        <motion.g
          style={{ originX: 0.95, originY: 0.95 }}
          animate={anim({ rotate: [0, 10, -6, 10, 0] })}
          transition={loop(1.3)}
        >
          <path d="M100 188c-22-4-38-18-48-40" stroke={OUT} strokeWidth="23" fill="none" />
          <path d="M100 188c-22-4-38-18-48-40" stroke={COAT} strokeWidth="17" fill="none" />
          <ellipse cx="48" cy="140" rx="14" ry="15" fill={CREAM} stroke={OUT} strokeWidth="3" />
          <path d="M42 132v6M48 130v7M54 132v6" stroke={CREAM_SHADE} strokeWidth="2.5" />
        </motion.g>
      )}
    </svg>
  )
}

function Leg({ x }: { x: number }) {
  return (
    <g>
      <path d={`M${x} 176v58`} stroke={OUT} strokeWidth="23" fill="none" />
      <path d={`M${x} 176v58`} stroke={COAT} strokeWidth="17" fill="none" />
      <path
        d={`M${x - 13} 240c0-10 6-14 13-14s13 4 13 14c0 4-4 6-13 6s-13-2-13-6Z`}
        fill={CREAM}
        stroke={OUT}
        strokeWidth="3"
      />
      <path d={`M${x - 4} 238v6M${x + 4} 238v6`} stroke={CREAM_SHADE} strokeWidth="2.5" />
    </g>
  )
}

/** Shep asleep: curled up nose to tail, breathing slowly while z's float up. */
function Sleeping({ size, className }: { size: number; className?: string }) {
  const [ref, live] = useLive<SVGSVGElement>()
  const still = !live
  return (
    <svg
      ref={ref}
      viewBox="0 0 260 160"
      width={size}
      height={(size * 160) / 260}
      className={className}
      role="img"
      aria-label="Shep the sheepdog, asleep"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <ellipse cx="130" cy="150" rx="104" ry="8" fill={OUT} opacity="0.12" />
      <motion.g
        style={{ originX: 0.5, originY: 1 }}
        animate={still ? { scaleY: 1 } : { scaleY: [1, 1.035, 1] }}
        transition={
          still
            ? { duration: 0 }
            : { duration: 3.2, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' }
        }
      >
        {/* Curled body */}
        <path
          d="M40 140c-8-40 24-76 86-76 56 0 96 22 96 56 0 12-4 20-12 22H52c-6 0-10-0-12-2Z"
          fill={COAT}
          stroke={OUT}
          strokeWidth="3.5"
        />
        <path
          d="M120 76c40 0 76 14 88 40"
          stroke={COAT_LIGHT}
          strokeWidth="5"
          fill="none"
          opacity="0.7"
        />
        {/* Tail wrapped around the front */}
        <path d="M206 132c-10 10-40 12-74 10" stroke={OUT} strokeWidth="24" fill="none" />
        <path d="M206 132c-10 10-40 12-74 10" stroke={COAT} strokeWidth="18" fill="none" />
        <path d="M140 142c-6 0-10 0-12 0" stroke={CREAM} strokeWidth="18" fill="none" />
        {/* Front paws */}
        <ellipse cx="100" cy="142" rx="18" ry="8" fill={CREAM} stroke={OUT} strokeWidth="3" />
        {/* Head resting on the paws */}
        <path
          d="M30 116c0-26 20-42 44-42s42 16 42 40c0 20-18 32-42 32s-44-10-44-30Z"
          fill={COAT}
          stroke={OUT}
          strokeWidth="3.5"
        />
        <path
          d="M66 76c-22-6-40 10-36 38 2 8 12 8 16 0 6-12 12-26 20-38Z"
          fill={EAR}
          stroke={OUT}
          strokeWidth="3.5"
        />
        <path
          d="M64 82c4-2 8-2 12 0l4 26c14 4 22 10 22 18 0 10-12 16-28 16s-30-6-30-16c0-8 8-14 22-18Z"
          fill={CREAM}
          stroke={OUT}
          strokeWidth="3"
        />
        {/* Closed eyes, nose */}
        <path
          d="M52 108c4 4 10 4 14 0M84 108c4 4 10 4 14 0"
          stroke={EYE}
          strokeWidth="3.5"
          fill="none"
        />
        <ellipse cx="76" cy="124" rx="7" ry="5" fill={EYE} />
        <ellipse cx="48" cy="120" rx="6" ry="3.5" fill="#f9739a" opacity="0.4" />
        <ellipse cx="104" cy="120" rx="6" ry="3.5" fill="#f9739a" opacity="0.4" />
      </motion.g>
      {/* z z z */}
      {[0, 1, 2].map((i) => (
        <motion.text
          key={i}
          x={118 + i * 14}
          y={60 - i * 14}
          fontSize={14 + i * 5}
          fontWeight="700"
          fontFamily="ui-sans-serif, system-ui"
          fill={COAT_DEEP}
          initial={still ? false : { opacity: 0, y: 10 }}
          animate={still ? { opacity: 0.8 } : { opacity: [0, 1, 0], y: [10, -6, -18] }}
          transition={
            still
              ? { duration: 0 }
              : { duration: 3, delay: i * 0.9, repeat: Number.POSITIVE_INFINITY }
          }
        >
          z
        </motion.text>
      ))}
    </svg>
  )
}
