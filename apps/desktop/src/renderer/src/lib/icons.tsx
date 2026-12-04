/**
 * Shepherd's own icon family for Agno's building blocks. Original artwork: a 24px grid, round
 * caps and joins, and one small solid mark per icon as the family signature.
 */
import type { CSSProperties, ReactNode } from 'react'

export interface IconProps {
  size?: number
  strokeWidth?: number
  className?: string
  color?: string
  /** Fill for solid glyphs such as play and stop. */
  fill?: string
  style?: CSSProperties
}

export type Icon = (props: IconProps) => ReactNode

export function icon(name: string, body: ReactNode): Icon {
  // biome-ignore lint/correctness/noComponentHookFactories: runs once per icon at module load, so each component keeps a stable identity
  const Component = ({
    size = 16,
    strokeWidth = 1.75,
    className,
    color,
    fill,
    style,
  }: IconProps) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill ?? 'none'}
      stroke={color ?? 'currentColor'}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={{ flex: 'none', ...style, ...(color ? { color } : {}) }}
      aria-hidden="true"
      data-icon={name}
    >
      {body}
    </svg>
  )
  Component.displayName = `Icon(${name})`
  return Component
}

/** A solid accent: drawn in the stroke color, no outline. */
export const Dot = ({ cx, cy, r = 1.15 }: { cx: number; cy: number; r?: number }) => (
  <circle cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />
)

/** Agent: a little terminal-faced helper on a stand. */
export const AgentIcon = icon(
  'agent',
  <>
    <rect x="4.5" y="5" width="15" height="11" rx="4" />
    <path d="M12 16v3.5M8.5 19.5h7" />
    <Dot cx={9.5} cy={10.5} />
    <Dot cx={14.5} cy={10.5} />
    <Dot cx={12} cy={2.6} r={1} />
  </>,
)

/** Team: three members linked in a ring. */
export const TeamIcon = icon(
  'team',
  <>
    <circle cx="12" cy="6.5" r="2.75" />
    <circle cx="5.75" cy="16.5" r="2.75" />
    <circle cx="18.25" cy="16.5" r="2.75" />
    <path d="M10.6 8.9 7.2 14.1M13.4 8.9l3.4 5.2M8.5 16.5h7" />
    <Dot cx={12} cy={13.2} r={1} />
  </>,
)

/** Workflow: a start block flowing into an end point. */
export const WorkflowIcon = icon(
  'workflow',
  <>
    <rect x="3.5" y="3.5" width="8" height="6" rx="2" />
    <path d="M11.5 6.5H14a3 3 0 0 1 3 3v4.5" />
    <circle cx="17" cy="17.5" r="3" />
    <Dot cx={7.5} cy={6.5} />
  </>,
)

/** Step: one stage, a tag pointing forward. */
export const StepIcon = icon(
  'step',
  <>
    <path d="M4 7.5A1.5 1.5 0 0 1 5.5 6H15l5 6-5 6H5.5A1.5 1.5 0 0 1 4 16.5Z" />
    <Dot cx={9} cy={12} r={1.4} />
  </>,
)

/** Model: a cut gem. */
export const ModelIcon = icon(
  'model',
  <>
    <path d="M7 4.5h10l3.5 4.5L12 20 3.5 9Z" />
    <path d="M3.5 9h17M10 4.5 8.6 9 12 20l3.4-11L14 4.5" />
  </>,
)

/** Toolkit: a hex nut. */
export const ToolIcon = icon(
  'tool',
  <>
    <path d="m12 3 7.8 4.5v9L12 21l-7.8-4.5v-9Z" />
    <circle cx="12" cy="12" r="3" />
    <Dot cx={12} cy={12} r={0.9} />
  </>,
)

/** Knowledge: a stack of notes. */
export const KnowledgeIcon = icon(
  'knowledge',
  <>
    <rect x="7" y="3.5" width="13" height="15" rx="2.5" />
    <path d="M4 7.5V18a2.5 2.5 0 0 0 2.5 2.5H16" />
    <path d="M10.5 8.5h6M10.5 12h4" />
    <Dot cx={16.5} cy={15} r={0.95} />
  </>,
)

/** Vector DB: points in a space. */
export const VectorDbIcon = icon(
  'vectordb',
  <>
    <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
    <path d="m8.5 15 3-6.5 4 3.5" />
    <Dot cx={8.5} cy={15} r={1.3} />
    <Dot cx={11.5} cy={8.5} r={1.3} />
    <Dot cx={15.5} cy={12} r={1.3} />
  </>,
)

/** Embedder: words in, numbers out. */
export const EmbedderIcon = icon(
  'embedder',
  <>
    <path d="M3.5 8h5M3.5 12h3.5M3.5 16h5" />
    <path d="M10.5 12h3M12.5 10l2 2-2 2" />
    <Dot cx={17.5} cy={9.5} />
    <Dot cx={20.5} cy={9.5} />
    <Dot cx={17.5} cy={14.5} />
    <Dot cx={20.5} cy={14.5} />
  </>,
)

/** Reader: a page under a lens. */
export const ReaderIcon = icon(
  'reader',
  <>
    <path d="M12 20.5H6.5A2.5 2.5 0 0 1 4 18V6a2.5 2.5 0 0 1 2.5-2.5H13l5 5V11" />
    <path d="M13 3.5V8.5h5" />
    <circle cx="16.5" cy="16" r="3" />
    <path d="m18.7 18.2 2 2" />
  </>,
)

/** Chunking: one block broken into pieces. */
export const ChunkingIcon = icon(
  'chunking',
  <>
    <rect x="3.5" y="4" width="17" height="6.5" rx="2" />
    <rect x="3.5" y="14" width="7.5" height="6" rx="2" />
    <rect x="13" y="14" width="7.5" height="6" rx="2" />
    <Dot cx={7} cy={7.25} />
  </>,
)

/** Reranker: results, best moved up. */
export const RerankerIcon = icon(
  'reranker',
  <>
    <path d="M4 6.5h9M4 12h6.5M4 17.5h11" />
    <path d="M19 18.5V5.5M16.5 8 19 5.5 21.5 8" />
  </>,
)

/** Database: a drum. */
export const DbIcon = icon(
  'db',
  <>
    <ellipse cx="12" cy="6" rx="7" ry="2.75" />
    <path d="M5 6v12c0 1.5 3.1 2.75 7 2.75s7-1.25 7-2.75V6" />
    <path d="M5 12c0 1.5 3.1 2.75 7 2.75s7-1.25 7-2.75" />
  </>,
)

/** Memory: something kept and brought back. */
export const MemoryIcon = icon(
  'memory',
  <>
    <path d="M19.5 12A7.5 7.5 0 1 1 17 6.4" />
    <path d="M19.8 3.8v3.5h-3.5" />
    <Dot cx={12} cy={12} r={2} />
  </>,
)

/** Guardrail: a railing with posts. */
export const GuardrailIcon = icon(
  'guardrail',
  <>
    <path d="M5.5 5v15M18.5 5v15M5.5 9.5h13M5.5 15h13" />
    <Dot cx={5.5} cy={3.6} r={1} />
    <Dot cx={18.5} cy={3.6} r={1} />
  </>,
)

/** Evaluation: a target. */
export const EvalIcon = icon(
  'eval',
  <>
    <circle cx="11" cy="13" r="7.5" />
    <circle cx="11" cy="13" r="3.5" />
    <path d="m13.5 10.5 6-6M17 4.5h2.5V7" />
    <Dot cx={11} cy={13} r={1.1} />
  </>,
)

/** Anything Shepherd has no picture for yet. */
export const ComponentIcon = icon(
  'component',
  <>
    <rect x="4" y="4" width="16" height="16" rx="4.5" />
    <path d="M12 9v6M9 12h6" />
  </>,
)

/* For the landing page and empty states. */

export const PlugIcon = icon(
  'plug',
  <>
    <path d="M9 3.5v4M15 3.5v4" />
    <path d="M6.5 7.5h11V11a5.5 5.5 0 0 1-11 0Z" />
    <path d="M12 16.5v4" />
  </>,
)

export const LockIcon = icon(
  'lock',
  <>
    <rect x="4.5" y="10" width="15" height="10.5" rx="3" />
    <path d="M8 10V7.5a4 4 0 0 1 8 0V10" />
    <Dot cx={12} cy={15.25} r={1.3} />
  </>,
)

export const LibraryIcon = icon(
  'library',
  <>
    <rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2" />
    <rect x="13" y="3.5" width="7.5" height="7.5" rx="2" />
    <rect x="3.5" y="13" width="7.5" height="7.5" rx="2" />
    <rect x="13" y="13" width="7.5" height="7.5" rx="2" />
    <Dot cx={16.75} cy={16.75} r={1.5} />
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
