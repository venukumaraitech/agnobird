import { asset, RELEASES, REPO, Wrap } from '../ui'

const LINKS = [
  [REPO, 'Source'],
  [RELEASES, 'Releases'],
  [`${REPO}/issues`, 'Report a problem'],
  ['https://docs.agno.com', 'Agno docs'],
] as const

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface pt-12 pb-10">
      <Wrap className="flex flex-wrap justify-between gap-8">
        <div>
          <a href="#top" className="flex items-center gap-2.5 font-semibold no-underline">
            <img src={asset('assets/logo.svg')} alt="" width={24} height={24} />
            Shepherd
          </a>
          <p className="mt-2.5 text-sm text-fg-subtle">
            Build Agno agents by drawing them. Apache 2.0.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-6 text-sm">
          {LINKS.map(([href, label]) => (
            <a key={label} href={href} className="text-fg-muted no-underline hover:text-fg">
              {label}
            </a>
          ))}
        </nav>
      </Wrap>
      <Wrap>
        <p className="mt-9 border-t border-line pt-5 text-[12.5px] text-fg-faint">
          Shepherd is an independent open-source project. It is not affiliated with, endorsed by or
          sponsored by Agno. Agno and AgentOS are trademarks of their respective owners.
        </p>
      </Wrap>
    </footer>
  )
}
