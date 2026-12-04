/**
 * Shepherd's mark: Shep's head, drawn from the very same parts as the mascot (./shep.tsx).
 * With `tile` it sits on the navy app-icon square (the color of Shep's bandana).
 * apps/site/public/assets/logo.svg and apps/desktop/build/icon.png are rendered from this
 * component by apps/site/scripts/logo.mjs; run it again after changing the artwork.
 */
import { SHEP, ShepHead } from './shep'

/** The head's bounds in the mascot's coordinates, as a square. */
const VIEW = '28 4 184 184'

/** At or below this size the mark switches to its bolder, simpler cut. */
const SMALL = 40

export function LogoMark({
  size = 24,
  tile = false,
  className,
}: {
  size?: number
  tile?: boolean
  className?: string
}) {
  const small = size <= SMALL
  const head = <ShepHead k={small ? 2.2 : 1} lite={small} />
  return (
    <svg
      viewBox={tile ? '0 0 256 256' : VIEW}
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
    >
      {tile ? (
        <>
          <rect width="256" height="256" rx="60" fill={SHEP.bandana} />
          <svg
            x="20"
            y="16"
            width="216"
            height="216"
            viewBox={VIEW}
            overflow="visible"
            aria-hidden="true"
          >
            {head}
          </svg>
        </>
      ) : (
        head
      )}
    </svg>
  )
}
