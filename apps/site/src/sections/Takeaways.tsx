import { Code2, Play, WorkflowIcon } from '@shepherd/icons'
import { Reveal } from '../brand/motion'
import { Wrap } from '../ui'

/** The three things to remember, right under the product shot. */
const POINTS = [
  {
    icon: WorkflowIcon,
    title: 'Draw, don’t wire',
    body: 'Build agents, teams and workflows on a canvas. Every Agno setting is a form field, not a line to look up.',
  },
  {
    icon: Code2,
    title: 'Keep real Python',
    body: 'Shepherd writes the Agno code you would write by hand. It runs without Shepherd, so you are never locked in.',
  },
  {
    icon: Play,
    title: 'Run it on your machine',
    body: 'One button starts it locally with a chat. Free and open source, no account, and your keys never leave you.',
  },
] as const

export function Takeaways() {
  return (
    <section aria-label="Why Shepherd" className="pt-16 pb-0 max-md:pt-10">
      <Wrap>
        <Reveal className="grid grid-cols-3 gap-12 max-md:grid-cols-1 max-md:gap-8">
          {POINTS.map(({ icon: Glyph, title, body }) => (
            <div key={title}>
              <Glyph size={22} className="text-brand" />
              <h2 className="mt-4 text-[19px] font-semibold tracking-[-0.02em]">{title}</h2>
              <p className="mt-2 text-[15.5px] leading-[1.6] text-fg-muted">{body}</p>
            </div>
          ))}
        </Reveal>
      </Wrap>
    </section>
  )
}
