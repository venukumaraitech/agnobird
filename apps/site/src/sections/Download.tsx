import { ArrowDown } from '@shepherd/icons'
import { type ReactNode, useEffect, useState } from 'react'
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

/** Download: three setup steps, then one card per platform. */
export function Download() {
  const [mine, setMine] = useState<Os | null>(null)
  useEffect(() => {
    const ua = navigator.userAgent
    setMine(/Mac/.test(ua) ? 'mac' : /Win/.test(ua) ? 'win' : /Linux/.test(ua) ? 'linux' : null)
  }, [])

  return (
    <section id="download" className="scroll-mt-20 pb-32 max-md:pb-20">
      <Wrap>
        <Reveal className="relative overflow-hidden rounded-[32px] bg-[#16130f] pt-20 pb-10 text-white shadow-[0_40px_120px_-40px_rgb(28_25_23/0.6)] max-md:rounded-[24px] max-md:pt-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_0%,rgb(232_89_12/0.28),transparent_70%)]"
          />
          <div className="relative mx-auto max-w-200 px-6 text-center">
            <p className="text-[13px] font-medium text-[#ff9d5c]">Download</p>
            <h2 className="mt-4 text-[clamp(34px,4.4vw,54px)] leading-[1.05] font-semibold tracking-[-0.035em]">
              Up and running{' '}
              <em className="font-display font-normal tracking-[-0.01em] text-[#ff9d5c] italic">
                in minutes.
              </em>
            </h2>
            <ol className="mx-auto mt-9 grid max-w-200 grid-cols-3 gap-3 text-left max-md:grid-cols-1">
              {SETUP.map(([title, body], i) => (
                <li
                  key={title}
                  className="flex gap-3.5 rounded-2xl border border-white/12 bg-white/[0.04] p-4"
                >
                  <span className="grid size-7 flex-none place-items-center rounded-full bg-white/12 font-mono text-[13px] font-semibold text-white">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold">{title}</span>
                    <span className="mt-0.5 block text-[13.5px] leading-[1.5] text-white/65">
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
                    'flex flex-col rounded-[18px] border bg-white p-6 text-fg',
                    mine === p.os ? 'border-brand ring-4 ring-brand/30' : 'border-white/60',
                  )}
                >
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-[20px] font-semibold tracking-[-0.02em]">{p.name}</h3>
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
