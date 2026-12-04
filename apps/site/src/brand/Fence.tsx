/**
 * Chapter V's motion graphic: at sunset the flock hops the fence home one by one while Shep
 * waves them in. Drawn to sit on the ember download panel.
 */
import { motion, useInView, useReducedMotion } from 'motion/react'
import { useRef } from 'react'
import { Bleep } from './Bleep'
import { Shep } from './Shep'

const FLOCK = ['#e8590c', '#7c3aed', '#0f8a7e', '#2563eb', '#15803d']
const LAP = 9 // seconds for one sheep to cross

export function FenceScene() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { margin: '100px' })
  const still = (useReducedMotion() ?? false) || !inView
  return (
    <div
      ref={ref}
      className="relative h-[clamp(170px,18vw,220px)] w-full overflow-hidden"
      aria-hidden="true"
    >
      {/* Hills */}
      <svg
        viewBox="0 0 1200 260"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full"
        aria-hidden="true"
      >
        <path d="M0 170c200-60 400-60 620-20s420 30 580-20v130H0Z" fill="#fff" opacity="0.08" />
        <path d="M0 214c240-40 520-40 760-10s320 10 440-10v66H0Z" fill="#fff" opacity="0.14" />
      </svg>
      {/* Fence */}
      <svg
        className="absolute bottom-[34px] left-1/2 w-[130px] -translate-x-1/2"
        viewBox="0 0 120 70"
        aria-hidden="true"
      >
        {[14, 60, 106].map((x) => (
          <path
            key={x}
            d={`M${x - 6} 70V12l6-8 6 8v58Z`}
            fill="#ffe2c7"
            stroke="#7a2e0e"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        ))}
        <rect
          x="2"
          y="24"
          width="116"
          height="9"
          rx="3"
          fill="#ffe2c7"
          stroke="#7a2e0e"
          strokeWidth="3"
        />
        <rect
          x="2"
          y="46"
          width="116"
          height="9"
          rx="3"
          fill="#ffe2c7"
          stroke="#7a2e0e"
          strokeWidth="3"
        />
      </svg>
      {/* The flock */}
      {FLOCK.map((color, i) =>
        still ? (
          <div key={color} className="absolute bottom-[26px]" style={{ left: `${6 + i * 8}%` }}>
            <Bleep size={84} color={color} />
          </div>
        ) : (
          <motion.div
            key={color}
            className="absolute bottom-[26px] left-0 w-[84px]"
            animate={{
              left: ['-10%', '34%', '43%', '50%', '57%', '66%', '110%'],
              y: [0, 0, -60, -86, -60, 0, 0],
              rotate: [0, 0, -10, 0, 10, 0, 0],
            }}
            transition={{
              duration: LAP,
              times: [0, 0.34, 0.41, 0.46, 0.51, 0.58, 1],
              repeat: Number.POSITIVE_INFINITY,
              delay: i * (LAP / FLOCK.length),
              ease: 'linear',
            }}
          >
            <Bleep size={84} color={color} mood="working" className="h-auto w-full" />
          </motion.div>
        ),
      )}
      <div className="absolute right-[5%] bottom-[14px] z-10 w-[clamp(100px,11vw,140px)]">
        <Shep size={140} pose="wave" className="h-auto w-full" />
      </div>
    </div>
  )
}
