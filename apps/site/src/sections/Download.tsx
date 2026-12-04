import { ArrowDown } from '@shepherd/icons'
import { type ReactNode, useEffect, useState } from 'react'
import { FenceScene } from '../brand/Fence'
import { Reveal } from '../brand/motion'
import { Button, cx, DOWNLOAD, RELEASES, Wrap } from '../ui'

type Os = 'mac' | 'win' | 'linux'

interface Platform {
  os: Os
  name: string
  detail: string
  buttons: Array<{ label: string; href: string }>
  hint: string
}

const PLATFORMS: Platform[] = [
  {
    os: 'win',
    name: 'Windows',
    detail: 'Windows 10 and 11, x64',
    buttons: [{ label: 'Download installer', href: `${DOWNLOAD}/Shepherd-win-x64.exe` }],
    hint: 'If SmartScreen warns you, choose More info, then Run anyway.',
  },
  {
    os: 'linux',
    name: 'Linux',
    detail: 'x86_64',
    buttons: [
      { label: 'AppImage', href: `${DOWNLOAD}/Shepherd-linux-x86_64.AppImage` },
      { label: '.deb', href: `${DOWNLOAD}/Shepherd-linux-amd64.deb` },
    ],
    hint: 'Make the AppImage executable, then open it.',
  },
  {
    os: 'mac',
    name: 'macOS',
    detail: 'Apple silicon and Intel',
    buttons: [{ label: 'See releases', href: RELEASES }],
    hint: 'Coming in a later release. Until then, build it from source.',
  },
]

/** What it takes to get going, in order. */
const SETUP: Array<[string, ReactNode]> = [
  ['Download Shepherd', 'Pick your system below. It is free, with no account to make.'],
  [
    'Install uv',
    <>
      Shepherd uses{' '}
      <a className="text-white underline underline-offset-2" href="https://docs.astral.sh/uv/">
        uv
      </a>{' '}
      to set up Python and run your agents.
    </>,
  ],
  [
    'Add a model key',
    'NVIDIA NIM is the default, with a free key at build.nvidia.com. Or use OpenAI, Anthropic, Ollama and 50+ more.',
  ],
]

/** Chapter V: bring them home. A sunset panel with the flock hopping the fence. */
export function Download() {
  const [mine, setMine] = useState<Os | null>(null)
  useEffect(() => {
    const ua = navigator.userAgent
    setMine(/Mac/.test(ua) ? 'mac' : /Win/.test(ua) ? 'win' : /Linux/.test(ua) ? 'linux' : null)
  }, [])

  return (
    <section id="download" className="pb-36 max-md:pb-24">
      <Wrap>
        <Reveal className="relative overflow-hidden rounded-[40px] bg-[radial-gradient(120%_90%_at_50%_0%,#ff9d5c_0%,#ec6a1f_45%,#b8430c_100%)] pt-20 text-white shadow-[0_40px_120px_-40px_rgb(184_67_12/0.7)] max-md:rounded-[28px] max-md:pt-14">
          <div className="grain pointer-events-none absolute inset-0 opacity-70 mix-blend-overlay" />
          <div className="relative mx-auto max-w-200 px-6 text-center">
            <p className="flex items-center justify-center gap-3 text-[12.5px] font-medium tracking-[0.16em] uppercase text-white/75">
              <span className="text-white">Chapter V</span>
              <span className="h-px w-8 bg-white/40" />
              Bring them home
            </p>
            <h2 className="mt-5 font-display text-[clamp(44px,6.4vw,84px)] leading-[0.95] tracking-[-0.02em]">
              Your flock is <em className="italic">waiting.</em>
            </h2>
            <ol className="mx-auto mt-9 grid max-w-200 grid-cols-3 gap-3 text-left max-md:grid-cols-1">
              {SETUP.map(([title, body], i) => (
                <li
                  key={title}
                  className="flex gap-3.5 rounded-2xl border border-white/25 bg-white/10 p-4 backdrop-blur-sm"
                >
                  <span className="grid size-7 flex-none place-items-center rounded-full bg-white font-mono text-[13px] font-semibold text-brand-strong">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold">{title}</span>
                    <span className="mt-0.5 block text-[13.5px] leading-[1.5] text-white/80">
                      {body}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="relative mx-auto mt-10 grid max-w-260 grid-cols-3 gap-4 px-8 max-md:grid-cols-1 max-md:px-5">
            {PLATFORMS.map((p) => {
              const available = p.os !== 'mac'
              return (
                <article
                  key={p.os}
                  className={cx(
                    'flex flex-col rounded-[22px] border bg-white/95 p-6 text-fg shadow-[0_20px_50px_-24px_rgb(60_20_0/0.6)] backdrop-blur',
                    mine === p.os ? 'border-white ring-4 ring-white/35' : 'border-white/60',
                  )}
                >
                  <div className="flex items-baseline justify-between">
                    <h3 className="font-display text-[30px] leading-none">{p.name}</h3>
                    {mine === p.os && (
                      <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11.5px] font-medium text-brand-strong">
                        Your system
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[13px] text-fg-subtle">{p.detail}</p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {p.buttons.map((b, i) => (
                      <Button
                        key={b.label}
                        href={b.href}
                        variant={available && i === 0 ? 'ink' : 'line'}
                      >
                        {available && i === 0 && <ArrowDown size={16} />}
                        {b.label}
                      </Button>
                    ))}
                  </div>
                  <p className="mt-auto pt-5 text-[13px] leading-[1.5] text-fg-subtle">{p.hint}</p>
                </article>
              )
            })}
          </div>

          <div className="relative mt-6">
            <FenceScene />
          </div>
        </Reveal>
        <p className="mt-6 text-center text-[13px] text-fg-subtle">
          Every build and its release notes are on{' '}
          <a className="text-brand-strong underline underline-offset-3" href={RELEASES}>
            GitHub Releases
          </a>
          .
        </p>
      </Wrap>
    </section>
  )
}
