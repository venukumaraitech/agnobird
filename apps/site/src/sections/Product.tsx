import { Check } from '@shepherd/icons'
import type { ReactNode } from 'react'
import { Reveal } from '../brand/motion'
import { Chapter, cx, Shot, Wrap } from '../ui'

interface Feature {
  id?: string
  label: string
  title: ReactNode
  body: string
  points: string[]
  shot: { src: string; alt: string; width: number; height: number }
}

const FEATURES: Feature[] = [
  {
    id: 'product',
    label: 'Design',
    title: (
      <>
        Lay out the whole system <em>on one canvas.</em>
      </>
    ),
    body: 'Drag in agents, teams and workflows, then connect them. Models and tools sit inside each card, so you see what every agent can do at a glance.',
    points: [
      'All 342 Agno components, searchable',
      'Teams in every mode: coordinate, route, broadcast, tasks',
      'Start blank or from a working template',
    ],
    shot: {
      src: 'assets/img/crop-canvas.webp',
      alt: 'The Shepherd canvas with a research team connected to two agents, and the component library on the left.',
      width: 1600,
      height: 983,
    },
  },
  {
    label: 'Configure',
    title: (
      <>
        Every Agno setting, <em>as a form.</em>
      </>
    ),
    body: 'Select a card to edit it. Shepherd reads Agno’s own source, so every option is there with its real default, and required ones are marked before you run.',
    points: [
      'Type-aware fields for models, tools and knowledge',
      'Problems are flagged on the card and in the overview',
      'Undo and redo for every change',
    ],
    shot: {
      src: 'assets/img/crop-inspector.webp',
      alt: 'The inspector editing an agent: name, NVIDIA NIM model, temperature and API key settings.',
      width: 1600,
      height: 1344,
    },
  },
  {
    label: 'Code',
    title: (
      <>
        Real Python, <em>written as you draw.</em>
      </>
    ),
    body: 'The code panel shows the Agno code for your flow and highlights the part you selected. It is a normal uv project that runs without Shepherd.',
    points: [
      'Readable code you would write by hand',
      'Your own code lives beside it, never overwritten',
      'No lock-in: open the folder in any editor',
    ],
    shot: {
      src: 'assets/img/crop-code.webp',
      alt: 'Generated Agno Python next to the canvas, with the selected agent highlighted.',
      width: 1600,
      height: 1308,
    },
  },
]

export function Product() {
  return (
    <section className="pt-24 pb-32 max-md:py-20">
      <Wrap>
        <Reveal>
          <Chapter
            center
            label="How it works"
            title={
              <>
                From idea to running agents, <em>without the boilerplate.</em>
              </>
            }
          >
            Design on a canvas, fine-tune in forms, and keep the Python. Then press Run and talk to
            your agents while you watch each one work.
          </Chapter>
        </Reveal>

        <div className="mt-24 flex flex-col gap-32 max-md:mt-16 max-md:gap-20">
          {FEATURES.map((f, i) => (
            <Row key={f.label} feature={f} flip={i % 2 === 1} />
          ))}
        </div>
      </Wrap>
    </section>
  )
}

function Row({ feature: f, flip }: { feature: Feature; flip: boolean }) {
  return (
    <div
      id={f.id}
      className="grid scroll-mt-28 grid-cols-[5fr_7fr] items-center gap-16 max-lg:grid-cols-1 max-lg:gap-10"
    >
      <Reveal className={cx(flip && 'lg:order-2')}>
        <p className="text-[13px] font-medium text-brand">{f.label}</p>
        <h3 className="mt-3 text-[clamp(28px,3vw,38px)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance [&_em]:font-display [&_em]:font-normal [&_em]:text-brand [&_em]:italic">
          {f.title}
        </h3>
        <p className="mt-4 text-[16.5px] leading-[1.65] text-fg-muted">{f.body}</p>
        <ul className="mt-6 flex flex-col gap-2.5">
          {f.points.map((p) => (
            <li key={p} className="flex items-start gap-2.5 text-[15px] text-fg-muted">
              <Check size={16} className="mt-[3px] flex-none text-brand" />
              {p}
            </li>
          ))}
        </ul>
      </Reveal>
      <Reveal delay={0.08} className={cx(flip && 'lg:order-1')}>
        <Shot {...f.shot} />
      </Reveal>
    </div>
  )
}
