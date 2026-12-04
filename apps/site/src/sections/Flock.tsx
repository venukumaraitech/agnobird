import { Code2, KeyRound, LockIcon, ScrollText } from '@shepherd/icons'
import { useState } from 'react'
import { Bleep, type Gear } from '../brand/Bleep'
import { Marquee } from '../brand/Marquee'
import { Reveal } from '../brand/motion'
import { Shep } from '../brand/Shep'
import { Chapter, cx, Wrap } from '../ui'

const MEMBERS = [
  {
    name: 'Agents',
    gear: 'headset',
    color: '#e8590c',
    body: 'Pick a model and give it tools, instructions, knowledge, memory and guardrails, all from a form.',
  },
  {
    name: 'Teams',
    gear: 'cap',
    color: '#7c3aed',
    body: 'A leader that coordinates, routes, broadcasts or plans tasks across its members. Teams can hold teams.',
  },
  {
    name: 'Workflows',
    gear: 'hardhat',
    color: '#0f8a7e',
    body: 'Step-by-step pipelines where each step is run by an agent or a team, in the order you draw.',
  },
  {
    name: 'Tools and MCP',
    gear: 'goggles',
    color: '#2563eb',
    body: 'More than 160 toolkits that ship with Agno, and any MCP server, plugged in the same way.',
  },
  {
    name: 'Knowledge',
    gear: 'grad',
    color: '#15803d',
    body: 'Vector databases, embedders, readers, chunking and rerankers, so agents can search your documents.',
  },
  {
    name: 'Guardrails',
    gear: 'shield',
    color: '#b45309',
    body: 'Checks on what goes in and what comes out, plus evals to measure how well the flock does.',
  },
] as const satisfies ReadonlyArray<{ name: string; color: string; body: string; gear: Gear }>

export function Flock() {
  return (
    <section id="flock" className="py-36 max-md:py-24">
      <Wrap>
        <Reveal>
          <Chapter
            center
            label="Meet the flock"
            title={
              <>
                All of Agno, <em>none of the boilerplate.</em>
              </>
            }
          >
            Every building block Agno has is in the palette, each with its own color on the canvas.
          </Chapter>
        </Reveal>
        <div className="mt-18 grid grid-cols-3 gap-5 max-lg:grid-cols-2 max-sm:grid-cols-1">
          {MEMBERS.map((m, i) => (
            <Reveal key={m.name} delay={(i % 3) * 0.07}>
              <Member {...m} />
            </Reveal>
          ))}
        </div>
      </Wrap>
      <div className="mt-20">
        <Marquee />
      </div>
    </section>
  )
}

function Member({
  name,
  color,
  body,
  gear,
}: {
  name: string
  color: string
  body: string
  gear: Gear
}) {
  const [hover, setHover] = useState(false)
  return (
    <article
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="group relative h-full overflow-hidden rounded-[24px] border border-line bg-surface p-7 shadow-xs transition duration-500 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgb(28_25_23/0.35)]"
    >
      <div
        className="absolute inset-x-0 top-0 h-36 opacity-60 transition-opacity duration-500 group-hover:opacity-100"
        style={{ background: `radial-gradient(120% 100% at 50% 0%, ${color}22, transparent 70%)` }}
      />
      <div className="relative flex justify-center">
        <Bleep size={132} color={color} gear={gear} mood={hover ? 'working' : 'idle'} hop={hover} />
      </div>
      <h3 className="relative mt-5 font-display text-[30px] leading-none tracking-[-0.01em]">
        {name}
      </h3>
      <p className="relative mt-3 text-[15.5px] leading-[1.6] text-fg-muted">{body}</p>
    </article>
  )
}

const PROMISES = [
  [LockIcon, 'No account, no telemetry', 'Shepherd never phones home.'],
  [KeyRound, 'Keys stay in your .env', 'Never in flows or generated code.'],
  [Code2, 'Plain Python, yours to keep', 'Runs anywhere AgentOS does.'],
  [ScrollText, 'Open source', 'Apache 2.0, on GitHub.'],
] as const

/** A good dog guards the gate: Shepherd's promises about your keys and code. */
export function Promises() {
  return (
    <section className="pb-36 max-md:pb-24">
      <Wrap>
        <Reveal className="relative overflow-hidden rounded-[32px] border border-line bg-surface px-12 py-14 shadow-xs max-md:px-6 max-md:py-10">
          <div className="grid grid-cols-[auto_1fr] items-center gap-12 max-lg:grid-cols-1 max-lg:gap-8">
            <div className="flex items-end gap-6 max-lg:justify-center">
              <Shep size={170} pose="sit" className="h-auto w-[clamp(120px,13vw,170px)]" />
              <div className="max-w-70 pb-4 max-lg:hidden">
                <p className="text-[12.5px] font-medium tracking-[0.16em] text-fg-subtle uppercase">
                  A good dog
                </p>
                <p className="mt-2 font-display text-[38px] leading-[1] tracking-[-0.01em]">
                  guards the <em className="text-brand italic">gate.</em>
                </p>
              </div>
            </div>
            <ul className="grid grid-cols-2 gap-x-10 gap-y-8 max-sm:grid-cols-1">
              {PROMISES.map(([Glyph, title, body], i) => (
                <li
                  key={title}
                  className={cx('flex gap-4', i > 1 && 'sm:border-t sm:border-line sm:pt-8')}
                >
                  <span className="grid size-10 flex-none place-items-center rounded-full bg-navy text-white">
                    <Glyph size={18} />
                  </span>
                  <span>
                    <span className="block text-[16.5px] font-semibold">{title}</span>
                    <span className="block text-[15px] text-fg-muted">{body}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </Wrap>
    </section>
  )
}
