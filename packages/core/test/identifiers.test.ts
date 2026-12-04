import { describe, expect, it } from 'vitest'
import {
  COMPONENT_ID,
  isPythonIdentifier,
  randomComponentId,
  toSnakeIdentifier,
  uniqueIdentifiers,
} from '../src'

describe('identifiers', () => {
  it.each([
    ['Research Agent', 'research_agent'],
    ['OpenAIChat', 'open_ai_chat'],
    ['  Café  bot!! ', 'cafe_bot'],
    ['3D bot', 'c_3d_bot'],
    ['class', 'class_'],
    ['os', 'os_'],
    ['', 'component'],
  ])('%j -> %s', (input, expected) => {
    expect(toSnakeIdentifier(input)).toBe(expected)
    expect(isPythonIdentifier(toSnakeIdentifier(input))).toBe(true)
  })

  it('makes names unique in a stable order', () => {
    const ids = uniqueIdentifiers(
      [
        { key: 'a', name: 'Writer' },
        { key: 'b', name: 'writer' },
        { key: 'c', name: 'Writer' },
      ],
      ['writer_2'],
    )
    expect([...ids.values()]).toEqual(['writer', 'writer_3', 'writer_4'])
  })

  it('generates valid random ids', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 1000; i++) seen.add(randomComponentId())
    expect(seen.size).toBe(1000)
    for (const id of seen) expect(id).toMatch(COMPONENT_ID)
  })
})
