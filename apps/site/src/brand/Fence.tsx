/**
 * The download section's motion graphic: the flock hops a fence one by one while Shep waves.
 * (Counting sheep, except these ones go and do work.)
 */
import { motion, useReducedMotion } from 'motion/react'
import { Bleep } from './Bleep'
import { Shep } from './Shep'

const FLOCK = ['#e8590c', '#7c3aed', '#0f8a7e', '#2563eb']
const LAP = 7 // seconds for one sheep to cross

export function FenceScene() {
  const still = useReducedMotion() ?? false
  return (
    <div className="relative mx-auto h-48 w-full max-w-180 overflow-hidden" aria-hidden="true">
      {/* Ground */}
      <div className="absolute inset-x-0 bottom-6 h-px bg-line-strong" />
      {/* Fence */}
      <svg
        className="absolute bottom-6 left-1/2 -translate-x-1/2"
        width="120"
        height="64"
        viewBox="0 0 120 64"
        aria-hidden="true"
      >
        {[12, 60, 108].map((x) => (
          <path
            key={x}
            d={`M${x} 64V10l-6-8h12l-6 8`}
            fill="#e7d3bf"
            stroke="#a8754f"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        ))}
        <rect
          x="4"
          y="22"
          width="112"
          height="7"
          rx="2"
          fill="#e7d3bf"
          stroke="#a8754f"
          strokeWidth="2"
        />
        <rect
          x="4"
          y="42"
          width="112"
          height="7"
          rx="2"
          fill="#e7d3bf"
          stroke="#a8754f"
          strokeWidth="2"
        />
      </svg>
      {/* The flock */}
      {FLOCK.map((color, i) =>
        still ? (
          <div key={color} className="absolute bottom-6" style={{ left: `${8 + i * 10}%` }}>
            <Bleep size={58} color={color} hop={false} />
          </div>
        ) : (
          <motion.div
            key={color}
            className="absolute bottom-6 left-0"
            initial={{ x: '-15%' }}
            animate={{
              left: ['-12%', '30%', '42%', '50%', '58%', '70%', '112%'],
              y: [0, 0, -52, -78, -52, 0, 0],
              rotate: [0, 0, -8, 0, 8, 0, 0],
            }}
            transition={{
              duration: LAP,
              times: [0, 0.32, 0.4, 0.45, 0.5, 0.58, 1],
              repeat: Number.POSITIVE_INFINITY,
              delay: i * (LAP / FLOCK.length),
              ease: 'linear',
            }}
          >
            <Bleep size={58} color={color} delay={i * 0.15} />
          </motion.div>
        ),
      )}
      {/* Shep cheers them on */}
      <div className="absolute right-[4%] bottom-4 z-10">
        <Shep size={92} wave />
      </div>
    </div>
  )
}
