/**
 * A small Markdown renderer for chat replies: paragraphs, headings, lists, quotes, code blocks
 * (highlighted), tables, rules, and inline code/bold/italic/links. It builds React elements and
 * never injects HTML, so model output cannot run script in the app. Unclosed code fences
 * (mid-stream) render as code as they arrive.
 */

import { Fragment, memo, type ReactNode, useState } from 'react'
import { Check, Copy } from '@/lib/ui-icons'
import { highlight, type Language } from './highlight'

type Block =
  | { t: 'p'; text: string }
  | { t: 'h'; level: number; text: string }
  | { t: 'code'; lang: string; code: string }
  | { t: 'list'; ordered: boolean; start: number; items: string[][] }
  | { t: 'quote'; lines: string[] }
  | {
      t: 'table'
      head: string[]
      rows: string[][]
      align: Array<'left' | 'center' | 'right' | undefined>
    }
  | { t: 'hr' }

const FENCE = /^\s*(```|~~~)\s*([\w+#.-]*)/
const LIST_ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/
const splitRow = (line: string) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.trim().replace(/\\\|/g, '|'))

export function parseBlocks(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, '\n').split('\n')
  const blocks: Block[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i] as string
    if (!line.trim()) {
      i++
      continue
    }
    const fence = FENCE.exec(line)
    if (fence) {
      const marker = fence[1] as string
      const body: string[] = []
      i++
      while (i < lines.length && !(lines[i] as string).trim().startsWith(marker))
        body.push(lines[i++] as string)
      i++
      blocks.push({ t: 'code', lang: (fence[2] ?? '').toLowerCase(), code: body.join('\n') })
      continue
    }
    const heading = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line)
    if (heading) {
      blocks.push({ t: 'h', level: (heading[1] as string).length, text: heading[2] as string })
      i++
      continue
    }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      blocks.push({ t: 'hr' })
      i++
      continue
    }
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[i + 1] as string)
    ) {
      const head = splitRow(line)
      const align = splitRow(lines[i + 1] as string).map((c) =>
        c.startsWith(':') && c.endsWith(':')
          ? 'center'
          : c.endsWith(':')
            ? 'right'
            : c.startsWith(':')
              ? 'left'
              : undefined,
      )
      i += 2
      const rows: string[][] = []
      while (i < lines.length && (lines[i] as string).includes('|') && (lines[i] as string).trim())
        rows.push(splitRow(lines[i++] as string))
      blocks.push({ t: 'table', head, rows, align })
      continue
    }
    if (/^\s*>/.test(line)) {
      const quoted: string[] = []
      while (i < lines.length && /^\s*>/.test(lines[i] as string))
        quoted.push((lines[i++] as string).replace(/^\s*>\s?/, ''))
      blocks.push({ t: 'quote', lines: quoted })
      continue
    }
    const item = LIST_ITEM.exec(line)
    if (item) {
      const ordered = /\d/.test(item[2] as string)
      const indent = (item[1] as string).length
      const items: string[][] = []
      while (i < lines.length) {
        const l = lines[i] as string
        const m = LIST_ITEM.exec(l)
        if (m && (m[1] as string).length <= indent + 1 && /\d/.test(m[2] as string) === ordered) {
          items.push([m[3] as string])
          i++
        } else if (
          l.trim() &&
          (/^\s{2,}/.test(l) ||
            (!LIST_ITEM.exec(l) && !FENCE.test(l) && items.length && !/^#{1,6}\s/.test(l)))
        ) {
          // Continuation or nested item: keep it with the current item, de-indented.
          items[items.length - 1]?.push(l.replace(/^\s{2,4}/, ''))
          i++
        } else if (!l.trim() && LIST_ITEM.test(lines[i + 1] ?? '')) {
          i++
        } else break
      }
      blocks.push({
        t: 'list',
        ordered,
        start: ordered ? Number.parseInt(item[2] as string, 10) : 1,
        items,
      })
      continue
    }
    const para: string[] = []
    while (i < lines.length) {
      const l = lines[i] as string
      if (
        !l.trim() ||
        FENCE.test(l) ||
        /^#{1,6}\s/.test(l) ||
        /^\s*>/.test(l) ||
        (para.length && LIST_ITEM.test(l))
      )
        break
      para.push(l)
      i++
    }
    blocks.push({ t: 'p', text: para.join('\n') })
  }
  return blocks
}

const INLINE =
  /(`+)([\s\S]*?[^`])\1(?!`)|\*\*([\s\S]+?)\*\*|__([\s\S]+?)__|(?<![\w*])\*(?!\s)([\s\S]+?)(?<!\s)\*(?![\w*])|(?<!\w)_(?!\s)([\s\S]+?)(?<!\s)_(?!\w)|~~([\s\S]+?)~~|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])|\n/g

export function inline(text: string, key = 'i'): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  let n = 0
  for (const m of text.matchAll(INLINE)) {
    const at = m.index ?? 0
    if (at > last) out.push(text.slice(last, at))
    const k = `${key}-${n++}`
    if (m[1])
      out.push(
        <code key={k} className="md-code">
          {m[2]}
        </code>,
      )
    else if (m[3] ?? m[4]) out.push(<strong key={k}>{inline((m[3] ?? m[4]) as string, k)}</strong>)
    else if (m[5] ?? m[6]) out.push(<em key={k}>{inline((m[5] ?? m[6]) as string, k)}</em>)
    else if (m[7]) out.push(<del key={k}>{inline(m[7], k)}</del>)
    else if (m[8] && m[9])
      out.push(
        <a key={k} href={m[9]} target="_blank" rel="noreferrer">
          {inline(m[8], k)}
        </a>,
      )
    else if (m[10])
      out.push(
        <a key={k} href={m[10]} target="_blank" rel="noreferrer">
          {m[10]}
        </a>,
      )
    else out.push(<br key={k} />)
    last = at + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

const LANGS: Record<string, Language> = {
  py: 'python',
  python: 'python',
  toml: 'toml',
  md: 'markdown',
  markdown: 'markdown',
  env: 'dotenv',
  dotenv: 'dotenv',
}

function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const language = LANGS[lang] ?? 'text'
  const lines = highlight(code, language)
  const [copied, setCopied] = useState(false)
  return (
    <div className="md-pre code-view">
      <div className="md-pre-bar">
        <span>{lang || 'code'}</span>
        <button
          type="button"
          onClick={() =>
            void navigator.clipboard.writeText(code).then(() => {
              setCopied(true)
              setTimeout(() => setCopied(false), 1400)
            })
          }
        >
          {copied ? <Check size={11} /> : <Copy size={11} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre>
        {lines.map((tokens, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: lines are positional
          <Fragment key={i}>
            {tokens.map((t, j) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: tokens are positional
              <span key={j} className={t.t === 'plain' ? undefined : `tok-${t.t}`}>
                {t.s}
              </span>
            ))}
            {i < lines.length - 1 ? '\n' : null}
          </Fragment>
        ))}
      </pre>
    </div>
  )
}

function renderBlocks(blocks: Block[], key: string): ReactNode[] {
  return blocks.map((b, i) => {
    const k = `${key}.${i}`
    switch (b.t) {
      case 'p':
        return <p key={k}>{inline(b.text, k)}</p>
      case 'h': {
        const Tag = (b.level <= 2 ? 'h3' : b.level === 3 ? 'h4' : 'h5') as 'h3'
        return <Tag key={k}>{inline(b.text, k)}</Tag>
      }
      case 'code':
        return <CodeBlock key={k} code={b.code} lang={b.lang} />
      case 'hr':
        return <hr key={k} />
      case 'quote':
        return <blockquote key={k}>{renderBlocks(parseBlocks(b.lines.join('\n')), k)}</blockquote>
      case 'list': {
        const items = b.items.map((lines, j) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: items are positional
          <li key={j}>
            {lines.length === 1
              ? inline(lines[0] as string, `${k}.${j}`)
              : renderBlocks(parseBlocks(lines.join('\n')), `${k}.${j}`)}
          </li>
        ))
        return b.ordered ? (
          <ol key={k} start={b.start}>
            {items}
          </ol>
        ) : (
          <ul key={k}>{items}</ul>
        )
      }
      case 'table':
        return (
          <div key={k} className="md-table">
            <table>
              <thead>
                <tr>
                  {b.head.map((c, j) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: cells are positional
                    <th key={j} style={{ textAlign: b.align[j] }}>
                      {inline(c, `${k}h${j}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((row, r) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: rows are positional
                  <tr key={r}>
                    {b.head.map((_, j) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: cells are positional
                      <td key={j} style={{ textAlign: b.align[j] }}>
                        {inline(row[j] ?? '', `${k}r${r}c${j}`)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      default:
        return null
    }
  })
}

export const Markdown = memo(function Markdown({ text }: { text: string }) {
  return <div className="md">{renderBlocks(parseBlocks(text), 'b')}</div>
})
