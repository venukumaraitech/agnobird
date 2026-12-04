import { ArrowDown, ArrowUpRight } from '@shepherd/icons'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Meadow } from '../brand/Meadow'
import { Button, DOWNLOAD, RELEASES, REPO } from '../ui'

interface Pick {
  href: string
  label: string
  note: string
}

const GENERIC: Pick = {
  href: '#download',
  label: 'Download Shepherd',
  note: 'Free for Windows and Linux · macOS coming soon',
}

/** The visitor's system, for the main download button. Runs in the browser only. */
function detect(): Pick {
  const ua = navigator.userAgent
  if (/Win/.test(ua))
    return {
      href: `${DOWNLOAD}/Shepherd-win-x64.exe`,
      label: 'Download for Windows',
      note: 'Free · Windows 10 and 11, x64',
    }
  if (/Linux/.test(ua) && !/Android/.test(ua))
    return {
      href: `${DOWNLOAD}/Shepherd-linux-x86_64.AppImage`,
      label: 'Download for Linux',
      note: 'Free · AppImage for x86_64, .deb below',
    }
  return GENERIC // no macOS build is published yet
}

const ease = [0.16, 1, 0.3, 1] as const

export function Hero() {
  const [pick, setPick] = useState(GENERIC)
  useEffect(() => setPick(detect()), [])
  const still = useReducedMotion() ?? false
  const rise = (delay: number) =>
    still
      ? {}
      : {
          initial: { opacity: 0, y: 24, filter: 'blur(6px)' },
          animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
          transition: { duration: 1, delay, ease },
        }

  return (
    <section className="relative overflow-hidden bg-[linear-gradient(180deg,var(--color-canvas)_0%,#fdf0e2_55%,var(--color-sky)_100%)] pt-30 max-md:pt-26">
      <div className="relative z-10 mx-auto flex w-[min(1000px,100%-48px)] flex-col items-center text-center">
        <motion.a
          {...rise(0)}
          href={`${RELEASES}/latest`}
          className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface/70 py-1.5 pr-3 pl-1.5 text-[13px] text-fg-muted no-underline shadow-xs backdrop-blur hover:text-fg"
        >
          <span className="rounded-full bg-navy px-2 py-0.5 text-[11.5px] font-medium text-white">
            New
          </span>
          Version 0.1.1 · Free and open source
          <ArrowUpRight size={14} />
        </motion.a>
        <motion.p
          {...rise(0.05)}
          className="mt-8 text-[13px] font-medium tracking-[0.18em] text-brand uppercase"
        >
          The visual builder for Agno agents
        </motion.p>
        <motion.h1
          {...rise(0.1)}
          className="mt-3 font-display text-[clamp(54px,8.2vw,112px)] leading-[0.9] tracking-[-0.025em] text-balance"
        >
          Every flock needs
          <br />a <em className="text-brand italic">shepherd.</em>
        </motion.h1>
        <motion.p
          {...rise(0.25)}
          className="mt-6 max-w-150 text-[19px] leading-[1.6] text-fg-muted max-md:text-[17px]"
        >
          Shepherd is the visual studio for Agno agents. Draw your agents, teams and workflows,
          watch them work, and keep the real Python it writes for you.
        </motion.p>
        <motion.div {...rise(0.4)} className="mt-8 flex flex-wrap justify-center gap-3">
          <Button variant="brand" size="lg" href={pick.href}>
            <ArrowDown size={18} />
            {pick.label}
          </Button>
          <Button variant="line" size="lg" href={REPO}>
            Star on GitHub
          </Button>
        </motion.div>
        <motion.p {...rise(0.5)} className="mt-4 text-[13px] text-fg-subtle">
          {pick.note}
        </motion.p>
      </div>
      <div className="-mt-[clamp(60px,9vw,150px)]">
        <Meadow />
      </div>
    </section>
  )
}
