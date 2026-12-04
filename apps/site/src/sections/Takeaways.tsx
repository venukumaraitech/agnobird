import { Code2, Play, WorkflowIcon } from '@shepherd/icons'
import { Reveal } from '../brand/motion'
import { Wrap } from '../ui'

/** The three things to remember, right under the hero, before the story starts. */
const POINTS = [
  {
    icon: WorkflowIcon,
    title: 'Draw, don’t wire.',
    body: 'Build agents, teams and workflows on a canvas. Every Agno setting is a form field, not a line to look up.',
  },
  {
    icon: Code2,
    title: 'Keep real Python.',
    body: 'Shepherd writes the Agno code you would write by hand. It runs without Shepherd, so you are never locked in.',
  },
  {
    icon: Play,
    title: 'Run it on your machine.',
    body: 'One button starts it locally with a chat. Free and open source, no account, and your keys never leave you.',
  },
] as const

export function Takeaways() {
  return (
    <section aria-label="Why Shepherd" className="relative z-10 -mt-10 pb-10">
      <Wrap>
        <Reveal className="grid grid-cols-3 overflow-hidden rounded-[28px] border border-line bg-surface shadow-[0_30px_80px_-40px_rgb(28_25_23/0.35)] max-md:grid-cols-1">
          {POINTS.map(({ icon: Glyph, title, body }, i) => (
            <div
              key={title}
              className={`p-8 max-md:p-6 ${i > 0 ? 'border-l border-line max-md:border-t max-md:border-l-0' : ''}`}
            >
              <span className="grid size-11 place-items-center rounded-full bg-brand-soft text-brand-strong">
                <Glyph size={20} />
              </span>
              <h2 className="mt-5 font-display text-[30px] leading-[1.05] tracking-[-0.01em]">
                {title}
              </h2>
              <p className="mt-2.5 text-[15.5px] leading-[1.6] text-fg-muted">{body}</p>
            </div>
          ))}
        </Reveal>
      </Wrap>
    </section>
  )
}
