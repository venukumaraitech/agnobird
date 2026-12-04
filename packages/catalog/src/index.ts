/**
 * @shepherd/catalog: Agno component catalogs plus the UX layer the app needs on top.
 */
import {
  Catalog,
  type CatalogComponent,
  type CatalogData,
  type CatalogParam,
  type ComponentKind,
  type ParamValue,
} from '@shepherd/core'
import { FEATURED, HIDDEN_PARAMS, KINDS, OVERLAYS } from './overlays'

export * from './overlays'
export * from './templates'

/** Agno versions with a bundled catalog, newest first. */
export const BUNDLED_AGNO_VERSIONS = ['3.3.0'] as const
export type BundledAgnoVersion = (typeof BUNDLED_AGNO_VERSIONS)[number]

const loaders: Record<BundledAgnoVersion, () => Promise<{ default: unknown }>> = {
  '3.3.0': () => import('../data/agno-3.3.0.json'),
}

/** Load a bundled catalog lazily (the data is ~2 MB; keep it out of the startup path). */
export async function loadCatalog(
  version: BundledAgnoVersion = BUNDLED_AGNO_VERSIONS[0],
): Promise<Catalog> {
  const mod = await loaders[version]()
  return new Catalog(mod.default as CatalogData)
}

/** Display label: overlay, then catalog label. */
export function labelFor(entry: CatalogComponent): string {
  return OVERLAYS[entry.type]?.label ?? entry.label
}

export function isHiddenParam(entry: CatalogComponent, param: CatalogParam): boolean {
  return (HIDDEN_PARAMS[entry.kind] ?? []).some((re) => re.test(param.name))
}

export interface ParamSection {
  title: string
  params: CatalogParam[]
}

/**
 * Inspector layout for a component: a primary section (overlay or kind order), then the
 * component's own parameters, then Agno's own groups, then inherited parameters.
 */
export function paramSections(entry: CatalogComponent): ParamSection[] {
  const visible = entry.params.filter((p) => !isHiddenParam(entry, p))
  const byName = new Map(visible.map((p) => [p.name, p]))
  const primaryNames = OVERLAYS[entry.type]?.primary ?? KINDS[entry.kind].primary
  const primary = primaryNames.flatMap((n) => byName.get(n) ?? [])
  const used = new Set(primary.map((p) => p.name))

  const sections: ParamSection[] = []
  if (primary.length) sections.push({ title: 'Essentials', params: primary })

  const own = visible.filter((p) => !used.has(p.name) && !p.inherited && !p.group)
  if (own.length) {
    sections.push({ title: primary.length ? 'Settings' : 'Essentials', params: own })
    for (const p of own) used.add(p.name)
  }

  const groups = new Map<string, CatalogParam[]>()
  for (const p of visible) {
    if (used.has(p.name) || p.inherited || !p.group) continue
    const list = groups.get(p.group) ?? []
    list.push(p)
    groups.set(p.group, list)
  }
  for (const [title, params] of groups) {
    sections.push({ title: tidyGroupTitle(title), params })
    for (const p of params) used.add(p.name)
  }

  const inherited = visible.filter((p) => !used.has(p.name))
  if (inherited.length) sections.push({ title: 'Advanced', params: inherited })
  return mergeByTitle(sections)
}

/** Sections that end up with the same title (e.g. "Settings") are shown as one. */
function mergeByTitle(sections: ParamSection[]): ParamSection[] {
  const out: ParamSection[] = []
  const index = new Map<string, ParamSection>()
  for (const s of sections) {
    const existing = index.get(s.title)
    if (existing) existing.params.push(...s.params)
    else {
      const copy = { title: s.title, params: [...s.params] }
      index.set(s.title, copy)
      out.push(copy)
    }
  }
  return out
}

/** "If this Agent is part of a team" -> "Team membership"; others get sentence case. */
function tidyGroupTitle(title: string): string {
  const special: Record<string, string> = {
    'If this Agent is part of a team': 'Team membership',
    'If this Agent is part of a workflow': 'Workflow membership',
    'Settings for building the default system message': 'System message builder',
  }
  if (special[title]) return special[title]
  const t = title.replace(/^(Agent|Team)\s+/, '')
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/** Featured first (in curated order), then the rest alphabetically. */
export function componentsForPicker(catalog: Catalog, kind: ComponentKind): CatalogComponent[] {
  const featured = FEATURED[kind] ?? []
  const all = [...catalog.ofKind(kind)]
  const rank = (c: CatalogComponent) => {
    const i = featured.indexOf(c.type)
    return i === -1 ? Number.POSITIVE_INFINITY : i
  }
  return all.sort((a, b) => rank(a) - rank(b) || labelFor(a).localeCompare(labelFor(b)))
}

export function isFeatured(entry: CatalogComponent): boolean {
  return (FEATURED[entry.kind] ?? []).includes(entry.type)
}

/** Parameters a new component starts with (overlay defaults; models get their default id). */
export function initialParams(entry: CatalogComponent): Record<string, ParamValue> {
  const params: Record<string, ParamValue> = {}
  for (const [k, v] of Object.entries(OVERLAYS[entry.type]?.initialParams ?? {})) {
    params[k] = v as ParamValue
  }
  if (entry.kind === 'model' && entry.defaultId && params.id === undefined) {
    params.id = entry.defaultId
  }
  return params
}

/** Case-insensitive search over label, class name, provider and description. */
export function searchCatalog(catalog: Catalog, query: string, limit = 50): CatalogComponent[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const scored: Array<[number, CatalogComponent]> = []
  for (const c of catalog.all()) {
    const label = labelFor(c).toLowerCase()
    const hay = `${label} ${c.className.toLowerCase()} ${c.provider?.toLowerCase() ?? ''}`
    let score = -1
    if (label === q) score = 100
    else if (label.startsWith(q)) score = 80
    else if (hay.includes(q)) score = 60
    else if (c.description?.toLowerCase().includes(q)) score = 20
    if (score < 0) continue
    if (isFeatured(c)) score += 10
    scored.push([score, c])
  }
  return scored
    .sort((a, b) => b[0] - a[0] || labelFor(a[1]).localeCompare(labelFor(b[1])))
    .slice(0, limit)
    .map(([, c]) => c)
}

/**
 * Codegen options matching how Agno's own docs write constructors: identity first
 * (name, role), then the model and its capabilities, then instructions; the rest in
 * Agno's declaration order.
 */
const CODE_ORDER = [
  'name',
  'id',
  'role',
  'description',
  'mode',
  'model',
  'members',
  'steps',
  'agent',
  'team',
  'tools',
  'knowledge',
  'db',
  'instructions',
]
export const codegenOptions = {
  paramOrder: (entry: CatalogComponent): readonly string[] =>
    CODE_ORDER.filter((k) => entry.params.some((p) => p.name === k)),
}
