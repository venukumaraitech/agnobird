import { asset, Button, REPO, Wrap } from '../ui'

const LINKS = [
  ['#how', 'How it works'],
  ['#blocks', 'Building blocks'],
  ['#code', 'The code'],
  ['#faq', 'Questions'],
] as const

export function Nav() {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-canvas/80 backdrop-blur-md backdrop-saturate-150">
      <Wrap className="flex h-16 items-center gap-8">
        <a
          href="#top"
          className="flex items-center gap-2.5 text-[17px] font-semibold tracking-tight no-underline"
        >
          <img src={asset('assets/logo.svg')} alt="" width={28} height={28} />
          Shepherd
        </a>
        <nav aria-label="Sections" className="hidden gap-1 md:flex">
          {LINKS.map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="rounded-lg px-3 py-2 text-sm text-fg-muted no-underline hover:bg-ink/5 hover:text-fg"
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex gap-1.5">
          <Button variant="quiet" href={REPO} className="max-sm:hidden">
            GitHub
          </Button>
          <Button variant="ink" href="#download">
            Download
          </Button>
        </div>
      </Wrap>
    </header>
  )
}
