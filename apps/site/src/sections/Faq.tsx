import { Plus } from '@shepherd/icons'
import type { ReactNode } from 'react'
import { Reveal } from '../brand/motion'
import { Chapter, Code, Wrap } from '../ui'

const QUESTIONS: Array<[string, ReactNode]> = [
  [
    'Is it really free?',
    'Yes. Shepherd is open source under Apache 2.0, with no account and no paid tier. You only pay your model provider, if you pick a paid one.',
  ],
  [
    'What do I need to install?',
    <>
      Shepherd itself, and <Code>uv</Code>, which sets up Python and the packages your project
      needs. You don't need to install Python or Agno yourself.
    </>,
  ],
  [
    'Do I need to know Python?',
    'No. You can build and run everything from the canvas. Knowing Python helps when you want to add your own code: Shepherd leaves a folder for it next to the generated files and never touches it.',
  ],
  [
    'Which models can I use?',
    'Any model provider Agno supports, including OpenAI, Anthropic, Google, Groq, Ollama and NVIDIA NIM. New projects start on NVIDIA NIM because it has a free tier.',
  ],
  [
    'Can I use local models?',
    'Yes. Choose Ollama as the model and your agents run against the models on your own computer, with no key needed.',
  ],
  [
    'Where do my API keys go?',
    <>
      Into a <Code>.env</Code> file in your project, which Shepherd keeps out of git. Keys are never
      written into flows or generated code, and nothing is sent anywhere except to the model
      provider you chose.
    </>,
  ],
  [
    'Can I open the project without Shepherd?',
    <>
      Yes. It is a normal Python project. Run <Code>uv run uvicorn app:app</Code> in its folder,
      deploy it like any AgentOS app, or keep editing the code by hand.
    </>,
  ],
  [
    'How mature is it?',
    'Early: this is version 0.1. Agents, teams and workflows build and run end to end on Windows and Linux. A macOS build and more features are on the way; please report anything that breaks on GitHub.',
  ],
  [
    'Is Shepherd made by Agno?',
    'No. Shepherd is an independent open-source project under the Apache 2.0 license. It builds on Agno’s public framework and is not affiliated with or endorsed by Agno.',
  ],
]

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 border-t border-line pt-32 pb-32 max-md:py-20">
      <Wrap className="grid grid-cols-[5fr_7fr] gap-16 max-lg:grid-cols-1 max-lg:gap-10">
        <Reveal>
          <Chapter
            label="FAQ"
            title={
              <>
                Questions, <em>answered.</em>
              </>
            }
          />
        </Reveal>
        <Reveal delay={0.05} className="border-t border-line-strong">
          {QUESTIONS.map(([q, a]) => (
            <details key={q} className="group border-b border-line-strong">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-6 text-[18px] font-medium [&::-webkit-details-marker]:hidden">
                {q}
                <span className="grid size-8 flex-none place-items-center rounded-full border border-line-strong transition group-open:rotate-45 group-open:border-brand group-open:bg-brand group-open:text-white">
                  <Plus size={16} />
                </span>
              </summary>
              <p className="max-w-160 pb-6 text-[16px] leading-[1.65] text-fg-muted">{a}</p>
            </details>
          ))}
        </Reveal>
      </Wrap>
    </section>
  )
}
