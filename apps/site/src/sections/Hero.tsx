import { ArrowDown, ArrowUpRight, Code2, MessageSquare } from '@shepherd/icons'
import { motion, useReducedMotion } from 'motion/react'
import { type ReactNode, useEffect, useState } from 'react'
import { HeroScene } from '../brand/HeroScene'
import { asset, Button, DOWNLOAD, RELEASES, REPO, Wrap } from '../ui'

interface Pick {
  href: string
  label: string
  note: string
}

const GENERIC: Pick = {
  href: '#download',
  label: 'Download Shepherd',
  note: 'Free for Windows and Linux. macOS is coming soon.',
}

/** The visitor's system, for the main download button. Runs in the browser only. */
function detect(): Pick {
  const ua = navigator.userAgent
  if (/Win/.test(ua))
    return {
      href: `${DOWNLOAD}/Shepherd-win-x64.exe`,
      label: 'Download for Windows',
      note: 'Windows x64. Linux builds are below.',
    }
  if (/Linux/.test(ua) && !/Android/.test(ua))
    return {
      href: `${DOWNLOAD}/Shepherd-linux-x86_64.AppImage`,
      label: 'Download for Linux',
      note: 'AppImage for x86_64. A .deb is below.',
    }
  return GENERIC // no macOS build is published yet
}

export function Hero() {
  const [pick, setPick] = useState(GENERIC)
  useEffect(() => setPick(detect()), [])
  const still = useReducedMotion() ?? false

  return (
    <section className="bg-dots relative pt-22 pb-10 max-md:pt-14">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgb(232_89_12/0.1),transparent_70%)]"
      />
      <Wrap className="relative grid grid-cols-[1fr_1.08fr] items-center gap-12 max-lg:grid-cols-1 max-lg:gap-10">
        <div className="max-lg:text-center">
          <a
            href={`${RELEASES}/latest`}
            className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface py-1.5 pr-3 pl-2.5 text-[13px] text-fg-muted no-underline shadow-xs hover:text-fg"
          >
            <span className="size-1.75 rounded-full bg-brand shadow-[0_0_0_3px_rgb(232_89_12/0.18)]" />
            Version 0.1.1 is out · Free and open source
            <ArrowUpRight size={14} />
          </a>
          <h1 className="mt-7 text-[clamp(42px,6vw,70px)] font-[650] leading-[1.02] tracking-[-0.045em]">
            <Words text="Herd your" />
            <br />
            <Words text="Agno agents" delay={0.15} />
            <br />
            <Words text="by" delay={0.3} />{' '}
            <motion.span
              className="inline-block text-brand underline decoration-brand/25 decoration-[0.12em] underline-offset-[0.12em]"
              initial={still ? false : { opacity: 0, rotate: -6, y: 20 }}
              animate={{ opacity: 1, rotate: 0, y: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 12, delay: 0.5 }}
            >
              drawing
            </motion.span>{' '}
            <Words text="them." delay={0.6} />
          </h1>
          <p className="mt-6 max-w-140 text-[18.5px] leading-[1.55] text-fg-muted max-lg:mx-auto">
            Shepherd is a desktop app for the Agno framework. Lay out agents, teams and workflows on
            a canvas. It writes the Python as you go and runs it on your computer, so you can talk
            to what you built in seconds.
          </p>
          <div className="mt-8 flex flex-wrap gap-2.5 max-lg:justify-center">
            <Button variant="brand" size="lg" href={pick.href}>
              <ArrowDown size={18} />
              {pick.label}
            </Button>
            <Button variant="line" size="lg" href={REPO}>
              View the source
            </Button>
          </div>
          <p className="mt-3.5 text-[13px] text-fg-subtle">{pick.note}</p>
        </div>
        <motion.div
          initial={still ? false : { opacity: 0, scale: 0.94, rotate: 1.5 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: 0.9, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
        >
          <HeroScene />
        </motion.div>
      </Wrap>

      <Wrap className="relative">
        <figure className="relative mx-auto mt-24 max-w-280 max-md:mt-16">
          <div className="overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-float">
            <div className="flex h-7.5 items-center gap-1.75 border-b border-line bg-raised px-3">
              {[0, 1, 2].map((i) => (
                <i key={i} className="size-2.5 rounded-full bg-[#e7e5e4]" />
              ))}
            </div>
            <img
              className="block h-auto w-full"
              src={asset('assets/img/hero-live.webp')}
              width={2400}
              height={1500}
              fetchPriority="high"
              alt="Shepherd running a research team: the team node is delegating, its researcher is thinking, and the chat shows the member at work"
            />
          </div>
          <Callout className="top-[58%] -left-7 max-xl:left-4">
            <span className="size-3.5 flex-none animate-spin-slow rounded-full border-2 border-brand/25 border-t-brand" />
            The team hands work to its researcher, live on the canvas
          </Callout>
          <Callout className="top-[3%] -right-7 max-xl:right-4">
            <MessageSquare size={16} className="text-brand" />
            Running on your computer, with a chat to talk to it
          </Callout>
          <Callout className="-bottom-5 left-1/2 -translate-x-1/2">
            <Code2 size={16} className="text-brand" />
            Real Agno Python, written as you edit
          </Callout>
        </figure>
      </Wrap>
    </section>
  )
}

/** A headline line whose words rise in one after another. */
function Words({ text, delay = 0 }: { text: string; delay?: number }) {
  const still = useReducedMotion() ?? false
  return (
    <>
      {text.split(' ').map((w, i) => (
        <motion.span
          key={w}
          className="inline-block"
          initial={still ? false : { opacity: 0, y: '0.5em' }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: delay + i * 0.07, ease: [0.16, 1, 0.3, 1] }}
        >
          {w}
          {i < text.split(' ').length - 1 ? '\u00a0' : ''}
        </motion.span>
      ))}
    </>
  )
}

function Callout({ className, children }: { className: string; children: ReactNode }) {
  return (
    <figcaption
      className={`absolute flex max-w-70 items-center gap-2 rounded-xl border border-line-strong bg-surface px-3.5 py-2.5 text-left text-[13.5px] leading-[1.35] font-medium shadow-card max-md:hidden ${className}`}
    >
      {children}
    </figcaption>
  )
}
