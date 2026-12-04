import {
  AgentIcon,
  Code2,
  GuardrailIcon,
  type Icon,
  KeyRound,
  KnowledgeIcon,
  LockIcon,
  ScrollText,
  TeamIcon,
  ToolIcon,
  WorkflowIcon,
} from '@shepherd/icons'
import { Marquee } from '../brand/Marquee'
import { Reveal } from '../brand/motion'
import { Chapter, Wrap } from '../ui'

const BLOCKS: Array<{ name: string; icon: Icon; color: string; body: string }> = [
  {
    name: 'Agents',
    icon: AgentIcon,
    color: '#e8590c',
    body: 'Pick a model and give it tools, instructions, knowledge, memory and guardrails.',
  },
  {
    name: 'Teams',
    icon: TeamIcon,
    color: '#7c3aed',
    body: 'A leader that coordinates, routes, broadcasts or plans tasks across its members.',
  },
  {
    name: 'Workflows',
    icon: WorkflowIcon,
    color: '#0f8a7e',
    body: 'Step-by-step pipelines where each step is run by an agent or a team.',
  },
  {
    name: 'Tools and MCP',
    icon: ToolIcon,
    color: '#2563eb',
    body: 'More than 160 toolkits that ship with Agno, plus any MCP server.',
  },
  {
    name: 'Knowledge',
    icon: KnowledgeIcon,
    color: '#15803d',
    body: 'Vector databases, embedders, readers, chunking and rerankers for your documents.',
  },
  {
    name: 'Guardrails and evals',
    icon: GuardrailIcon,
    color: '#b45309',
    body: 'Checks on what goes in and what comes out, and evals to measure quality.',
  },
]

export function Flock() {
  return (
    <section
      id="features"
      className="scroll-mt-20 border-t border-line bg-surface py-32 max-md:py-20"
    >
      <Wrap>
        <Reveal>
          <Chapter
            center
            label="Building blocks"
            title={
              <>
                All of Agno, <em>in one palette.</em>
              </>
            }
          >
            Shepherd covers every component Agno ships, from models and tools to knowledge, storage
            and memory. Each kind has its own color, so a flow reads at a glance.
          </Chapter>
        </Reveal>
        <div className="mt-16 grid grid-cols-3 overflow-hidden rounded-[20px] border border-line max-lg:grid-cols-2 max-sm:grid-cols-1">
          {BLOCKS.map(({ name, icon: Glyph, color, body }) => (
            <div
              key={name}
              className="-mt-px -ml-px border-t border-l border-line bg-surface p-8 max-md:p-6"
            >
              <span
                className="grid size-10 place-items-center rounded-[10px] text-white shadow-[inset_0_-1px_0_rgb(0_0_0/0.12)]"
                style={{ background: color }}
              >
                <Glyph size={20} />
              </span>
              <h3 className="mt-5 text-[17px] font-semibold tracking-[-0.01em]">{name}</h3>
              <p className="mt-1.5 text-[15px] leading-[1.6] text-fg-muted">{body}</p>
            </div>
          ))}
        </div>
      </Wrap>
      <div className="mt-16">
        <Marquee />
      </div>
    </section>
  )
}

const PROMISES = [
  [LockIcon, 'No account, no telemetry', 'Shepherd never phones home.'],
  [KeyRound, 'Keys stay in your .env', 'Never in flows or generated code, never sent anywhere.'],
  [Code2, 'Plain Python, yours to keep', 'A normal uv project that runs anywhere AgentOS does.'],
  [ScrollText, 'Open source', 'Apache 2.0. Read every line on GitHub.'],
] as const

/** Shepherd's promises about your keys and code. */
export function Promises() {
  return (
    <section className="py-32 max-md:py-20">
      <Wrap>
        <div className="grid grid-cols-[5fr_7fr] gap-16 max-lg:grid-cols-1 max-lg:gap-10">
          <Reveal>
            <Chapter
              label="Private by design"
              title={
                <>
                  Your machine. <em>Your keys.</em> Your code.
                </>
              }
            >
              Shepherd runs entirely on your computer. Your agents call the model providers you
              choose, with your keys, and nothing else.
            </Chapter>
          </Reveal>
          <ul className="grid grid-cols-2 gap-px self-center overflow-hidden rounded-[20px] border border-line bg-line max-sm:grid-cols-1">
            {PROMISES.map(([Glyph, title, body]) => (
              <li key={title} className="bg-surface p-7">
                <Glyph size={20} className="text-brand" />
                <span className="mt-4 block text-[16px] font-semibold">{title}</span>
                <span className="mt-1 block text-[14.5px] leading-[1.55] text-fg-muted">
                  {body}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Wrap>
    </section>
  )
}
