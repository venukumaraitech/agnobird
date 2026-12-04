import {
  AgentIcon,
  type Icon,
  LibraryIcon,
  LockIcon,
  PlugIcon,
  TeamIcon,
  WorkflowIcon,
} from '@shepherd/icons'
import type { CSSProperties } from 'react'
import { SectionHead, Wrap } from '../ui'

interface Block {
  icon: Icon
  title: string
  body: string
  color: string
  /** Agents, teams and workflows are solid tiles, as in the app. */
  primitive?: boolean
}

const BLOCKS: Block[] = [
  {
    icon: AgentIcon,
    title: 'Agents',
    body: 'Pick a model, give it tools, instructions, knowledge, memory and guardrails, all from a form.',
    color: 'var(--color-kind-agent)',
    primitive: true,
  },
  {
    icon: TeamIcon,
    title: 'Teams',
    body: 'A leader that coordinates, routes, broadcasts or plans tasks across its members. Teams can contain teams.',
    color: 'var(--color-kind-team)',
    primitive: true,
  },
  {
    icon: WorkflowIcon,
    title: 'Workflows',
    body: 'Step-by-step pipelines where each step is run by an agent or a team, in the order you draw.',
    color: 'var(--color-kind-workflow)',
    primitive: true,
  },
  {
    icon: LibraryIcon,
    title: '342 components',
    body: 'Every model provider, toolkit, vector database, embedder and reader that ships with Agno.',
    color: 'var(--color-kind-tool)',
  },
  {
    icon: PlugIcon,
    title: 'MCP servers',
    body: 'Plug any MCP server in as a tool, the same way you add a built-in toolkit.',
    color: 'var(--color-kind-model)',
  },
  {
    icon: LockIcon,
    title: 'Private by default',
    body: "No account and no telemetry. Keys stay in your project's git-ignored .env, never in flows or code.",
    color: 'var(--color-kind-storage)',
  },
]

export function BuildingBlocks() {
  return (
    <section id="blocks" className="border-y border-line bg-surface py-24 max-md:py-18">
      <Wrap>
        <SectionHead tag="Building blocks" title="All of Agno, none of the boilerplate.">
          Shepherd reads its component list straight from Agno's source, so what you see in the
          palette is what Agno can actually do.
        </SectionHead>
        <div className="grid grid-cols-3 gap-4 max-md:grid-cols-1">
          {BLOCKS.map(({ icon: Glyph, title, body, color, primitive }) => (
            <article
              key={title}
              style={{ '--k': color } as CSSProperties}
              className="rounded-[14px] border border-line bg-canvas p-6.5 transition hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--k)_35%,transparent)] hover:shadow-card"
            >
              <div
                className={
                  primitive
                    ? 'grid size-11 place-items-center rounded-xl bg-(--k) text-white shadow-[0_4px_12px_-4px_color-mix(in_srgb,var(--k)_60%,transparent)]'
                    : 'grid size-11 place-items-center rounded-xl border border-[color-mix(in_srgb,var(--k)_18%,transparent)] bg-[color-mix(in_srgb,var(--k)_10%,white)] text-(--k)'
                }
              >
                <Glyph size={24} />
              </div>
              <h3 className="mt-5 text-lg font-semibold tracking-[-0.02em]">{title}</h3>
              <p className="mt-2 text-[15px] text-fg-muted">{body}</p>
            </article>
          ))}
        </div>
      </Wrap>
    </section>
  )
}
