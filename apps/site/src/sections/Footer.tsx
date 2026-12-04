import { LogoMark } from '@shepherd/icons'
import { Shep } from '../brand/Shep'
import { RELEASES, REPO, Wrap } from '../ui'

const LINKS = [
  [REPO, 'Source'],
  [RELEASES, 'Releases'],
  [`${REPO}/issues`, 'Report a problem'],
  ['https://docs.agno.com', 'Agno docs'],
] as const

/** The end of the story: the flock is home and Shep is asleep. */
export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-line bg-surface">
      <Wrap className="relative pt-20 pb-10">
        <div className="flex flex-wrap items-end justify-between gap-10">
          <div>
            <p className="font-display text-[clamp(40px,5vw,64px)] leading-[0.95] tracking-[-0.02em]">
              Goodnight, <em className="text-brand italic">flock.</em>
            </p>
            <p className="mt-4 max-w-100 text-[15.5px] text-fg-muted">
              Shepherd is free and open source under the Apache 2.0 license. Made for people who
              build with Agno.
            </p>
          </div>
          <Shep pose="sleep" size={260} className="h-auto w-[clamp(180px,22vw,260px)]" />
        </div>
        <div className="mt-14 flex flex-wrap items-center justify-between gap-6 border-t border-line pt-8">
          <a
            href="#top"
            className="flex items-center gap-2 no-underline"
            aria-label="Shepherd, back to top"
          >
            <LogoMark size={30} />
            <span className="font-display text-[22px] leading-none">Shepherd</span>
          </a>
          <nav aria-label="Footer" className="flex flex-wrap gap-7 text-[14px]">
            {LINKS.map(([href, label]) => (
              <a key={label} href={href} className="text-fg-muted no-underline hover:text-fg">
                {label}
              </a>
            ))}
          </nav>
        </div>
        <p className="mt-8 text-[12.5px] leading-[1.6] text-fg-faint">
          Shepherd is an independent open-source project. It is not affiliated with, endorsed by or
          sponsored by Agno. Agno and AgentOS are trademarks of their respective owners.
        </p>
      </Wrap>
    </footer>
  )
}
