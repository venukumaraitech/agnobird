/**
 * A tiny bridge so code outside the canvas (palette, commands) can ask about the viewport
 * without prop-drilling React Flow's instance through the app.
 */
type Point = { x: number; y: number }

let centerFn: (() => Point) | null = null
let fitFn: (() => void) | null = null
let revealFn: ((p: Point) => void) | null = null

export const canvasBridge = {
  register(center: () => Point, fit: () => void, reveal: (p: Point) => void) {
    centerFn = center
    fitFn = fit
    revealFn = reveal
    return () => {
      centerFn = null
      fitFn = null
      revealFn = null
    }
  },
  /** Pan so a node at this flow position is visible (no-op when it already is). */
  reveal(p: Point) {
    revealFn?.(p)
  },
  /** Flow-space point at the center of the visible canvas, nudged so repeated adds don't stack. */
  center(): Point {
    const c = centerFn?.() ?? { x: 120, y: 120 }
    const jitter = (Math.random() - 0.5) * 60
    return { x: Math.round(c.x - 144 + jitter), y: Math.round(c.y - 60 + jitter) }
  },
  fit() {
    fitFn?.()
  },
}
