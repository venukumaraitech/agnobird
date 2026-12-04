import { ArrowDown, ArrowUpRight } from '@shepherd/icons'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Button, DOWNLOAD, RELEASES, REPO, Shot } from '../ui'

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
  // Always give the end state: the prerendered page starts hidden, so even with reduced motion
  // the text has to animate in (instantly) once React takes over.
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    transition: still ? { duration: 0 } : { duration: 0.8, delay, ease },
  })

  return (
    <section className="relative overflow-hidden pt-36 max-md:pt-28">
      {/* A soft ember wash behind the product, nothing more. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[900px] bg-[radial-gradient(60%_50%_at_50%_0%,rgb(232_89_12/0.10),transparent_70%)]"
      />
      <div className="relative mx-auto flex w-[min(960px,100%-48px)] flex-col items-center text-center">
        <motion.a
          {...rise(0)}
          href={`${RELEASES}/latest`}
          className="inline-flex items-center gap-2 rounded-full border border-line bg-surface py-1 pr-3 pl-1 text-[13px] text-fg-muted no-underline shadow-xs hover:text-fg"
        >
          <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[12px] font-medium text-brand-strong">
            v0.1.1
          </span>
          Free and open source<span className="max-sm:hidden"> for Windows and Linux</span>
          <ArrowUpRight size={14} />
        </motion.a>
        <motion.h1
          {...rise(0.06)}
          className="mt-7 text-[clamp(44px,6.6vw,84px)] leading-[1] font-semibold tracking-[-0.045em] text-balance"
        >
          Build Agno agents{' '}
          <em className="font-display font-normal tracking-[-0.02em] text-brand italic">
            visually.
          </em>
        </motion.h1>
        <motion.p
          {...rise(0.14)}
          className="mt-6 max-w-150 text-[19px] leading-[1.6] text-fg-muted max-md:text-[17px]"
        >
          Shepherd is a desktop app for designing agents, teams and workflows on a canvas. It writes
          clean Agno Python as you go and runs your project locally, so you can test it in a chat.
        </motion.p>
        <motion.div {...rise(0.22)} className="mt-9 flex flex-wrap justify-center gap-3">
          <Button variant="ink" size="lg" href={pick.href}>
            <ArrowDown size={18} />
            {pick.label}
          </Button>
          <Button variant="line" size="lg" href={REPO}>
            View on GitHub
          </Button>
        </motion.div>
        <motion.p {...rise(0.28)} className="mt-4 text-[13px] text-fg-subtle">
          {pick.note}
        </motion.p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={still ? { duration: 0 } : { duration: 1.1, delay: 0.35, ease }}
        className="relative mx-auto mt-16 w-[min(1240px,100%-32px)] max-md:mt-12"
      >
        <Shot
          eager
          src="assets/img/app-run.webp"
          alt="Shepherd running an investment research team: the canvas shows which agent is working and on which tool, while the chat streams the team's answer."
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-canvas to-transparent"
        />
      </motion.div>
    </section>
  )
}
