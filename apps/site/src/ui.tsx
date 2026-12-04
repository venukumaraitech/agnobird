import type { ComponentProps, ReactNode } from 'react'

export const REPO = 'https://github.com/venukumaraitech/agnobird'
export const RELEASES = `${REPO}/releases`
export const DOWNLOAD = `${RELEASES}/latest/download`

/** A file in public/, under the site's base path. */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`

const cx = (...c: Array<string | false | undefined>) => c.filter(Boolean).join(' ')

type Variant = 'brand' | 'ink' | 'line' | 'quiet'

const VARIANTS: Record<Variant, string> = {
  brand:
    'bg-brand text-white shadow-[0_8px_24px_-8px_rgb(232_89_12/0.6),inset_0_1px_0_rgb(255_255_255/0.22)] hover:bg-brand-strong',
  ink: 'bg-ink text-white shadow-[0_8px_24px_-10px_rgb(28_25_23/0.6),inset_0_1px_0_rgb(255_255_255/0.12)] hover:bg-[#292524]',
  line: 'bg-surface/80 border-line-strong shadow-xs backdrop-blur hover:border-[rgb(28_25_23/0.28)] hover:bg-surface',
  quiet: 'text-fg-muted hover:bg-ink/5 hover:text-fg',
}

export function Button({
  variant = 'line',
  size = 'md',
  className,
  ...props
}: ComponentProps<'a'> & { variant?: Variant; size?: 'md' | 'lg' }) {
  return (
    <a
      className={cx(
        'inline-flex items-center gap-2 whitespace-nowrap border border-transparent font-medium no-underline transition active:translate-y-px',
        size === 'lg'
          ? 'h-13 rounded-full px-6.5 text-[15.5px]'
          : 'h-10 rounded-full px-4.5 text-sm',
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  )
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI']

/**
 * A chapter heading in the page's story: a numbered label on a hairline, a serif title (wrap a
 * word in <em> for the ember italic) and an optional lede.
 */
export function Chapter({
  n,
  label,
  title,
  children,
  center,
  className,
}: {
  /** Chapter number from 1; leave out for a plain section label. */
  n?: number
  label: string
  title: ReactNode
  children?: ReactNode
  center?: boolean
  className?: string
}) {
  return (
    <header className={cx('max-w-190', center && 'mx-auto text-center', className)}>
      <p
        className={cx(
          'flex items-center gap-3 text-[13px] font-medium text-brand',
          center && 'justify-center',
        )}
      >
        {n !== undefined && (
          <span className="whitespace-nowrap text-brand">Chapter {ROMAN[n - 1]}</span>
        )}
        {n !== undefined && <span className="h-px w-8 flex-none bg-line-strong" />}
        {label}
      </p>
      <h2 className="mt-4 text-[clamp(34px,4.4vw,54px)] leading-[1.05] font-semibold tracking-[-0.035em] text-balance [&_em]:font-display [&_em]:font-normal [&_em]:tracking-[-0.01em] [&_em]:text-brand [&_em]:italic">
        {title}
      </h2>
      {children && (
        <p
          className={cx(
            'mt-5 text-[17.5px] leading-[1.65] text-fg-muted',
            center && 'mx-auto max-w-160',
          )}
        >
          {children}
        </p>
      )}
    </header>
  )
}

export function Code({ children }: { children: ReactNode }) {
  return (
    <code className="rounded-[5px] border border-line bg-sunken px-[0.35em] py-[0.05em] font-mono text-[0.88em]">
      {children}
    </code>
  )
}

export function Wrap({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('mx-auto w-[min(1200px,100%-48px)]', className)}>{children}</div>
}

/** A product screenshot in a quiet window frame. */
export function Shot({
  src,
  alt,
  className,
  eager,
  width = 2400,
  height = 1500,
}: {
  src: string
  alt: string
  className?: string
  eager?: boolean
  width?: number
  height?: number
}) {
  return (
    <figure
      className={cx(
        'm-0 overflow-hidden rounded-[14px] bg-surface p-1.5 shadow-[0_0_0_1px_rgb(28_25_23/0.08),0_2px_4px_rgb(28_25_23/0.04),0_40px_80px_-32px_rgb(28_25_23/0.35)]',
        className,
      )}
    >
      <img
        className="block h-auto w-full rounded-[9px] border border-line"
        src={asset(src)}
        alt={alt}
        width={width}
        height={height}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
      />
    </figure>
  )
}

export { cx }
