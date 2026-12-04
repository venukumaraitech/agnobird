/** An endless strip of Agno building blocks, in their kind colors. Pauses on hover. */
import {
  AgentIcon,
  ChunkingIcon,
  DbIcon,
  EmbedderIcon,
  EvalIcon,
  GuardrailIcon,
  type Icon,
  KnowledgeIcon,
  MemoryIcon,
  ModelIcon,
  PlugIcon,
  ReaderIcon,
  RerankerIcon,
  TeamIcon,
  ToolIcon,
  VectorDbIcon,
  WorkflowIcon,
} from '@shepherd/icons'

const ITEMS: Array<[Icon, string, string]> = [
  [AgentIcon, 'Agents', '#e8590c'],
  [TeamIcon, 'Teams', '#7c3aed'],
  [WorkflowIcon, 'Workflows', '#0f8a7e'],
  [ModelIcon, '50+ model providers', '#4f46e5'],
  [ToolIcon, '160+ toolkits', '#2563eb'],
  [PlugIcon, 'MCP servers', '#4f46e5'],
  [KnowledgeIcon, 'Knowledge', '#15803d'],
  [VectorDbIcon, 'Vector databases', '#15803d'],
  [EmbedderIcon, 'Embedders', '#15803d'],
  [ReaderIcon, 'Readers', '#15803d'],
  [ChunkingIcon, 'Chunking', '#15803d'],
  [RerankerIcon, 'Rerankers', '#15803d'],
  [DbIcon, 'Storage', '#57534e'],
  [MemoryIcon, 'Memory', '#57534e'],
  [GuardrailIcon, 'Guardrails', '#b45309'],
  [EvalIcon, 'Evals', '#b45309'],
]

export function Marquee() {
  const row = (hidden: boolean) => (
    <ul className="flex flex-none gap-2.5 pr-2.5" aria-hidden={hidden || undefined}>
      {ITEMS.map(([Glyph, label, color]) => (
        <li
          key={label}
          className="inline-flex flex-none items-center gap-2 rounded-full border border-line bg-surface py-2 pr-4 pl-3 text-[15px] font-medium shadow-xs"
        >
          <Glyph size={18} color={color} />
          {label}
        </li>
      ))}
    </ul>
  )
  return (
    <div className="group relative flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
      <div className="flex animate-[marquee_40s_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {row(false)}
        {row(true)}
      </div>
    </div>
  )
}
