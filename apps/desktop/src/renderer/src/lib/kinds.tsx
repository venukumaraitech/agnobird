/**
 * Visual identity of component kinds: icon and accent color. Data comes from
 * @shepherd/catalog (KINDS); this file maps it to React icons.
 */
import { KINDS } from '@shepherd/catalog'
import type { ComponentKind } from '@shepherd/core'
import {
  Binary,
  BookOpen,
  Bot,
  Boxes,
  Brain,
  Database,
  FileText,
  Gauge,
  GitCommitHorizontal,
  ListOrdered,
  type LucideIcon,
  Puzzle,
  ScanFace,
  Scissors,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
  Wrench,
} from 'lucide-react'

const ICONS: Record<string, LucideIcon> = {
  bot: Bot,
  'scan-face': ScanFace,
  users: Users,
  workflow: Workflow,
  'git-commit-horizontal': GitCommitHorizontal,
  sparkles: Sparkles,
  wrench: Wrench,
  'book-open': BookOpen,
  boxes: Boxes,
  binary: Binary,
  'file-text': FileText,
  scissors: Scissors,
  'list-ordered': ListOrdered,
  database: Database,
  brain: Brain,
  'shield-check': ShieldCheck,
  gauge: Gauge,
}

export function kindIcon(kind: ComponentKind | undefined): LucideIcon {
  return kind ? (ICONS[KINDS[kind].icon] ?? Puzzle) : Puzzle
}

/** CSS color for a kind, e.g. `var(--color-kind-agent)`. */
export function kindColor(kind: ComponentKind | undefined): string {
  return kind ? `var(--color-kind-${KINDS[kind].accent})` : 'var(--color-fg-subtle)'
}

export function KindIcon({
  kind,
  size = 14,
  className,
}: {
  kind: ComponentKind | undefined
  size?: number
  className?: string
}) {
  const Icon = kindIcon(kind)
  return (
    <Icon size={size} strokeWidth={1.75} className={className} style={{ color: kindColor(kind) }} />
  )
}

/** Kinds drawn as solid brand tiles, like Agno's primitives. */
const PRIMITIVES = new Set<string>(['agent', 'team', 'workflow'])

/**
 * Rounded tile for a kind, used in node headers and lists. Agents, teams and workflows are solid
 * orange tiles with a white glyph (Agno's primitives); everything else is a quiet tinted tile.
 */
export function KindTile({ kind, size = 28 }: { kind: ComponentKind | undefined; size?: number }) {
  const primitive = kind !== undefined && PRIMITIVES.has(KINDS[kind].accent)
  if (primitive) {
    const Icon = kindIcon(kind)
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center"
        style={{
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.27),
          background: `linear-gradient(180deg, color-mix(in oklch, ${kindColor(kind)} 82%, white), ${kindColor(kind)})`,
          boxShadow: 'inset 0 1px 0 rgb(255 255 255 / 0.28), 0 1px 2px rgb(0 0 0 / 0.35)',
        }}
      >
        <Icon size={Math.round(size * 0.56)} strokeWidth={2} color="white" />
      </span>
    )
  }
  const color = kindColor(kind)
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.27),
        background: `color-mix(in oklch, ${color} 12%, transparent)`,
        boxShadow: `inset 0 0 0 1px color-mix(in oklch, ${color} 24%, transparent)`,
      }}
    >
      <KindIcon kind={kind} size={Math.round(size * 0.54)} />
    </span>
  )
}
