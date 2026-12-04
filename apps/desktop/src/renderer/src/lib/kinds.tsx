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
  Scissors,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
  Wrench,
} from 'lucide-react'

const ICONS: Record<string, LucideIcon> = {
  bot: Bot,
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

/** Rounded tile with a tinted background, used in node headers and lists. */
export function KindTile({ kind, size = 28 }: { kind: ComponentKind | undefined; size?: number }) {
  const color = kindColor(kind)
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-[8px]"
      style={{
        width: size,
        height: size,
        background: `color-mix(in oklch, ${color} 16%, transparent)`,
        boxShadow: `inset 0 0 0 1px color-mix(in oklch, ${color} 28%, transparent)`,
      }}
    >
      <KindIcon kind={kind} size={Math.round(size * 0.54)} />
    </span>
  )
}
