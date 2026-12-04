import { describe, expect, it } from 'vitest'
import { dictEntries, kindOf, paramValueSchema, tagOf, V, wrapDict } from '../src'

describe('parameter values', () => {
  it('classifies every kind', () => {
    expect(kindOf(null)).toBe('null')
    expect(kindOf(true)).toBe('boolean')
    expect(kindOf(3)).toBe('number')
    expect(kindOf('x')).toBe('string')
    expect(kindOf([1])).toBe('array')
    expect(kindOf({ a: 1 })).toBe('object')
    expect(kindOf(V.component('agno.agent.Agent'))).toBe('component')
    expect(kindOf(V.ref('c_abcdef'))).toBe('ref')
    expect(kindOf(V.env('OPENAI_API_KEY'))).toBe('env')
    expect(kindOf(V.code('timedelta(days=1)', ['from datetime import timedelta']))).toBe('code')
    expect(kindOf(V.fn('my_project.custom.tools', 'get_weather'))).toBe('fn')
    expect(kindOf(V.dict({ $schema: 1 }))).toBe('dict')
  })

  it('only treats exact tag shapes as tagged', () => {
    expect(tagOf({ $ref: 'c_abcdef' })).toBe('$ref')
    expect(tagOf({ $ref: 'c_abcdef', extra: 1 })).toBeUndefined()
    expect(tagOf({ $code: 'x', imports: [] })).toBe('$code')
    expect(tagOf({ $ref: 'a', $env: 'B' })).toBeUndefined()
  })

  it('wraps dicts with $-keys so they stay literals', () => {
    expect(wrapDict({ a: 1 })).toEqual({ a: 1 })
    expect(wrapDict({ $ref: 'not-a-ref' })).toEqual({ $dict: { $ref: 'not-a-ref' } })
    expect(dictEntries(wrapDict({ $ref: 'x' }))).toEqual({ $ref: 'x' })
  })

  it('validates values with the schema', () => {
    expect(
      paramValueSchema.safeParse(V.component('agno.models.openai.OpenAIChat', { id: 'gpt-5.5' }))
        .success,
    ).toBe(true)
    expect(paramValueSchema.safeParse({ $env: 'not valid!' }).success).toBe(false)
    expect(paramValueSchema.safeParse({ $schema: 1 }).success).toBe(false)
    expect(paramValueSchema.safeParse({ $dict: { $schema: 1 } }).success).toBe(true)
    expect(paramValueSchema.safeParse(Number.NaN).success).toBe(false)
    expect(
      paramValueSchema.safeParse({ $component: { type: 'NoModule', params: {} } }).success,
    ).toBe(false)
  })
})
