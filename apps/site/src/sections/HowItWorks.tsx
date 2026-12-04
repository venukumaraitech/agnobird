import {
  AgentIcon,
  Check,
  DbIcon,
  GuardrailIcon,
  type Icon,
  KnowledgeIcon,
  ModelIcon,
  TeamIcon,
  ToolIcon,
  WorkflowIcon,
} from '@shepherd/icons'
import type { ReactNode } from 'react'
import { Code, SectionHead, Shot, Wrap } from '../ui'

const CHIPS: Array<[Icon, string, string]> = [
  [AgentIcon, 'Agents', 'var(--color-kind-agent)'],
  [TeamIcon, 'Teams', 'var(--color-kind-team)'],
  [WorkflowIcon, 'Workflows', 'var(--color-kind-workflow)'],
  [ModelIcon, 'Models', 'var(--color-kind-model)'],
  [ToolIcon, 'Tools', 'var(--color-kind-tool)'],
  [KnowledgeIcon, 'Knowledge', 'var(--color-kind-knowledge)'],
  [DbIcon, 'Storage', 'var(--color-kind-storage)'],
  [GuardrailIcon, 'Guardrails', 'var(--color-kind-safety)'],
]

interface Step {
  title: string
  body: ReactNode
  ticks: string[]
  shot: { src: string; alt: string; width: number; height: number }
}

const STEPS: Step[] = [
  {
    title: 'Lay it out',
    body: 'Start from a template or an empty canvas. Drop in agents, group them into teams, chain them into workflows, and connect models, tools, knowledge and storage by dragging between them. Every Agno setting is in the inspector, with the essentials first.',
    ticks: [
      'Undo and redo for every change',
      'Problems flagged while you edit',
      'Add anything by name with Ctrl K',
    ],
    shot: {
      src: 'assets/img/welcome-crop.webp',
      alt: "Shepherd's start screen with four templates",
      width: 1800,
      height: 855,
    },
  },
  {
    title: 'Read the code',
    body: (
      <>
        The Python panel follows along as you work. Click a node to jump to its code, or click the
        code to find its node. Saving writes a project you can run anywhere: an AgentOS{' '}
        <Code>app.py</Code>, a <Code>pyproject.toml</Code> with only the packages you use, and a{' '}
        <Code>.env.example</Code> listing the keys they need.
      </>
    ),
    ticks: [
      'Formatted the way Ruff formats it',
      'No Shepherd library in your project',
      'Plain files, easy to diff and commit',
    ],
    shot: {
      src: 'assets/img/code-crop.webp',
      alt: "The canvas next to the generated Python, with the selected agent's code highlighted",
      width: 1300,
      height: 1000,
    },
  },
  {
    title: 'Run it and talk to it',
    body: 'Press Run. Shepherd installs what your project needs with uv, starts it on your computer, and opens a chat. Answers stream in, and the canvas lights up to show which agent, team member or workflow step is working, and on which tool.',
    ticks: [
      'Agents, teams and workflows',
      'Click any step in the chat to find it',
      'Save again and it restarts with your edits',
    ],
    shot: {
      src: 'assets/img/workflow-crop.webp',
      alt: 'A finished workflow run on the canvas: each step and agent shows how long it took',
      width: 1052,
      height: 540,
    },
  },
]

export function HowItWorks() {
  return (
    <>
      <section aria-label="What you can build with" className="pt-12 pb-6 text-center">
        <Wrap>
          <p className="text-sm text-fg-subtle">Every Agno building block, ready to drag in</p>
          <ul className="mt-4.5 flex flex-wrap justify-center gap-2">
            {CHIPS.map(([Glyph, label, color]) => (
              <li
                key={label}
                className="inline-flex items-center gap-2 rounded-full border border-line bg-surface py-1.75 pr-3.5 pl-2.5 text-sm font-medium shadow-xs"
              >
                <Glyph size={18} color={color} />
                {label}
              </li>
            ))}
          </ul>
        </Wrap>
      </section>

      <section id="how" className="py-24 max-md:py-18">
        <Wrap>
          <SectionHead
            tag="How it works"
            title="From an idea to a running agent, in three moves."
          />
          <ol className="grid gap-22">
            {STEPS.map((step, i) => (
              <li
                key={step.title}
                className="grid grid-cols-[5fr_7fr] items-center gap-16 max-md:grid-cols-1 max-md:gap-8"
              >
                <div className={i % 2 ? 'md:order-2' : undefined}>
                  <span className="mb-4.5 grid size-8 place-items-center rounded-[10px] border border-brand-line bg-brand-soft font-mono text-[15px] font-semibold text-brand-strong">
                    {i + 1}
                  </span>
                  <h3 className="text-[28px] font-semibold tracking-[-0.03em]">{step.title}</h3>
                  <p className="mt-3.5 text-fg-muted">{step.body}</p>
                  <ul className="mt-5.5 grid gap-2.5 text-[15px]">
                    {step.ticks.map((t) => (
                      <li key={t} className="flex items-center gap-2.5">
                        <Check size={16} strokeWidth={2.2} color="var(--color-kind-knowledge)" />
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
                <Shot {...step.shot} />
              </li>
            ))}
          </ol>
        </Wrap>
      </section>
    </>
  )
}
