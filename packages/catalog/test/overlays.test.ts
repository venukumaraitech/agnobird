import type { Catalog } from '@shepherd/core'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  componentsForPicker,
  FEATURED,
  initialParams,
  KINDS,
  loadCatalog,
  OVERLAYS,
  paramSections,
  searchCatalog,
} from '../src'

let catalog: Catalog
beforeAll(async () => {
  catalog = await loadCatalog()
})

describe('bundled catalog', () => {
  it('loads with every kind populated', () => {
    expect(catalog.size).toBeGreaterThan(300)
    for (const kind of Object.keys(KINDS))
      expect(catalog.ofKind(kind as never).length).toBeGreaterThan(0)
  })
})

describe('overlays stay in sync with Agno', () => {
  it('every featured type exists with the right kind', () => {
    for (const [kind, types] of Object.entries(FEATURED)) {
      for (const type of types ?? []) expect(catalog.get(type)?.kind, type).toBe(kind)
    }
  })

  it('every overlay type and parameter exists', () => {
    for (const [type, overlay] of Object.entries(OVERLAYS)) {
      expect(catalog.get(type), type).toBeDefined()
      for (const name of [
        ...(overlay.primary ?? []),
        ...Object.keys(overlay.initialParams ?? {}),
      ]) {
        expect(catalog.param(type, name), `${type}.${name}`).toBeDefined()
      }
    }
  })

  it('kind primary params exist on at least one component of that kind', () => {
    for (const [kind, meta] of Object.entries(KINDS)) {
      for (const name of meta.primary) {
        const found = catalog.ofKind(kind as never).some((c) => catalog.param(c.type, name))
        expect(found, `${kind}.${name}`).toBe(true)
      }
    }
  })
})

describe('inspector sections', () => {
  it('puts essentials first and covers every visible param exactly once', () => {
    const agent = catalog.get('agno.agent.Agent')
    if (!agent) throw new Error('missing agent')
    const sections = paramSections(agent)
    expect(sections[0]?.title).toBe('Essentials')
    expect(sections[0]?.params.map((p) => p.name).slice(0, 3)).toEqual([
      'name',
      'model',
      'instructions',
    ])
    const names = sections.flatMap((s) => s.params.map((p) => p.name))
    expect(new Set(names).size).toBe(names.length)
    const titles = sections.map((s) => s.title)
    expect(new Set(titles).size).toBe(titles.length)
    expect(titles).toEqual(expect.arrayContaining(['Memory', 'History', 'Knowledge', 'Reasoning']))
  })

  it('hides internal model fields', () => {
    const chat = catalog.get('agno.models.openai.OpenAIChat')
    if (!chat) throw new Error('missing model')
    const names = paramSections(chat).flatMap((s) => s.params.map((p) => p.name))
    expect(names).toContain('id')
    expect(names).not.toContain('provider')
    expect(names.some((n) => n.startsWith('supports_'))).toBe(false)
  })
})

describe('pickers and search', () => {
  it('lists featured models first', () => {
    const models = componentsForPicker(catalog, 'model')
    expect(models[0]?.type).toBe('agno.models.openai.OpenAIResponses')
    expect(models).toHaveLength(catalog.ofKind('model').length)
  })

  it('finds components by label, class or provider', () => {
    expect(searchCatalog(catalog, 'duckduck')[0]?.type).toBe(
      'agno.tools.duckduckgo.DuckDuckGoTools',
    )
    expect(searchCatalog(catalog, 'postgres').map((c) => c.type)).toContain(
      'agno.db.postgres.PostgresDb',
    )
    expect(searchCatalog(catalog, 'anthropic')[0]?.type).toBe('agno.models.anthropic.Claude')
  })

  it('gives models their Agno default id', () => {
    const claude = catalog.get('agno.models.anthropic.Claude')
    if (!claude) throw new Error('missing')
    expect(initialParams(claude).id).toBe(claude.defaultId)
  })
})
