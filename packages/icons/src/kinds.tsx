/**
 * Shepherd's icons for Agno's building blocks. Original artwork on a 24px grid with round caps
 * and joins. Each one uses the plainest picture of its idea, so it reads at 14px.
 */
import { Dot, type Icon, icon } from './icon'

/** Agent: a robot head with an antenna. */
export const AgentIcon = icon(
  'agent',
  <>
    <rect x="4" y="8" width="16" height="12" rx="3.5" />
    <path d="M12 8V4.75" />
    <circle cx="12" cy="3.5" r="1.25" />
    <path d="M2 13v2.5M22 13v2.5" />
    <Dot cx={9} cy={13.5} r={1.35} />
    <Dot cx={15} cy={13.5} r={1.35} />
  </>,
)

/** Team: a group of people. */
export const TeamIcon = icon(
  'team',
  <>
    <circle cx="12" cy="8" r="3.25" />
    <path d="M5.5 20v-.75a6.5 6.5 0 0 1 13 0V20" />
    <circle cx="5" cy="9.5" r="2.25" />
    <path d="M1.5 18.25v-.5a4 4 0 0 1 3-3.9" />
    <circle cx="19" cy="9.5" r="2.25" />
    <path d="M22.5 18.25v-.5a4 4 0 0 0-3-3.9" />
  </>,
)

/** Workflow: one block feeding the next. */
export const WorkflowIcon = icon(
  'workflow',
  <>
    <rect x="3" y="3" width="8" height="7" rx="2" />
    <rect x="13" y="14" width="8" height="7" rx="2" />
    <path d="M7 10v3a4.5 4.5 0 0 0 4.5 4.5H13" />
  </>,
)

/** Step: one stage of a workflow, pointing to the next. */
export const StepIcon = icon(
  'step',
  <>
    <path d="M3 7a2 2 0 0 1 2-2h9.5a2 2 0 0 1 1.5.7l4.3 5a2 2 0 0 1 0 2.6l-4.3 5a2 2 0 0 1-1.5.7H5a2 2 0 0 1-2-2Z" />
    <path d="M8 12h5M10.5 9.5 13 12l-2.5 2.5" />
  </>,
)

/** Model: a processor chip. */
export const ModelIcon = icon(
  'model',
  <>
    <rect x="5.5" y="5.5" width="13" height="13" rx="2.5" />
    <rect x="9.25" y="9.25" width="5.5" height="5.5" rx="1" />
    <path d="M9.5 2.5v3M14.5 2.5v3M9.5 18.5v3M14.5 18.5v3M2.5 9.5h3M2.5 14.5h3M18.5 9.5h3M18.5 14.5h3" />
  </>,
)

/** Toolkit: a wrench. */
export const ToolIcon = icon(
  'tool',
  <path d="M14.5 3.3a5 5 0 0 0-4.8 6.5l-6.1 6.1a2.1 2.1 0 0 0 3 3l6.1-6.1a5 5 0 0 0 6.5-4.8l-3.1 3.1-2.9-.8-.8-2.9Z" />,
)

/** Knowledge: an open book. */
export const KnowledgeIcon = icon(
  'knowledge',
  <>
    <path d="M12 6.5C10 5 7 4.3 3 4.5v13.75c4-.2 7 .5 9 2 2-1.5 5-2.2 9-2V4.5c-4-.2-7 .5-9 2Z" />
    <path d="M12 6.5v13.75" />
  </>,
)

/** Vector database: a cube of stored vectors. */
export const VectorDbIcon = icon(
  'vectordb',
  <>
    <path d="m12 2.75 8 4.5v9.5l-8 4.5-8-4.5v-9.5Z" />
    <path d="m4 7.25 8 4.5 8-4.5M12 11.75v9.5" />
  </>,
)

/** Embedder: text turned into numbers. */
export const EmbedderIcon = icon(
  'embedder',
  <>
    <path d="M3 7h6M3 12h4M3 17h6" />
    <path d="M11 12h3.5M12.75 10l2 2-2 2" />
    <path d="M18 5.5h-.5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h.5M20 5.5h.5a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H20" />
  </>,
)

/** Reader: a document with lines of text. */
export const ReaderIcon = icon(
  'reader',
  <>
    <path d="M14 2.75H6.5a2 2 0 0 0-2 2v14.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8.25Z" />
    <path d="M14 2.75v5.5h5.5M8.5 12.5h7M8.5 16.5h5" />
  </>,
)

/** Chunking: a document cut into pieces. */
export const ChunkingIcon = icon(
  'chunking',
  <>
    <rect x="4" y="3" width="16" height="5" rx="1.5" />
    <rect x="4" y="16" width="16" height="5" rx="1.5" />
    <path d="M4 12h2.5M9 12h2M13.5 12h2M18 12h2" />
  </>,
)

/** Reranker: results reordered, the best moved up. */
export const RerankerIcon = icon(
  'reranker',
  <>
    <path d="M3 6h9M3 12h7M3 18h11" />
    <path d="M18.5 19V5M15.5 8l3-3 3 3" />
  </>,
)

/** Database: a cylinder. */
export const DbIcon = icon(
  'db',
  <>
    <ellipse cx="12" cy="5.5" rx="7.5" ry="2.75" />
    <path d="M4.5 5.5v13c0 1.5 3.4 2.75 7.5 2.75s7.5-1.25 7.5-2.75v-13" />
    <path d="M4.5 12c0 1.5 3.4 2.75 7.5 2.75s7.5-1.25 7.5-2.75" />
  </>,
)

/** Memory: a clock turning back, things brought back from before. */
export const MemoryIcon = icon(
  'memory',
  <>
    <path d="M3.5 12a8.5 8.5 0 1 0 2.5-6" />
    <path d="M3 3.5V8h4.5" />
    <path d="M12 7.5V12l3 2" />
  </>,
)

/** Guardrail: a shield with a check. */
export const GuardrailIcon = icon(
  'guardrail',
  <>
    <path d="M12 2.75 19.5 5.5v6c0 4.6-3.1 8.4-7.5 9.75-4.4-1.35-7.5-5.15-7.5-9.75v-6Z" />
    <path d="m8.75 12 2.25 2.25 4.25-4.5" />
  </>,
)

/** Evaluation: a gauge. */
export const EvalIcon = icon(
  'eval',
  <>
    <path d="M4.2 18.5a9 9 0 1 1 15.6 0" />
    <path d="M12 15.5 16 10" />
    <circle cx="12" cy="15.5" r="1.5" />
  </>,
)

/** Anything Shepherd has no picture for yet: a puzzle piece. */
export const ComponentIcon = icon(
  'component',
  <path d="M10 3.5a2 2 0 0 1 4 0V5h4a1 1 0 0 1 1 1v4h-1.5a2 2 0 0 0 0 4H19v4a1 1 0 0 1-1 1h-4v-1.5a2 2 0 0 0-4 0V19H6a1 1 0 0 1-1-1v-4h1.5a2 2 0 0 0 0-4H5V6a1 1 0 0 1 1-1h4Z" />,
)

/* For the landing page and empty states. */

export const PlugIcon = icon(
  'plug',
  <path d="M9 2.75v4.5M15 2.75v4.5M6 7.25h12v3.25a6 6 0 0 1-12 0ZM12 16.5v4.75" />,
)

export const LockIcon = icon(
  'lock',
  <>
    <rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5" />
    <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5" />
  </>,
)

export const LibraryIcon = icon(
  'library',
  <>
    <rect x="3.5" y="3.5" width="7" height="7" rx="1.75" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="1.75" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="1.75" />
    <path d="M17 13.5v7M13.5 17h7" />
  </>,
)

/** Icon per catalog icon id (packages/catalog overlays). */
export const KIND_ICONS: Record<string, Icon> = {
  agent: AgentIcon,
  team: TeamIcon,
  workflow: WorkflowIcon,
  step: StepIcon,
  model: ModelIcon,
  tool: ToolIcon,
  knowledge: KnowledgeIcon,
  vectordb: VectorDbIcon,
  embedder: EmbedderIcon,
  reader: ReaderIcon,
  chunking: ChunkingIcon,
  reranker: RerankerIcon,
  db: DbIcon,
  memory: MemoryIcon,
  guardrail: GuardrailIcon,
  eval: EvalIcon,
}
