import { useEffect, useState } from 'react'
import { FenceScene } from '../brand/Fence'
import { Reveal } from '../brand/motion'
import { Button, cx, DOWNLOAD, RELEASES, SectionHead, Wrap } from '../ui'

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
    buttons: [{ label: 'Installer', href: `${DOWNLOAD}/Shepherd-win-x64.exe` }],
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
    hint: 'The macOS build is coming in a later release. Until then, build it from source with pnpm --filter @shepherd/desktop dist.',
  },
]

export function Download() {
  const [mine, setMine] = useState<Os | null>(null)
  useEffect(() => {
    const ua = navigator.userAgent
    setMine(/Mac/.test(ua) ? 'mac' : /Win/.test(ua) ? 'win' : /Linux/.test(ua) ? 'linux' : null)
  }, [])

  return (
    <section
      id="download"
      className="bg-[linear-gradient(180deg,transparent,var(--color-brand-soft)_60%,transparent)] py-24 max-md:py-18"
    >
      <Wrap>
        <SectionHead center tag="Download" title="Get Shepherd. It's free.">
          Shepherd runs your agents with{' '}
          <a
            className="text-brand-strong underline underline-offset-3"
            href="https://docs.astral.sh/uv/"
          >
            uv
          </a>
          , so install that too. Then bring a model key: NVIDIA NIM is the default, and you can get
          a free key at build.nvidia.com.
        </SectionHead>
        <div className="-mt-8">
          <FenceScene />
        </div>
        <Reveal className="mt-2 grid grid-cols-3 gap-4 max-md:grid-cols-1">
          {PLATFORMS.map((p) => {
            const available = p.os !== 'mac'
            return (
              <article
                key={p.os}
                className={cx(
                  'flex flex-col rounded-[14px] border bg-surface p-7 shadow-xs',
                  mine === p.os
                    ? 'border-brand/45 shadow-[0_0_0_4px_rgb(232_89_12/0.1)]'
                    : 'border-line',
                )}
              >
                <h3 className="text-xl font-semibold tracking-tight">{p.name}</h3>
                <p className="mt-1 text-[13px] text-fg-subtle">{p.detail}</p>
                <div className="mt-5.5 flex flex-wrap gap-2">
                  {p.buttons.map((b, i) => (
                    <Button
                      key={b.label}
                      href={b.href}
                      variant={available && i === 0 ? 'ink' : 'line'}
                    >
                      {b.label}
                    </Button>
                  ))}
                </div>
                <p className="mt-auto pt-5 text-[13px] text-fg-subtle">{p.hint}</p>
              </article>
            )
          })}
        </Reveal>
        <p className="mt-7 text-center text-[13px] text-fg-subtle">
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
