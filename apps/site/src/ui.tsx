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
    'bg-brand text-white shadow-[0_1px_2px_rgb(194_71_10/0.3),inset_0_1px_0_rgb(255_255_255/0.18)] hover:bg-brand-strong',
  ink: 'bg-ink text-white shadow-xs hover:bg-[#292524]',
  line: 'bg-surface border-line-strong shadow-xs hover:border-[rgb(28_25_23/0.28)]',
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
        size === 'lg' ? 'h-12 rounded-xl px-5 text-[15px]' : 'h-9.5 rounded-[10px] px-4 text-sm',
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  )
}

/** Section heading: a small colored label, a title and an optional lede. */
export function SectionHead({
  tag,
  title,
  children,
  center,
}: {
  tag: string
  title: ReactNode
  children?: ReactNode
  center?: boolean
}) {
  return (
    <header className={cx('mb-14 max-w-180', center && 'mx-auto text-center')}>
      <p className="mb-3 text-sm font-semibold text-brand">{tag}</p>
      <h2 className="text-[clamp(32px,4.4vw,46px)] font-semibold leading-[1.08] tracking-[-0.035em]">
        {title}
      </h2>
      {children && <p className="mt-4.5 text-[17px] text-fg-muted">{children}</p>}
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
  return <div className={cx('mx-auto w-[min(1180px,100%-48px)]', className)}>{children}</div>
}

export function Shot({
  src,
  alt,
  width,
  height,
}: {
  src: string
  alt: string
  width: number
  height: number
}) {
  return (
    <figure className="m-0 overflow-hidden rounded-[14px] border border-line-strong bg-surface shadow-card">
      <img
        className="block h-auto w-full"
        src={asset(src)}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
      />
    </figure>
  )
}

export { cx }
