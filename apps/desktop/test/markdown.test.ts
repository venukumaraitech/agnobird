import { describe, expect, it } from 'vitest'
import { parseBlocks } from '../src/renderer/src/lib/markdown'

describe('markdown blocks', () => {
  it('parses the shapes chat replies use', () => {
    const blocks = parseBlocks(
      [
        '## Plan',
        'Some **bold** text',
        'continues here.',
        '',
        '1. First',
        '2. Second',
        '   - nested',
        '',
        '```python',
        'print("hi")',
        '```',
        '',
        '| A | B |',
        '|---|--:|',
        '| 1 | 2 |',
        '> quoted',
      ].join('\n'),
    )
    expect(blocks.map((b) => b.t)).toEqual(['h', 'p', 'list', 'code', 'table', 'quote'])
    expect(blocks[2]).toMatchObject({ ordered: true, items: [['First'], ['Second', '- nested']] })
    expect(blocks[3]).toEqual({ t: 'code', lang: 'python', code: 'print("hi")' })
    expect(blocks[4]).toMatchObject({
      head: ['A', 'B'],
      rows: [['1', '2']],
      align: [undefined, 'right'],
    })
  })

  it('renders an unclosed fence (mid-stream) as code', () => {
    expect(parseBlocks('Here:\n```py\nx = 1')).toEqual([
      { t: 'p', text: 'Here:' },
      { t: 'code', lang: 'py', code: 'x = 1' },
    ])
  })
})
