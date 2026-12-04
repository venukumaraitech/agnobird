/** Shepherd's mark: a minimal crook on a mint tile. Original artwork. */
export function LogoMark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id="shepherd-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="oklch(0.9 0.13 165)" />
          <stop offset="1" stopColor="oklch(0.7 0.15 175)" />
        </linearGradient>
      </defs>
      <rect width="24" height="24" rx="6.5" fill="url(#shepherd-mark)" />
      <path
        d="M9.5 19V9.75a3.25 3.25 0 0 1 6.5 0V11.5"
        fill="none"
        stroke="oklch(0.2 0.04 170)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="16" cy="15.6" r="1.35" fill="oklch(0.2 0.04 170)" />
    </svg>
  )
}
