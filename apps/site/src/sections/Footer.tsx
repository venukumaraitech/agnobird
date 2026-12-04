import { LogoMark } from '@shepherd/icons'
import { RELEASES, REPO, Wrap } from '../ui'

const LINKS = [
  [REPO, 'Source'],
  [RELEASES, 'Releases'],
  [`${REPO}/issues`, 'Report a problem'],
  ['https://docs.agno.com', 'Agno docs'],
] as const

/** Links, license and the non-affiliation notice. */
export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-line bg-surface">
      <Wrap className="relative pt-16 pb-10">
        <p className="max-w-110 text-[15.5px] leading-[1.6] text-fg-muted">
          Shepherd is free and open source under the Apache 2.0 license. Made for people who build
          with Agno.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-6 border-t border-line pt-8">
          <a
            href="#top"
            className="flex items-center gap-2 no-underline"
            aria-label="Shepherd, back to top"
          >
            <LogoMark size={28} />
            <span className="text-[17px] font-semibold tracking-[-0.02em]">Shepherd</span>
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
