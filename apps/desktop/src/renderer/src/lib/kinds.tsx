/**
 * Visual identity of component kinds: icon and accent color. Data comes from
 * @shepherd/catalog (KINDS); this file maps it to React icons.
 */
import { KINDS } from '@shepherd/catalog'
import type { ComponentKind } from '@shepherd/core'
import { ComponentIcon, type Icon, KIND_ICONS } from './icons'

export function kindIcon(kind: ComponentKind | undefined): Icon {
  return kind ? (KIND_ICONS[KINDS[kind].icon] ?? ComponentIcon) : ComponentIcon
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

/** The three primitives are solid tiles in their own color; supporting kinds are tinted. */
const PRIMITIVES = new Set<string>(['agent', 'team', 'workflow'])

/**
 * Rounded tile for a kind, used in node headers and lists. Agents, teams and workflows are solid
 * tiles with a white glyph; everything else is a quiet tinted tile.
 */
export function KindTile({ kind, size = 28 }: { kind: ComponentKind | undefined; size?: number }) {
  const primitive = kind !== undefined && PRIMITIVES.has(kind)
  if (primitive) {
    const Icon = kindIcon(kind)
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center"
        style={{
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.27),
          background: kindColor(kind),
          boxShadow: 'inset 0 -1px 0 rgb(0 0 0 / 0.12), 0 1px 2px rgb(28 25 23 / 0.18)',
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
        background: `color-mix(in oklch, ${color} 9%, white)`,
        boxShadow: `inset 0 0 0 1px color-mix(in oklch, ${color} 20%, transparent)`,
      }}
    >
      <KindIcon kind={kind} size={Math.round(size * 0.54)} />
    </span>
  )
}
