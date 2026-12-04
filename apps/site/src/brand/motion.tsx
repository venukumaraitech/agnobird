/** Motion helpers shared by the scenes: a looping timeline, a scroll reveal and a status pill. */
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react'
import { type ReactNode, useEffect, useRef, useState } from 'react'

/**
 * A looping step counter: 0, 1, ... steps-1, then again, one step every `stepMs`. It only runs
 * while `active` (the scene is on screen). With reduced motion it rests on `rest`.
 */
export function useTimeline(
  steps: number,
  stepMs: number,
  active: boolean,
  rest = steps - 1,
): number {
  const still = useReducedMotion() ?? false
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (still || !active) return
    const id = setInterval(() => setStep((s) => (s + 1) % steps), stepMs)
    return () => clearInterval(id)
  }, [still, active, steps, stepMs])
  return still ? rest : step
}

/** True once the element has been on screen, and while it is. */
export function useOnScreen<T extends Element>() {
  const ref = useRef<T>(null)
  const inView = useInView(ref, { amount: 0.35 })
  return [ref, inView] as const
}

/** Fades and lifts its children in the first time they scroll into view. */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode
  delay?: number
  className?: string
}) {
  const still = useReducedMotion() ?? false
  return (
    <motion.div
      className={className}
      initial={still ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  )
}

export type PillState = { kind: 'working' | 'done' | 'tool'; text: string } | null

/** The live status pill the app shows on a node while it runs. */
export function Pill({ state, className }: { state: PillState; className?: string }) {
  return (
    <AnimatePresence mode="popLayout">
      {state && (
        <motion.span
          key={state.text}
          initial={{ opacity: 0, y: 6, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[11.5px] font-medium whitespace-nowrap shadow-xs ${
            state.kind === 'done'
              ? 'border border-line bg-surface text-fg-muted'
              : 'bg-brand text-white'
          } ${className ?? ''}`}
        >
          {state.kind === 'done' ? (
            <svg
              viewBox="0 0 24 24"
              width="12"
              height="12"
              fill="none"
              stroke="#15803d"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
          ) : (
            <span className="size-2.5 animate-spin rounded-full border-[1.5px] border-white/40 border-t-white" />
          )}
          {state.kind === 'tool' ? (
            <span className="font-mono text-[11px]">{state.text}</span>
          ) : (
            state.text
          )}
        </motion.span>
      )}
    </AnimatePresence>
  )
}

/**
 * For a looping character: a ref for its root and whether it should move. It only moves while on
 * screen (so a page full of mascots costs nothing off screen) and never under reduced motion.
 */
export function useLive<T extends Element>() {
  const ref = useRef<T>(null)
  const reduced = useReducedMotion() ?? false
  const inView = useInView(ref, { margin: '120px' })
  return [ref, inView && !reduced] as const
}

/** A loop's keyframes settled on their first frame, to stop it cleanly. */
export function settle<T extends object>(keyframes: T): T {
  return Object.fromEntries(
    Object.entries(keyframes).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
  ) as T
}
