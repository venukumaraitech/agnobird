import { LogoMark } from '@shepherd/icons'
import { motion, useMotionValueEvent, useScroll } from 'motion/react'
import { useState } from 'react'
import { Button, cx, REPO } from '../ui'

const LINKS = [
  ['#story', 'The story'],
  ['#flock', 'The flock'],
  ['#download', 'Download'],
  ['#faq', 'Questions'],
] as const

/** A floating bar that tightens into a pill once the page scrolls. */
export function Nav() {
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(false)
  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 24))

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex justify-center px-4 pt-4">
      <motion.div
        layout
        className={cx(
          'pointer-events-auto flex h-14 w-full items-center gap-6 rounded-full pr-2 pl-4 transition-[background-color,box-shadow,border-color,max-width] duration-500',
          scrolled
            ? 'max-w-220 border border-line bg-surface/80 shadow-[0_12px_40px_-16px_rgb(28_25_23/0.25)] backdrop-blur-xl backdrop-saturate-150'
            : 'max-w-300 border border-transparent',
        )}
      >
        <a href="#top" className="flex items-center gap-2 no-underline" aria-label="Shepherd, home">
          <LogoMark size={34} />
          <span className="font-display text-[24px] leading-none tracking-[-0.01em]">Shepherd</span>
        </a>
        <nav aria-label="Sections" className="mx-auto hidden gap-1 md:flex">
          {LINKS.map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="rounded-full px-3.5 py-2 text-[14px] text-fg-muted no-underline transition hover:bg-ink/5 hover:text-fg"
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex gap-1.5 md:ml-0">
          <Button variant="quiet" href={REPO} className="max-sm:hidden">
            GitHub
          </Button>
          <Button variant="ink" href="#download">
            Download
          </Button>
        </div>
      </motion.div>
    </header>
  )
}
