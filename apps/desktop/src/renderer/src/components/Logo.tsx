/** Shepherd's mark: a minimal crook on a signal-orange tile. Original artwork. */
export function LogoMark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id="shepherd-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff7a52" />
          <stop offset="1" stopColor="#ff4017" />
        </linearGradient>
      </defs>
      <rect width="24" height="24" rx="6.5" fill="url(#shepherd-mark)" />
      <path
        d="M9.5 19V9.75a3.25 3.25 0 0 1 6.5 0V11.5"
        fill="none"
        stroke="white"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="16" cy="15.6" r="1.35" fill="white" />
    </svg>
  )
}
