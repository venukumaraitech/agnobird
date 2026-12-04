import { ArrowUpRight } from '@shepherd/icons'
import { LiveDemo } from '../brand/LiveDemo'
import { Reveal } from '../brand/motion'
import { Code, Wrap } from '../ui'

export function CodeSample() {
  return (
    <section id="code" className="py-24 max-md:py-18">
      <Wrap>
        <Reveal className="mb-12 grid grid-cols-[1fr_1fr] items-end gap-16 max-md:grid-cols-1 max-md:gap-4">
          <div>
            <p className="mb-3 text-sm font-semibold text-brand">The code</p>
            <h2 className="text-[clamp(32px,4.4vw,46px)] font-semibold leading-[1.08] tracking-[-0.035em]">
              Draw it on the left.
              <br />
              Read it on the right.
            </h2>
          </div>
          <div>
            <p className="text-[17px] text-fg-muted">
              Every change on the canvas is the Agno you'd write by hand. No wrapper, no runtime, no
              lock-in. Every template is checked with <Code>ruff</Code> and a clean install of real
              Agno, so if you stop using Shepherd tomorrow every line still runs.
            </p>
            <a
              href="https://docs.agno.com"
              className="group mt-4 inline-flex items-center gap-1.5 font-medium text-brand-strong no-underline"
            >
              Read the Agno docs
              <ArrowUpRight
                size={16}
                className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </a>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <LiveDemo />
        </Reveal>
      </Wrap>
    </section>
  )
}
