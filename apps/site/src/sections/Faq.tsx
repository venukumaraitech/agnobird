import { Plus } from '@shepherd/icons'
import type { ReactNode } from 'react'
import { Code, Wrap } from '../ui'

const QUESTIONS: Array<[string, ReactNode]> = [
  [
    'Do I need to know Python?',
    'No. You can build and run everything from the canvas. Knowing Python helps when you want to add your own code: Shepherd leaves a folder for it next to the generated files and never touches it.',
  ],
  [
    'Which models can I use?',
    'Any model provider Agno supports, including OpenAI, Anthropic, Google, Groq, Ollama and NVIDIA NIM. New projects start on NVIDIA NIM because it has a free tier.',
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
    'Is Shepherd made by Agno?',
    'No. Shepherd is an independent open-source project under the Apache 2.0 license. It builds on Agno’s public framework and is not affiliated with or endorsed by Agno.',
  ],
]

export function Faq() {
  return (
    <section id="faq" className="pt-6 pb-24">
      <Wrap className="grid grid-cols-[4fr_8fr] gap-16 max-md:grid-cols-1 max-md:gap-8">
        <header>
          <p className="mb-3 text-sm font-semibold text-brand">Questions</p>
          <h2 className="text-[clamp(32px,4.4vw,46px)] font-semibold leading-[1.08] tracking-[-0.035em]">
            Good to know.
          </h2>
        </header>
        <div className="border-t border-line-strong">
          {QUESTIONS.map(([q, a]) => (
            <details key={q} className="group border-b border-line-strong">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-[17px] font-medium [&::-webkit-details-marker]:hidden">
                {q}
                <Plus size={18} className="text-fg-subtle transition group-open:rotate-45" />
              </summary>
              <p className="max-w-160 pb-5.5 text-fg-muted">{a}</p>
            </details>
          ))}
        </div>
      </Wrap>
    </section>
  )
}
